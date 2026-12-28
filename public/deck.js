import { playAlertSound, stopAllSounds, BUILTIN_SOUND_OPTIONS } from "./synth.js";
import { getMemeSvg } from "./memes.js";

const RULE_LABELS = {
  follow: "New Follow",
  likeMilestone: "Like Milestone",
  goalReached: "Goal Reached",
  giftSmall: "Small Gift (1-9)",
  giftMedium: "Medium Gift (10-99)",
  giftBig: "Big Gift (100+)",
};

const FALLBACK_CATEGORIES = [
  { id: "trending", label: "Trending" },
  { id: "tiktok trends", label: "TikTok Trends" },
  { id: "memes", label: "Memes" },
  { id: "viral", label: "Viral" },
  { id: "reactions", label: "Reactions" },
  { id: "sound effects", label: "Sound Effects" },
  { id: "best", label: "Best All-Time" },
  { id: "recent", label: "Just Added" },
  { id: "games", label: "Games" },
  { id: "anime & manga", label: "Anime & Manga" },
  { id: "movies", label: "Movies" },
  { id: "music", label: "Music" },
  { id: "pranks", label: "Pranks" },
  { id: "television", label: "Television" },
  { id: "sports", label: "Sports" },
  { id: "politics", label: "Politics" },
  { id: "whatsapp audios", label: "WhatsApp" },
];

const state = {
  config: null,
  stats: null,
  connection: { state: "disconnected", username: "", error: null },
  events: [],
  activeTab: "myinstants",
  monitorAudio: localStorage.getItem("tlb_monitor_audio") === "1",
  myinstants: {
    categories: FALLBACK_CATEGORIES,
    category: "trending",
    region: localStorage.getItem("tlb_myinstants_region") || "us",
    query: "",
    page: 1,
    hasMore: false,
    loading: false,
    items: [],
    error: null,
    fetchSeq: 0,
  },
};

const els = {
  connectForm: document.getElementById("connect-form"),
  usernameInput: document.getElementById("username-input"),
  connectBtn: document.getElementById("connect-btn"),
  disconnectBtn: document.getElementById("disconnect-btn"),
  statusPill: document.getElementById("status-pill"),
  copyOverlayBtn: document.getElementById("copy-overlay-btn"),
  volumeRange: document.getElementById("volume-range"),
  volumeReadout: document.getElementById("volume-readout"),
  statViewers: document.getElementById("stat-viewers"),
  statLikes: document.getElementById("stat-likes"),
  statFollows: document.getElementById("stat-follows"),
  statGifts: document.getElementById("stat-gifts"),
  resetStatsBtn: document.getElementById("reset-stats-btn"),
  goalForm: document.getElementById("goal-form"),
  goalLabelDisplay: document.getElementById("goal-label-display"),
  statGoalText: document.getElementById("stat-goal-text"),
  statGoalFill: document.getElementById("stat-goal-fill"),
  inlineGoalTarget: document.getElementById("inline-goal-target"),
  skipBtn: document.getElementById("skip-btn"),
  clearBtn: document.getElementById("clear-btn"),
  padGrid: document.getElementById("pad-grid"),
  padCount: document.getElementById("pad-count"),
  eventLog: document.getElementById("event-log"),
  autoReactToggle: document.getElementById("auto-react-toggle"),
  goalEnabledToggle: document.getElementById("goal-enabled-toggle"),
  radarToggle: document.getElementById("radar-toggle"),
  toast: document.getElementById("toast"),
  // MyInstants Soundboard
  tabMyInstants: document.getElementById("tab-myinstants"),
  tabPinned: document.getElementById("tab-pinned"),
  pinnedTabCount: document.getElementById("pinned-tab-count"),
  instantSearchForm: document.getElementById("instant-search-form"),
  instantSearchInput: document.getElementById("instant-search-input"),
  instantSearchClear: document.getElementById("instant-search-clear"),
  instantRegionSelect: document.getElementById("instant-region-select"),
  deckMonitorToggle: document.getElementById("deck-monitor-toggle"),
  stopAudioBtn: document.getElementById("stop-audio-btn"),
  categoryBar: document.getElementById("category-bar"),
  myInstantsView: document.getElementById("myinstants-view"),
  pinnedView: document.getElementById("pinned-view"),
  instantsGrid: document.getElementById("instants-grid"),
  instantsStatus: document.getElementById("instants-status"),
  loadMoreInstantsBtn: document.getElementById("load-more-instants-btn"),
  instantsSentinel: document.getElementById("instants-sentinel"),
  // Add Pad Modal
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
  // Settings Modal
  openSettingsBtn: document.getElementById("open-settings-btn"),
  settingsModal: document.getElementById("settings-modal"),
  closeSettingsBtn: document.getElementById("close-settings-btn"),
  cancelSettingsBtn: document.getElementById("cancel-settings-btn"),
  goalLabelInput: document.getElementById("goal-label-input"),
  cooldownInput: document.getElementById("cooldown-input"),
  likeStepInput: document.getElementById("like-step-input"),
  rulesList: document.getElementById("rules-list"),
  saveSettingsBtn: document.getElementById("save-settings-btn"),
};

let toastTimer = null;
function showToast(text) {
  els.toast.textContent = text;
  els.toast.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, 2200);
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
    els.statusPill.textContent = `Joining @${conn.username}`;
    els.connectBtn.hidden = true;
    els.disconnectBtn.hidden = false;
  } else if (conn.state === "error") {
    els.statusPill.textContent = conn.error ? conn.error.slice(0, 22) : "Error";
    els.connectBtn.hidden = false;
    els.disconnectBtn.hidden = true;
  } else {
    els.statusPill.textContent = "Offline";
    els.connectBtn.hidden = false;
    els.disconnectBtn.hidden = true;
  }
}

function renderStats() {
  const s = state.stats || {};
  els.statViewers.textContent = String(s.viewers || 0);
  els.statLikes.textContent = String(s.totalLikes || 0);
  els.statFollows.textContent = String(s.sessionFollows || 0);
  els.statGifts.textContent = String(s.sessionGifts || 0);

  const progress = Number(s.goalProgress) || 0;
  const target = Math.max(10, Number(s.goalTarget) || Number(state.config?.goal?.target) || 500);
  const pct = Math.min(100, Math.round((progress / target) * 100));
  els.statGoalText.textContent = `${progress} / ${target}`;
  els.statGoalFill.style.width = `${pct}%`;

  if (document.activeElement !== els.inlineGoalTarget) {
    els.inlineGoalTarget.value = String(target);
  }
}

function getPinnedAudioSet() {
  const pads = state.config?.pads || [];
  const byAudio = new Map();
  const bySlug = new Map();
  for (const p of pads) {
    if (p.audioUrl) byAudio.set(p.audioUrl, p);
    if (p.myinstantsSlug) bySlug.set(p.myinstantsSlug, p);
  }
  return { byAudio, bySlug };
}

function renderPads() {
  const pads = state.config?.pads || [];
  els.padCount.textContent = `${pads.length} pinned`;
  if (els.pinnedTabCount) {
    els.pinnedTabCount.textContent = String(pads.length);
  }
  els.padGrid.innerHTML = "";

  for (const pad of pads) {
    const card = document.createElement("article");
    card.className = "pad-card";

    const tag = document.createElement("span");
    tag.className = "pad-tag-corner";
    tag.textContent = pad.emoji || "MEME";
    tag.style.background = pad.color || "#0645f5";
    card.appendChild(tag);

    const cornerBtns = document.createElement("div");
    cornerBtns.className = "pad-overlay-btns";

    const previewBtn = document.createElement("button");
    previewBtn.type = "button";
    previewBtn.className = "pad-corner-btn";
    previewBtn.title = "Preview sound locally";
    previewBtn.textContent = "Test";
    previewBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      void playAlertSound({
        soundId: pad.soundId,
        audioUrl: pad.audioUrl,
        volume: state.config?.volume ?? 0.85,
      });
    });
    cornerBtns.appendChild(previewBtn);

    if (!pad.builtin) {
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "pad-corner-btn";
      delBtn.title = "Delete custom pad";
      delBtn.textContent = "x";
      delBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        try {
          await api(`/api/pads/${encodeURIComponent(pad.id)}`, { method: "DELETE" });
          showToast(`Deleted: ${pad.name}`);
        } catch (err) {
          showToast(err.message);
        }
      });
      cornerBtns.appendChild(delBtn);
    }
    card.appendChild(cornerBtns);

    const fireBtn = document.createElement("button");
    fireBtn.type = "button";
    fireBtn.className = "pad-fire";
    fireBtn.addEventListener("click", async () => {
      card.classList.add("firing");
      setTimeout(() => card.classList.remove("firing"), 180);
      if (state.monitorAudio) {
        void playAlertSound({
          soundId: pad.soundId,
          audioUrl: pad.audioUrl,
          volume: state.config?.volume ?? 0.85,
        });
      }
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

    if (pad.mediaType === "image" && pad.mediaUrl) {
      const img = document.createElement("img");
      img.src = pad.mediaUrl;
      img.alt = pad.name;
      img.className = "pad-thumb";
      fireBtn.appendChild(img);
    } else {
      const iconWrap = document.createElement("div");
      iconWrap.className = "pad-icon";
      iconWrap.innerHTML = getMemeSvg(pad.mediaId || pad.soundId, pad.color);
      fireBtn.appendChild(iconWrap);
    }

    const name = document.createElement("div");
    name.className = "pad-name";
    name.textContent = pad.name;
    fireBtn.appendChild(name);

    const hint = document.createElement("div");
    hint.className = "pad-hint";
    hint.textContent = pad.triggerHint || "Manual";
    fireBtn.appendChild(hint);

    card.appendChild(fireBtn);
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
  els.goalLabelDisplay.textContent = cfg.goal?.label || "Like Goal";
  els.goalLabelInput.value = cfg.goal?.label || "Like Goal";
  els.cooldownInput.value = String(cfg.cooldownMs ?? 2500);
  els.likeStepInput.value = String(cfg.likeMilestoneStep ?? 50);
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
    empty.textContent = "Tap any pad or hit a test button to fire live alerts.";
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
  renderInstants();
}

async function saveLikeGoalTarget(rawTarget) {
  const target = Math.max(10, Math.round(Number(rawTarget) || 500));
  els.inlineGoalTarget.value = String(target);
  try {
    await api("/api/config", {
      method: "PUT",
      body: JSON.stringify({ goal: { target, step: target } }),
    });
    showToast(`Like Goal set to ${target}`);
  } catch (err) {
    showToast(err.message);
  }
}

// Connection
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

// Inline Like Goal Form & Presets
els.goalForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  await saveLikeGoalTarget(els.inlineGoalTarget.value);
});

document.querySelectorAll("[data-goal]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    await saveLikeGoalTarget(btn.getAttribute("data-goal"));
  });
});

// Quick Volume & Toggles (instant save)
let volumeTimer = null;
els.volumeRange.addEventListener("input", () => {
  els.volumeReadout.textContent = `${els.volumeRange.value}%`;
  if (volumeTimer) clearTimeout(volumeTimer);
  volumeTimer = setTimeout(() => {
    void api("/api/config", {
      method: "PUT",
      body: JSON.stringify({ volume: Number(els.volumeRange.value) / 100 }),
    });
  }, 180);
});

els.autoReactToggle.addEventListener("change", () => {
  void api("/api/config", {
    method: "PUT",
    body: JSON.stringify({ autoReactEnabled: els.autoReactToggle.checked }),
  });
  showToast(els.autoReactToggle.checked ? "Auto-React ON" : "Auto-React OFF");
});

els.goalEnabledToggle.addEventListener("change", () => {
  void api("/api/config", {
    method: "PUT",
    body: JSON.stringify({ goal: { enabled: els.goalEnabledToggle.checked } }),
  });
  showToast(els.goalEnabledToggle.checked ? "Goal Bar shown" : "Goal Bar hidden");
});

els.radarToggle.addEventListener("change", () => {
  void api("/api/config", {
    method: "PUT",
    body: JSON.stringify({ fhiloRadarEnabled: els.radarToggle.checked }),
  });
  showToast(els.radarToggle.checked ? "Fhilo Radar ON" : "Fhilo Radar OFF");
});

// Stats & Simulators
els.resetStatsBtn.addEventListener("click", async () => {
  await api("/api/stats/reset", { method: "POST" });
  showToast("Stats reset");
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
  showToast("Skipped alert");
});

els.clearBtn.addEventListener("click", async () => {
  await api("/api/queue/clear", { method: "POST" });
  showToast("Queue cleared");
});

// Settings & Rules Modal
function openSettings() {
  els.settingsModal.hidden = false;
}
function closeSettings() {
  els.settingsModal.hidden = true;
}

els.openSettingsBtn.addEventListener("click", openSettings);
els.closeSettingsBtn.addEventListener("click", closeSettings);
els.cancelSettingsBtn.addEventListener("click", closeSettings);
els.settingsModal.addEventListener("click", (e) => {
  if (e.target === els.settingsModal) closeSettings();
});

els.saveSettingsBtn.addEventListener("click", async () => {
  const rules = {};
  els.rulesList.querySelectorAll(".rule-row").forEach((row) => {
    const key = row.dataset.ruleKey;
    const enabled = row.querySelector('[data-field="enabled"]').checked;
    const padId = row.querySelector('[data-field="padId"]').value;
    rules[key] = { enabled, padId };
  });

  try {
    await api("/api/config", {
      method: "PUT",
      body: JSON.stringify({
        cooldownMs: Number(els.cooldownInput.value),
        likeMilestoneStep: Number(els.likeStepInput.value),
        goal: { label: els.goalLabelInput.value.trim() || "Like Goal" },
        rules,
      }),
    });
    closeSettings();
    showToast("Rules saved");
  } catch (err) {
    showToast(err.message);
  }
});

// Add Custom Pad Modal
function openModal() {
  els.padModal.hidden = false;
  els.padNameInput.focus();
}
function closeModal() {
  els.padModal.hidden = true;
  els.addPadForm.reset();
  els.padEmojiInput.value = "MEME";
  els.padDurationInput.value = "3000";
  els.padMediaStatus.textContent = "Optional starter graphic fallback";
  els.padAudioStatus.textContent = "Overrides built-in sound";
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
        durationMs: Number(els.padDurationInput.value) || 3000,
        triggerHint: "Custom",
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

// --- MyInstants.com Full Soundboard ---

function setActiveTab(tab) {
  state.activeTab = tab === "pinned" ? "pinned" : "myinstants";
  const isMyInstants = state.activeTab === "myinstants";
  els.tabMyInstants.classList.toggle("active", isMyInstants);
  els.tabMyInstants.setAttribute("aria-selected", String(isMyInstants));
  els.tabPinned.classList.toggle("active", !isMyInstants);
  els.tabPinned.setAttribute("aria-selected", String(!isMyInstants));

  els.myInstantsView.hidden = !isMyInstants;
  els.pinnedView.hidden = isMyInstants;
  els.categoryBar.hidden = !isMyInstants;
  els.instantSearchForm.hidden = !isMyInstants;
  updateRegionSelectVisibility();
}

function updateRegionSelectVisibility() {
  const showRegion =
    state.activeTab === "myinstants" &&
    !state.myinstants.query &&
    state.myinstants.category === "trending";
  els.instantRegionSelect.hidden = !showRegion;
}

function renderCategories() {
  els.categoryBar.innerHTML = "";
  const activeCat = state.myinstants.query ? "" : state.myinstants.category;
  for (const cat of state.myinstants.categories) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `cat-pill${cat.id === activeCat ? " active" : ""}`;
    btn.textContent = cat.label;
    btn.addEventListener("click", () => {
      state.myinstants.query = "";
      els.instantSearchInput.value = "";
      els.instantSearchClear.hidden = true;
      state.myinstants.category = cat.id;
      setActiveTab("myinstants");
      renderCategories();
      void loadMyInstants({ reset: true });
    });
    els.categoryBar.appendChild(btn);
  }
  updateRegionSelectVisibility();
}

async function fireMyInstant(sound, cardEl) {
  if (cardEl) {
    cardEl.classList.add("firing");
    setTimeout(() => cardEl.classList.remove("firing"), 180);
  }
  if (state.monitorAudio) {
    void playAlertSound({
      soundId: "vine_boom",
      audioUrl: sound.audioUrl,
      volume: state.config?.volume ?? 0.85,
    });
  }
  try {
    await api("/api/trigger-instant", {
      method: "POST",
      body: JSON.stringify({
        name: sound.name,
        mp3Path: sound.mp3Path,
        audioUrl: sound.audioUrl,
        color: sound.color,
        slug: sound.slug,
      }),
    });
    showToast(`Fired: ${sound.name}`);
  } catch (err) {
    showToast(err.message);
  }
}

async function togglePinMyInstant(sound) {
  const { byAudio, bySlug } = getPinnedAudioSet();
  const existing = bySlug.get(sound.slug) || byAudio.get(sound.audioUrl);

  if (existing) {
    if (existing.builtin) {
      showToast(`Already in Pinned Deck: ${existing.name}`);
      return;
    }
    try {
      await api(`/api/pads/${encodeURIComponent(existing.id)}`, { method: "DELETE" });
      showToast(`Unpinned: ${sound.name}`);
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  try {
    await api("/api/pads", {
      method: "POST",
      body: JSON.stringify({
        name: sound.name.slice(0, 40),
        emoji: "SFX",
        caption: sound.name.slice(0, 120),
        soundId: "vine_boom",
        mediaId: "myinstants_btn",
        mediaType: "builtin",
        audioUrl: sound.audioUrl,
        color: sound.color || "#0645f5",
        durationMs: 3200,
        triggerHint: "MyInstants",
        myinstantsSlug: sound.slug,
      }),
    });
    showToast(`Pinned to Deck: ${sound.name}`);
  } catch (err) {
    showToast(err.message);
  }
}

function renderInstants() {
  if (!els.instantsGrid) return;
  const mi = state.myinstants;
  const { byAudio, bySlug } = getPinnedAudioSet();

  els.instantsGrid.innerHTML = "";

  if (mi.error && mi.items.length === 0) {
    const empty = document.createElement("div");
    empty.className = "instants-empty";
    empty.textContent = `Could not load sounds from myinstants.com (${mi.error}). Try again or switch to Pinned.`;
    els.instantsGrid.appendChild(empty);
  } else if (!mi.loading && mi.items.length === 0) {
    const empty = document.createElement("div");
    empty.className = "instants-empty";
    empty.textContent = mi.query
      ? `No sounds found on myinstants.com for "${mi.query}".`
      : "No sounds found in this feed.";
    els.instantsGrid.appendChild(empty);
  } else {
    const frag = document.createDocumentFragment();
    for (const sound of mi.items) {
      const pinnedPad = bySlug.get(sound.slug) || byAudio.get(sound.audioUrl);
      const card = document.createElement("article");
      card.className = `instant-card${pinnedPad ? " is-pinned" : ""}`;
      card.style.setProperty("--instant-color", sound.color || "#0645f5");

      const actions = document.createElement("div");
      actions.className = "instant-actions";

      const testBtn = document.createElement("button");
      testBtn.type = "button";
      testBtn.className = "pad-corner-btn";
      testBtn.title = "Preview sound locally";
      testBtn.textContent = "Test";
      testBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        void playAlertSound({
          soundId: "vine_boom",
          audioUrl: sound.audioUrl,
          volume: state.config?.volume ?? 0.85,
        });
      });

      const pinBtn = document.createElement("button");
      pinBtn.type = "button";
      pinBtn.className = `pad-corner-btn${pinnedPad ? " pinned-btn" : ""}`;
      pinBtn.title = pinnedPad ? "Pinned in My Deck (click to unpin)" : "Pin to My Deck & Rules";
      pinBtn.textContent = pinnedPad ? "Pinned" : "+ Pin";
      pinBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        void togglePinMyInstant(sound);
      });

      actions.appendChild(testBtn);
      actions.appendChild(pinBtn);
      card.appendChild(actions);

      const fireBtn = document.createElement("button");
      fireBtn.type = "button";
      fireBtn.className = "instant-fire";
      fireBtn.title = `Fire "${sound.name}" live on overlay`;
      fireBtn.addEventListener("click", () => {
        void fireMyInstant(sound, card);
      });

      const orb = document.createElement("span");
      orb.className = "instant-orb";
      orb.setAttribute("aria-hidden", "true");
      fireBtn.appendChild(orb);

      const nameEl = document.createElement("div");
      nameEl.className = "instant-name";
      nameEl.textContent = sound.name;
      fireBtn.appendChild(nameEl);

      card.appendChild(fireBtn);
      frag.appendChild(card);
    }
    els.instantsGrid.appendChild(frag);
  }

  const activeCatLabel =
    mi.categories.find((c) => c.id === mi.category)?.label || "Trending";
  const scopeLabel = mi.query
    ? `search "${mi.query}"`
    : mi.category === "trending"
      ? `${activeCatLabel} (${mi.region.toUpperCase()})`
      : activeCatLabel;

  if (mi.loading) {
    els.instantsStatus.textContent =
      mi.items.length > 0
        ? `Loaded ${mi.items.length} sounds from ${scopeLabel} · Loading more...`
        : `Loading ${scopeLabel} from myinstants.com...`;
  } else if (mi.error) {
    els.instantsStatus.textContent = `Error loading ${scopeLabel}`;
  } else {
    els.instantsStatus.textContent = `Showing ${mi.items.length} sounds from ${scopeLabel}${
      mi.hasMore ? " · Scroll or click Load More for more" : ""
    }`;
  }

  els.loadMoreInstantsBtn.hidden = mi.loading || !mi.hasMore;
}

async function loadMyInstants({ reset = false } = {}) {
  const mi = state.myinstants;
  if (mi.loading && !reset) return;

  const nextPage = reset ? 1 : mi.page + 1;
  const seq = ++mi.fetchSeq;
  mi.loading = true;
  mi.error = null;
  if (reset) {
    mi.page = 1;
    mi.items = [];
    mi.hasMore = false;
    if (els.myInstantsView) els.myInstantsView.scrollTop = 0;
  }
  renderInstants();

  const params = new URLSearchParams();
  if (mi.query) {
    params.set("q", mi.query);
  } else {
    params.set("category", mi.category);
    if (mi.category === "trending") {
      params.set("region", mi.region);
    }
  }
  params.set("page", String(nextPage));

  try {
    const data = await api(`/api/myinstants/sounds?${params.toString()}`);
    if (seq !== mi.fetchSeq) return;
    const incoming = Array.isArray(data.items) ? data.items : [];
    const seen = new Set(mi.items.map((x) => x.mp3Path));
    const unique = incoming.filter((x) => !seen.has(x.mp3Path));
    mi.items = reset ? unique : [...mi.items, ...unique];
    mi.page = data.page || nextPage;
    mi.hasMore = Boolean(data.hasMore) && unique.length > 0;
  } catch (err) {
    if (seq !== mi.fetchSeq) return;
    mi.error = err.message || "Network error";
    mi.hasMore = false;
  } finally {
    if (seq === mi.fetchSeq) {
      mi.loading = false;
      renderInstants();
    }
  }
}

// MyInstants toolbar bindings
els.tabMyInstants.addEventListener("click", () => setActiveTab("myinstants"));
els.tabPinned.addEventListener("click", () => setActiveTab("pinned"));

let searchDebounce = null;
els.instantSearchInput.addEventListener("input", () => {
  const val = els.instantSearchInput.value.trim();
  els.instantSearchClear.hidden = !val;
  if (searchDebounce) clearTimeout(searchDebounce);
  searchDebounce = setTimeout(() => {
    state.myinstants.query = val;
    renderCategories();
    void loadMyInstants({ reset: true });
  }, 360);
});

els.instantSearchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (searchDebounce) clearTimeout(searchDebounce);
  const val = els.instantSearchInput.value.trim();
  els.instantSearchClear.hidden = !val;
  state.myinstants.query = val;
  setActiveTab("myinstants");
  renderCategories();
  void loadMyInstants({ reset: true });
});

els.instantSearchClear.addEventListener("click", () => {
  if (searchDebounce) clearTimeout(searchDebounce);
  els.instantSearchInput.value = "";
  els.instantSearchClear.hidden = true;
  state.myinstants.query = "";
  renderCategories();
  void loadMyInstants({ reset: true });
});

els.instantRegionSelect.value = state.myinstants.region;
els.instantRegionSelect.addEventListener("change", () => {
  state.myinstants.region = els.instantRegionSelect.value;
  localStorage.setItem("tlb_myinstants_region", state.myinstants.region);
  void loadMyInstants({ reset: true });
});

els.deckMonitorToggle.checked = state.monitorAudio;
els.deckMonitorToggle.addEventListener("change", () => {
  state.monitorAudio = els.deckMonitorToggle.checked;
  localStorage.setItem("tlb_monitor_audio", state.monitorAudio ? "1" : "0");
  showToast(state.monitorAudio ? "Deck audio monitor ON" : "Deck audio monitor OFF");
});

els.stopAudioBtn.addEventListener("click", async () => {
  stopAllSounds();
  try {
    await api("/api/audio/stop", { method: "POST" });
    showToast("Stopped all sounds");
  } catch (err) {
    showToast(err.message);
  }
});

els.loadMoreInstantsBtn.addEventListener("click", () => {
  void loadMyInstants({ reset: false });
});

if ("IntersectionObserver" in window && els.instantsSentinel && els.myInstantsView) {
  const observer = new IntersectionObserver(
    (entries) => {
      if (
        entries.some((e) => e.isIntersecting) &&
        state.activeTab === "myinstants" &&
        state.myinstants.hasMore &&
        !state.myinstants.loading
      ) {
        void loadMyInstants({ reset: false });
      }
    },
    { root: els.myInstantsView, rootMargin: "220px" }
  );
  observer.observe(els.instantsSentinel);
}

async function initMyInstants() {
  renderCategories();
  try {
    const meta = await api("/api/myinstants/meta");
    if (Array.isArray(meta.categories) && meta.categories.length > 0) {
      state.myinstants.categories = meta.categories;
      renderCategories();
    }
  } catch {
    // Keep fallback category list
  }
  await loadMyInstants({ reset: true });
}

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
setActiveTab("myinstants");
void initMyInstants();
connectWs();
