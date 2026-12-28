import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ConfigStore } from "../src/config.js";
import { DecisionEngine } from "../src/decision-engine.js";

const SAMPLE_RANDOM_POOL = [
  {
    slug: "vine-boom-sound-70972",
    name: "VINE BOOM SOUND",
    audioUrl: "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Fvine-boom.mp3",
    color: "#ff0000",
  },
  {
    slug: "bruh",
    name: "BRUH",
    audioUrl: "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Fmovie_1.mp3",
    color: "#00ff00",
  },
  {
    slug: "mlg-airhorn",
    name: "MLG Airhorn",
    audioUrl: "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Fairhorn.mp3",
    color: "#0000ff",
  },
];

function createTestEngine(overrides = {}) {
  let currentTime = 1_000_000;
  let pickIdx = 0;
  const store = new ConfigStore(null);
  const engine = new DecisionEngine(store, {
    now: () => currentTime,
    randomSoundPicker:
      overrides.randomSoundPicker !== undefined
        ? overrides.randomSoundPicker
        : (lastKey) => {
            const candidates = SAMPLE_RANDOM_POOL.filter((s) => s.audioUrl !== lastKey);
            const chosen = candidates[pickIdx % candidates.length];
            pickIdx += 1;
            return chosen;
          },
    fhiloLookup:
      overrides.fhiloLookup ||
      (async (query, kind) => ({
        title: "Open Agentic Web Challenge",
        kind,
        kindLabel: "Hackathon / Event",
        region: query ? query.toUpperCase() : "GLOBAL",
        url: "https://www.fhilo.io/discover/hackathons",
      })),
  });
  return {
    store,
    engine,
    advance: (ms) => {
      currentTime += ms;
    },
  };
}

test("every follow fires a random sound immediately and respects optional cooldown", async () => {
  const { engine, store, advance } = createTestEngine();

  const first = await engine.handleEvent({ type: "follow", user: "alex" });
  assert.equal(first.alerts.length, 1);
  assert.equal(first.alerts[0].type, "follow");
  assert.match(first.alerts[0].caption, /@alex/);
  assert.ok(first.alerts[0].audioUrl);
  assert.equal(first.stats.sessionFollows, 1);

  // Default cooldownMs is 0 -> next follow fires a different random sound immediately
  const second = await engine.handleEvent({ type: "follow", user: "maya" });
  assert.equal(second.alerts.length, 1);
  assert.notEqual(second.alerts[0].audioUrl, first.alerts[0].audioUrl);

  // When user explicitly enables a cooldown, duplicates within window are suppressed
  store.update({ cooldownMs: 2500 });
  const third = await engine.handleEvent({ type: "follow", user: "alex" });
  assert.equal(third.alerts.length, 1);
  const dup = await engine.handleEvent({ type: "follow", user: "alex" });
  assert.equal(dup.alerts.length, 0);

  advance(3000);
  const later = await engine.handleEvent({ type: "follow", user: "alex" });
  assert.equal(later.alerts.length, 1);
});

test("every like event fires a random sound immediately without milestone gating", async () => {
  const { engine } = createTestEngine();

  const r1 = await engine.handleEvent({ type: "like", user: "u1", likeCount: 1 });
  assert.equal(r1.alerts.length, 1);
  assert.equal(r1.alerts[0].type, "like");
  assert.equal(r1.alerts[0].badge, "+1 LIKES");
  assert.ok(r1.alerts[0].audioUrl);
  assert.equal(r1.stats.totalLikes, 1);

  const r2 = await engine.handleEvent({ type: "like", user: "u2", likeCount: 15 });
  assert.equal(r2.alerts.length, 1);
  assert.equal(r2.alerts[0].type, "like");
  assert.equal(r2.alerts[0].badge, "+15 LIKES");
  assert.notEqual(r2.alerts[0].audioUrl, r1.alerts[0].audioUrl);
  assert.equal(r2.stats.totalLikes, 16);
});

test("every gift fires a random sound immediately with zero cooldown and guaranteed audio", async () => {
  const { engine, store } = createTestEngine();

  // Streakable Rose fires IMMEDIATELY on repeatEnd: false with a random sound
  const firstStreak = await engine.handleEvent({
    type: "gift",
    user: "sam",
    giftName: "Rose",
    giftId: 5655,
    groupId: "g1",
    giftType: 1,
    repeatCount: 1,
    repeatEnd: false,
    diamondCount: 1,
  });
  assert.equal(firstStreak.alerts.length, 1);
  assert.equal(firstStreak.alerts[0].type, "gift");
  assert.ok(firstStreak.alerts[0].audioUrl);
  assert.equal(firstStreak.stats.sessionGifts, 1);
  assert.equal(firstStreak.stats.sessionCoins, 1);

  // Follow-up repeatEnd: true with same count does NOT double-fire
  const dupEnd = await engine.handleEvent({
    type: "gift",
    user: "sam",
    giftName: "Rose",
    giftId: 5655,
    groupId: "g1",
    giftType: 1,
    repeatCount: 1,
    repeatEnd: true,
    diamondCount: 1,
  });
  assert.equal(dupEnd.alerts.length, 0);
  assert.equal(dupEnd.stats.sessionGifts, 1);

  // Rapid back-to-back Roses from the same user (0ms apart) BOTH fire different random sounds
  const roseA = await engine.handleEvent({
    type: "gift",
    user: "sam",
    giftName: "Rose",
    repeatCount: 1,
    repeatEnd: true,
    diamondCount: 1,
  });
  const roseB = await engine.handleEvent({
    type: "gift",
    user: "sam",
    giftName: "Rose",
    repeatCount: 1,
    repeatEnd: true,
    diamondCount: 1,
  });
  assert.equal(roseA.alerts.length, 1);
  assert.equal(roseB.alerts.length, 1);
  assert.notEqual(roseA.alerts[0].audioUrl, roseB.alerts[0].audioUrl);
  assert.equal(roseB.stats.sessionGifts, 3);

  // Big gift fires immediately
  const big = await engine.handleEvent({
    type: "gift",
    user: "vip",
    giftName: "Galaxy",
    repeatCount: 1,
    repeatEnd: true,
    diamondCount: 1000,
  });
  assert.equal(big.alerts.length, 1);
  assert.equal(big.stats.sessionCoins, 1003);

  // Override Rose to a specific pad still works
  store.update({ rules: { giftOverrides: { Rose: "bruh-drop" } } });
  const overridden = await engine.handleEvent({
    type: "gift",
    user: "maya",
    giftName: "Rose",
    repeatCount: 1,
    repeatEnd: true,
    diamondCount: 1,
  });
  assert.equal(overridden.alerts[0].padId, "bruh-drop");

  // Even when autoReactEnabled is false and mapped to a silent pad, gifts STILL fire with audio
  const silentPad = store.addPad({
    name: "Silent Test",
    soundId: "none",
    caption: "Shh",
  });
  store.update({
    autoReactEnabled: false,
    rules: {
      giftSmall: { enabled: false, padId: silentPad.id },
      giftOverrides: { Rose: silentPad.id },
    },
  });
  const forced = await engine.handleEvent({
    type: "gift",
    user: "ninja",
    giftName: "Rose",
    repeatCount: 1,
    repeatEnd: true,
    diamondCount: 1,
  });
  assert.equal(forced.alerts.length, 1);
  assert.notEqual(forced.alerts[0].soundId, "none");
  assert.equal(forced.alerts[0].soundId, "vine_boom");
});

test("chat commands, animal sounds, and fhilo radar commands emit alerts", async () => {
  const { engine } = createTestEngine();

  const dog = await engine.handleEvent({ type: "chat", user: "u1", comment: "!dog" });
  assert.equal(dog.alerts.length, 1);
  assert.equal(dog.alerts[0].padId, "dog-bark");

  const moo = await engine.handleEvent({ type: "chat", user: "u2", comment: "!moo" });
  assert.equal(moo.alerts.length, 1);
  assert.equal(moo.alerts[0].padId, "cow-moo");

  const boom = await engine.handleEvent({
    type: "chat",
    user: "tester",
    comment: "!boom",
  });
  assert.equal(boom.alerts.length, 1);
  assert.equal(boom.alerts[0].type, "chat_command");
  assert.equal(boom.alerts[0].padId, "vine-boom");

  const radar = await engine.handleEvent({
    type: "chat",
    user: "builder",
    comment: "!hackathon uk",
  });
  assert.equal(radar.alerts.length, 1);
  assert.equal(radar.alerts[0].type, "radar");
  assert.equal(radar.alerts[0].soundId, "radar_ping");
  assert.equal(radar.alerts[0].radar.title, "Open Agentic Web Challenge");
  assert.equal(radar.alerts[0].radar.region, "UK");
});

test("manual trigger fires even when auto-react is disabled and legacy configs auto-migrate", async () => {
  const { engine, store } = createTestEngine();
  store.update({ autoReactEnabled: false });

  const autoFollow = await engine.handleEvent({ type: "follow", user: "quiet" });
  assert.equal(autoFollow.alerts.length, 0);

  const manual = engine.triggerPad("airhorn");
  assert.ok(manual);
  assert.equal(manual.alert.padId, "airhorn");
  assert.equal(manual.alert.type, "manual");

  // Verify legacy v1 board-config.json with Live AI Audit Unlock auto-migrates cleanly
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tlb-migrate-"));
  const cfgPath = path.join(dir, "board-config.json");
  try {
    fs.writeFileSync(
      cfgPath,
      JSON.stringify({
        tiktokUsername: "mychannel",
        volume: 0.7,
        cooldownMs: 2500,
        goal: { enabled: true, label: "Live AI Audit Unlock", target: 500 },
        rules: {
          follow: { enabled: true, padId: "level-up" },
          giftSmall: { enabled: true, padId: "vine-boom" },
        },
      })
    );
    const migratedStore = new ConfigStore(cfgPath);
    const cfg = migratedStore.get();
    assert.equal(cfg.configVersion, 2);
    assert.equal(cfg.tiktokUsername, "mychannel");
    assert.equal(cfg.volume, 0.7);
    assert.equal(cfg.cooldownMs, 0);
    assert.equal(cfg.goal, undefined);
    assert.equal(cfg.rules.follow.padId, "random");
    assert.equal(cfg.rules.like.padId, "random");
    assert.equal(cfg.rules.giftSmall.padId, "random");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
