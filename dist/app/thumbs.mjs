// Pictures of the parts. They are rendered from the same 3D models as the bench (tools/content/thumbs.mjs).
import { esc } from './ui.mjs';
const VARIANT = { led: p => p.attrs?.color || 'red', neopixel: p => p.attrs?.shape === 'ring' ? 'ring' : '' };
export const thumbUrl = part => { const v = VARIANT[part.type]?.(part); return new URL(`../thumbs/parts/${part.type}${v ? '-' + v : ''}.webp`, import.meta.url).href; };
export const thumb = (part, alt = '') => `<img class="thumb" src="${thumbUrl(part)}" alt="${esc(alt)}" width="96" height="96" loading="lazy" decoding="async">`;
export const buildThumb = id => new URL(`../thumbs/builds/${id}.webp`, import.meta.url).href;
