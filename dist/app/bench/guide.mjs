// Turns any circuit of the free bench into the same step-by-step guide the ready-made projects have.
import { buildNets, partPins } from '../../sim/circuit.mjs';
import { partInfo } from '../live.mjs';
import { partName } from '../../content/wording.mjs';

const isBase = p => p.type.startsWith('breadboard'), isBoard = p => partInfo(p.type).group === 'board';
export function guideFrom({ name, diagram, code }) {
  const steps = [], open = new Set(diagram.wires.map(w => w.id)), owner = key => diagram.parts.find(p => p.id === key.slice(0, key.lastIndexOf(':'))), nets = buildNets(diagram, { wires: false });
  const first = diagram.parts.filter(p => isBase(p) || (isBoard(p) && partInfo(p.type).seat === 'mat')), placed = new Set(first.map(p => p.id));
  if (first.length) steps.push({ id: 's0', parts: first.map(p => p.id), wires: [], title: { en: 'Lay out the boards', tr: 'Kartları yerleştir' }, why: { en: 'Everything else is plugged into these. Keep the USB cable out until the wiring is done.', tr: 'Diğer her şey bunların üstüne takılır. Bağlantılar bitene kadar USB kablosunu takma.' } });
  const power = diagram.wires.filter(w => { const a = owner(w.a), b = owner(w.b); const rail = k => /:[tb][pn]\d+$/.test(k); return (isBoard(a) && rail(w.b)) || (isBoard(b) && rail(w.a)); });
  if (power.length) { steps.push({ id: 'power', parts: [], wires: power.map(w => w.id), title: { en: 'Bring power to the rails', tr: 'Raylara güç getir' }, why: { en: 'All holes along a rail are joined, so every part can take its power and its ground (GND, 0 V) from there.', tr: 'Bir raydaki bütün delikler birbirine bağlıdır; her parça gücünü ve toprağını (GND, 0 V) oradan alabilir.' } }); power.forEach(w => open.delete(w.id)); }
  const rest = diagram.parts.filter(p => !placed.has(p.id)).sort((a, b) => a.x - b.x), touches = (w, p) => { const mine = new Set(partPins(p).map(q => nets.find(p.id + ':' + q.name))); return owner(w.a) === p || owner(w.b) === p || mine.has(nets.find(w.a)) || mine.has(nets.find(w.b)); };
  const ready = w => [w.a, w.b].every(k => { const o = owner(k); return placed.has(o.id); });
  for (const p of rest) {
    placed.add(p.id); const wires = diagram.wires.filter(w => open.has(w.id) && ready(w) && touches(w, p)); wires.forEach(w => open.delete(w.id)); const n = partName(p, diagram);
    steps.push({ id: 'p-' + p.id, parts: [p.id], wires: wires.map(w => w.id), title: { en: 'Add: ' + n.en, tr: 'Ekle: ' + n.tr() }, why: { en: '', tr: '' } });
  }
  const left = diagram.wires.filter(w => open.has(w.id)); if (left.length) steps.push({ id: 'last', parts: [], wires: left.map(w => w.id), title: { en: 'The last wires', tr: 'Son kablolar' }, why: { en: '', tr: '' } });
  return { id: 'mine', mine: true, board: diagram.parts.some(p => p.type === 'esp32') ? 'esp32' : 'uno', level: 1, minutes: Math.max(5, Math.round((diagram.parts.length + diagram.wires.length) * 0.8)), title: { en: name, tr: name }, tagline: { en: 'A circuit from the free bench.', tr: 'Serbest masadan bir devre.' }, learn: [], diagram, steps, code: '//@ all\n' + code, chunks: [{ id: 'all', title: { en: 'The sketch', tr: 'Program' }, explain: { en: 'This is the whole sketch of the circuit. Tap a line to see what it does.', tr: 'Bu devrenin programının tamamı. Ne yaptığını görmek için bir satıra dokun.' }, gaps: [], focus: [] }], play: [], script: null, tune: [], challenges: [], trouble: [] };
}
