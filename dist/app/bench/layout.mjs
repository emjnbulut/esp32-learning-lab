// Where parts go on the free bench: snapping to holes, finding a free place. Pure functions, tested in tests/sim2/bench-*.
import { PARTS, pinsOf, boxOf, rotatePt, pinPos, partPins } from '../../sim/circuit.mjs';
import { partInfo } from '../live.mjs';
import { BB, BBL, UNO, ESP, mat } from '../../content/kit.mjs';
import { holesInStrip } from '../../content/wording.mjs';

export const isBase = p => (p.type || p).startsWith('breadboard');
export const seatOf = p => partInfo(p.type || p).seat;
export const split = key => { const i = key.lastIndexOf(':'); return [key.slice(0, i), key.slice(i + 1)]; };
const at = (x, y) => Math.round(x) + ',' + Math.round(y);
const RAIL = /^[tb][pn]\d+$/;

export function holes(diagram) { const map = new Map(); for (const bb of diagram.parts) if (isBase(bb)) for (const q of partPins(bb)) map.set(at(q.x, q.y), { key: bb.id + ':' + q.name, bb: bb.id, name: q.name, x: q.x, y: q.y }); return map; }
export function footprint(part) { const [a, b, c, d] = boxOf(part), p = [[a, b], [c, b], [a, d], [c, d]].map(([x, y]) => rotatePt(x, y, part.rot || 0)), xs = p.map(q => q[0]), ys = p.map(q => q[1]); return [part.x + Math.min(...xs), part.y + Math.min(...ys), part.x + Math.max(...xs), part.y + Math.max(...ys)]; }
const hits = (a, b, gap = 0) => a[0] < b[2] + gap && b[0] < a[2] + gap && a[1] < b[3] + gap && b[1] < a[3] + gap;
export const legsOf = (part, map) => pinsOf(part).map(([name]) => { const [x, y] = pinPos(part, name); return { name, x, y, hole: map.get(at(x, y)) || null }; });
// parts that stand in a breadboard move with it
export const riders = (diagram, bb) => { const map = holes({ parts: [bb] }); return diagram.parts.filter(p => p !== bb && !isBase(p) && legsOf(p, map).some(l => l.hole)); };

// Position for a part that is held at (x, y): its legs jump into holes when they are close
export function snap(part, x, y, diagram, map = holes({ parts: diagram.parts.filter(p => p.id !== part.id) })) {
  if (seatOf(part) === 'mat' && part.type !== 'nano') return { x: Math.round(x / 10) * 10, y: Math.round(y / 10) * 10, on: false };
  const legs = pinsOf(part).map(([n]) => pinPos({ ...part, x: 0, y: 0 }, n)), [fx, fy] = legs[0]; let best = null;
  for (const h of map.values()) {
    const px = h.x - fx, py = h.y - fy, d = Math.hypot(px - x, py - y); if (d > 34 || (best && d >= best.d)) continue;
    if (legs.every(([lx, ly]) => map.has(at(px + lx, py + ly)))) best = { x: px, y: py, d, on: true };
  }
  return best || { x: Math.round(x / 10) * 10, y: Math.round(y / 10) * 10, on: false };
}

const TALL = new Set(['hcsr04', 'ldr', 'dht11', 'pir', 'oled', 'relay', 'mpu6050', 'irrecv', 'touch']);
// A free place for a new part: {x, y, rot}
export function freeSpot(type, attrs, diagram) {
  const draft = { id: '_', type, x: 0, y: 0, rot: 0, attrs: { ...(PARTS[type].attrs || {}), ...attrs } }, boxes = diagram.parts.filter(p => seatOf(p) === 'mat').map(footprint);
  const clear = p => { const f = footprint(p); return !boxes.some(b => hits(f, b, 12)); };
  if (isBase(type) || type === 'uno' || type === 'esp32') {
    const home = { breadboard: BB, 'breadboard-full': BBL, uno: UNO, esp32: ESP }[type]; Object.assign(draft, { x: home.x, y: home.y, rot: home.rot || 0 }); if (clear(draft)) return draft;
    const right = Math.max(...boxes.map(b => b[2])); draft.x += Math.ceil((right + 40 - footprint(draft)[0]) / 10) * 10; return draft;
  }
  if (seatOf(type) === 'mat' && type !== 'nano') {
    const bb = diagram.parts.find(isBase), dx = bb ? bb.x - BB.x : 0, dy = bb ? bb.y - BB.y : 0, last = bb ? (bb.type === 'breadboard' ? 30 : 63) : 30;
    for (const row of ['above', 'below', -2, 2, -3, 3]) for (let col = 1; col <= last + 24; col++) { const p = mat('_', type, col, row, { attrs: draft.attrs }); p.x += dx; p.y += dy; if (clear(p)) return p; }
    return { ...draft, x: Math.max(0, ...boxes.map(b => b[2])) + 60, y: 0 };
  }
  if (type === 'nano') draft.rot = 90;                       // across the gap, USB socket to the left
  // stands in the breadboard: free holes, strips of its own, nothing in the way
  const map = holes(diagram), taken = new Set(), strips = new Set(), wide = pinsOf(draft).length;
  const take = key => { taken.add(key); for (const k of holesInStrip(key, diagram)) strips.add(k); };
  for (const p of diagram.parts) if (!isBase(p)) for (const l of legsOf(p, map)) if (l.hole) take(l.hole.key);
  for (const w of diagram.wires) for (const k of [w.a, w.b]) { const id = split(k)[0]; if (diagram.parts.some(p => p.id === id && isBase(p))) take(k); }
  const standing = diagram.parts.filter(p => seatOf(p) === 'bb' || p.type === 'nano').map(footprint), order = TALL.has(type) ? 'jihgfbacde' : wide > 8 ? 'edcfghabij' : 'cgbhdafiej';
  const [fx, fy] = pinPos(draft, pinsOf(draft)[0][0]), list = [...map.values()].filter(h => !RAIL.test(h.name)).map(h => ({ ...h, col: Number(h.name.slice(1)), row: order.indexOf(h.name[0]) })).filter(h => h.col > 1).sort((a, b) => a.row - b.row || a.col - b.col);
  let second = null;
  for (const h of list) {
    const p = { ...draft, x: h.x - fx, y: h.y - fy }, legs = legsOf(p, map); if (!legs.every(l => l.hole && !RAIL.test(l.hole.name) && !taken.has(l.hole.key))) continue;
    if (standing.some(b => hits(footprint(p), b, 4))) continue;
    if (legs.every(l => !strips.has(l.hole.key))) return p; second = second || p;
  }
  if (second) return second;
  const low = Math.max(0, ...boxes.map(b => b[3])); return { ...draft, x: 180, y: Math.ceil((low + 60) / 10) * 10 };
}

// One hole takes one leg or wire. For a hole that is in use this gives the nearest free one of the same strip.
export function freeHole(key, diagram) {
  const [id, name] = split(key), part = diagram.parts.find(p => p.id === id); if (!part) return null;
  const map = holes(diagram), used = new Set(diagram.wires.flatMap(w => [w.a, w.b])); for (const p of diagram.parts) if (!isBase(p)) for (const l of legsOf(p, map)) if (l.hole) used.add(l.hole.key);
  let from = key; if (!isBase(part)) { const leg = legsOf(part, map).find(l => l.name === name); if (leg?.hole) from = leg.hole.key; else return used.has(key) ? null : key; }
  if (!used.has(from)) return from;
  const here = [...map.values()].find(h => h.key === from), near = holesInStrip(from, diagram).filter(k => !used.has(k)).map(k => [...map.values()].find(h => h.key === k)).filter(Boolean).sort((a, b) => Math.hypot(a.x - here.x, a.y - here.y) - Math.hypot(b.x - here.x, b.y - here.y));
  return near[0]?.key || null;
}
