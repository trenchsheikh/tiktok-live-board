// Renders uploaded GIF/image/MP4 media or crisp animated built-in SVG meme cards.
const BUILTIN_SVGS = {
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

  wrap.innerHTML = BUILTIN_SVGS[alert.mediaId] || BUILTIN_SVGS.vine_boom;
  return wrap;
}
