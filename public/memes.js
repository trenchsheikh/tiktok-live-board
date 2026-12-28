// Crisp animated SVG meme graphics for built-in sounds + uploaded GIF/video renderer.
const BUILTIN_SVGS = {
  dog_bark: `
    <svg viewBox="0 0 120 120" class="meme-svg meme-bounce" aria-hidden="true">
      <ellipse cx="28" cy="54" rx="14" ry="26" transform="rotate(14 28 54)" fill="#172554"/>
      <ellipse cx="92" cy="54" rx="14" ry="26" transform="rotate(-14 92 54)" fill="#172554"/>
      <circle cx="60" cy="60" r="34" fill="#eef3ff" stroke="#0645f5" stroke-width="5"/>
      <circle cx="47" cy="54" r="5" fill="#0b1224"/>
      <circle cx="73" cy="54" r="5" fill="#0b1224"/>
      <ellipse cx="60" cy="68" rx="9" ry="7" fill="#0b1224"/>
      <path d="M52 78 Q60 88 68 78" fill="none" stroke="#0645f5" stroke-width="5" stroke-linecap="round"/>
      <path d="M98 30 L110 22 M102 42 L114 40" stroke="#0645f5" stroke-width="4" stroke-linecap="round"/>
    </svg>`,
  cow_moo: `
    <svg viewBox="0 0 120 120" class="meme-svg meme-wobble" aria-hidden="true">
      <path d="M32 34 Q24 18 40 24" fill="none" stroke="#93b4ff" stroke-width="6" stroke-linecap="round"/>
      <path d="M88 34 Q96 18 80 24" fill="none" stroke="#93b4ff" stroke-width="6" stroke-linecap="round"/>
      <rect x="26" y="30" width="68" height="62" rx="22" fill="#ffffff" stroke="#0645f5" stroke-width="5"/>
      <circle cx="40" cy="46" r="10" fill="#0b1224"/>
      <circle cx="80" cy="58" r="8" fill="#0b1224"/>
      <circle cx="46" cy="56" r="4.5" fill="#0b1224"/>
      <circle cx="74" cy="56" r="4.5" fill="#0b1224"/>
      <rect x="34" y="68" width="52" height="24" rx="12" fill="#dbeafe" stroke="#0645f5" stroke-width="3"/>
      <circle cx="50" cy="80" r="4" fill="#0b1224"/>
      <circle cx="70" cy="80" r="4" fill="#0b1224"/>
    </svg>`,
  cat_meow: `
    <svg viewBox="0 0 120 120" class="meme-svg meme-bounce" aria-hidden="true">
      <polygon points="30,52 26,20 52,36" fill="#0645f5"/>
      <polygon points="90,52 94,20 68,36" fill="#0645f5"/>
      <circle cx="60" cy="64" r="32" fill="#eef3ff" stroke="#0645f5" stroke-width="5"/>
      <circle cx="47" cy="58" r="5" fill="#0b1224"/>
      <circle cx="73" cy="58" r="5" fill="#0b1224"/>
      <polygon points="60,66 54,72 66,72" fill="#0645f5"/>
      <path d="M20 64 H38 M20 72 H38 M82 64 H100 M82 72 H100" stroke="#0b1224" stroke-width="3" stroke-linecap="round"/>
      <path d="M52 78 Q60 84 68 78" fill="none" stroke="#0b1224" stroke-width="3.5" stroke-linecap="round"/>
    </svg>`,
  frog_ribbit: `
    <svg viewBox="0 0 120 120" class="meme-svg meme-pop" aria-hidden="true">
      <circle cx="38" cy="36" r="14" fill="#0645f5"/>
      <circle cx="82" cy="36" r="14" fill="#0645f5"/>
      <circle cx="38" cy="36" r="6" fill="#ffffff"/>
      <circle cx="82" cy="36" r="6" fill="#ffffff"/>
      <circle cx="38" cy="36" r="3" fill="#0b1224"/>
      <circle cx="82" cy="36" r="3" fill="#0b1224"/>
      <ellipse cx="60" cy="68" rx="40" ry="30" fill="#2563eb"/>
      <path d="M36 72 Q60 88 84 72" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>
      <circle cx="34" cy="68" r="6" fill="#93b4ff" opacity="0.7"/>
      <circle cx="86" cy="68" r="6" fill="#93b4ff" opacity="0.7"/>
    </svg>`,
  duck_quack: `
    <svg viewBox="0 0 120 120" class="meme-svg meme-wobble" aria-hidden="true">
      <circle cx="56" cy="56" r="30" fill="#ffffff" stroke="#0645f5" stroke-width="5"/>
      <circle cx="48" cy="48" r="5" fill="#0b1224"/>
      <circle cx="64" cy="48" r="5" fill="#0b1224"/>
      <ellipse cx="78" cy="64" rx="22" ry="11" fill="#0645f5"/>
      <line x1="62" y1="64" x2="96" y2="64" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
      <path d="M52 24 Q60 12 68 24" fill="none" stroke="#0645f5" stroke-width="5" stroke-linecap="round"/>
    </svg>`,
  rooster_crow: `
    <svg viewBox="0 0 120 120" class="meme-svg meme-shake" aria-hidden="true">
      <path d="M44 34 C44 18 56 18 58 28 C62 16 74 18 72 34 Z" fill="#0645f5"/>
      <circle cx="58" cy="60" r="28" fill="#eef3ff" stroke="#0645f5" stroke-width="5"/>
      <circle cx="50" cy="54" r="4.5" fill="#0b1224"/>
      <polygon points="84,54 106,62 84,70" fill="#0645f5"/>
      <path d="M18 44 L30 50 M14 60 L28 60 M18 76 L30 70" stroke="#93b4ff" stroke-width="4" stroke-linecap="round"/>
    </svg>`,
  goat_scream: `
    <svg viewBox="0 0 120 120" class="meme-svg meme-shake" aria-hidden="true">
      <path d="M36 32 Q24 14 48 22" fill="none" stroke="#0b1224" stroke-width="6" stroke-linecap="round"/>
      <path d="M84 32 Q96 14 72 22" fill="none" stroke="#0b1224" stroke-width="6" stroke-linecap="round"/>
      <rect x="30" y="30" width="60" height="62" rx="20" fill="#ffffff" stroke="#0645f5" stroke-width="5"/>
      <circle cx="46" cy="49" r="5" fill="#0b1224"/>
      <circle cx="74" cy="49" r="5" fill="#0b1224"/>
      <ellipse cx="60" cy="72" rx="14" ry="12" fill="#0645f5"/>
      <text x="60" y="76" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="900" font-family="Inter,Arial,sans-serif">AHH</text>
    </svg>`,
  fart_poot: `
    <svg viewBox="0 0 120 120" class="meme-svg meme-pop" aria-hidden="true">
      <circle cx="42" cy="64" r="22" fill="#93b4ff"/>
      <circle cx="64" cy="52" r="24" fill="#60a5fa"/>
      <circle cx="80" cy="68" r="20" fill="#0645f5"/>
      <path d="M18 68 Q32 60 44 68" fill="none" stroke="#0b1224" stroke-width="4" stroke-linecap="round"/>
      <text x="62" y="64" text-anchor="middle" fill="#ffffff" font-size="16" font-weight="900" font-family="Inter,Arial,sans-serif">POOT</text>
    </svg>`,
  sad_trombone: `
    <svg viewBox="0 0 120 120" class="meme-svg meme-wobble" aria-hidden="true">
      <rect x="20" y="42" width="54" height="10" rx="5" fill="#0645f5"/>
      <rect x="30" y="64" width="64" height="10" rx="5" fill="#0b1224"/>
      <path d="M22 47 C10 47 10 69 22 69" fill="none" stroke="#0645f5" stroke-width="6"/>
      <polygon points="72,34 102,22 102,68 72,56" fill="#0645f5"/>
      <circle cx="96" cy="84" r="5" fill="#93b4ff"/>
      <circle cx="82" cy="96" r="4" fill="#60a5fa"/>
    </svg>`,
  boing: `
    <svg viewBox="0 0 120 120" class="meme-svg meme-bounce" aria-hidden="true">
      <path d="M24 88 Q42 26 52 84 Q66 20 76 84 Q88 28 98 86" fill="none" stroke="#0645f5" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="60" cy="24" r="10" fill="#0b1224"/>
    </svg>`,
  vine_boom: `
    <svg viewBox="0 0 120 120" class="meme-svg meme-boom" aria-hidden="true">
      <circle cx="60" cy="60" r="48" fill="#0645f5" opacity="0.18"/>
      <polygon points="60,10 73,42 108,38 82,62 98,96 64,78 40,106 42,71 12,56 44,44" fill="#0645f5"/>
      <text x="60" y="67" text-anchor="middle" fill="#ffffff" font-size="22" font-weight="900" font-family="Inter,Arial,sans-serif">BOOM</text>
    </svg>`,
  airhorn: `
    <svg viewBox="0 0 120 120" class="meme-svg meme-shake" aria-hidden="true">
      <path d="M18 68 L62 46 L68 78 L18 76 Z" fill="#0645f5"/>
      <path d="M62 44 L86 24 L94 92 L68 80 Z" fill="#0b1224"/>
      <rect x="26" y="74" width="14" height="24" rx="4" fill="#0039d6"/>
      <path d="M98 40 L112 30 M100 58 L116 58 M98 76 L112 86" stroke="#0645f5" stroke-width="6" stroke-linecap="round"/>
    </svg>`,
  level_up: `
    <svg viewBox="0 0 120 120" class="meme-svg meme-bounce" aria-hidden="true">
      <circle cx="60" cy="60" r="46" fill="#eef3ff" stroke="#0645f5" stroke-width="6"/>
      <path d="M60 28 L86 58 H70 V88 H50 V58 H34 Z" fill="#0645f5"/>
    </svg>`,
  coin_combo: `
    <svg viewBox="0 0 120 120" class="meme-svg meme-pop" aria-hidden="true">
      <circle cx="60" cy="60" r="44" fill="#0645f5"/>
      <circle cx="60" cy="60" r="34" fill="none" stroke="#93b4ff" stroke-width="5"/>
      <path d="M60 36 L68 54 L86 60 L68 66 L60 84 L52 66 L34 60 L52 54 Z" fill="#ffffff"/>
    </svg>`,
  radar_ping: `
    <svg viewBox="0 0 120 120" class="meme-svg meme-radar" aria-hidden="true">
      <circle cx="60" cy="60" r="48" fill="none" stroke="#93b4ff" stroke-width="3" opacity="0.5"/>
      <circle cx="60" cy="60" r="32" fill="none" stroke="#0645f5" stroke-width="4" opacity="0.75"/>
      <circle cx="60" cy="60" r="14" fill="#0645f5"/>
      <line x1="60" y1="60" x2="96" y2="28" stroke="#0645f5" stroke-width="5" stroke-linecap="round"/>
      <circle cx="84" cy="40" r="6" fill="#0b1224"/>
    </svg>`,
  crowd_cheer: `
    <svg viewBox="0 0 120 120" class="meme-svg meme-bounce" aria-hidden="true">
      <path d="M36 28 H84 V54 C84 70 74 80 60 80 C46 80 36 70 36 54 Z" fill="#0645f5"/>
      <path d="M36 38 H22 C22 54 28 60 36 60" fill="none" stroke="#0645f5" stroke-width="6" stroke-linecap="round"/>
      <path d="M84 38 H98 C98 54 92 60 84 60" fill="none" stroke="#0645f5" stroke-width="6" stroke-linecap="round"/>
      <rect x="52" y="80" width="16" height="14" fill="#0b1224"/>
      <rect x="38" y="92" width="44" height="10" rx="4" fill="#0b1224"/>
      <circle cx="60" cy="52" r="10" fill="#ffffff"/>
    </svg>`,
  dramatic_sting: `
    <svg viewBox="0 0 120 120" class="meme-svg meme-shake" aria-hidden="true">
      <polygon points="64,12 24,68 58,68 52,108 96,52 62,52" fill="#0645f5" stroke="#0b1224" stroke-width="4" stroke-linejoin="round"/>
    </svg>`,
  bruh_drop: `
    <svg viewBox="0 0 120 120" class="meme-svg meme-wobble" aria-hidden="true">
      <rect x="14" y="24" width="92" height="72" rx="18" fill="#0b1224"/>
      <rect x="30" y="48" width="22" height="6" rx="3" fill="#93b4ff"/>
      <rect x="68" y="48" width="22" height="6" rx="3" fill="#93b4ff"/>
      <rect x="38" y="72" width="44" height="6" rx="3" fill="#ffffff"/>
    </svg>`,
};

function makeInstantButtonSvg(accent = "#0645f5") {
  const safeColor = /^#[0-9a-fA-F]{6}$/.test(String(accent || "")) ? accent : "#0645f5";
  return `
    <svg viewBox="0 0 120 120" class="meme-svg meme-pop" aria-hidden="true">
      <ellipse cx="60" cy="84" rx="44" ry="18" fill="#0b1224" stroke="#34508f" stroke-width="3"/>
      <ellipse cx="60" cy="68" rx="36" ry="24" fill="${safeColor}"/>
      <ellipse cx="60" cy="58" rx="32" ry="18" fill="${safeColor}" stroke="#ffffff" stroke-opacity="0.35" stroke-width="2.5"/>
      <ellipse cx="50" cy="50" rx="14" ry="6" fill="#ffffff" opacity="0.32"/>
      <path d="M18 36 Q10 48 18 60 M102 36 Q110 48 102 60" fill="none" stroke="${safeColor}" stroke-width="5" stroke-linecap="round"/>
      <path d="M26 41 Q21 48 26 55 M94 41 Q99 48 94 55" fill="none" stroke="#ffffff" stroke-opacity="0.7" stroke-width="3.5" stroke-linecap="round"/>
    </svg>`;
}

export function getMemeSvg(mediaId, color) {
  if (mediaId === "myinstants_btn") {
    return makeInstantButtonSvg(color);
  }
  return BUILTIN_SVGS[mediaId] || BUILTIN_SVGS.vine_boom;
}

export function createMemeVisual(alert) {
  const wrap = document.createElement("div");
  wrap.className = "meme-visual";

  if (alert.mediaType === "image" && alert.mediaUrl) {
    const img = document.createElement("img");
    img.src = alert.mediaUrl;
    img.alt = alert.name || "Meme alert";
    img.className = "meme-media";
    wrap.appendChild(img);
    return wrap;
  }

  if (alert.mediaType === "video" && alert.mediaUrl) {
    const video = document.createElement("video");
    video.src = alert.mediaUrl;
    video.autoplay = true;
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.className = "meme-media";
    wrap.appendChild(video);
    return wrap;
  }

  wrap.innerHTML = getMemeSvg(alert.mediaId, alert.color);
  return wrap;
}
