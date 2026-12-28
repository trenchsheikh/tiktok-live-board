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

test("gift ignores incomplete streak updates and maps tiers and overrides", async () => {
  const { engine, store } = createTestEngine();

  const streak = await engine.handleEvent({
    type: "gift",
    user: "sam",
    giftName: "Rose",
    giftType: 1,
    repeatCount: 2,
    repeatEnd: false,
    diamondCount: 1,
  });
  assert.equal(streak.alerts.length, 0);
  assert.equal(streak.stats.sessionGifts, 0);

  const small = await engine.handleEvent({
    type: "gift",
    user: "sam",
    giftName: "Rose",
    giftType: 1,
    repeatCount: 2,
    repeatEnd: true,
    diamondCount: 1,
  });
  assert.equal(small.alerts.length, 1);
  assert.equal(small.alerts[0].padId, "vine-boom");
  assert.equal(small.stats.sessionCoins, 2);

  const big = await engine.handleEvent({
    type: "gift",
    user: "vip",
    giftName: "Galaxy",
    repeatCount: 1,
    repeatEnd: true,
    diamondCount: 1000,
  });
  assert.equal(big.alerts.length, 1);
  assert.equal(big.alerts[0].padId, "dramatic-sting");
  assert.equal(big.stats.sessionCoins, 1002);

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
});

test("chat commands and fhilo radar commands emit alerts", async () => {
  const { engine } = createTestEngine();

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
  assert.equal(radar.alerts[0].radar.title, "Open Agentic Web Challenge");
  assert.equal(radar.alerts[0].radar.region, "UK");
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
