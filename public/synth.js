// Web Audio API synthesizer for 8 punchy starter sound effects + custom MP3/WAV playback.
let audioCtx = null;

function ensureCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  return audioCtx;
}

export function isAudioUnlocked() {
  return Boolean(audioCtx && audioCtx.state === "running");
}

export async function unlockAudio() {
  const ctx = ensureCtx();
  if (!ctx) return false;
  if (ctx.state === "suspended") {
    try {
      await ctx.resume();
    } catch {
      return false;
    }
  }
  return ctx.state === "running";
}

function makeGain(ctx, volume, peak = 0.8) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(Math.max(0.0001, volume * peak), ctx.currentTime);
  g.connect(ctx.destination);
  return g;
}

function synthVineBoom(ctx, vol) {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(118, now);
  osc.frequency.exponentialRampToValueAtTime(34, now + 0.42);
  gain.gain.setValueAtTime(Math.max(0.001, vol * 0.95), now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.9);
}

function synthAirhorn(ctx, vol) {
  const now = ctx.currentTime;
  const blasts = [0, 0.22, 0.44];
  const freqs = [440, 446, 554.37, 659.25];
  blasts.forEach((offset, idx) => {
    const dur = idx === 2 ? 0.52 : 0.16;
    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(f, now + offset);
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1100, now + offset);
      filter.Q.setValueAtTime(1.4, now + offset);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(Math.max(0.001, vol * 0.13), now + offset + 0.015);
      gain.gain.setValueAtTime(Math.max(0.001, vol * 0.12), now + offset + dur - 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + dur + 0.02);
    });
  });
}

function synthLevelUp(ctx, vol) {
  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, i) => {
    const t = now + i * 0.075;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, vol * 0.35), t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.3);
  });
}

function synthCoinCombo(ctx, vol) {
  const now = ctx.currentTime;
  [987.77, 1318.51].forEach((freq, i) => {
    const t = now + i * 0.065;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(Math.max(0.001, vol * 0.16), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.24);
  });
}

function synthRadarPing(ctx, vol) {
  const now = ctx.currentTime;
  [0, 0.22].forEach((offset, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(idx === 0 ? 1174 : 1568, now + offset);
    gain.gain.setValueAtTime(Math.max(0.001, vol * 0.28), now + offset);
    gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.45);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.48);
  });
}

function synthCrowdCheer(ctx, vol) {
  const now = ctx.currentTime;
  // Bright fanfare chord + filtered noise burst
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(f, now + i * 0.05);
    gain.gain.setValueAtTime(0.001, now + i * 0.05);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, vol * 0.2), now + i * 0.05 + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now + i * 0.05);
    osc.stop(now + 1.1);
  });

  const bufferSize = ctx.sampleRate * 0.9;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.4;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(1400, now);
  filter.Q.setValueAtTime(0.8, now);
  const gain = makeGain(ctx, vol, 0.24);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
  noise.connect(filter).connect(gain);
  noise.start(now);
}

function synthDramaticSting(ctx, vol) {
  const now = ctx.currentTime;
  [146.83, 220, 293.66].forEach((f) => {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 0.96, now + 0.9);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.9);
    gain.gain.setValueAtTime(Math.max(0.001, vol * 0.24), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.05);
  });
}

function synthBruhDrop(ctx, vol) {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(165, now);
  osc.frequency.exponentialRampToValueAtTime(88, now + 0.48);
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(520, now);
  gain.gain.setValueAtTime(Math.max(0.001, vol * 0.36), now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
  osc.connect(filter).connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.6);
}

const SYNTH_MAP = {
  vine_boom: synthVineBoom,
  airhorn: synthAirhorn,
  level_up: synthLevelUp,
  coin_combo: synthCoinCombo,
  radar_ping: synthRadarPing,
  crowd_cheer: synthCrowdCheer,
  dramatic_sting: synthDramaticSting,
  bruh_drop: synthBruhDrop,
};

export async function playAlertSound({ soundId, audioUrl, volume = 0.85 }) {
  const vol = Math.min(1, Math.max(0, Number(volume) || 0));
  if (vol === 0 || soundId === "none") return true;

  if (audioUrl) {
    try {
      const audio = new Audio(audioUrl);
      audio.volume = vol;
      await audio.play();
      return true;
    } catch {
      return false;
    }
  }

  const fn = SYNTH_MAP[soundId];
  if (!fn) return true;
  const ctx = ensureCtx();
  if (!ctx) return false;
  if (ctx.state === "suspended") {
    try {
      await ctx.resume();
    } catch {
      return false;
    }
  }
  if (ctx.state !== "running") return false;
  fn(ctx, vol);
  return true;
}

export const BUILTIN_SOUND_OPTIONS = [
  { id: "vine_boom", label: "Vine Boom" },
  { id: "airhorn", label: "MLG Airhorn" },
  { id: "level_up", label: "Level Up" },
  { id: "coin_combo", label: "Coin Combo" },
  { id: "radar_ping", label: "Radar Ping" },
  { id: "crowd_cheer", label: "Crowd Cheer" },
  { id: "dramatic_sting", label: "Dramatic Sting" },
  { id: "bruh_drop", label: "Bruh Drop" },
  { id: "none", label: "Silent (visual only)" },
];
