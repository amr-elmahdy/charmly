// ============================================================
// Charmly Worker — main entry point
// ============================================================

import {
  validateNumber,
  validateHexColor,
  validateBoolean,
} from './shared/utils.js';
import {
  buildSvg,
  DEFAULT_SIZE,
  DEFAULT_GAP,
  DEFAULT_RADIUS,
  DEFAULT_BG,
  DEFAULT_BGCOLOR,
  SIZE_MIN,
  SIZE_MAX,
  GAP_MIN,
  GAP_MAX,
  RADIUS_MIN,
  RADIUS_MAX,
  MAX_ICONS,
} from './modules/icons/index.js';
import { generateCard } from './modules/cards/index.js';
import { fetchImageAsDataUri } from './modules/cards/image-fetcher.js';

import { svgHeaders } from './shared/http.js';

import { checkRateLimit } from './middleware/rate-limit.js';

// Query param with short alias
function getParam(params, fullName, shortName) {
  const full = params.get(fullName);
  if (full !== null) return full;
  return shortName ? params.get(shortName) : null;
}

// ============================================================
// Main handler
// ============================================================
export default {
  async fetch(request) {
    const url = new URL(request.url);
    
    import { handleCard } from './routes/card.route.js';

import { handleIcons } from './routes/icons.route.js';

// Rate limiting
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (isRateLimited(ip)) {
      return new Response('Too Many Requests', {
        status: 429,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Retry-After': '60',
        },
      });
    }
    
    // Route: /card
    if (url.pathname === '/card') return handleCard(url);

    // Route: /icons
    if (url.pathname === '/icons') return handleIcons(url);

    // Unknown route
    return new Response('Not found', { status: 404 });
  },
};