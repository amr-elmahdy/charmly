// ============================================================
// Charmly Worker — main entry point
// ============================================================

import { checkRateLimit } from './middleware/rate-limit.js';
import { handleCard } from './routes/card.route.js';
import { handleIcons } from './routes/icons.route.js';

export default {
  async fetch(request) {
    const url = new URL(request.url);

    // Rate limiting
    const limited = checkRateLimit(request);
    if (limited) return limited;

    // Route: /card
    if (url.pathname === '/card') return handleCard(url);

    // Route: /icons
    if (url.pathname === '/icons') return handleIcons(url);

    // Unknown route
    return new Response('Not found', { status: 404 });
  },
};
