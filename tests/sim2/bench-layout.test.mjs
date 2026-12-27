// The free bench: a new part always finds a place where it really fits, and starter sketches run.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PARTS, pinsOf } from '../../dist/sim/circuit.mjs';
import { freeSpot, legsOf, holes, seatOf, snap, freeHole, isBase, footprint } from '../../dist/app/bench/layout.mjs';
import { starter } from '../../dist/app/bench/starter.mjs';
import { Simulator } from '../../dist/sim/runtime.mjs';

const base = () => ({ parts: [{ id: 'uno', ...freeSpot('uno', {}, { parts: [], wires: [] }) }, { id: 'bb', ...freeSpot('breadboard', { front: 'a' }, { parts: [], wires: [] }) }].map((p, i) => ({ ...p, id: ['uno', 'bb'][i] })), wires: [] });
const add = (d, type, id) => { const p = { ...freeSpot(type, {}, d), id }; d.parts.push(p); return p; };

test('every part finds a free place next to an Uno and a breadboard', () => {
  for (const type of Object.keys(PARTS)) {
    const d = base(), p = add(d, type, 'x'), legs = legsOf(p, holes(d)); assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y), type);
    if (seatOf(p) === 'bb') assert.ok(legs.every(l => l.hole && !/^[tb][pn]/.test(l.hole.name)), type + ' stands in holes');
    else { const f = footprint(p); for (const q of d.parts.filter(q => q !== p && seatOf(q) === 'mat')) { const g = footprint(q); assert.ok(f[0] >= g[2] || g[0] >= f[2] || f[1] >= g[3] || g[1] >= f[3], `${type} lies on ${q.type}`); } }
  }
});
test('many parts in a row never share a hole', () => {
  const d = base(); ['led', 'resistor', 'button', 'hcsr04', 'led', 'photores', 'buzzer', 'rgb', 'pot', 'resistor'].forEach((t, i) => add(d, t, 'p' + i));
  const map = holes(d), used = d.parts.filter(p => !isBase(p)).flatMap(p => legsOf(p, map)).map(l => l.hole?.key).filter(Boolean); assert.equal(new Set(used).size, used.length); assert.ok(used.length > 20);
});
test('a held part jumps into the nearest holes and stays free on the mat', () => {
  const d = base(), p = add(d, 'led', 'led1'), s = snap(p, p.x + 4, p.y - 3, d); assert.deepEqual([s.x, s.y, s.on], [p.x, p.y, true]); assert.equal(snap(p, p.x, p.y + 900, d).on, false);
});
test('a used hole gives a free hole of the same strip', () => {
  const d = base(), p = add(d, 'led', 'led1'), leg = legsOf(p, holes(d))[0].hole.key, k = freeHole(leg, d); assert.notEqual(k, leg); assert.equal(k.replace(/^bb:[a-j]/, ''), leg.replace(/^bb:[a-j]/, '')); assert.equal(freeHole('led1:' + pinsOf(p)[0][0], d), k);
});
test('the starter sketch of a small circuit runs', () => {
  const d = base(), wire = (a, b) => d.wires.push({ id: 'w' + d.wires.length, a, b, color: 'green' }), at = (id, pin) => legsOf(d.parts.find(p => p.id === id), holes(d)).find(l => l.name === pin).hole.key;
  add(d, 'led', 'led1'); add(d, 'button', 'btn1'); add(d, 'hcsr04', 'son1'); wire('uno:9', freeHole(at('led1', 'A'), d)); wire('uno:GND.1', freeHole(at('led1', 'C'), d));
  const legs = pinsOf(d.parts.find(p => p.id === 'btn1')).map(q => q[0]); wire('uno:2', freeHole(at('btn1', legs[0]), d)); wire('uno:7', freeHole(at('son1', 'TRIG'), d)); wire('uno:8', freeHole(at('son1', 'ECHO'), d));
  const s = starter(d); assert.match(s.code, /LED_PIN = 9/); assert.match(s.code, /BUTTON_PIN = 2/); assert.match(s.code, /ECHO_PIN = 8/); const sim = new Simulator(d, s.code), e = sim.start(); assert.equal(e, null, e?.message); sim.runFor(1500); assert.notEqual(sim.status, 'error', sim.error?.message); assert.ok(sim.state('led1'));
});
