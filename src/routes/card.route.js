// ============================================================
// /card route — parameter extraction and response handling.
// ============================================================

import { generateCard, validateCardParams } from '../modules/cards/index.js';
import { fetchImageAsDataUri } from '../modules/cards/image-fetcher.js';
import { svgHeaders } from '../shared/http.js';

// Query param with short alias
function getParam(params, fullName, shortName) {
  const full = params.get(fullName);
  if (full !== null) return full;
  return shortName ? params.get(shortName) : null;
}

export async function handleCard(url) {
  const title = (getParam(url.searchParams, 'title', 't') || '').trim();
  const size = getParam(url.searchParams, 'size', 's');
  const imageSize = getParam(url.searchParams, 'imagewidth', 'iw');
  const corner = getParam(url.searchParams, 'corner', 'co');
  const colour = getParam(url.searchParams, 'colour', 'c');
  const img = (url.searchParams.get('img') || '').trim();
  const imgmerge = getParam(url.searchParams, 'imagermerge', 'im');
  const tr = getParam(url.searchParams, 'topright', 'tr');
  const br = getParam(url.searchParams, 'bottomright', 'br');
  const bl = getParam(url.searchParams, 'bottomleft', 'bl');
  const desc = (getParam(url.searchParams, 'desc', 'd') || '').trim();
  const titleColor = getParam(url.searchParams, 'titlecolor', 'tc');
  const titleLine = getParam(url.searchParams, 'titleline', 'tl');
  const descColor = getParam(url.searchParams, 'desccolor', 'dc');
  const descSize = getParam(url.searchParams, 'descsize', 'ds');
  
  // 1) Validate ALL params before any image fetch
  const validation = validateCardParams({
    title, desc, size, imageSize, corner, colour, img, imgmerge,
    titleColor, titleLine, descColor, descSize, tr, br, bl,
  });
  if (validation.error) {
    return new Response(validation.error, {
      status: 400,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
  
  // 2) Only after validation passes, fetch the image
  let finalImageUrl = img;
  if (!img.startsWith('data:')) {
    const dataUri = await fetchImageAsDataUri(img);
    if (dataUri) finalImageUrl = dataUri;
  }
  
  const result = await generateCard({
    title,
    desc,
    size,
    imageSize,
    corner,
    colour,
    img: finalImageUrl,
    imgmerge,
    titleColor,
    titleLine,
    descColor,
    descSize,
    tr,
    br,
    bl,
  });
  
  if (result.error) {
    return new Response(result.error, {
      status: 400,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
  
  return new Response(result.svg, { headers: svgHeaders(60) });
}
