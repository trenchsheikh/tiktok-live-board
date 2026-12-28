import fs from "node:fs";
import path from "node:path";

export const DEFAULT_PADS = [
  {
    id: "dog-bark",
    name: "Dog Bark",
    emoji: "WOOF",
    triggerHint: "!dog",
    soundId: "dog_bark",
    audioUrl: "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Fdeepbark.mp3",
    mediaType: "builtin",
    mediaId: "dog_bark",
    mediaUrl: null,
    caption: "WOOF WOOF!",
    durationMs: 2600,
    color: "#0645f5",
    builtin: true,
  },
  {
    id: "cow-moo",
    name: "Cow Moo",
    emoji: "MOO",
    triggerHint: "!moo",
    soundId: "cow_moo",
    audioUrl: "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Fcow-moo.mp3",
    mediaType: "builtin",
    mediaId: "cow_moo",
    mediaUrl: null,
    caption: "MOOOOOO!",
    durationMs: 3000,
    color: "#0039d6",
    builtin: true,
  },
  {
    id: "cat-meow",
    name: "Cat Meow",
    emoji: "MEOW",
    triggerHint: "!cat",
    soundId: "cat_meow",
    audioUrl: "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Fmeow-1.mp3",
    mediaType: "builtin",
    mediaId: "cat_meow",
    mediaUrl: null,
    caption: "MEEE-OW!",
    durationMs: 2600,
    color: "#1d4ed8",
    builtin: true,
  },
  {
    id: "frog-ribbit",
    name: "Frog Ribbit",
    emoji: "RIBBIT",
    triggerHint: "!frog",
    soundId: "frog_ribbit",
    audioUrl: "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Ffrog-croak.mp3",
    mediaType: "builtin",
    mediaId: "frog_ribbit",
    mediaUrl: null,
    caption: "RIBBIT RIBBIT!",
    durationMs: 2600,
    color: "#2563eb",
    builtin: true,
  },
  {
    id: "duck-quack",
    name: "Duck Quack",
    emoji: "QUACK",
    triggerHint: "!quack",
    soundId: "duck_quack",
    audioUrl: "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Fmac-quack.mp3",
    mediaType: "builtin",
    mediaId: "duck_quack",
    mediaUrl: null,
    caption: "QUACK QUACK!",
    durationMs: 2400,
    color: "#0a43ed",
    builtin: true,
  },
  {
    id: "rooster-crow",
    name: "Rooster Crow",
    emoji: "CROW",
    triggerHint: "Manual",
    soundId: "rooster_crow",
    audioUrl: "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Frooster-morning-call-2.mp3",
    mediaType: "builtin",
    mediaId: "rooster_crow",
    mediaUrl: null,
    caption: "WAKE UP CHAT!",
    durationMs: 3200,
    color: "#1e40af",
    builtin: true,
  },
  {
    id: "goat-scream",
    name: "Goat Scream",
    emoji: "GOAT",
    triggerHint: "Big Gift / !goat",
    soundId: "goat_scream",
    audioUrl: "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Fscreaming-goat.mp3",
    mediaType: "builtin",
    mediaId: "goat_scream",
    mediaUrl: null,
    caption: "AAAAHHHH!",
    durationMs: 3200,
    color: "#0645f5",
    builtin: true,
  },
  {
    id: "fart-poot",
    name: "Fart Poot",
    emoji: "PFFFT",
    triggerHint: "!fart",
    soundId: "fart_poot",
    audioUrl: "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Fdry-fart.mp3",
    mediaType: "builtin",
    mediaId: "fart_poot",
    mediaUrl: null,
    caption: "Who did that?!",
    durationMs: 2600,
    color: "#1e3a8a",
    builtin: true,
  },
  {
    id: "sad-trombone",
    name: "Sad Trombone",
    emoji: "WAH",
    triggerHint: "Manual",
    soundId: "sad_trombone",
    audioUrl: "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Fsadtrombone.swf.mp3",
    mediaType: "builtin",
    mediaId: "sad_trombone",
    mediaUrl: null,
    caption: "Wah wah wah waaaah...",
    durationMs: 3600,
    color: "#172554",
    builtin: true,
  },
  {
    id: "boing",
    name: "Cartoon Boing",
    emoji: "BOING",
    triggerHint: "Manual",
    soundId: "boing",
    audioUrl: "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Fcartoon-boing_7vRWDlc.mp3",
    mediaType: "builtin",
    mediaId: "boing",
    mediaUrl: null,
    caption: "BOING!",
    durationMs: 2400,
    color: "#2563eb",
    builtin: true,
  },
  {
    id: "vine-boom",
    name: "Vine Boom",
    emoji: "BOOM",
    triggerHint: "Small Gift / !boom",
    soundId: "vine_boom",
    audioUrl: "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Fvine-boom.mp3",
    mediaType: "builtin",
    mediaId: "vine_boom",
    mediaUrl: null,
    caption: "BOOM!",
    durationMs: 2800,
    color: "#0645f5",
    builtin: true,
  },
  {
    id: "airhorn",
    name: "MLG Airhorn",
    emoji: "HORN",
    triggerHint: "Med Gift / !horn",
    soundId: "airhorn",
    audioUrl: "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Fairhorn.mp3",
    mediaType: "builtin",
    mediaId: "airhorn",
    mediaUrl: null,
    caption: "AIRHORN ALERT!",
    durationMs: 3200,
    color: "#0039d6",
    builtin: true,
  },
  {
    id: "bruh-drop",
    name: "Bruh Drop",
    emoji: "BRUH",
    triggerHint: "!bruh",
    soundId: "bruh_drop",
    audioUrl: "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Fmovie_1.mp3",
    mediaType: "builtin",
    mediaId: "bruh_drop",
    mediaUrl: null,
    caption: "Bruh moment.",
    durationMs: 2600,
    color: "#1e3a8a",
    builtin: true,
  },
  {
    id: "level-up",
    name: "Level Up",
    emoji: "NEW",
    triggerHint: "New Follow",
    soundId: "level_up",
    audioUrl: "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Flevelup.mp3",
    mediaType: "builtin",
    mediaId: "level_up",
    mediaUrl: null,
    caption: "Welcome to the stream!",
    durationMs: 3000,
    color: "#0a43ed",
    builtin: true,
  },
  {
    id: "coin-combo",
    name: "Coin Combo",
    emoji: "LIKE",
    triggerHint: "Like Milestone",
    soundId: "coin_combo",
    audioUrl: "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Fmario_coin_sound.mp3",
    mediaType: "builtin",
    mediaId: "coin_combo",
    mediaUrl: null,
    caption: "Like combo! Keep tapping!",
    durationMs: 2600,
    color: "#1749e6",
    builtin: true,
  },
  {
    id: "crowd-cheer",
    name: "Crowd Cheer",
    emoji: "GOAL",
    triggerHint: "Goal Reached",
    soundId: "crowd_cheer",
    audioUrl: "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Fcrowd-cheering-applause.mp3",
    mediaType: "builtin",
    mediaId: "crowd_cheer",
    mediaUrl: null,
    caption: "GOAL SMASHED!",
    durationMs: 4000,
    color: "#0645f5",
    builtin: true,
  },
];

export const VALID_SOUND_IDS = new Set([
  "dog_bark",
  "cow_moo",
  "cat_meow",
  "frog_ribbit",
  "duck_quack",
  "rooster_crow",
  "goat_scream",
  "fart_poot",
  "sad_trombone",
  "boing",
  "vine_boom",
  "airhorn",
  "bruh_drop",
  "level_up",
  "coin_combo",
  "crowd_cheer",
  "radar_ping",
  "dramatic_sting",
  "myinstants_btn",
  "none",
]);

export function createDefaultConfig() {
  return {
    tiktokUsername: "",
    volume: 0.85,
    cooldownMs: 2500,
    autoReactEnabled: true,
    fhiloRadarEnabled: true,
    likeMilestoneStep: 50,
    goal: {
      enabled: true,
      label: "Like Goal",
      target: 500,
      step: 500,
    },
    pads: structuredClone(DEFAULT_PADS),
    rules: {
      follow: {
        enabled: true,
        padId: "level-up",
        template: "Welcome to the stream, @{user}!",
      },
      likeMilestone: {
        enabled: true,
        padId: "coin-combo",
        template: "{likes} Likes! Keep tapping!",
      },
      goalReached: {
        enabled: true,
        padId: "crowd-cheer",
        template: "GOAL SMASHED! {target} Likes unlocked!",
      },
      giftSmall: {
        enabled: true,
        padId: "vine-boom",
        template: "@{user} sent {count}x {gift}!",
      },
      giftMedium: {
        enabled: true,
        padId: "airhorn",
        template: "HUGE {count}x {gift} from @{user}!",
      },
      giftBig: {
        enabled: true,
        padId: "goat-scream",
        template: "LEGENDARY {count}x {gift} from @{user}!",
      },
      giftOverrides: {},
      chatCommands: {
        "!dog": "dog-bark",
        "!moo": "cow-moo",
        "!cat": "cat-meow",
        "!frog": "frog-ribbit",
        "!quack": "duck-quack",
        "!goat": "goat-scream",
        "!fart": "fart-poot",
        "!boom": "vine-boom",
        "!horn": "airhorn",
        "!bruh": "bruh-drop",
      },
    },
  };
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function clamp(num, min, max, fallback) {
  const n = Number(num);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function sanitizeUsername(input) {
  return String(input || "")
    .trim()
    .replace(/^@+/, "")
    .replace(/[^a-zA-Z0-9._-]/g, "")
    .slice(0, 64);
}

export function sanitizeMediaUrl(url) {
  if (!url) return null;
  const s = String(url).trim();
  if (s.startsWith("/media/uploads/") && !s.includes("..")) return s;
  if (s.startsWith("/api/myinstants/audio?") && !s.includes("..")) return s;
  if (/^https?:\/\//i.test(s)) return s;
  return null;
}

export function sanitizePad(input, fallbackId = null) {
  const rawId = String(input?.id || fallbackId || `pad-${Date.now()}`)
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "")
    .slice(0, 48);
  const id = rawId || `pad-${Date.now()}`;
  const validMediaTypes = new Set(["builtin", "image", "video"]);
  const soundId = VALID_SOUND_IDS.has(input?.soundId) ? input.soundId : "vine_boom";
  const audioUrl = sanitizeMediaUrl(input?.audioUrl);
  const mediaUrl = sanitizeMediaUrl(input?.mediaUrl);
  let mediaType = validMediaTypes.has(input?.mediaType) ? input.mediaType : "builtin";
  if ((mediaType === "image" || mediaType === "video") && !mediaUrl) {
    mediaType = "builtin";
  }
  const color = /^#[0-9a-fA-F]{6}$/.test(String(input?.color || ""))
    ? String(input.color)
    : "#0645f5";
  const myinstantsSlug = input?.myinstantsSlug
    ? String(input.myinstantsSlug).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80)
    : null;

  return {
    id,
    name: String(input?.name || "Custom Meme").trim().slice(0, 40) || "Custom Meme",
    emoji: String(input?.emoji || "MEME").trim().slice(0, 8) || "MEME",
    triggerHint: String(input?.triggerHint || "Manual").trim().slice(0, 40),
    soundId,
    audioUrl,
    mediaType,
    mediaId: VALID_SOUND_IDS.has(input?.mediaId)
      ? input.mediaId
      : soundId === "none"
        ? "vine_boom"
        : soundId,
    mediaUrl,
    caption: String(input?.caption || "").trim().slice(0, 120),
    durationMs: Math.round(clamp(input?.durationMs, 1000, 15000, 3000)),
    color,
    builtin: Boolean(input?.builtin),
    ...(myinstantsSlug ? { myinstantsSlug } : {}),
  };
}

export function mergeConfig(base, patch) {
  const next = structuredClone(base);
  if (!isObject(patch)) return next;

  if (patch.tiktokUsername !== undefined) {
    next.tiktokUsername = sanitizeUsername(patch.tiktokUsername);
  }
  if (patch.volume !== undefined) {
    next.volume = clamp(patch.volume, 0, 1, next.volume);
  }
  if (patch.cooldownMs !== undefined) {
    next.cooldownMs = Math.round(clamp(patch.cooldownMs, 0, 60000, next.cooldownMs));
  }
  if (patch.autoReactEnabled !== undefined) {
    next.autoReactEnabled = Boolean(patch.autoReactEnabled);
  }
  if (patch.fhiloRadarEnabled !== undefined) {
    next.fhiloRadarEnabled = Boolean(patch.fhiloRadarEnabled);
  }
  if (patch.likeMilestoneStep !== undefined) {
    next.likeMilestoneStep = Math.round(clamp(patch.likeMilestoneStep, 5, 10000, next.likeMilestoneStep));
  }

  if (isObject(patch.goal)) {
    next.goal = {
      enabled: patch.goal.enabled !== undefined ? Boolean(patch.goal.enabled) : next.goal.enabled,
      label:
        patch.goal.label !== undefined
          ? String(patch.goal.label).trim().slice(0, 60) || "Like Goal"
          : next.goal.label,
      target:
        patch.goal.target !== undefined
          ? Math.round(clamp(patch.goal.target, 10, 10000000, next.goal.target))
          : next.goal.target,
      step:
        patch.goal.step !== undefined
          ? Math.round(clamp(patch.goal.step, 10, 10000000, next.goal.step))
          : next.goal.step,
    };
  }

  if (Array.isArray(patch.pads)) {
    const cleaned = patch.pads.map((p) => sanitizePad(p)).filter(Boolean);
    if (cleaned.length > 0) next.pads = cleaned;
  }

  if (isObject(patch.rules)) {
    const padIds = new Set(next.pads.map((p) => p.id));
    for (const key of [
      "follow",
      "likeMilestone",
      "goalReached",
      "giftSmall",
      "giftMedium",
      "giftBig",
    ]) {
      if (isObject(patch.rules[key])) {
        const cur = next.rules[key];
        const inc = patch.rules[key];
        next.rules[key] = {
          enabled: inc.enabled !== undefined ? Boolean(inc.enabled) : cur.enabled,
          padId:
            inc.padId !== undefined && padIds.has(String(inc.padId))
              ? String(inc.padId)
              : cur.padId,
          template:
            inc.template !== undefined
              ? String(inc.template).trim().slice(0, 120)
              : cur.template,
        };
      }
    }
    if (isObject(patch.rules.giftOverrides)) {
      const overrides = {};
      for (const [giftName, padId] of Object.entries(patch.rules.giftOverrides)) {
        const cleanGift = String(giftName).trim().slice(0, 60);
        if (cleanGift && padIds.has(String(padId))) {
          overrides[cleanGift] = String(padId);
        }
      }
      next.rules.giftOverrides = overrides;
    }
    if (isObject(patch.rules.chatCommands)) {
      const commands = {};
      for (const [cmd, padId] of Object.entries(patch.rules.chatCommands)) {
        const cleanCmd = String(cmd).trim().toLowerCase().slice(0, 30);
        if (cleanCmd.startsWith("!") && padIds.has(String(padId))) {
          commands[cleanCmd] = String(padId);
        }
      }
      next.rules.chatCommands = commands;
    }
  }

  return next;
}

export class ConfigStore {
  constructor(filePath = null) {
    this.filePath = filePath;
    this.config = this.load();
  }

  load() {
    const defaults = createDefaultConfig();
    if (!this.filePath) return defaults;
    try {
      if (!fs.existsSync(this.filePath)) {
        this.save(defaults);
        return defaults;
      }
      const raw = fs.readFileSync(this.filePath, "utf8");
      const parsed = JSON.parse(raw);
      return mergeConfig(defaults, parsed);
    } catch {
      return defaults;
    }
  }

  save(nextConfig = this.config) {
    this.config = nextConfig;
    if (!this.filePath) return this.config;
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, JSON.stringify(this.config, null, 2), "utf8");
    return this.config;
  }

  get() {
    return this.config;
  }

  update(patch) {
    const next = mergeConfig(this.config, patch);
    return this.save(next);
  }

  addPad(padInput) {
    const baseSlug =
      String(padInput?.name || "custom-meme")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 28) || "meme";
    const existing = new Set(this.config.pads.map((p) => p.id));
    let id = padInput?.id && !existing.has(padInput.id) ? padInput.id : baseSlug;
    let i = 2;
    while (existing.has(id)) {
      id = `${baseSlug}-${i++}`;
    }
    const pad = sanitizePad({ ...padInput, id, builtin: false }, id);
    const next = structuredClone(this.config);
    next.pads.push(pad);
    this.save(next);
    return pad;
  }

  removePad(padId) {
    const target = this.config.pads.find((p) => p.id === padId);
    if (!target) return { removed: false, reason: "Pad not found" };
    if (this.config.pads.length <= 1) {
      return { removed: false, reason: "At least one pad must remain" };
    }
    const next = structuredClone(this.config);
    next.pads = next.pads.filter((p) => p.id !== padId);
    const fallbackId = next.pads[0].id;
    for (const key of [
      "follow",
      "likeMilestone",
      "goalReached",
      "giftSmall",
      "giftMedium",
      "giftBig",
    ]) {
      if (next.rules[key]?.padId === padId) {
        next.rules[key].padId = fallbackId;
      }
    }
    for (const [k, v] of Object.entries(next.rules.giftOverrides)) {
      if (v === padId) delete next.rules.giftOverrides[k];
    }
    for (const [k, v] of Object.entries(next.rules.chatCommands)) {
      if (v === padId) delete next.rules.chatCommands[k];
    }
    this.save(next);
    return { removed: true, pad: target };
  }
}
