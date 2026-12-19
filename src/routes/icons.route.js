// ============================================================
// /icons route — parameter extraction, validation and response handling.
// ============================================================

import {
  validateNumber,
  validateHexColor,
  validateBoolean,
} from '../shared/utils.js';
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
} from '../modules/icons/index.js';
import { svgHeaders } from '../shared/http.js';

export function handleIcons(url) {
  const iParam = url.searchParams.get('i') || '';
  const names = iParam
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  
  if (names.length === 0) {
    return new Response(
      'Missing "i" query parameter, e.g. ?i=js,html,css', { status: 400 }
    );
  }
  
  if (names.length > MAX_ICONS) {
    return new Response(
      `Too many icons requested: max ${MAX_ICONS}, got ${names.length}`, { status: 400 }
    );
  }
  
  const perlineParam = url.searchParams.get('perline');
  const perline = perlineParam ? parseInt(perlineParam, 10) : 0;
  
  // Validate size
  const size = validateNumber(
    url.searchParams.get('size'),
    SIZE_MIN,
    SIZE_MAX,
    DEFAULT_SIZE
  );
  if (size === null) {
    return new Response(
      `Invalid "size" parameter: must be a number between ${SIZE_MIN} and ${SIZE_MAX}`, { status: 400 }
    );
  }
  
  // Validate gap
  const gap = validateNumber(
    url.searchParams.get('gap'),
    GAP_MIN,
    GAP_MAX,
    DEFAULT_GAP
  );
  if (gap === null) {
    return new Response(
      `Invalid "gap" parameter: must be a number between ${GAP_MIN} and ${GAP_MAX}`, { status: 400 }
    );
  }
  
  // Validate radius
  const radius = validateNumber(
    url.searchParams.get('radius'),
    RADIUS_MIN,
    RADIUS_MAX,
    DEFAULT_RADIUS
  );
  if (radius === null) {
    return new Response(
      `Invalid "radius" parameter: must be a number between ${RADIUS_MIN} and ${RADIUS_MAX}`, { status: 400 }
    );
  }
  
  // Validate bg
  const bg = validateBoolean(url.searchParams.get('bg'), DEFAULT_BG);
  if (bg === null) {
    return new Response(
      'Invalid "bg" parameter: must be "true" or "false"', { status: 400 }
    );
  }
  
  // Validate bgcolor
  let bgcolor = DEFAULT_BGCOLOR;
  if (bg) {
    const bgcolorParam = url.searchParams.get('bgcolor');
    if (bgcolorParam !== null) {
      const validated = validateHexColor(bgcolorParam);
      if (validated === null) {
        return new Response(
          'Invalid "bgcolor" parameter: must be a 3 or 6 digit hex color', { status: 400 }
        );
      }
      bgcolor = validated;
    }
  }
  
  const svg = buildSvg(names, perline, size, gap, radius, bg, bgcolor);
  
  return new Response(svg, { headers: svgHeaders(60) });
}
