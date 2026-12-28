import { playAlertSound, BUILTIN_SOUND_OPTIONS } from "./synth.js";

const RULE_LABELS = {
  follow: "New Follow",
  likeMilestone: "Like Milestone",
  goalReached: "Goal Reached",
  giftSmall: "Small Gift (1-9)",
  giftMedium: "Medium Gift (10-99)",
  giftBig: "Big Gift (100+)",
};

const state = {
  config: null,
  stats: null,
  connection: { state: "disconnected", username: "", error: null },
  events: [],
};

const els = {
  connectForm: document.getElementById("connect-form"),
  usernameInput: document.getElementById("username-input"),
  connectBtn: document.getElementById("connect-btn"),
  disconnectBtn: document.getElementById("disconnect-btn"),
  statusPill: document.getElementById("status-pill"),
  copyOverlayBtn: document.getElementById("copy-overlay-btn"),
  toast: document.getElementById("toast"),
  statViewers: document.getElementById("stat-viewers"),
  statLikes: document.getElementById("stat-likes"),
  statFollows: document.getElementById("stat-follows"),
  statGifts: document.getElementById("stat-gifts"),
  statGoalText: document.getElementById("stat-goal-text"),
  statGoalFill: document.getElementById("stat-goal-fill"),
  resetStatsBtn: document.getElementById("reset-stats-btn"),
  padGrid: document.getElementById("pad-grid"),
  skipBtn: document.getElementById("skip-btn"),
  clearBtn: document.getElementById("clear-btn"),
  volumeRange: document.getElementById("volume-range"),
  volumeReadout: document.getElementById("volume-readout"),
  cooldownInput: document.getElementById("cooldown-input"),
  likeStepInput: document.getElementById("like-step-input"),
  goalLabelInput: document.getElementById("goal-label-input"),
  goalTargetInput: document.getElementById("goal-target-input"),
  autoReactToggle: document.getElementById("auto-react-toggle"),
  goalEnabledToggle: document.getElementById("goal-enabled-toggle"),
  radarToggle: document.getElementById("radar-toggle"),
  rulesList: document.getElementById("rules-list"),
  saveSettingsBtn: document.getElementById("save-settings-btn"),
  eventLog: document.getElementById("event-log"),
  openAddPadBtn: document.getElementById("open-add-pad-btn"),
  padModal: document.getElementById("pad-modal"),
  closeModalBtn: document.getElementById("close-modal-btn"),
  cancelModalBtn: document.getElementById("cancel-modal-btn"),
  addPadForm: document.getElementById("add-pad-form"),
  padNameInput: document.getElementById("pad-name-input"),
  padEmojiInput: document.getElementById("pad-emoji-input"),
  padCaptionInput: document.getElementById("pad-caption-input"),
  padSoundSelect: document.getElementById("pad-sound-select"),
  padDurationInput: document.getElementById("pad-duration-input"),
  padMediaFile: document.getElementById("pad-media-file"),
  padAudioFile: document.getElementById("pad-audio-file"),
  padMediaStatus: document.getElementById("pad-media-status"),
  padAudioStatus: document.getElementById("pad-audio-status"),
  createPadBtn: document.getElementById("create-pad-btn"),
};

let toastTimer = null;
function showToast(text) {
  els.toast.textContent = text;
  els.toast.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, 2600);
}

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: options.body instanceof FormData ? undefined : { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function populateSoundSelect() {
  els.padSoundSelect.innerHTML = "";
  for (const opt of BUILTIN_SOUND_OPTIONS) {
    const o = document.createElement("option");
    o.value = opt.id;
    o.textContent = opt.label;
    els.padSoundSelect.appendChild(o);
  }
}

function renderConnection() {
  const conn = state.connection || { state: "disconnected" };
  els.statusPill.className = `status-pill status-${conn.state}`;
  if (conn.state === "connected") {
    els.statusPill.textContent = `Live: @${conn.username}`;
    els.connectBtn.hidden = true;
    els.disconnectBtn.hidden = false;
  } else if (conn.state === "connecting") {
    els.statusPill.textContent = `Connecting @${conn.username}...`;
    els.connectBtn.hidden = true;
    els.disconnectBtn.hidden = false;
  } else if (conn.state === "error") {
    els.statusPill.textContent = conn.error ? `Error: ${conn.error.slice(0, 32)}` : "Error";
    els.connectBtn.hidden = false;
    els.disconnectBtn.hidden = true;
  } else {
    els.statusPill.textContent = "Disconnected";
    els.connectBtn.hidden = false;
    els.disconnectBtn.hidden = true;
  }
}

function renderStats() {
  const s = state.stats || {};
  els.statViewers.textContent = String(s.viewers || 0);
  els.statLikes.textContent = String(s.totalLikes || 0);
  els.statFollows.textContent = String(s.sessionFollows || 0);
  els.statGifts.textContent = `${s.sessionGifts || 0} (${s.sessionCoins || 0})`;
  const progress = Number(s.goalProgress) || 0;
  const target = Math.max(1, Number(s.goalTarget) || 500);
  const pct = Math.min(100, Math.round((progress / target) * 100));
  els.statGoalText.textContent = `${progress} / ${target}`;
  els.statGoalFill.style.width = `${pct}%`;
}

function renderPads() {
  const pads = state.config?.pads || [];
  els.padGrid.innerHTML = "";
  for (const pad of pads) {
    const card = document.createElement("article");
    card.className = "pad-card";

    const fireBtn = document.createElement("button");
    fireBtn.type = "button";
    fireBtn.className = "pad-fire";
    fireBtn.addEventListener("click", async () => {
      try {
        await api("/api/trigger", {
          method: "POST",
          body: JSON.stringify({ padId: pad.id }),
        });
        showToast(`Fired: ${pad.name}`);
      } catch (err) {
        showToast(err.message);
      }
    });

    const tag = document.createElement("span");
    tag.className = "pad-tag";
    tag.textContent = pad.emoji || "MEME";
    tag.style.background = pad.color || "#0645f5";
    fireBtn.appendChild(tag);

    if (pad.mediaType === "image" && pad.mediaUrl) {
      const img = document.createElement("img");
      img.src = pad.mediaUrl;
      img.alt = pad.name;
      img.className = "pad-thumb";
      fireBtn.appendChild(img);
    }

    const name = document.createElement("div");
    name.className = "pad-name";
    name.textContent = pad.name;
    fireBtn.appendChild(name);

    const hint = document.createElement("div");
    hint.className = "pad-hint";
    hint.textContent = pad.triggerHint || "Manual pad";
    fireBtn.appendChild(hint);

    const foot = document.createElement("div");
    foot.className = "pad-foot";

    const previewBtn = document.createElement("button");
    previewBtn.type = "button";
    previewBtn.className = "pad-mini-btn";
    previewBtn.textContent = "Preview Sound";
    previewBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      void playAlertSound({
        soundId: pad.soundId,
        audioUrl: pad.audioUrl,
        volume: state.config?.volume ?? 0.85,
      });
    });
    foot.appendChild(previewBtn);

    if (!pad.builtin) {
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "pad-mini-btn";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        try {
          await api(`/api/pads/${encodeURIComponent(pad.id)}`, { method: "DELETE" });
          showToast(`Deleted: ${pad.name}`);
        } catch (err) {
          showToast(err.message);
        }
      });
      foot.appendChild(delBtn);
    }

    card.appendChild(fireBtn);
    card.appendChild(foot);
    els.padGrid.appendChild(card);
  }
}

function renderSettingsAndRules() {
  const cfg = state.config;
  if (!cfg) return;
  if (document.activeElement !== els.usernameInput && cfg.tiktokUsername && !els.usernameInput.value) {
    els.usernameInput.value = `@${cfg.tiktokUsername}`;
  }
  const volPct = Math.round((cfg.volume ?? 0.85) * 100);
  els.volumeRange.value = String(volPct);
  els.volumeReadout.textContent = `${volPct}%`;
  els.cooldownInput.value = String(cfg.cooldownMs ?? 2500);
  els.likeStepInput.value = String(cfg.likeMilestoneStep ?? 50);
  els.goalLabelInput.value = cfg.goal?.label || "Live AI Audit Unlock";
  els.goalTargetInput.value = String(cfg.goal?.target || 500);
  els.autoReactToggle.checked = Boolean(cfg.autoReactEnabled);
  els.goalEnabledToggle.checked = Boolean(cfg.goal?.enabled);
  els.radarToggle.checked = Boolean(cfg.fhiloRadarEnabled);

  const pads = cfg.pads || [];
  els.rulesList.innerHTML = "";
  for (const [ruleKey, label] of Object.entries(RULE_LABELS)) {
    const rule = cfg.rules?.[ruleKey] || { enabled: true, padId: pads[0]?.id };
    const row = document.createElement("div");
    row.className = "rule-row";
    row.dataset.ruleKey = ruleKey;

    const meta = document.createElement("label");
    meta.className = "rule-meta";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = Boolean(rule.enabled);
    checkbox.dataset.field = "enabled";
    const span = document.createElement("span");
    span.textContent = label;
    meta.appendChild(checkbox);
    meta.appendChild(span);

    const select = document.createElement("select");
    select.dataset.field = "padId";
    for (const pad of pads) {
      const opt = document.createElement("option");
      opt.value = pad.id;
      opt.textContent = pad.name;
      if (pad.id === rule.padId) opt.selected = true;
      select.appendChild(opt);
    }

    row.appendChild(meta);
    row.appendChild(select);
    els.rulesList.appendChild(row);
  }
}

function renderEventLog() {
  const events = state.events || [];
  els.eventLog.innerHTML = "";
  if (events.length === 0) {
    const empty = document.createElement("li");
    empty.className = "log-empty";
    empty.textContent = "No events yet. Hit a Test button or connect to your live room.";
    els.eventLog.appendChild(empty);
    return;
  }

  for (const item of events.slice(0, 30)) {
    const li = document.createElement("li");
    li.className = "log-item";
    const summary = document.createElement("span");
    summary.className = "log-summary";
    summary.textContent = item.summary;
    li.appendChild(summary);
    if (item.triggered) {
      const badge = document.createElement("span");
      badge.className = "log-badge";
      badge.textContent = item.triggered;
      li.appendChild(badge);
    }
    els.eventLog.appendChild(li);
  }
}

function renderAll() {
  renderConnection();
  renderStats();
  renderPads();
  renderSettingsAndRules();
  renderEventLog();
}

// Event listeners
els.connectForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const username = els.usernameInput.value.trim();
  if (!username) {
    showToast("Enter a TikTok @username first");
    return;
  }
  try {
    await api("/api/connect", {
      method: "POST",
      body: JSON.stringify({ username }),
    });
    showToast(`Connected to ${username}`);
  } catch (err) {
    showToast(err.message);
  }
});

els.disconnectBtn.addEventListener("click", async () => {
  try {
    await api("/api/disconnect", { method: "POST" });
    showToast("Disconnected");
  } catch (err) {
    showToast(err.message);
  }
});

els.copyOverlayBtn.addEventListener("click", async () => {
  const url = `${location.origin}/overlay`;
  try {
    await navigator.clipboard.writeText(url);
    showToast(`Copied: ${url}`);
  } catch {
    showToast(url);
  }
});

els.resetStatsBtn.addEventListener("click", async () => {
  await api("/api/stats/reset", { method: "POST" });
  showToast("Session stats reset");
});

document.querySelectorAll("[data-sim]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const scenario = btn.getAttribute("data-sim");
    try {
      await api("/api/simulate", {
        method: "POST",
        body: JSON.stringify({ scenario }),
      });
      showToast(`Simulated: ${btn.textContent}`);
    } catch (err) {
      showToast(err.message);
    }
  });
});

els.skipBtn.addEventListener("click", async () => {
  await api("/api/queue/skip", { method: "POST" });
  showToast("Skipped current alert");
});

els.clearBtn.addEventListener("click", async () => {
  await api("/api/queue/clear", { method: "POST" });
  showToast("Alert queue cleared");
});

els.volumeRange.addEventListener("input", () => {
  els.volumeReadout.textContent = `${els.volumeRange.value}%`;
});

els.saveSettingsBtn.addEventListener("click", async () => {
  const rules = {};
  els.rulesList.querySelectorAll(".rule-row").forEach((row) => {
    const key = row.dataset.ruleKey;
    const enabled = row.querySelector('[data-field="enabled"]').checked;
    const padId = row.querySelector('[data-field="padId"]').value;
    rules[key] = { enabled, padId };
  });

  const payload = {
    volume: Number(els.volumeRange.value) / 100,
    cooldownMs: Number(els.cooldownInput.value),
    likeMilestoneStep: Number(els.likeStepInput.value),
    autoReactEnabled: els.autoReactToggle.checked,
    fhiloRadarEnabled: els.radarToggle.checked,
    goal: {
      enabled: els.goalEnabledToggle.checked,
      label: els.goalLabelInput.value.trim(),
      target: Number(els.goalTargetInput.value),
      step: Number(els.goalTargetInput.value),
    },
    rules,
  };

  try {
    await api("/api/config", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    showToast("Settings & rules saved");
  } catch (err) {
    showToast(err.message);
  }
});

// Modal controls
function openModal() {
  els.padModal.hidden = false;
  els.padNameInput.focus();
}

function closeModal() {
  els.padModal.hidden = true;
  els.addPadForm.reset();
  els.padEmojiInput.value = "MEME";
  els.padDurationInput.value = "3200";
  els.padMediaStatus.textContent = "Uses animated starter graphic if blank";
  els.padAudioStatus.textContent = "Overrides built-in sound if uploaded";
}

els.openAddPadBtn.addEventListener("click", openModal);
els.closeModalBtn.addEventListener("click", closeModal);
els.cancelModalBtn.addEventListener("click", closeModal);
els.padModal.addEventListener("click", (e) => {
  if (e.target === els.padModal) closeModal();
});

async function uploadFile(file) {
  const form = new FormData();
  form.append("file", file);
  return api("/api/upload", { method: "POST", body: form });
}

els.addPadForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  els.createPadBtn.disabled = true;
  try {
    let mediaType = "builtin";
    let mediaUrl = null;
    let audioUrl = null;

    if (els.padMediaFile.files?.[0]) {
      els.padMediaStatus.textContent = "Uploading media...";
      const uploaded = await uploadFile(els.padMediaFile.files[0]);
      mediaType = uploaded.kind === "video" ? "video" : "image";
      mediaUrl = uploaded.url;
    }

    if (els.padAudioFile.files?.[0]) {
      els.padAudioStatus.textContent = "Uploading audio...";
      const uploaded = await uploadFile(els.padAudioFile.files[0]);
      audioUrl = uploaded.url;
    }

    const soundId = els.padSoundSelect.value;
    await api("/api/pads", {
      method: "POST",
      body: JSON.stringify({
        name: els.padNameInput.value.trim(),
        emoji: els.padEmojiInput.value.trim() || "MEME",
        caption: els.padCaptionInput.value.trim() || els.padNameInput.value.trim(),
        soundId,
        mediaId: soundId === "none" ? "vine_boom" : soundId,
        mediaType,
        mediaUrl,
        audioUrl,
        durationMs: Number(els.padDurationInput.value) || 3200,
        triggerHint: "Custom pad",
      }),
    });

    closeModal();
    showToast("Custom pad added");
  } catch (err) {
    showToast(err.message);
  } finally {
    els.createPadBtn.disabled = false;
  }
});

// WebSocket sync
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
      state.config = msg.config;
      state.stats = msg.stats;
      state.connection = msg.connection;
      state.events = msg.events || [];
      renderAll();
    } else if (msg.type === "connection") {
      state.connection = msg.connection;
      renderConnection();
    } else if (msg.type === "stats") {
      state.stats = msg.stats;
      renderStats();
    } else if (msg.type === "event" && msg.event) {
      state.events.unshift(msg.event);
      if (state.events.length > 60) state.events.length = 60;
      renderEventLog();
    }
  });

  ws.addEventListener("close", () => {
    setTimeout(connectWs, 1500);
  });
}

populateSoundSelect();
connectWs();
