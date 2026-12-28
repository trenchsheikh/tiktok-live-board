import http from "node:http";
import path from "node:path";
import fs from "node:fs";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import express from "express";
import multer from "multer";
import { WebSocketServer } from "ws";
import { ConfigStore } from "./config.js";
import { DecisionEngine } from "./decision-engine.js";
import { TikTokBridge } from "./tiktok-bridge.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(ROOT_DIR, "public");
const DEFAULT_CONFIG_PATH = path.join(ROOT_DIR, "data", "board-config.json");
const DEFAULT_UPLOAD_DIR = path.join(PUBLIC_DIR, "media", "uploads");

const ALLOWED_EXTENSIONS = new Set([
  ".gif",
  ".webp",
  ".png",
  ".jpg",
  ".jpeg",
  ".mp4",
  ".webm",
  ".mp3",
  ".wav",
  ".ogg",
]);

const MEDIA_KIND_BY_EXT = {
  ".gif": "image",
  ".webp": "image",
  ".png": "image",
  ".jpg": "image",
  ".jpeg": "image",
  ".mp4": "video",
  ".webm": "video",
  ".mp3": "audio",
  ".wav": "audio",
  ".ogg": "audio",
};

export function createApp(options = {}) {
  const configPath = options.configPath === undefined ? DEFAULT_CONFIG_PATH : options.configPath;
  const uploadDir = options.uploadDir || DEFAULT_UPLOAD_DIR;
  fs.mkdirSync(uploadDir, { recursive: true });

  const configStore = new ConfigStore(configPath);
  const engine = new DecisionEngine(configStore, {
    fhiloLookup: options.fhiloLookup,
  });

  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: "/ws" });

  function broadcast(message) {
    const payload = JSON.stringify(message);
    for (const client of wss.clients) {
      if (client.readyState === 1) {
        client.send(payload);
      }
    }
  }

  function getSnapshot() {
    return {
      config: configStore.get(),
      stats: engine.getStats(),
      connection: bridge.getStatus(),
      events: engine.getEventLog(),
    };
  }

  async function processLiveEvent(rawEvent) {
    try {
      const result = await engine.handleEvent(rawEvent);
      for (const alert of result.alerts) {
        broadcast({ type: "alert", alert });
      }
      if (result.event) {
        broadcast({ type: "event", event: result.event });
      }
      broadcast({ type: "stats", stats: result.stats });
      return result;
    } catch (err) {
      console.error("Failed to process event:", err?.message || err);
      return { alerts: [], event: null, stats: engine.getStats() };
    }
  }

  const bridge = new TikTokBridge({
    connectionFactory: options.connectionFactory,
    onEvent: (event) => {
      void processLiveEvent(event);
    },
    onStatus: (connection) => {
      broadcast({ type: "connection", connection });
    },
  });

  wss.on("connection", (ws) => {
    ws.send(JSON.stringify({ type: "state", ...getSnapshot() }));
  });

  // Safe local media uploads
  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdirSync(uploadDir, { recursive: true });
      cb(null, uploadDir);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(String(file.originalname || "")).toLowerCase();
      const base = path
        .basename(String(file.originalname || "file"), ext)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 28) || "media";
      cb(null, `${base}-${crypto.randomBytes(4).toString("hex")}${ext}`);
    },
  });

  const upload = multer({
    storage,
    limits: { fileSize: 15 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(String(file.originalname || "")).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext)) {
        return cb(
          new Error("Unsupported file type. Upload GIF, WebP, PNG, JPG, MP4, WebM, MP3, WAV, or OGG.")
        );
      }
      cb(null, true);
    },
  });

  app.use(express.json({ limit: "2mb" }));
  app.use("/media/uploads", express.static(uploadDir));
  app.use(express.static(PUBLIC_DIR));

  app.get("/favicon.ico", (_req, res) => {
    res.status(204).end();
  });

  app.get("/", (_req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, "deck.html"));
  });

  app.get("/deck", (_req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, "deck.html"));
  });

  app.get("/overlay", (_req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, "overlay.html"));
  });

  app.get("/api/state", (_req, res) => {
    res.json(getSnapshot());
  });

  app.post("/api/connect", async (req, res) => {
    try {
      const username = req.body?.username || configStore.get().tiktokUsername;
      const status = await bridge.connect(username);
      configStore.update({ tiktokUsername: status.username });
      broadcast({ type: "state", ...getSnapshot() });
      res.json({ ok: true, connection: status });
    } catch (err) {
      res.status(400).json({ ok: false, error: err?.message || "Connection failed" });
    }
  });

  app.post("/api/disconnect", async (_req, res) => {
    const status = await bridge.disconnect();
    broadcast({ type: "connection", connection: status });
    res.json({ ok: true, connection: status });
  });

  app.post("/api/trigger", (req, res) => {
    const padId = String(req.body?.padId || "");
    const result = engine.triggerPad(padId, {
      user: req.body?.user || null,
      caption: req.body?.caption || null,
      badge: req.body?.badge || "MANUAL",
    });
    if (!result) {
      return res.status(404).json({ ok: false, error: "Pad not found" });
    }
    broadcast({ type: "alert", alert: result.alert });
    broadcast({ type: "event", event: result.event });
    res.json({ ok: true, alert: result.alert });
  });

  app.post("/api/simulate", async (req, res) => {
    const scenario = String(req.body?.scenario || "");
    let event;
    switch (scenario) {
      case "follow":
        event = { type: "follow", user: req.body?.user || "alex_builds" };
        break;
      case "likes":
        event = {
          type: "like",
          user: req.body?.user || "maya_ai",
          likeCount: Number(req.body?.likeCount) || 50,
        };
        break;
      case "rose":
        event = {
          type: "gift",
          user: req.body?.user || "sam_dev",
          giftName: "Rose",
          repeatCount: 1,
          diamondCount: 1,
          repeatEnd: true,
        };
        break;
      case "medium_gift":
        event = {
          type: "gift",
          user: req.body?.user || "nina_founder",
          giftName: "Heart Me",
          repeatCount: 1,
          diamondCount: 25,
          repeatEnd: true,
        };
        break;
      case "big_gift":
        event = {
          type: "gift",
          user: req.body?.user || "leo_vc",
          giftName: "Galaxy",
          repeatCount: 1,
          diamondCount: 1000,
          repeatEnd: true,
        };
        break;
      case "hackathon":
        event = {
          type: "chat",
          user: req.body?.user || "dev_uk",
          comment: req.body?.comment || "!hackathon global",
        };
        break;
      case "chat_command":
        event = {
          type: "chat",
          user: req.body?.user || "builder_99",
          comment: req.body?.comment || "!boom",
        };
        break;
      default:
        if (req.body?.event && req.body.event.type) {
          event = req.body.event;
        } else {
          return res.status(400).json({ ok: false, error: "Unknown simulation scenario" });
        }
    }

    const result = await processLiveEvent(event);
    res.json({ ok: true, ...result });
  });

  app.put("/api/config", (req, res) => {
    const config = configStore.update(req.body || {});
    const forceGoal = req.body?.goal?.target !== undefined;
    engine.syncGoalTarget(forceGoal);
    const snapshot = getSnapshot();
    broadcast({ type: "state", ...snapshot });
    res.json({ ok: true, config, stats: snapshot.stats });
  });

  app.post("/api/pads", (req, res) => {
    const pad = configStore.addPad(req.body || {});
    broadcast({ type: "state", ...getSnapshot() });
    res.status(201).json({ ok: true, pad });
  });

  app.delete("/api/pads/:id", (req, res) => {
    const result = configStore.removePad(String(req.params.id || ""));
    if (!result.removed) {
      return res.status(400).json({ ok: false, error: result.reason });
    }
    broadcast({ type: "state", ...getSnapshot() });
    res.json({ ok: true, removed: result.pad.id });
  });

  app.post("/api/upload", (req, res) => {
    upload.single("file")(req, res, (err) => {
      if (err) {
        return res.status(400).json({ ok: false, error: err.message || "Upload failed" });
      }
      if (!req.file) {
        return res.status(400).json({ ok: false, error: "No file uploaded" });
      }
      const ext = path.extname(req.file.filename).toLowerCase();
      res.status(201).json({
        ok: true,
        url: `/media/uploads/${req.file.filename}`,
        kind: MEDIA_KIND_BY_EXT[ext] || "image",
        filename: req.file.filename,
      });
    });
  });

  app.post("/api/queue/skip", (_req, res) => {
    broadcast({ type: "queue_control", action: "skip" });
    res.json({ ok: true });
  });

  app.post("/api/queue/clear", (_req, res) => {
    broadcast({ type: "queue_control", action: "clear" });
    res.json({ ok: true });
  });

  app.post("/api/stats/reset", (_req, res) => {
    const stats = engine.resetStats();
    broadcast({ type: "stats", stats });
    res.json({ ok: true, stats });
  });

  return { app, server, wss, configStore, engine, bridge, close: () => new Promise((resolve) => {
    void bridge.disconnect().finally(() => {
      wss.close(() => server.close(() => resolve()));
    });
  }) };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT) || 3456;
  const { server } = createApp();
  server.listen(port, "0.0.0.0", () => {
    console.log(`TikTok Live Board running on http://localhost:${port}`);
    console.log(`  Control Deck: http://localhost:${port}/deck`);
    console.log(`  Live Overlay: http://localhost:${port}/overlay`);
  });
}
