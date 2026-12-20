// ============================================================
// Image fetcher for the card module
// ============================================================

// Limits
const MAX_IMAGE_BYTES = 200 * 1024; // 200 KB
const FETCH_TIMEOUT_MS = 10_000;    // 10 seconds

// Allowed MIME types
const ALLOWED_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
];

// ============================================================
// Public API
// ============================================================

export async function fetchImageAsDataUri(imageUrl, { timeoutMs = FETCH_TIMEOUT_MS } = {}) {
  // ---- Validate URL ----
  let parsed;
  try {
    parsed = new URL(imageUrl);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }

  // ---- Timeout via AbortController ----
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    // ---- Fetch (headers only at this point) ----
    let res;
    try {
      res = await fetch(imageUrl, {
        headers: {
          'User-Agent': 'Charmly/1.0 (+https://github.com/amrelmahdy001/Charmly)',
          Accept: 'image/*',
        },
        signal: controller.signal,
      });
    } catch {
      return null;
    }

    if (!res.ok) return null;

    // ---- Validate content-type ----
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const mime = contentType.split(';')[0].trim();
    if (!ALLOWED_TYPES.includes(mime)) return null;

    // ---- Early rejection from Content-Length (when present) ----
    const declaredLength = parseInt(res.headers.get('content-length') || '0', 10);
    if (declaredLength > MAX_IMAGE_BYTES) return null;

    // ---- Stream the body incrementally ----
    if (!res.body) return null;

    const reader = res.body.getReader();
    const chunks = [];
    let received = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        received += value.byteLength;

        // Hard maximum on bytes actually consumed
        if (received > MAX_IMAGE_BYTES) {
          await reader.cancel();
          return null;
        }

        chunks.push(value);
      }
    } catch {
      try {
        await reader.cancel();
      } catch {
        // Ignore secondary cancellation errors.
      }
      return null;
    }

    // ---- Reject empty body ----
    if (received === 0) return null;

    // ---- Combine chunks into a single Uint8Array ----
    const bytes = new Uint8Array(received);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }

    // ---- Convert to base64 (chunked) ----
    let binary = '';
    const CHUNK_SIZE = 8192;
    for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
      const chunk = bytes.subarray(i, i + CHUNK_SIZE);
      binary += String.fromCharCode.apply(null, chunk);
    }

    let base64;
    try {
      base64 = btoa(binary);
    } catch {
      return null;
    }

    return `data:${mime};base64,${base64}`;
  } finally {
    clearTimeout(timeoutId);
  }
}
