// Which attributes a part may carry in a saved or shared project. Files and links come from outside, so everything is checked.
import { CATALOG, CLASSIC } from './catalog.mjs';
import { PARTS, LED_COLORS } from './circuit.mjs';

const RANGES = { ohms: [0.001, 1e9], span: [1, 12], uf: [0.001, 1e6], count: [1, 64], pos: [0, 1], light: [0, 1], temp: [-40, 125], hum: [0, 100], cm: [2, 400] };
export function cleanAttrs(type, attrs) {
  const info = CATALOG[type] || CLASSIC[type] || {}, out = { ...(PARTS[type]?.attrs || {}) }, given = attrs && typeof attrs === 'object' && !Array.isArray(attrs) ? attrs : {};
  for (const [key, value] of Object.entries(given)) {
    const edit = info.edit?.[key], control = info.controls?.[key], known = Object.hasOwn(out, key);
    if (type === 'breadboard' && key === 'front') { if (value === 'a') out.front = 'a'; continue; }
    if (key === 'color' && (type === 'led')) { if (Object.hasOwn(LED_COLORS, value) || edit?.options.includes(value)) out.color = value; continue; }
    if (key === 'kind' && type === 'buzzer') { if (['active', 'passive'].includes(value)) out.kind = value; continue; }
    if (!edit && !control && !known) continue;
    if (typeof value === 'number' && Number.isFinite(value)) { const [lo, hi] = RANGES[key] || [control?.min ?? edit?.min ?? -1e6, control?.max ?? edit?.max ?? 1e6]; if (value >= lo && value <= hi) out[key] = value; }
    else if (typeof value === 'boolean') { if (typeof out[key] === 'boolean' || control?.kind === 'toggle' || control?.kind === 'press') out[key] = value; }
    else if (typeof value === 'string' && edit?.options?.includes(value)) out[key] = value;
  }
  return out;
}
