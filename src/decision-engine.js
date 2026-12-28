import crypto from "node:crypto";
import { lookupFhiloOpportunity } from "./fhilo-radar.js";

function renderTemplate(template, vars) {
  return String(template || "").replace(/\{(\w+)\}/g, (_, key) =>
    vars[key] !== undefined && vars[key] !== null ? String(vars[key]) : ""
  );
}

export class DecisionEngine {
  constructor(configStore, options = {}) {
    this.configStore = configStore;
    this.fhiloLookup = options.fhiloLookup || lookupFhiloOpportunity;
    this.now = options.now || (() => Date.now());
    this.lastFiredAt = new Map();
    this.eventLog = [];
    this.stats = this.createInitialStats();
    this.lastLikeMilestone = 0;
  }

  createInitialStats() {
    const goal = this.configStore.get().goal;
    return {
      viewers: 0,
      totalLikes: 0,
      sessionFollows: 0,
      sessionGifts: 0,
      sessionCoins: 0,
      goalProgress: 0,
      goalTarget: goal?.target || 500,
    };
  }

  getStats() {
    return { ...this.stats };
  }

  getEventLog() {
    return [...this.eventLog];
  }

  syncGoalTarget() {
    const cfgTarget = this.configStore.get().goal?.target || 500;
    if (this.stats.goalProgress === 0) {
      this.stats.goalTarget = cfgTarget;
    } else if (this.stats.goalTarget < cfgTarget) {
      this.stats.goalTarget = cfgTarget;
    }
  }

  resetStats() {
    this.stats = this.createInitialStats();
    this.lastLikeMilestone = 0;
    this.lastFiredAt.clear();
    return this.getStats();
  }

  recordEvent(entry) {
    const item = {
      id: crypto.randomUUID(),
      at: new Date(this.now()).toISOString(),
      ...entry,
    };
    this.eventLog.unshift(item);
    if (this.eventLog.length > 60) {
      this.eventLog.length = 60;
    }
    return item;
  }

  isOnCooldown(cooldownKey) {
    const cooldownMs = this.configStore.get().cooldownMs ?? 2500;
    if (cooldownMs <= 0) return false;
    const prev = this.lastFiredAt.get(cooldownKey) || 0;
    const current = this.now();
    if (current - prev < cooldownMs) return true;
    this.lastFiredAt.set(cooldownKey, current);
    return false;
  }

  buildAlertFromPad(pad, meta = {}) {
    return {
      id: crypto.randomUUID(),
      at: new Date(this.now()).toISOString(),
      type: meta.type || "manual",
      padId: pad.id,
      name: pad.name,
      emoji: pad.emoji,
      soundId: pad.soundId,
      audioUrl: pad.audioUrl || null,
      mediaType: pad.mediaType || "builtin",
      mediaId: pad.mediaId || pad.soundId,
      mediaUrl: pad.mediaUrl || null,
      caption: meta.caption || pad.caption || pad.name,
      user: meta.user || null,
      badge: meta.badge || null,
      color: pad.color || "#0645f5",
      durationMs: meta.durationMs || pad.durationMs || 3200,
      radar: meta.radar || null,
    };
  }

  findPad(padId) {
    const pads = this.configStore.get().pads;
    return pads.find((p) => p.id === padId) || pads[0] || null;
  }

  triggerPad(padId, meta = {}) {
    const pad = this.configStore.get().pads.find((p) => p.id === padId);
    if (!pad) return null;
    const alert = this.buildAlertFromPad(pad, {
      type: meta.type || "manual",
      caption: meta.caption || pad.caption || pad.name,
      user: meta.user || null,
      badge: meta.badge || "MANUAL",
      durationMs: meta.durationMs || pad.durationMs,
    });
    const event = this.recordEvent({
      kind: "manual",
      user: meta.user || "Host",
      summary: `Fired pad: ${pad.name}`,
      triggered: pad.name,
    });
    return { alert, event, stats: this.getStats() };
  }

  async handleEvent(event) {
    const cfg = this.configStore.get();
    const alerts = [];
    let logged = null;

    if (!event || !event.type) {
      return { alerts, event: null, stats: this.getStats() };
    }

    const user = String(event.user || "viewer").replace(/^@+/, "").slice(0, 40) || "viewer";

    switch (event.type) {
      case "roomUser": {
        const count = Math.max(0, Math.round(Number(event.viewerCount) || 0));
        this.stats.viewers = count;
        return { alerts, event: null, stats: this.getStats() };
      }

      case "follow": {
        this.stats.sessionFollows += 1;
        const rule = cfg.rules.follow;
        let triggered = null;
        if (cfg.autoReactEnabled && rule?.enabled && !this.isOnCooldown(`follow:${user}`)) {
          const pad = this.findPad(rule.padId);
          if (pad) {
            alerts.push(
              this.buildAlertFromPad(pad, {
                type: "follow",
                user,
                badge: "NEW FOLLOW",
                caption: renderTemplate(rule.template, { user }),
              })
            );
            triggered = pad.name;
          }
        }
        logged = this.recordEvent({
          kind: "follow",
          user,
          summary: `@${user} followed`,
          triggered,
        });
        break;
      }

      case "like": {
        const delta = Math.max(1, Math.round(Number(event.likeCount) || 1));
        this.stats.totalLikes += delta;
        this.stats.goalProgress += delta;
        let triggered = null;

        // Check goal reached first so the big celebration fires cleanly
        const goal = cfg.goal || { enabled: true, target: 500, step: 500 };
        if (goal.enabled && this.stats.goalProgress >= this.stats.goalTarget) {
          const reachedTarget = this.stats.goalTarget;
          const step = Math.max(10, Math.round(Number(goal.step) || 500));
          while (this.stats.goalProgress >= this.stats.goalTarget) {
            this.stats.goalProgress -= this.stats.goalTarget;
            this.stats.goalTarget += step;
          }
          const goalRule = cfg.rules.goalReached;
          if (cfg.autoReactEnabled && goalRule?.enabled) {
            const pad = this.findPad(goalRule.padId);
            if (pad) {
              alerts.push(
                this.buildAlertFromPad(pad, {
                  type: "goal",
                  user,
                  badge: "GOAL REACHED",
                  caption: renderTemplate(goalRule.template, {
                    target: reachedTarget,
                    user,
                    likes: this.stats.totalLikes,
                  }),
                })
              );
              triggered = pad.name;
            }
          }
        }

        // Check periodic like milestone
        const step = Math.max(5, Math.round(Number(cfg.likeMilestoneStep) || 50));
        const currentMilestone = Math.floor(this.stats.totalLikes / step) * step;
        if (currentMilestone > this.lastLikeMilestone && currentMilestone > 0) {
          this.lastLikeMilestone = currentMilestone;
          const likeRule = cfg.rules.likeMilestone;
          if (
            alerts.length === 0 &&
            cfg.autoReactEnabled &&
            likeRule?.enabled &&
            !this.isOnCooldown("like_milestone")
          ) {
            const pad = this.findPad(likeRule.padId);
            if (pad) {
              alerts.push(
                this.buildAlertFromPad(pad, {
                  type: "like",
                  user,
                  badge: `${currentMilestone} LIKES`,
                  caption: renderTemplate(likeRule.template, {
                    likes: currentMilestone,
                    user,
                  }),
                })
              );
              triggered = pad.name;
            }
          }
        }

        logged = this.recordEvent({
          kind: "like",
          user,
          summary: `@${user} sent +${delta} likes (${this.stats.totalLikes} total)`,
          triggered,
        });
        break;
      }

      case "gift": {
        // Skip intermediate streak updates when TikTok sends repeatEnd === false
        if (event.repeatEnd === false && Number(event.giftType) === 1) {
          return { alerts, event: null, stats: this.getStats() };
        }
        const giftName = String(event.giftName || "Gift").slice(0, 60);
        const count = Math.max(1, Math.round(Number(event.repeatCount) || 1));
        const diamondCount = Math.max(1, Math.round(Number(event.diamondCount) || 1));
        const totalCoins = diamondCount * count;

        this.stats.sessionGifts += count;
        this.stats.sessionCoins += totalCoins;

        let triggered = null;
        if (cfg.autoReactEnabled) {
          const overridePadId =
            cfg.rules.giftOverrides?.[giftName] ||
            Object.entries(cfg.rules.giftOverrides || {}).find(
              ([name]) => name.toLowerCase() === giftName.toLowerCase()
            )?.[1];

          let tierKey = "giftSmall";
          let badge = `${count}x ${giftName.toUpperCase()}`;
          if (totalCoins >= 100) {
            tierKey = "giftBig";
            badge = `MEGA GIFT (${totalCoins} COINS)`;
          } else if (totalCoins >= 10) {
            tierKey = "giftMedium";
            badge = `${count}x ${giftName.toUpperCase()} (${totalCoins})`;
          }

          const rule = cfg.rules[tierKey];
          const chosenPadId = overridePadId || rule?.padId;
          const enabled = overridePadId ? true : Boolean(rule?.enabled);

          if (enabled && chosenPadId && !this.isOnCooldown(`gift:${user}:${giftName}`)) {
            const pad = this.findPad(chosenPadId);
            if (pad) {
              alerts.push(
                this.buildAlertFromPad(pad, {
                  type: "gift",
                  user,
                  badge,
                  caption: renderTemplate(rule?.template || "@{user} sent {count}x {gift}!", {
                    user,
                    gift: giftName,
                    count,
                    coins: totalCoins,
                  }),
                })
              );
              triggered = pad.name;
            }
          }
        }

        logged = this.recordEvent({
          kind: "gift",
          user,
          summary: `@${user} sent ${count}x ${giftName} (${totalCoins} coins)`,
          triggered,
        });
        break;
      }

      case "share": {
        logged = this.recordEvent({
          kind: "share",
          user,
          summary: `@${user} shared the live`,
          triggered: null,
        });
        break;
      }

      case "chat": {
        const comment = String(event.comment || "").trim().slice(0, 200);
        if (!comment) return { alerts, event: null, stats: this.getStats() };

        const [firstWord = "", ...rest] = comment.split(/\s+/);
        const cmd = firstWord.toLowerCase();
        const query = rest.join(" ").trim();
        let triggered = null;

        // Live fhilo.io radar commands
        const radarKinds = {
          "!hackathon": "event",
          "!hack": "event",
          "!event": "event",
          "!job": "opportunity",
          "!jobs": "opportunity",
          "!grant": "funding",
          "!funding": "funding",
        };

        if (cfg.fhiloRadarEnabled && radarKinds[cmd]) {
          if (!this.isOnCooldown(`radar:${cmd}:${user}`)) {
            const item = await this.fhiloLookup(query, radarKinds[cmd]);
            if (item) {
              const radarPad = this.findPad("radar-ping");
              if (radarPad) {
                alerts.push(
                  this.buildAlertFromPad(radarPad, {
                    type: "radar",
                    user,
                    badge: `FHILO ${item.region}`,
                    caption: item.title,
                    durationMs: 5600,
                    radar: item,
                  })
                );
                triggered = `Radar: ${item.title}`;
              }
            }
          }
        } else if (cfg.autoReactEnabled && cfg.rules.chatCommands?.[cmd]) {
          const padId = cfg.rules.chatCommands[cmd];
          if (!this.isOnCooldown(`cmd:${cmd}`)) {
            const pad = this.findPad(padId);
            if (pad) {
              alerts.push(
                this.buildAlertFromPad(pad, {
                  type: "chat_command",
                  user,
                  badge: cmd.toUpperCase(),
                  caption: `@${user} triggered ${pad.name}!`,
                })
              );
              triggered = pad.name;
            }
          }
        }

        logged = this.recordEvent({
          kind: "chat",
          user,
          summary: `@${user}: ${comment}`,
          triggered,
        });
        break;
      }

      default:
        return { alerts, event: null, stats: this.getStats() };
    }

    return { alerts, event: logged, stats: this.getStats() };
  }
}
