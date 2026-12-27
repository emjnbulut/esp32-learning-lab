// Projects of the free bench: checking, saving (shared with the 2D workshop), links.
import { PARTS, pinsOf, pinPos } from '../../sim/circuit.mjs';
import { WIRE_COLORS } from '../../sim/catalog.mjs';
import { cleanAttrs } from '../../sim/attrs.mjs';
import { load, save, KEYS, T } from '../ui.mjs';

const HEX = /^#[0-9a-f]{6}$/i, ID = /^[A-Za-z_][\w-]{0,79}$/;
const nameOfColor = hex => Object.keys(WIRE_COLORS).find(k => WIRE_COLORS[k].toLowerCase() === String(hex).toLowerCase());
const BASE_ID = { esp32: 'esp', breadboard: 'bb', 'breadboard-full': 'bb', resistor: 'r', button: 'btn', dht11: 'dht', capacitor: 'cap' };
export function uniqueId(parts, type) { const base = BASE_ID[type] || type.replace(/\W/g, ''), single = ['esp', 'bb', 'uno', 'nano'].includes(base); if (single && !parts.some(p => p.id === base)) return base; let n = single ? 2 : 1; while (parts.some(p => p.id === base + n)) n++; return base + n; }
export const wireId = wires => { let n = wires.length + 1; while (wires.some(w => w.id === 'w' + n)) n++; return 'w' + n; };

// Returns a safe copy, or null when the data is not a project
export function clean(value) {
  const d = value?.diagram; if (!d || !Array.isArray(d.parts) || !Array.isArray(d.wires) || typeof value.code !== 'string' || value.code.length > 100000 || d.parts.length > 200 || d.wires.length > 1000) return null;
  const ids = new Set(), parts = [], wires = [];
  for (const p of d.parts) { if (!p || !ID.test(p.id) || ids.has(p.id) || !Object.hasOwn(PARTS, p.type) || !Number.isFinite(p.x) || !Number.isFinite(p.y) || Math.abs(p.x) > 1e5 || Math.abs(p.y) > 1e5) return null; ids.add(p.id); parts.push({ id: p.id, type: p.type, x: Math.round(p.x), y: Math.round(p.y), rot: [0, 90, 180, 270].includes(p.rot) ? p.rot : 0, attrs: cleanAttrs(p.type, p.attrs) }); }
  const pinSet = new Set(parts.flatMap(p => pinsOf(p).map(q => p.id + ':' + q[0]))), used = new Set();
  for (const w of d.wires) { if (!w || !pinSet.has(w.a) || !pinSet.has(w.b) || w.a === w.b) continue; let id = ID.test(w.id || '') && !used.has(w.id) ? w.id : wireId([...wires, ...d.wires]); used.add(id); while (wires.some(q => q.id === id)) id += 'x'; wires.push({ id, a: w.a, b: w.b, color: Object.hasOwn(WIRE_COLORS, w.color) ? w.color : HEX.test(w.color || '') ? nameOfColor(w.color) || w.color : 'green' }); }
  return { name: String(value.name || '').trim().slice(0, 60) || T('My circuit', 'Devrem'), code: value.code, diagram: { parts, wires } };
}
// the 2D workshop reads hex colours only
export const stored = p => ({ ...p, diagram: { parts: p.diagram.parts, wires: p.diagram.wires.map(w => ({ ...w, color: WIRE_COLORS[w.color] || w.color })) } });
export const projects = () => { const all = load(KEYS.projects, null); return all && Array.isArray(all.list) ? all : { current: null, list: [] }; };
export function saveProject(id, project) { const all = projects(), it = all.list.find(p => p.id === id), data = stored(project); if (it) Object.assign(it, data, { updated: Date.now() }); else all.list.push({ id, ...data, updated: Date.now() }); all.current = id; return save(KEYS.projects, all); }
export function removeProject(id) { const all = projects(); all.list = all.list.filter(p => p.id !== id); if (all.current === id) all.current = all.list[0]?.id || null; save(KEYS.projects, all); }
export const newId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ---------- links: the whole project travels in the address, nothing is stored on a server ----------
const b64 = bytes => { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const un64 = text => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
export async function pack({ name, diagram, code }) {
  const small = { n: name, c: code, p: diagram.parts.map(p => { const def = PARTS[p.type].attrs || {}, a = Object.fromEntries(Object.entries(p.attrs || {}).filter(([k, v]) => def[k] !== v)); return [p.id, p.type, p.x, p.y, p.rot || 0, ...(Object.keys(a).length ? [a] : [])]; }), w: diagram.wires.map(w => [w.a, w.b, w.color]) };
  return b64(await through(new TextEncoder().encode(JSON.stringify(small)), new CompressionStream('deflate-raw')));
}
export async function unpack(text) {
  if (!/^[\w-]{10,60000}$/.test(text)) return null;
  try {
    const raw = await through(un64(text), new DecompressionStream('deflate-raw')); if (raw.length > 400000) return null; const s = JSON.parse(new TextDecoder().decode(raw));
    return clean({ name: s.n, code: s.c, diagram: { parts: s.p.map(([id, type, x, y, rot, attrs]) => ({ id, type, x, y, rot, attrs })), wires: s.w.map(([a, b, color], i) => ({ id: 'w' + (i + 1), a, b, color })) } });
  } catch { return null; }
}
export const bounds = part => pinsOf(part).map(p => pinPos(part, p[0]));
