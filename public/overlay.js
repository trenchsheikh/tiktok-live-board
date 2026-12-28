import { playAlertSound, stopAllSounds, unlockAudio } from "./synth.js";
import { createMemeVisual } from "./memes.js";

const goalBar = document.getElementById("goal-bar");
const goalLabel = document.getElementById("goal-label");
const goalNumbers = document.getElementById("goal-numbers");
const goalFill = document.getElementById("goal-fill");
const alertStage = document.getElementById("alert-stage");
const audioUnlockBtn = document.getElementById("audio-unlock");

let config = { volume: 0.85, goal: { enabled: true, label: "Live AI Audit Unlock", target: 500 } };
let stats = { goalProgress: 0, goalTarget: 500 };

const queue = [];
let currentTimer = null;
let currentCard = null;
let isPlaying = false;

function updateGoalBar() {
  const goal = config.goal || {};
  if (!goal.enabled) {
    goalBar.hidden = true;
    return;
  }
  goalBar.hidden = false;
  const progress = Math.max(0, Number(stats.goalProgress) || 0);
  const target = Math.max(1, Number(stats.goalTarget) || Number(goal.target) || 500);
  const pct = Math.min(100, Math.round((progress / target) * 100));
  goalLabel.textContent = goal.label || "Live Like Goal";
  goalNumbers.textContent = `${progress} / ${target}`;
  goalFill.style.width = `${pct}%`;
}

function showUnlockPrompt() {
  audioUnlockBtn.hidden = false;
}

audioUnlockBtn.addEventListener("click", async () => {
  const ok = await unlockAudio();
  if (ok) {
    audioUnlockBtn.hidden = true;
  }
});

window.addEventListener(
  "pointerdown",
  async () => {
    const ok = await unlockAudio();
    if (ok) audioUnlockBtn.hidden = true;
  },
  { once: true }
);

function renderAlertCard(alert) {
  const card = document.createElement("article");
  card.className = alert.type === "radar" ? "alert-card radar-card" : "alert-card";
  if (alert.color && alert.type !== "radar") {
    card.style.borderColor = alert.color;
  }

  if (alert.badge) {
    const badge = document.createElement("div");
    badge.className = "alert-badge";
    badge.textContent = alert.badge;
    card.appendChild(badge);
  }

  card.appendChild(createMemeVisual(alert));

  const caption = document.createElement("h2");
  caption.className = "alert-caption";
  caption.textContent = alert.caption || alert.name || "Alert!";
  card.appendChild(caption);

  if (alert.radar) {
    const meta = document.createElement("div");
    meta.className = "radar-meta";
    const typeLine = document.createElement("span");
    typeLine.textContent = `${alert.radar.kindLabel} | ${alert.radar.region}`;
    const urlLine = document.createElement("span");
    urlLine.className = "radar-url";
    urlLine.textContent = "Live on fhilo.io";
    meta.appendChild(typeLine);
    meta.appendChild(urlLine);
    card.appendChild(meta);
  }

  if (alert.user) {
    const user = document.createElement("div");
    user.className = "alert-user";
    user.textContent = `@${alert.user}`;
    card.appendChild(user);
  }

  return card;
}

function finishCurrent() {
  if (currentTimer) {
    clearTimeout(currentTimer);
    currentTimer = null;
  }
  if (!currentCard) {
    isPlaying = false;
    void processQueue();
    return;
  }
  const el = currentCard;
  currentCard = null;
  el.classList.add("exit");
  setTimeout(() => {
    el.remove();
    isPlaying = false;
    void processQueue();
  }, 290);
}

async function processQueue() {
  if (isPlaying || queue.length === 0) return;
  isPlaying = true;
  const alert = queue.shift();

  alertStage.innerHTML = "";
  const card = renderAlertCard(alert);
  currentCard = card;
  alertStage.appendChild(card);

  const played = await playAlertSound({
    soundId: alert.soundId,
    audioUrl: alert.audioUrl,
    volume: config.volume ?? 0.85,
  });
  if (!played) {
    showUnlockPrompt();
  }

  const duration = Math.max(1200, Math.min(15000, Number(alert.durationMs) || 3200));
  currentTimer = setTimeout(() => {
    finishCurrent();
  }, duration);
}

function enqueue(alert) {
  if (!alert) return;
  if (queue.length >= 20) {
    const dropIdx = queue.findIndex((item) => item.type !== "gift");
    if (dropIdx >= 0) {
      queue.splice(dropIdx, 1);
    } else if (alert.type !== "gift") {
      return;
    }
  }
  queue.push(alert);
  void processQueue();
}

function skipCurrent() {
  stopAllSounds();
  if (currentCard) {
    finishCurrent();
  }
}

function clearQueue() {
  stopAllSounds();
  queue.length = 0;
  if (currentTimer) {
    clearTimeout(currentTimer);
    currentTimer = null;
  }
  alertStage.innerHTML = "";
  currentCard = null;
  isPlaying = false;
}

function connectWs() {
  const proto = location.protocol === "https:" ? "wss:" : "ws:";
  const ws = new WebSocket(`${proto}//${location.host}/ws`);

  ws.addEventListener("message", (evt) => {
    let msg;
    try {
      msg = JSON.parse(evt.data);
    } catch {
      return;
    }
    if (msg.type === "state") {
      if (msg.config) config = msg.config;
      if (msg.stats) stats = msg.stats;
      updateGoalBar();
    } else if (msg.type === "stats" && msg.stats) {
      stats = msg.stats;
      updateGoalBar();
    } else if (msg.type === "alert" && msg.alert) {
      enqueue(msg.alert);
    } else if (msg.type === "queue_control") {
      if (msg.action === "skip") skipCurrent();
      if (msg.action === "clear") clearQueue();
      if (msg.action === "stop_audio") stopAllSounds();
    }
  });

  ws.addEventListener("close", () => {
    setTimeout(connectWs, 1500);
  });
}

connectWs();
updateGoalBar();
