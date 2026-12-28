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
    this.myinstantsSearch = options.myinstantsSearch || null;
    this.now = options.now || (() => Date.now());
    this.lastFiredAt = new Map();
    this.giftStreaks = new Map();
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

  syncGoalTarget(force = false) {
    const cfgTarget = Math.max(10, Math.round(Number(this.configStore.get().goal?.target) || 500));
    if (force || this.stats.goalProgress === 0 || this.stats.goalTarget < cfgTarget) {
      this.stats.goalTarget = cfgTarget;
    }
  }

  resetStats() {
    this.stats = this.createInitialStats();
    this.lastLikeMilestone = 0;
    this.lastFiredAt.clear();
    this.giftStreaks.clear();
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

  triggerInstant(instant, meta = {}) {
    if (!instant || !instant.audioUrl) return null;
    const name = String(instant.name || "MyInstants Sound").trim().slice(0, 60) || "MyInstants Sound";
    const color = /^#[0-9a-fA-F]{6}$/.test(String(instant.color || ""))
      ? String(instant.color)
      : "#0645f5";
    const slug = String(instant.slug || instant.id || "sound")
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .slice(0, 64) || "sound";

    const pad = {
      id: `instant-${slug}`,
      name,
      emoji: "SFX",
      soundId: "vine_boom",
      audioUrl: instant.audioUrl,
      mediaType: "builtin",
      mediaId: "myinstants_btn",
      mediaUrl: null,
      caption: meta.caption || name,
      color,
      durationMs: Math.max(1500, Math.min(15000, Number(meta.durationMs) || 3200)),
    };

    const alert = this.buildAlertFromPad(pad, {
      type: meta.type || "instant",
      caption: meta.caption || name,
      user: meta.user || null,
      badge: meta.badge || "MYINSTANTS",
      durationMs: pad.durationMs,
    });

    const event = this.recordEvent({
      kind: meta.kind || "instant",
      user: meta.user || "Host",
      summary: meta.summary || `Played MyInstants: ${name}`,
      triggered: name,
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
        const giftName = String(event.giftName || "Gift").slice(0, 60);
        const repeatCount = Math.max(1, Math.round(Number(event.repeatCount) || 1));
        const diamondCount = Math.max(1, Math.round(Number(event.diamondCount) || 1));
        const isStreak = Number(event.giftType) === 1 || event.repeatEnd === false || Boolean(event.groupId);
        const streakKey = `${user}:${event.giftId || giftName}:${event.groupId || "streak"}`;
        const currentTime = this.now();

        let deltaCount = repeatCount;
        if (isStreak) {
          const prev = this.giftStreaks.get(streakKey);
          const isRecent = prev && currentTime - prev.at < 10_000;
          if (event.repeatEnd === true && isRecent && repeatCount <= prev.lastCount) {
            // Already fired alert + sound for this exact streak total
            this.giftStreaks.delete(streakKey);
            return { alerts, event: null, stats: this.getStats() };
          }
          if (event.repeatEnd === false && isRecent && repeatCount > prev.lastCount) {
            deltaCount = repeatCount - prev.lastCount;
          } else if (event.repeatEnd === true && isRecent && repeatCount > prev.lastCount) {
            deltaCount = repeatCount - prev.lastCount;
          }
          if (event.repeatEnd === true) {
            this.giftStreaks.delete(streakKey);
          } else {
            this.giftStreaks.set(streakKey, { lastCount: repeatCount, at: currentTime });
          }
        }

        const totalCoins = diamondCount * deltaCount;
        this.stats.sessionGifts += deltaCount;
        this.stats.sessionCoins += totalCoins;

        const overridePadId =
          cfg.rules.giftOverrides?.[giftName] ||
          Object.entries(cfg.rules.giftOverrides || {}).find(
            ([name]) => name.toLowerCase() === giftName.toLowerCase()
          )?.[1];

        let tierKey = "giftSmall";
        let badge = `${deltaCount}x ${giftName.toUpperCase()}`;
        if (totalCoins >= 100) {
          tierKey = "giftBig";
          badge = `MEGA GIFT (${totalCoins} COINS)`;
        } else if (totalCoins >= 10) {
          tierKey = "giftMedium";
          badge = `${deltaCount}x ${giftName.toUpperCase()} (${totalCoins})`;
        }

        const rule = cfg.rules[tierKey];
        const chosenPadId = overridePadId || rule?.padId || "vine-boom";
        const pad =
          this.findPad(chosenPadId) ||
          this.findPad("vine-boom") || {
            id: "vine-boom",
            name: "Vine Boom",
            emoji: "BOOM",
            soundId: "vine_boom",
            audioUrl: null,
            mediaType: "builtin",
            mediaId: "vine_boom",
            mediaUrl: null,
            color: "#0645f5",
            durationMs: 2800,
          };

        const alert = this.buildAlertFromPad(pad, {
          type: "gift",
          user,
          badge,
          caption: renderTemplate(rule?.template || "@{user} sent {count}x {gift}!", {
            user,
            gift: giftName,
            count: deltaCount,
            coins: totalCoins,
          }),
        });
        // Guarantee a gift can NEVER be silent even if mapped to a silent pad
        if ((!alert.soundId || alert.soundId === "none") && !alert.audioUrl) {
          alert.soundId = "vine_boom";
        }
        alerts.push(alert);

        logged = this.recordEvent({
          kind: "gift",
          user,
          summary: `@${user} sent ${deltaCount}x ${giftName} (${totalCoins} coins)`,
          triggered: pad.name,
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
              const radarPad = {
                id: "radar-ping",
                name: "Radar Ping",
                emoji: "SCAN",
                soundId: "radar_ping",
                audioUrl: null,
                mediaType: "builtin",
                mediaId: "radar_ping",
                mediaUrl: null,
                color: "#0645f5",
                durationMs: 5600,
              };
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
        } else if (
          cfg.autoReactEnabled &&
          (cmd === "!sound" || cmd === "!sfx") &&
          query &&
          this.myinstantsSearch
        ) {
          if (!this.isOnCooldown(`sound:${user}`)) {
            try {
              const hit = await this.myinstantsSearch(query);
              if (hit && hit.audioUrl) {
                const pad = {
                  id: `instant-${hit.slug || "sfx"}`,
                  name: hit.name,
                  emoji: "SFX",
                  soundId: "vine_boom",
                  audioUrl: hit.audioUrl,
                  mediaType: "builtin",
                  mediaId: "myinstants_btn",
                  mediaUrl: null,
                  color: hit.color || "#0645f5",
                  durationMs: 3200,
                };
                alerts.push(
                  this.buildAlertFromPad(pad, {
                    type: "chat_command",
                    user,
                    badge: "MYINSTANTS",
                    caption: `@${user}: ${hit.name}`,
                  })
                );
                triggered = hit.name;
              }
            } catch {
              // Non-fatal if MyInstants lookup fails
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
