import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { WebSocket } from "ws";
import {
  buildMyInstantsUrl,
  isValidMyInstantsSoundPath,
  parseMyInstantsHtml,
  MyInstantsClient,
} from "../src/myinstants.js";
import { ConfigStore } from "../src/config.js";
import { DecisionEngine } from "../src/decision-engine.js";
import { createApp } from "../src/server.js";

const SAMPLE_HTML = `
<div id="instants_container">
  <div class="instant">
    <div class="circle small-button-background" style="background-color:#FF0000;"></div>
    <button class="small-button" onclick="play('/media/sounds/vine-boom.mp3', 'loader-1', 'vine-boom-sound-70972')" title="Play VINE BOOM SOUND sound" type="button"></button>
    <a href="/en/instant/vine-boom-sound-70972/" class="instant-link link-secondary">VINE BOOM &amp; BASS</a>
  </div>
  <div class="instant">
    <div class="circle small-button-background" style="background-color:#0F0;"></div>
    <button class="small-button" onclick="play('/media/sounds/movie_1.mp3', 'loader-2', 'bruh')" title="Play BRUH sound" type="button"></button>
    <a href="/en/instant/bruh/" class="instant-link link-secondary">BRUH &#39;MOMENT&#39;</a>
  </div>
  <div class="instant">
    <div class="circle small-button-background" style="background-color:#123456;"></div>
    <button class="small-button" onclick="play('/media/sounds/../evil.mp3', 'loader-3', 'bad')" type="button"></button>
    <a href="/en/instant/bad/" class="instant-link link-secondary">Traversal Attempt</a>
  </div>
</div>
`;

test("validates MyInstants sound paths strictly", () => {
  assert.equal(isValidMyInstantsSoundPath("/media/sounds/vine-boom.mp3"), true);
  assert.equal(isValidMyInstantsSoundPath("/media/sounds/cartoon-boing_7vRWDlc.mp3"), true);
  assert.equal(isValidMyInstantsSoundPath("/media/sounds/../secret.mp3"), false);
  assert.equal(isValidMyInstantsSoundPath("https://evil.example/sound.mp3"), false);
  assert.equal(isValidMyInstantsSoundPath("/media/sounds/script.exe"), false);
  assert.equal(isValidMyInstantsSoundPath("/media/sounds/a.mp3?x=1"), false);
});

test("parses MyInstants HTML into clean sound objects and skips invalid paths", () => {
  const items = parseMyInstantsHtml(SAMPLE_HTML);
  assert.equal(items.length, 2);

  assert.equal(items[0].slug, "vine-boom-sound-70972");
  assert.equal(items[0].name, "VINE BOOM & BASS");
  assert.equal(items[0].color, "#ff0000");
  assert.equal(items[0].mp3Path, "/media/sounds/vine-boom.mp3");
  assert.equal(items[0].audioUrl, "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Fvine-boom.mp3");

  assert.equal(items[1].slug, "bruh");
  assert.equal(items[1].name, "BRUH 'MOMENT'");
  assert.equal(items[1].color, "#00ff00");
});

test("builds accurate MyInstants URLs for trending, categories, feeds, and search", () => {
  assert.equal(
    buildMyInstantsUrl({ category: "trending", region: "gb", page: 2 }).url,
    "https://www.myinstants.com/en/index/gb/?page=2"
  );
  assert.equal(
    buildMyInstantsUrl({ category: "anime & manga", page: 1 }).url,
    "https://www.myinstants.com/en/categories/anime%20&%20manga/"
  );
  assert.equal(
    buildMyInstantsUrl({ category: "best", page: 3 }).url,
    "https://www.myinstants.com/en/best_of_all_time/?page=3"
  );
  assert.equal(
    buildMyInstantsUrl({ category: "recent", page: 1 }).url,
    "https://www.myinstants.com/en/recent/"
  );
  assert.equal(
    buildMyInstantsUrl({ query: "vine boom", page: 2 }).url,
    "https://www.myinstants.com/en/search/?name=vine+boom&page=2"
  );
});

test("MyInstantsClient caches sound lists and audio bytes on disk", async () => {
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), "myinstants-cache-"));
  let fetchCount = 0;
  const fakeMp3 = Buffer.from("ID3FAKEAUDIOBYTES1234567890");

  const client = new MyInstantsClient({
    cacheDir,
    fetchImpl: async (url) => {
      fetchCount += 1;
      if (url.endsWith(".mp3")) {
        return new Response(fakeMp3, {
          status: 200,
          headers: { "content-type": "audio/mpeg" },
        });
      }
      if (url.includes("empty")) {
        return new Response("Not Found", { status: 404 });
      }
      return new Response(SAMPLE_HTML, {
        status: 200,
        headers: { "content-type": "text/html" },
      });
    },
  });

  try {
    const list1 = await client.list({ category: "memes", page: 1 });
    assert.equal(list1.items.length, 2);
    assert.equal(fetchCount, 1);

    // Cached list hit
    const list2 = await client.list({ category: "memes", page: 1 });
    assert.equal(list2.items.length, 2);
    assert.equal(fetchCount, 1);

    // 404 search returns empty list without throwing
    const empty = await client.list({ query: "empty", page: 1 });
    assert.equal(empty.items.length, 0);
    assert.equal(empty.hasMore, false);

    // Audio fetch populates disk cache, second call skips network
    const audio1 = await client.fetchAudio("/media/sounds/vine-boom.mp3");
    assert.equal(audio1.cached, false);
    assert.deepEqual(audio1.buffer, fakeMp3);
    const afterFirstAudio = fetchCount;

    const audio2 = await client.fetchAudio("/media/sounds/vine-boom.mp3");
    assert.equal(audio2.cached, true);
    assert.deepEqual(audio2.buffer, fakeMp3);
    assert.equal(fetchCount, afterFirstAudio);
  } finally {
    fs.rmSync(cacheDir, { recursive: true, force: true });
  }
});

test("DecisionEngine supports triggerInstant and !sound chat commands", async () => {
  const store = new ConfigStore(null);
  const engine = new DecisionEngine(store, {
    myinstantsSearch: async (q) => ({
      slug: "vine-boom-sound-70972",
      name: `Top match: ${q}`,
      audioUrl: "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Fvine-boom.mp3",
      color: "#ff0000",
    }),
  });

  const direct = engine.triggerInstant({
    slug: "vine-boom-sound-70972",
    name: "Vine Boom",
    audioUrl: "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Fvine-boom.mp3",
    color: "#ff0000",
  });
  assert.ok(direct);
  assert.equal(direct.alert.type, "instant");
  assert.equal(direct.alert.mediaId, "myinstants_btn");
  assert.equal(direct.alert.audioUrl, "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Fvine-boom.mp3");

  const chatRes = await engine.handleEvent({
    type: "chat",
    user: "dj_chat",
    comment: "!sound vine boom",
  });
  assert.equal(chatRes.alerts.length, 1);
  assert.equal(chatRes.alerts[0].badge, "MYINSTANTS");
  assert.match(chatRes.alerts[0].caption, /Top match: vine boom/);
});

test("server exposes MyInstants browse, cached audio proxy with Range, trigger-instant, pin, and stop_audio", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tlb-myinstants-srv-"));
  const fakeMp3 = Buffer.from("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ");
  const ctx = createApp({
    configPath: path.join(dir, "board-config.json"),
    uploadDir: path.join(dir, "uploads"),
    myinstantsCacheDir: path.join(dir, "myinstants-cache"),
    warmRandomPool: false,
    myinstantsFetch: async (url) => {
      if (url.endsWith(".mp3")) {
        return new Response(fakeMp3, {
          status: 200,
          headers: { "content-type": "audio/mpeg" },
        });
      }
      return new Response(SAMPLE_HTML, {
        status: 200,
        headers: { "content-type": "text/html" },
      });
    },
  });

  await new Promise((resolve) => ctx.server.listen(0, "127.0.0.1", resolve));
  const { port } = ctx.server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  const messages = [];

  try {
    await new Promise((resolve, reject) => {
      ws.on("message", (buf) => {
        messages.push(JSON.parse(buf.toString()));
        if (messages.length === 1) resolve();
      });
      ws.on("error", reject);
    });

    const metaRes = await fetch(`${baseUrl}/api/myinstants/meta`);
    const meta = await metaRes.json();
    assert.equal(meta.ok, true);
    assert.ok(meta.categories.length >= 15);

    const listRes = await fetch(`${baseUrl}/api/myinstants/sounds?category=memes&page=1`);
    const list = await listRes.json();
    assert.equal(list.ok, true);
    assert.equal(list.items.length, 2);

    // Reject bad audio path
    const badAudio = await fetch(`${baseUrl}/api/myinstants/audio?path=../etc/passwd`);
    assert.equal(badAudio.status, 400);

    // Full audio fetch
    const audioRes = await fetch(
      `${baseUrl}/api/myinstants/audio?path=${encodeURIComponent("/media/sounds/vine-boom.mp3")}`
    );
    assert.equal(audioRes.status, 200);
    assert.equal(audioRes.headers.get("content-type"), "audio/mpeg");
    const fullBytes = Buffer.from(await audioRes.arrayBuffer());
    assert.deepEqual(fullBytes, fakeMp3);

    // Range audio fetch (206)
    const rangeRes = await fetch(
      `${baseUrl}/api/myinstants/audio?path=${encodeURIComponent("/media/sounds/vine-boom.mp3")}`,
      { headers: { Range: "bytes=0-9" } }
    );
    assert.equal(rangeRes.status, 206);
    assert.equal(rangeRes.headers.get("content-range"), `bytes 0-9/${fakeMp3.length}`);
    assert.equal(await rangeRes.text(), "0123456789");

    // Fire instant directly
    const trigRes = await fetch(`${baseUrl}/api/trigger-instant`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Vine Boom",
        mp3Path: "/media/sounds/vine-boom.mp3",
        color: "#ff0000",
        slug: "vine-boom-sound-70972",
      }),
    });
    assert.equal(trigRes.status, 200);
    const trig = await trigRes.json();
    assert.equal(trig.alert.type, "instant");

    // Pin MyInstants sound to deck
    const pinRes = await fetch(`${baseUrl}/api/pads`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Vine Boom Pinned",
        emoji: "SFX",
        mediaId: "myinstants_btn",
        audioUrl: "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Fvine-boom.mp3",
        color: "#ff0000",
        myinstantsSlug: "vine-boom-sound-70972",
      }),
    });
    assert.equal(pinRes.status, 201);
    const pinned = await pinRes.json();
    assert.equal(pinned.pad.audioUrl, "/api/myinstants/audio?path=%2Fmedia%2Fsounds%2Fvine-boom.mp3");
    assert.equal(pinned.pad.myinstantsSlug, "vine-boom-sound-70972");

    // Stop audio broadcast
    const stopRes = await fetch(`${baseUrl}/api/audio/stop`, { method: "POST" });
    assert.equal(stopRes.status, 200);

    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.ok(messages.some((m) => m.type === "alert" && m.alert.type === "instant"));
    assert.ok(messages.some((m) => m.type === "queue_control" && m.action === "stop_audio"));
  } finally {
    ws.close();
    await ctx.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
