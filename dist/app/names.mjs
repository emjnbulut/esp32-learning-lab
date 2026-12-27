// Readable names of pins and holes for the bench: "a10", "pin 13", "+ rail".
import { T } from './ui.mjs';
import { PARTS } from '../sim/circuit.mjs';
import { partInfo } from './live.mjs';
import { pick } from './ui.mjs';

export const splitKey = key => { const i = key.lastIndexOf(':'); return [key.slice(0, i), key.slice(i + 1)]; };
export const isBoard = type => type === 'breadboard' || type === 'breadboard-full';
export const RAIL = /^([tb])([pn])(\d+)$/;
export function pinName(key, diagram, full = false) {
  const [id, name] = splitKey(key), part = diagram.parts.find(p => p.id === id); if (!part) return name;
  if (isBoard(part.type)) { const r = RAIL.exec(name); return r ? (r[2] === 'p' ? '+ ' : '− ') + T('rail', 'rayı') + (full ? ' (' + r[3] + ')' : '') : name; }
  const plain = name.replace(/\.(\w+)$/, '');
  if (part.type === 'uno' || part.type === 'nano') return /^\d+$/.test(plain) ? T('pin ', 'pin ') + plain : plain;
  return plain;
}
export const partName = part => partInfo(part.type).label ? pick(partInfo(part.type).label) : PARTS[part.type]?.label || part.type;
export const LEG = {                       // words for the legs of parts, used as labels on the bench
  led: { A: ['long leg +', 'uzun bacak +'], C: ['short leg −', 'kısa bacak −'] },
  rgb: { R: ['red', 'kırmızı'], COM: ['longest leg', 'en uzun bacak'], G: ['green', 'yeşil'], B: ['blue', 'mavi'] },
  diode: { A: ['no stripe +', 'çizgisiz uç +'], K: ['stripe −', 'çizgili uç −'] },
  capacitor: { '+': ['long leg +', 'uzun bacak +'], '-': ['stripe −', 'çizgili taraf −'] },
  buzzer: { '+': ['+ side', '+ taraf'], '-': ['− side', '− taraf'] }
};
export const legName = (type, pin) => { const l = LEG[type]?.[pin]; return l ? T(l[0], l[1]) : ''; };
