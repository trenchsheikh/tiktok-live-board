import test from "node:test";
import assert from "node:assert/strict";
import { ConfigStore } from "../src/config.js";
import { DecisionEngine } from "../src/decision-engine.js";

function createTestEngine(overrides = {}) {
  let currentTime = 1_000_000;
  const store = new ConfigStore(null);
  const engine = new DecisionEngine(store, {
    now: () => currentTime,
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

test("follow triggers welcome alert and respects cooldown", async () => {
  const { engine, advance } = createTestEngine();

  const first = await engine.handleEvent({ type: "follow", user: "alex" });
  assert.equal(first.alerts.length, 1);
  assert.equal(first.alerts[0].type, "follow");
  assert.match(first.alerts[0].caption, /@alex/);
  assert.equal(first.stats.sessionFollows, 1);

  // Within cooldown window -> suppressed
  const dup = await engine.handleEvent({ type: "follow", user: "alex" });
  assert.equal(dup.alerts.length, 0);
  assert.equal(dup.stats.sessionFollows, 2);

  // After cooldown -> fires again
  advance(3000);
  const later = await engine.handleEvent({ type: "follow", user: "alex" });
  assert.equal(later.alerts.length, 1);
});

test("like milestones and goal rollover trigger properly", async () => {
  const { engine, store, advance } = createTestEngine();
  store.update({ likeMilestoneStep: 50, goal: { enabled: true, target: 100, step: 100 } });
  engine.syncGoalTarget();

  const r1 = await engine.handleEvent({ type: "like", user: "u1", likeCount: 30 });
  assert.equal(r1.alerts.length, 0);
  assert.equal(r1.stats.totalLikes, 30);

  const r2 = await engine.handleEvent({ type: "like", user: "u1", likeCount: 25 });
  assert.equal(r2.alerts.length, 1);
  assert.equal(r2.alerts[0].type, "like");
  assert.match(r2.alerts[0].badge, /50 LIKES/);

  advance(4000);
  const r3 = await engine.handleEvent({ type: "like", user: "u2", likeCount: 50 });
  assert.equal(r3.alerts.length, 1);
  assert.equal(r3.alerts[0].type, "goal");
  assert.equal(r3.stats.goalProgress, 5);
  assert.equal(r3.stats.goalTarget, 200);
});

test("every gift fires immediately with zero cooldown and guaranteed sound", async () => {
  const { engine, store } = createTestEngine();

  // Streakable Rose fires IMMEDIATELY on repeatEnd: false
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
  assert.equal(firstStreak.alerts[0].padId, "vine-boom");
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

  // Rapid back-to-back Roses from the same user (0ms apart) BOTH fire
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
  assert.equal(roseB.stats.sessionGifts, 3);

  const big = await engine.handleEvent({
    type: "gift",
    user: "vip",
    giftName: "Galaxy",
    repeatCount: 1,
    repeatEnd: true,
    diamondCount: 1000,
  });
  assert.equal(big.alerts.length, 1);
  assert.equal(big.alerts[0].padId, "goat-scream");
  assert.equal(big.stats.sessionCoins, 1003);

  // Override Rose to bruh-drop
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

  // Even when autoReactEnabled is false and pad sound is "none", gifts STILL fire with real audio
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
  const { engine, store, advance } = createTestEngine();

  const dog = await engine.handleEvent({ type: "chat", user: "u1", comment: "!dog" });
  assert.equal(dog.alerts.length, 1);
  assert.equal(dog.alerts[0].padId, "dog-bark");

  const moo = await engine.handleEvent({ type: "chat", user: "u2", comment: "!moo" });
  assert.equal(moo.alerts.length, 1);
  assert.equal(moo.alerts[0].padId, "cow-moo");

  const frog = await engine.handleEvent({ type: "chat", user: "u3", comment: "!frog" });
  assert.equal(frog.alerts.length, 1);
  assert.equal(frog.alerts[0].padId, "frog-ribbit");

  advance(3000);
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

  // Force goal target update works mid-session (both raising and lowering)
  await engine.handleEvent({ type: "like", user: "fan", likeCount: 25 });
  store.update({ goal: { target: 250, step: 250 } });
  engine.syncGoalTarget(true);
  assert.equal(engine.getStats().goalTarget, 250);
  store.update({ goal: { target: 1000, step: 1000 } });
  engine.syncGoalTarget(true);
  assert.equal(engine.getStats().goalTarget, 1000);
});

test("manual trigger fires even when auto-react is disabled", async () => {
  const { engine, store } = createTestEngine();
  store.update({ autoReactEnabled: false });

  const autoFollow = await engine.handleEvent({ type: "follow", user: "quiet" });
  assert.equal(autoFollow.alerts.length, 0);

  const manual = engine.triggerPad("airhorn");
  assert.ok(manual);
  assert.equal(manual.alert.padId, "airhorn");
  assert.equal(manual.alert.type, "manual");
});
