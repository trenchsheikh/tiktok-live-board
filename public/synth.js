// Web Audio API synthesizer for 18 punchy funny/animal/meme sounds + custom MP3/WAV playback.
let audioCtx = null;
let synthMaster = null;

function ensureCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  return audioCtx;
}

function getSynthOut(ctx) {
  if (!synthMaster) {
    synthMaster = ctx.createGain();
    synthMaster.gain.setValueAtTime(1, ctx.currentTime);
    synthMaster.connect(ctx.destination);
  }
  return synthMaster;
}

function cutSynthMaster() {
  if (synthMaster) {
    try {
      synthMaster.gain.cancelScheduledValues(0);
      synthMaster.gain.value = 0;
      synthMaster.disconnect();
    } catch {
      // Ignore cleanup errors
    }
    synthMaster = null;
  }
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
  g.connect(getSynthOut(ctx));
  return g;
}

function makeNoiseBuffer(ctx, durationSec) {
  const size = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

// --- Funny Animal Sounds ---

function synthDogBark(ctx, vol) {
  const now = ctx.currentTime;
  [0, 0.24].forEach((offset, idx) => {
    const t = now + offset;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    const startF = idx === 0 ? 520 : 590;
    osc.frequency.setValueAtTime(startF, t);
    osc.frequency.exponentialRampToValueAtTime(160, t + 0.14);
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(920, t);
    filter.frequency.exponentialRampToValueAtTime(420, t + 0.14);
    filter.Q.setValueAtTime(2.6, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, vol * 0.52), t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(filter).connect(gain).connect(getSynthOut(ctx));
    osc.start(t);
    osc.stop(t + 0.18);

    // Snappy throat puff noise
    const noise = ctx.createBufferSource();
    noise.buffer = makeNoiseBuffer(ctx, 0.14);
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = "bandpass";
    nFilter.frequency.setValueAtTime(1400, t);
    nFilter.Q.setValueAtTime(1.5, t);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(Math.max(0.001, vol * 0.2), t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    noise.connect(nFilter).connect(nGain).connect(getSynthOut(ctx));
    noise.start(t);
  });
}

function synthCowMoo(ctx, vol) {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(118, now);
  osc.frequency.linearRampToValueAtTime(148, now + 0.28);
  osc.frequency.linearRampToValueAtTime(126, now + 0.95);
  osc.frequency.exponentialRampToValueAtTime(92, now + 1.35);

  lfo.frequency.setValueAtTime(5.2, now);
  lfoGain.gain.setValueAtTime(4.5, now);
  lfo.connect(lfoGain).connect(osc.frequency);

  filter.type = "bandpass";
  filter.frequency.setValueAtTime(300, now);
  filter.frequency.linearRampToValueAtTime(520, now + 0.35);
  filter.frequency.linearRampToValueAtTime(280, now + 1.3);
  filter.Q.setValueAtTime(4.2, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(Math.max(0.001, vol * 0.72), now + 0.14);
  gain.gain.setValueAtTime(Math.max(0.001, vol * 0.68), now + 0.95);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 1.42);

  osc.connect(filter).connect(gain).connect(getSynthOut(ctx));
  osc.start(now);
  lfo.start(now);
  osc.stop(now + 1.46);
  lfo.stop(now + 1.46);
}

function synthCatMeow(ctx, vol) {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = "sawtooth";
  osc2.type = "triangle";
  osc.frequency.setValueAtTime(460, now);
  osc.frequency.exponentialRampToValueAtTime(860, now + 0.22);
  osc.frequency.linearRampToValueAtTime(640, now + 0.45);
  osc.frequency.exponentialRampToValueAtTime(390, now + 0.72);

  osc2.frequency.setValueAtTime(462, now);
  osc2.frequency.exponentialRampToValueAtTime(864, now + 0.22);
  osc2.frequency.linearRampToValueAtTime(644, now + 0.45);
  osc2.frequency.exponentialRampToValueAtTime(392, now + 0.72);

  filter.type = "bandpass";
  filter.frequency.setValueAtTime(1100, now);
  filter.frequency.linearRampToValueAtTime(1950, now + 0.25);
  filter.frequency.exponentialRampToValueAtTime(880, now + 0.7);
  filter.Q.setValueAtTime(3.4, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(Math.max(0.001, vol * 0.45), now + 0.08);
  gain.gain.setValueAtTime(Math.max(0.001, vol * 0.42), now + 0.45);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.76);

  osc.connect(filter);
  osc2.connect(filter);
  filter.connect(gain).connect(getSynthOut(ctx));
  osc.start(now);
  osc2.start(now);
  osc.stop(now + 0.8);
  osc2.stop(now + 0.8);
}

function synthFrogRibbit(ctx, vol) {
  const now = ctx.currentTime;
  [0, 0.3].forEach((offset) => {
    const t = now + offset;
    const carrier = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    carrier.type = "sawtooth";
    carrier.frequency.setValueAtTime(155, t);
    carrier.frequency.exponentialRampToValueAtTime(380, t + 0.14);

    mod.frequency.setValueAtTime(32, t);
    modGain.gain.setValueAtTime(85, t);
    mod.connect(modGain).connect(carrier.frequency);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(520, t);
    filter.frequency.exponentialRampToValueAtTime(1150, t + 0.14);
    filter.Q.setValueAtTime(4.5, t);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, vol * 0.56), t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);

    carrier.connect(filter).connect(gain).connect(getSynthOut(ctx));
    carrier.start(t);
    mod.start(t);
    carrier.stop(t + 0.21);
    mod.stop(t + 0.21);
  });
}

function synthDuckQuack(ctx, vol) {
  const now = ctx.currentTime;
  [0, 0.2].forEach((offset) => {
    const t = now + offset;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(290, t + 0.12);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(980, t);
    filter.frequency.exponentialRampToValueAtTime(640, t + 0.12);
    filter.Q.setValueAtTime(5.2, t);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, vol * 0.6), t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

    osc.connect(filter).connect(gain).connect(getSynthOut(ctx));
    osc.start(t);
    osc.stop(t + 0.16);
  });
}

function synthRoosterCrow(ctx, vol) {
  const now = ctx.currentTime;
  const steps = [
    { t: 0, f1: 620, f2: 760, d: 0.11 },
    { t: 0.12, f1: 720, f2: 680, d: 0.1 },
    { t: 0.24, f1: 860, f2: 980, d: 0.13 },
    { t: 0.39, f1: 1120, f2: 880, d: 0.52 },
  ];
  steps.forEach((s, idx) => {
    const t = now + s.t;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(s.f1, t);
    osc.frequency.linearRampToValueAtTime(s.f2, t + s.d);

    if (idx === 3) {
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      lfo.frequency.setValueAtTime(14, t);
      lfoG.gain.setValueAtTime(28, t);
      lfo.connect(lfoG).connect(osc.frequency);
      lfo.start(t);
      lfo.stop(t + s.d + 0.04);
    }

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1600, t);
    filter.Q.setValueAtTime(2.8, t);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, vol * 0.36), t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + s.d);

    osc.connect(filter).connect(gain).connect(getSynthOut(ctx));
    osc.start(t);
    osc.stop(t + s.d + 0.04);
  });
}

function synthGoatScream(ctx, vol) {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(490, now);
  osc.frequency.linearRampToValueAtTime(610, now + 0.12);
  osc.frequency.linearRampToValueAtTime(515, now + 0.85);
  osc.frequency.exponentialRampToValueAtTime(430, now + 1.05);

  lfo.frequency.setValueAtTime(24, now);
  lfoGain.gain.setValueAtTime(58, now);
  lfo.connect(lfoGain).connect(osc.frequency);

  filter.type = "bandpass";
  filter.frequency.setValueAtTime(1320, now);
  filter.Q.setValueAtTime(3.2, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(Math.max(0.001, vol * 0.42), now + 0.04);
  gain.gain.setValueAtTime(Math.max(0.001, vol * 0.38), now + 0.78);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 1.08);

  osc.connect(filter).connect(gain).connect(getSynthOut(ctx));
  osc.start(now);
  lfo.start(now);
  osc.stop(now + 1.12);
  lfo.stop(now + 1.12);
}

// --- Comedy & Meme Sounds ---

function synthFartPoot(ctx, vol) {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(84, now);
  osc.frequency.linearRampToValueAtTime(62, now + 0.25);
  osc.frequency.exponentialRampToValueAtTime(40, now + 0.65);

  lfo.frequency.setValueAtTime(18, now);
  lfoGain.gain.setValueAtTime(0.32, now);
  lfo.connect(lfoGain).connect(gain.gain);

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(280, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(Math.max(0.001, vol * 0.52), now + 0.03);
  gain.gain.setValueAtTime(Math.max(0.001, vol * 0.46), now + 0.42);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);

  osc.connect(filter).connect(gain).connect(getSynthOut(ctx));
  osc.start(now);
  lfo.start(now);
  osc.stop(now + 0.72);
  lfo.stop(now + 0.72);
}

function synthSadTrombone(ctx, vol) {
  const now = ctx.currentTime;
  const notes = [
    { t: 0, f: 293.66, d: 0.34, slide: false },
    { t: 0.36, f: 277.18, d: 0.34, slide: false },
    { t: 0.72, f: 261.63, d: 0.34, slide: false },
    { t: 1.08, f: 246.94, d: 0.85, slide: true },
  ];
  notes.forEach((n) => {
    const t = now + n.t;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(n.f, t);
    if (n.slide) {
      osc.frequency.exponentialRampToValueAtTime(n.f * 0.88, t + n.d);
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      lfo.frequency.setValueAtTime(6, t);
      lfoG.gain.setValueAtTime(6, t);
      lfo.connect(lfoG).connect(osc.frequency);
      lfo.start(t);
      lfo.stop(t + n.d + 0.05);
    }
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(980, t);
    filter.frequency.exponentialRampToValueAtTime(420, t + n.d);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, vol * 0.32), t + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, t + n.d);
    osc.connect(filter).connect(gain).connect(getSynthOut(ctx));
    osc.start(t);
    osc.stop(t + n.d + 0.05);
  });
}

function synthBoing(ctx, vol) {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const lfo = ctx.createOscillator();
  const lfoG = ctx.createGain();
  const gain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(190, now);
  osc.frequency.exponentialRampToValueAtTime(520, now + 0.25);
  osc.frequency.exponentialRampToValueAtTime(340, now + 0.65);

  lfo.frequency.setValueAtTime(14, now);
  lfoG.gain.setValueAtTime(95, now);
  lfoG.gain.exponentialRampToValueAtTime(8, now + 0.68);
  lfo.connect(lfoG).connect(osc.frequency);

  gain.gain.setValueAtTime(Math.max(0.001, vol * 0.62), now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);

  osc.connect(gain).connect(getSynthOut(ctx));
  osc.start(now);
  lfo.start(now);
  osc.stop(now + 0.76);
  lfo.stop(now + 0.76);
}

// --- Classic Stream Sounds ---

function synthVineBoom(ctx, vol) {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(118, now);
  osc.frequency.exponentialRampToValueAtTime(34, now + 0.42);
  gain.gain.setValueAtTime(Math.max(0.001, vol * 0.95), now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
  osc.connect(gain).connect(getSynthOut(ctx));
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
      osc.connect(filter).connect(gain).connect(getSynthOut(ctx));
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
    osc.connect(gain).connect(getSynthOut(ctx));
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
    osc.connect(gain).connect(getSynthOut(ctx));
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
    osc.connect(gain).connect(getSynthOut(ctx));
    osc.start(now + offset);
    osc.stop(now + offset + 0.48);
  });
}

function synthCrowdCheer(ctx, vol) {
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(f, now + i * 0.05);
    gain.gain.setValueAtTime(0.001, now + i * 0.05);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, vol * 0.2), now + i * 0.05 + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
    osc.connect(gain).connect(getSynthOut(ctx));
    osc.start(now + i * 0.05);
    osc.stop(now + 1.1);
  });
  const noise = ctx.createBufferSource();
  noise.buffer = makeNoiseBuffer(ctx, 0.9);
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
    osc.connect(filter).connect(gain).connect(getSynthOut(ctx));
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
  osc.connect(filter).connect(gain).connect(getSynthOut(ctx));
  osc.start(now);
  osc.stop(now + 0.6);
}

const SYNTH_MAP = {
  dog_bark: synthDogBark,
  cow_moo: synthCowMoo,
  cat_meow: synthCatMeow,
  frog_ribbit: synthFrogRibbit,
  duck_quack: synthDuckQuack,
  rooster_crow: synthRoosterCrow,
  goat_scream: synthGoatScream,
  fart_poot: synthFartPoot,
  sad_trombone: synthSadTrombone,
  boing: synthBoing,
  vine_boom: synthVineBoom,
  airhorn: synthAirhorn,
  bruh_drop: synthBruhDrop,
  level_up: synthLevelUp,
  coin_combo: synthCoinCombo,
  crowd_cheer: synthCrowdCheer,
  radar_ping: synthRadarPing,
  dramatic_sting: synthDramaticSting,
};

const activeAudios = new Set();
let playSequence = 0;

function killAudioElement(audio) {
  try {
    audio.pause();
    audio.currentTime = 0;
    audio.removeAttribute("src");
    audio.load();
  } catch {
    // Ignore audio cleanup errors
  }
  activeAudios.delete(audio);
}

export function stopAllSounds() {
  playSequence += 1;
  cutSynthMaster();
  for (const audio of [...activeAudios]) {
    killAudioElement(audio);
  }
  activeAudios.clear();
}

export async function playAlertSound({ soundId, audioUrl, volume = 0.85, interrupt = true }) {
  const vol = Math.min(1, Math.max(0, Number(volume) || 0));
  if (interrupt) {
    stopAllSounds();
  }
  const mySeq = playSequence;
  if (vol === 0 || soundId === "none") return true;

  if (audioUrl) {
    const audio = new Audio(audioUrl);
    audio.volume = vol;
    audio.preload = "auto";
    activeAudios.add(audio);
    const cleanup = () => activeAudios.delete(audio);
    audio.addEventListener("ended", cleanup, { once: true });
    audio.addEventListener("error", cleanup, { once: true });

    try {
      await audio.play();
      // If another sound was triggered while this one was loading, immediately abort this one
      if (mySeq !== playSequence) {
        killAudioElement(audio);
        return true;
      }
      return true;
    } catch {
      killAudioElement(audio);
      if (mySeq !== playSequence) {
        return true;
      }
      // Fall back to synthesized sound below instead of failing silently
    }
  }

  if (mySeq !== playSequence) return true;
  const fn = SYNTH_MAP[soundId] || SYNTH_MAP.vine_boom;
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
  if (mySeq !== playSequence) return true;
  if (ctx.state !== "running") return false;
  fn(ctx, vol);
  return true;
}

export const BUILTIN_SOUND_OPTIONS = [
  { id: "dog_bark", label: "Dog Bark" },
  { id: "cow_moo", label: "Cow Moo" },
  { id: "cat_meow", label: "Cat Meow" },
  { id: "frog_ribbit", label: "Frog Ribbit" },
  { id: "duck_quack", label: "Duck Quack" },
  { id: "rooster_crow", label: "Rooster Crow" },
  { id: "goat_scream", label: "Goat Scream" },
  { id: "fart_poot", label: "Fart Poot" },
  { id: "sad_trombone", label: "Sad Trombone" },
  { id: "boing", label: "Cartoon Boing" },
  { id: "vine_boom", label: "Vine Boom" },
  { id: "airhorn", label: "MLG Airhorn" },
  { id: "bruh_drop", label: "Bruh Drop" },
  { id: "level_up", label: "Level Up" },
  { id: "coin_combo", label: "Coin Combo" },
  { id: "crowd_cheer", label: "Crowd Cheer" },
  { id: "radar_ping", label: "Radar Ping" },
  { id: "dramatic_sting", label: "Dramatic Sting" },
  { id: "none", label: "Silent (visual only)" },
];
