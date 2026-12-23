export type MediaPlatform = "tiktok" | "instagram";

export type ValidMediaUrl = {
  platform: MediaPlatform;
  url: URL;
};

type RateLimitEntry = {
  count: number;
  resetAt: number;
};

type MediaGlobal = typeof globalThis & {
  __lagtaMediaLimits?: Map<string, RateLimitEntry>;
};

const globalForMedia = globalThis as MediaGlobal;
const mediaLimits =
  globalForMedia.__lagtaMediaLimits ?? new Map<string, RateLimitEntry>();

globalForMedia.__lagtaMediaLimits = mediaLimits;

const TIKTOK_HOSTS = new Set([
  "tiktok.com",
  "www.tiktok.com",
  "m.tiktok.com",
  "vm.tiktok.com",
  "vt.tiktok.com",
]);

const INSTAGRAM_HOSTS = new Set([
  "instagram.com",
  "www.instagram.com",
  "m.instagram.com",
  "instagr.am",
  "www.instagr.am",
]);

function safeHostname(hostname: string) {
  return hostname.toLowerCase().replace(/\.$/, "");
}

export function parseMediaUrl(input: unknown): ValidMediaUrl | null {
  if (typeof input !== "string") return null;
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > 2048) return null;

  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.username || url.password || url.port) return null;

  const hostname = safeHostname(url.hostname);
  const isTikTok = TIKTOK_HOSTS.has(hostname);
  const isInstagram = INSTAGRAM_HOSTS.has(hostname);
  if (!isTikTok && !isInstagram) return null;

  if (isTikTok) {
    const isLongVideo = /\/@[A-Za-z0-9._-]+\/video\/\d+\/?$/i.test(url.pathname);
    const isShortVideo =
      (hostname === "vm.tiktok.com" || hostname === "vt.tiktok.com") &&
      /^\/[A-Za-z0-9_-]{4,}\/?$/i.test(url.pathname);
    const isTikTokShare =
      (hostname === "www.tiktok.com" || hostname === "tiktok.com") &&
      /^\/t\/[A-Za-z0-9_-]{4,}\/?$/i.test(url.pathname);

    if (!isLongVideo && !isShortVideo && !isTikTokShare) return null;
  }

  if (isInstagram) {
    const isInstagramVideo =
      /^\/(?:reel|reels|p|tv)\/[A-Za-z0-9_-]{4,}\/?$/i.test(url.pathname);
    if (!isInstagramVideo) return null;
  }

  url.protocol = "https:";
  url.hash = "";
  // Tracking parameters are not needed to display or download a public post.
  url.search = "";
  return { platform: isTikTok ? "tiktok" : "instagram", url };
}

export function extractTikTokVideoId(url: URL) {
  return url.pathname.match(/\/video\/(\d+)/i)?.[1] ?? null;
}

export function getInstagramEmbedUrl(url: URL) {
  const match = url.pathname.match(/^\/(reel|reels|p|tv)\/([A-Za-z0-9_-]+)/i);
  if (!match) return null;
  const kind = match[1].toLowerCase() === "reels" ? "reel" : match[1].toLowerCase();
  return `https://www.instagram.com/${kind}/${match[2]}/embed/`;
}

export function consumeRateLimit(
  request: Request,
  bucket: string,
  limit: number,
  windowMs: number,
) {
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const clientIp = request.headers.get("x-real-ip")?.trim() || forwardedFor || "unknown";
  const key = `${bucket}:${clientIp.slice(0, 80)}`;
  const now = Date.now();
  if (mediaLimits.size > 4096) {
    for (const [cachedKey, entry] of mediaLimits) {
      if (now >= entry.resetAt) mediaLimits.delete(cachedKey);
    }
    if (mediaLimits.size > 4096) {
      const overflow = mediaLimits.size - 4096;
      let removed = 0;
      for (const cachedKey of mediaLimits.keys()) {
        mediaLimits.delete(cachedKey);
        removed += 1;
        if (removed >= overflow) break;
      }
    }
  }
  const current = mediaLimits.get(key);

  if (!current || now >= current.resetAt) {
    mediaLimits.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfter: 0 };
  }

  if (current.count >= limit) {
    return {
      allowed: false,
      retryAfter: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }

  current.count += 1;
  return { allowed: true, retryAfter: 0 };
}
