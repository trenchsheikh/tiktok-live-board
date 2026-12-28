import { playAlertSound, stopAllSounds, unlockAudio } from "./synth.js";
import { createMemeVisual } from "./memes.js";

const alertStage = document.getElementById("alert-stage");
const audioEnableBtn = document.getElementById("audio-enable");

let config = { volume: 0.85 };
let currentTimer = null;
let currentCard = null;
let activePlayToken = 0;

function showAudioPrompt() {
  audioEnableBtn.hidden = false;
}

audioEnableBtn.addEventListener("click", async () => {
  const ok = await unlockAudio();
  if (ok) {
    audioEnableBtn.hidden = true;
  }
});

window.addEventListener(
  "pointerdown",
  async () => {
    const ok = await unlockAudio();
    if (ok) audioEnableBtn.hidden = true;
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

function dismissCurrentCard() {
  if (currentTimer) {
    clearTimeout(currentTimer);
    currentTimer = null;
  }
  if (!currentCard) return;
  const el = currentCard;
  currentCard = null;
  el.classList.add("exit");
  setTimeout(() => {
    el.remove();
  }, 260);
}

async function showAlertNow(alert) {
  if (!alert) return;
  const token = ++activePlayToken;

  // Immediately stop any currently playing sound so sounds never overlap
  stopAllSounds();

  if (currentTimer) {
    clearTimeout(currentTimer);
    currentTimer = null;
  }

  alertStage.innerHTML = "";
  const card = renderAlertCard(alert);
  currentCard = card;
  alertStage.appendChild(card);

  const played = await playAlertSound({
    soundId: alert.soundId,
    audioUrl: alert.audioUrl,
    volume: config.volume ?? 0.85,
    interrupt: true,
  });
  if (token !== activePlayToken) return;

  if (!played) {
    showAudioPrompt();
  }

  const duration = Math.max(1200, Math.min(15000, Number(alert.durationMs) || 3000));
  currentTimer = setTimeout(() => {
    if (token === activePlayToken) {
      dismissCurrentCard();
    }
  }, duration);
}

function clearAll() {
  activePlayToken += 1;
  stopAllSounds();
  if (currentTimer) {
    clearTimeout(currentTimer);
    currentTimer = null;
  }
  alertStage.innerHTML = "";
  currentCard = null;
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
    } else if (msg.type === "alert" && msg.alert) {
      void showAlertNow(msg.alert);
    } else if (msg.type === "queue_control") {
      if (msg.action === "skip" || msg.action === "clear") clearAll();
      if (msg.action === "stop_audio") stopAllSounds();
    }
  });

  ws.addEventListener("close", () => {
    setTimeout(connectWs, 1500);
  });
}

connectWs();
