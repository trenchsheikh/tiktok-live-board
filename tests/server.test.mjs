import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { WebSocket } from "ws";
import { createApp } from "../src/server.js";

function tempPaths() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tiktok-live-board-"));
  return {
    dir,
    configPath: path.join(dir, "board-config.json"),
    uploadDir: path.join(dir, "uploads"),
  };
}

async function startTestServer(extra = {}) {
  const paths = tempPaths();
  const ctx = createApp({
    configPath: paths.configPath,
    uploadDir: paths.uploadDir,
    warmRandomPool: false,
    fhiloLookup: async (_q, kind) => ({
      title: "Cloud9 x JetBrains Hackathon",
      kind,
      kindLabel: "Hackathon / Event",
      region: "GLOBAL",
      url: "https://www.fhilo.io/discover/hackathons",
    }),
    ...extra,
  });

  await new Promise((resolve) => ctx.server.listen(0, "127.0.0.1", resolve));
  const { port } = ctx.server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  return { ...ctx, baseUrl, port, paths };
}

test("serves deck/overlay HTML without Live Unlock, REST state, custom pads, config, and upload validation", async () => {
  const srv = await startTestServer();
  try {
    const deckRes = await fetch(`${srv.baseUrl}/deck`);
    assert.equal(deckRes.status, 200);
    const deckHtml = await deckRes.text();
    assert.match(deckHtml, /Live Board/);
    assert.doesNotMatch(deckHtml, /Live AI Audit Unlock/i);
    assert.doesNotMatch(deckHtml, /goal-form/);

    const overlayRes = await fetch(`${srv.baseUrl}/overlay`);
    assert.equal(overlayRes.status, 200);
    const overlayHtml = await overlayRes.text();
    assert.match(overlayHtml, /alert-stage/);
    assert.doesNotMatch(overlayHtml, /Live AI Audit Unlock/i);
    assert.doesNotMatch(overlayHtml, /goal-bar/);

    const stateRes = await fetch(`${srv.baseUrl}/api/state`);
    const state = await stateRes.json();
    assert.equal(state.config.pads.length, 16);
    assert.equal(state.config.goal, undefined);
    assert.equal(state.connection.state, "disconnected");

    // Add custom pad
    const addRes = await fetch(`${srv.baseUrl}/api/pads`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test Meme",
        emoji: "LOL",
        soundId: "bruh_drop",
        caption: "LOL!",
      }),
    });
    assert.equal(addRes.status, 201);
    const added = await addRes.json();
    assert.equal(added.pad.name, "Test Meme");

    // Simulate a single like -> triggers a random sound alert immediately
    const likeSimRes = await fetch(`${srv.baseUrl}/api/simulate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scenario: "likes", likeCount: 1 }),
    });
    const likeSim = await likeSimRes.json();
    assert.equal(likeSim.alerts.length, 1);
    assert.equal(likeSim.alerts[0].type, "like");
    assert.ok(likeSim.alerts[0].audioUrl);

    const cfgRes = await fetch(`${srv.baseUrl}/api/config`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ volume: 0.5, cooldownMs: 1000 }),
    });
    const cfgData = await cfgRes.json();
    assert.equal(cfgData.config.volume, 0.5);
    assert.equal(cfgData.config.cooldownMs, 1000);

    // Reject unsupported upload extension
    const badForm = new FormData();
    badForm.append("file", new Blob(["evil"], { type: "text/plain" }), "bad.exe");
    const badUpload = await fetch(`${srv.baseUrl}/api/upload`, {
      method: "POST",
      body: badForm,
    });
    assert.equal(badUpload.status, 400);

    // Accept valid PNG upload
    const goodForm = new FormData();
    goodForm.append("file", new Blob(["PNGDATA"], { type: "image/png" }), "meme.png");
    const goodUpload = await fetch(`${srv.baseUrl}/api/upload`, {
      method: "POST",
      body: goodForm,
    });
    assert.equal(goodUpload.status, 201);
    const uploaded = await goodUpload.json();
    assert.equal(uploaded.kind, "image");
    assert.match(uploaded.url, /^\/media\/uploads\/meme-/);

    // Delete custom pad
    const delRes = await fetch(`${srv.baseUrl}/api/pads/${added.pad.id}`, {
      method: "DELETE",
    });
    assert.equal(delRes.status, 200);
  } finally {
    await srv.close();
    fs.rmSync(srv.paths.dir, { recursive: true, force: true });
  }
});

test("broadcasts alerts, radar lookups, stats, and queue controls over WebSocket", async () => {
  const srv = await startTestServer();
  const ws = new WebSocket(`ws://127.0.0.1:${srv.port}/ws`);
  const received = [];

  try {
    await new Promise((resolve, reject) => {
      ws.on("message", (buf) => {
        received.push(JSON.parse(buf.toString()));
        if (received.length === 1) resolve();
      });
      ws.on("error", reject);
    });
    assert.equal(received[0].type, "state");

    const simRes = await fetch(`${srv.baseUrl}/api/simulate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scenario: "hackathon" }),
    });
    assert.equal(simRes.status, 200);

    const trigRes = await fetch(`${srv.baseUrl}/api/trigger`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ padId: "vine-boom" }),
    });
    assert.equal(trigRes.status, 200);

    await fetch(`${srv.baseUrl}/api/queue/skip`, { method: "POST" });
    await new Promise((resolve) => setTimeout(resolve, 120));

    const alertTypes = received.filter((m) => m.type === "alert").map((m) => m.alert.type);
    assert.ok(alertTypes.includes("radar"));
    assert.ok(alertTypes.includes("manual"));
    assert.ok(received.some((m) => m.type === "queue_control" && m.action === "skip"));
  } finally {
    ws.close();
    await srv.close();
    fs.rmSync(srv.paths.dir, { recursive: true, force: true });
  }
});
