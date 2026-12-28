import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const MYINSTANTS_BASE = "https://www.myinstants.com";
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

export const MYINSTANTS_CATEGORIES = [
  { id: "trending", label: "Trending", kind: "feed" },
  { id: "tiktok trends", label: "TikTok Trends", kind: "category", slug: "tiktok%20trends" },
  { id: "memes", label: "Memes", kind: "category", slug: "memes" },
  { id: "viral", label: "Viral", kind: "category", slug: "viral" },
  { id: "reactions", label: "Reactions", kind: "category", slug: "reactions" },
  { id: "sound effects", label: "Sound Effects", kind: "category", slug: "sound%20effects" },
  { id: "best", label: "Best All-Time", kind: "feed" },
  { id: "recent", label: "Just Added", kind: "feed" },
  { id: "games", label: "Games", kind: "category", slug: "games" },
  { id: "anime & manga", label: "Anime & Manga", kind: "category", slug: "anime%20&%20manga" },
  { id: "movies", label: "Movies", kind: "category", slug: "movies" },
  { id: "music", label: "Music", kind: "category", slug: "music" },
  { id: "pranks", label: "Pranks", kind: "category", slug: "pranks" },
  { id: "television", label: "Television", kind: "category", slug: "television" },
  { id: "sports", label: "Sports", kind: "category", slug: "sports" },
  { id: "politics", label: "Politics", kind: "category", slug: "politics" },
  { id: "whatsapp audios", label: "WhatsApp", kind: "category", slug: "whatsapp%20audios" },
];

export const MYINSTANTS_REGIONS = [
  { id: "us", label: "US" },
  { id: "gb", label: "UK" },
  { id: "ca", label: "CA" },
  { id: "au", label: "AU" },
  { id: "br", label: "BR" },
  { id: "es", label: "ES" },
  { id: "fr", label: "FR" },
  { id: "de", label: "DE" },
  { id: "mx", label: "MX" },
  { id: "ph", label: "PH" },
  { id: "id", label: "ID" },
  { id: "in", label: "IN" },
];

const CATEGORY_MAP = new Map(MYINSTANTS_CATEGORIES.map((c) => [c.id, c]));
const REGION_SET = new Set(MYINSTANTS_REGIONS.map((r) => r.id));

const NAMED_ENTITIES = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&apos;": "'",
  "&#39;": "'",
  "&#x27;": "'",
  "&nbsp;": " ",
};

export function decodeHtmlEntities(input) {
  return String(input || "")
    .replace(/&(?:amp|lt|gt|quot|apos|nbsp|#39|#x27);/gi, (m) => NAMED_ENTITIES[m.toLowerCase()] || m)
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    })
    .trim();
}

export function normalizeHexColor(raw, fallback = "#0645f5") {
  const s = String(raw || "").trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(s)) {
    const [, a, b, c] = s;
    return `#${a}${a}${b}${b}${c}${c}`.toLowerCase();
  }
  return fallback;
}

export function isValidMyInstantsSoundPath(rawPath) {
  if (typeof rawPath !== "string") return false;
  const trimmed = rawPath.trim();
  if (!trimmed.startsWith("/media/sounds/")) return false;
  if (trimmed.includes("..") || trimmed.includes("\\") || /[\r\n\0?#]/.test(trimmed)) {
    return false;
  }
  return /^\/media\/sounds\/[a-zA-Z0-9._\-()%+ '@~!,]+\.(mp3|wav|ogg|m4a)$/i.test(trimmed);
}

export function buildProxyAudioUrl(mp3Path) {
  if (!isValidMyInstantsSoundPath(mp3Path)) return null;
  return `/api/myinstants/audio?path=${encodeURIComponent(mp3Path.trim())}`;
}

export function parseMyInstantsHtml(html) {
  if (!html || typeof html !== "string") return [];
  const blocks = html.split(/<div\s+class="instant">/i).slice(1);
  const items = [];
  const seen = new Set();

  for (const block of blocks) {
    const playMatch = block.match(
      /onclick="play\(\s*'(\/media\/sounds\/[^']+)'\s*,\s*'[^']*'\s*,\s*'([^']*)'\s*\)"/i
    );
    if (!playMatch) continue;

    const mp3Path = decodeHtmlEntities(playMatch[1]);
    if (!isValidMyInstantsSoundPath(mp3Path)) continue;

    const slug = decodeHtmlEntities(playMatch[2] || "").replace(/[^a-zA-Z0-9_-]/g, "");
    const linkMatch = block.match(
      /<a\s+href="(\/en\/instant\/[^"]+)"[^>]*class="[^"]*instant-link[^"]*"[^>]*>([\s\S]*?)<\/a>/i
    );
    const titleFallback = block.match(/title="Play\s+([^"]+?)\s+sound"/i)?.[1] || slug || "Sound";
    const name = decodeHtmlEntities(linkMatch ? linkMatch[2].replace(/<[^>]+>/g, "") : titleFallback)
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 80);

    const colorMatch = block.match(/background-color\s*:\s*(#[0-9a-fA-F]{3,6})/i);
    const color = normalizeHexColor(colorMatch?.[1], "#0645f5");
    const pageUrl = linkMatch ? `${MYINSTANTS_BASE}${linkMatch[1]}` : `${MYINSTANTS_BASE}/en/instant/${slug}/`;
    const id = slug || crypto.createHash("sha1").update(mp3Path).digest("hex").slice(0, 12);

    const dedupeKey = `${id}:${mp3Path}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    items.push({
      id,
      slug: id,
      name: name || "MyInstants Sound",
      mp3Path,
      audioUrl: buildProxyAudioUrl(mp3Path),
      pageUrl,
      color,
    });
  }

  return items;
}

export function buildMyInstantsUrl({ category = "trending", query = "", region = "us", page = 1 } = {}) {
  const safePage = Math.max(1, Math.min(200, Math.round(Number(page) || 1)));
  const cleanQuery = String(query || "").trim().slice(0, 100);
  const safeRegion = REGION_SET.has(String(region || "").toLowerCase())
    ? String(region).toLowerCase()
    : "us";

  if (cleanQuery) {
    const params = new URLSearchParams({ name: cleanQuery });
    if (safePage > 1) params.set("page", String(safePage));
    return {
      url: `${MYINSTANTS_BASE}/en/search/?${params.toString()}`,
      category: "search",
      query: cleanQuery,
      region: safeRegion,
      page: safePage,
    };
  }

  const normalizedCat = String(category || "trending").toLowerCase().trim();
  const catMeta = CATEGORY_MAP.get(normalizedCat) || CATEGORY_MAP.get("trending");
  const pageSuffix = safePage > 1 ? `?page=${safePage}` : "";

  if (catMeta.id === "best") {
    return {
      url: `${MYINSTANTS_BASE}/en/best_of_all_time/${pageSuffix}`,
      category: "best",
      query: "",
      region: safeRegion,
      page: safePage,
    };
  }

  if (catMeta.id === "recent") {
    return {
      url: `${MYINSTANTS_BASE}/en/recent/${pageSuffix}`,
      category: "recent",
      query: "",
      region: safeRegion,
      page: safePage,
    };
  }

  if (catMeta.id === "trending") {
    return {
      url: `${MYINSTANTS_BASE}/en/index/${safeRegion}/${pageSuffix}`,
      category: "trending",
      query: "",
      region: safeRegion,
      page: safePage,
    };
  }

  return {
    url: `${MYINSTANTS_BASE}/en/categories/${catMeta.slug}/${pageSuffix}`,
    category: catMeta.id,
    query: "",
    region: safeRegion,
    page: safePage,
  };
}

export class MyInstantsClient {
  constructor(options = {}) {
    this.fetchImpl = options.fetchImpl || globalThis.fetch;
    this.cacheDir = options.cacheDir || null;
    this.listCacheTtlMs = options.listCacheTtlMs ?? 5 * 60 * 1000;
    this.maxListCacheEntries = options.maxListCacheEntries ?? 120;
    this.timeoutMs = options.timeoutMs ?? 8000;
    this.listCache = new Map();
  }

  async list(params = {}) {
    const target = buildMyInstantsUrl(params);
    const cacheKey = target.url;
    const now = Date.now();
    const cached = this.listCache.get(cacheKey);
    if (cached && now - cached.at < this.listCacheTtlMs) {
      return cached.data;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const res = await this.fetchImpl(target.url, {
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": "en-US,en;q=0.9",
        },
        signal: controller.signal,
      });

      if (res.status === 404) {
        const emptyResult = {
          items: [],
          page: target.page,
          hasMore: false,
          category: target.category,
          query: target.query,
          region: target.region,
          sourceUrl: target.url,
        };
        this._setListCache(cacheKey, emptyResult);
        return emptyResult;
      }

      if (!res.ok) {
        throw new Error(`MyInstants responded with HTTP ${res.status}`);
      }

      const html = await res.text();
      const items = parseMyInstantsHtml(html);
      const result = {
        items,
        page: target.page,
        hasMore: items.length >= 24,
        category: target.category,
        query: target.query,
        region: target.region,
        sourceUrl: target.url,
      };
      this._setListCache(cacheKey, result);
      return result;
    } finally {
      clearTimeout(timer);
    }
  }

  _setListCache(key, data) {
    if (this.listCache.size >= this.maxListCacheEntries) {
      const oldestKey = this.listCache.keys().next().value;
      if (oldestKey) this.listCache.delete(oldestKey);
    }
    this.listCache.set(key, { at: Date.now(), data });
  }

  _cachePathFor(mp3Path) {
    if (!this.cacheDir) return null;
    const ext = path.extname(mp3Path).toLowerCase() || ".mp3";
    const hash = crypto.createHash("sha256").update(mp3Path).digest("hex").slice(0, 32);
    return path.join(this.cacheDir, `${hash}${ext}`);
  }

  async fetchAudio(rawPath) {
    if (!isValidMyInstantsSoundPath(rawPath)) {
      const err = new Error("Invalid MyInstants sound path");
      err.status = 400;
      throw err;
    }

    const mp3Path = rawPath.trim();
    const ext = path.extname(mp3Path).toLowerCase();
    const fallbackType =
      ext === ".wav"
        ? "audio/wav"
        : ext === ".ogg"
          ? "audio/ogg"
          : ext === ".m4a"
            ? "audio/mp4"
            : "audio/mpeg";

    const diskPath = this._cachePathFor(mp3Path);
    if (diskPath && fs.existsSync(diskPath)) {
      try {
        const buffer = fs.readFileSync(diskPath);
        if (buffer.length > 0) {
          return { buffer, contentType: fallbackType, cached: true };
        }
      } catch {
        // Ignore broken cache read and re-fetch
      }
    }

    const upstreamUrl = `${MYINSTANTS_BASE}${encodeURI(mp3Path)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const res = await this.fetchImpl(upstreamUrl, {
        headers: {
          "User-Agent": USER_AGENT,
          Referer: `${MYINSTANTS_BASE}/`,
          Accept: "audio/*,*/*;q=0.8",
        },
        signal: controller.signal,
      });

      if (!res.ok) {
        const err = new Error(`Failed to fetch sound (HTTP ${res.status})`);
        err.status = res.status === 404 ? 404 : 502;
        throw err;
      }

      const arrayBuf = await res.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);
      if (buffer.length === 0 || buffer.length > 10 * 1024 * 1024) {
        const err = new Error("Invalid audio payload size");
        err.status = 502;
        throw err;
      }

      const rawType = res.headers.get("content-type") || "";
      const contentType = rawType.startsWith("audio/") ? rawType.split(";")[0].trim() : fallbackType;

      if (diskPath) {
        try {
          fs.mkdirSync(this.cacheDir, { recursive: true });
          fs.writeFileSync(diskPath, buffer);
        } catch {
          // Non-fatal if cache write fails
        }
      }

      return { buffer, contentType, cached: false };
    } finally {
      clearTimeout(timer);
    }
  }
}
