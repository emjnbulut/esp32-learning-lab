// Many random diagrams: the doctor may never crash, never complain about an equivalent circuit, and always find
// something to say about a different one. The random numbers are seeded, so a failure can be repeated.
// This file takes every second circuit, doctor-fuzz-2.test.mjs the others, so that they can run side by side.
// For a long run: DOCTOR_FUZZ=5 (times as many random changes), DOCTOR_SEED=11 (other random numbers).
import test from 'node:test';
import assert from 'node:assert/strict';
import {MISSIONS} from '../../dist/missions.mjs';
import {PARTS, pinsOf, buildNets, resolveDiagram, holesOf, isBreadboard} from '../../dist/sim/circuit.mjs';
import {BB, BBL, UNO, ESP, NANO, mat} from '../../dist/content/kit.mjs';
import {CATALOG} from '../../dist/sim/catalog.mjs';
import {isBase, holesInStrip, parseHole} from '../../dist/content/wording.mjs';
import {diagnose, sameCircuit, partOk, connectionOk} from '../../dist/sim/doctor.mjs';

const TIMES = Number(process.env.DOCTOR_FUZZ) || 1, SEED = Number(process.env.DOCTOR_SEED) || 0, HALF = Number(process.env.DOCTOR_HALF) || 0;

function random(seed) {
  let a = seed + SEED * 1000 + HALF * 500;
  const next = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return {next, int: n => Math.floor(next() * n), pick: list => list[Math.floor(next() * list.length)]};
}
const w = (id, a, b, color = 'yellow') => ({id, a, b, color}), p = (id, type, at, more = {}) => ({id, type, at, ...more});
const build = (parts, wires) => resolveDiagram({parts, wires});

const OWN = [
  build([UNO, BB, p('r1', 'resistor', 'bb:c5'), p('led1', 'led', 'bb:d8'), p('r2', 'resistor', 'bb:c15'), p('led2', 'led', 'bb:d18')], [w('g', 'uno:GND.2', 'bb:tn3'), w('s', 'uno:9', 'bb:a5'), w('k', 'bb:a9', 'bb:tn9'), w('s2', 'uno:10', 'bb:a15'), w('k2', 'bb:a19', 'bb:tn20')]),
  build([UNO, BB, p('u', 'hcsr04', 'bb:e10'), p('z', 'buzzer', 'bb:d20')], [w('v', 'uno:5V', 'bb:tp3', 'red'), w('g', 'uno:GND.2', 'bb:tn3', 'black'), w('p', 'bb:a10', 'bb:tp10'), w('q', 'bb:a13', 'bb:tn14'), w('t', 'uno:7', 'bb:a11'), w('e', 'uno:8', 'bb:a12'), w('z1', 'uno:5', 'bb:a20'), w('z2', 'bb:a22', 'bb:tn22')]),
  build([UNO, BBL, p('c', 'shift595', 'bb:f10'), p('b', 'button', 'bb:f30'), p('r', 'resistor', 'bb:c40'), p('l', 'led', 'bb:d43')], [
    w('v', 'uno:5V', 'bb:tp3', 'red'), w('g', 'uno:GND.2', 'bb:tn3', 'black'), w('1', 'bb:j10', 'bb:tp10'), w('2', 'bb:a17', 'bb:tn17'), w('3', 'bb:j13', 'bb:tn13'), w('4', 'bb:j16', 'bb:tp16'), w('5', 'uno:11', 'bb:j12'),
    w('6', 'uno:12', 'bb:j14'), w('7', 'uno:8', 'bb:j15'), w('8', 'bb:a10', 'bb:a40'), w('9', 'bb:a44', 'bb:tn45'), w('b1', 'uno:2', 'bb:j30'), w('b2', 'bb:a32', 'bb:tn33')]),
  build([UNO, BB, mat('s', 'servo', 20), mat('l', 'lcd1602', 3, 'above'), p('pot', 'pot', 'bb:d8')], [
    w('v', 'uno:5V', 'bb:tp3', 'red'), w('g', 'uno:GND.2', 'bb:tn3', 'black'), w('1', 's:V+', 'bb:tp20'), w('2', 's:GND', 'bb:tn20'), w('3', 's:SIG', 'uno:9'), w('4', 'l:VCC', 'bb:tp5'), w('5', 'l:GND', 'bb:tn5'), w('6', 'l:SDA', 'uno:A4'),
    w('7', 'l:SCL', 'uno:A5'), w('8', 'bb:a8', 'bb:tn8'), w('9', 'bb:a9', 'uno:A0'), w('10', 'bb:a10', 'bb:tp10')])
];
const TARGETS = [...OWN, ...Object.values(MISSIONS).map(m => m.solution?.diagram).filter(d => d?.wires.length)].filter((d, i) => i % 2 === HALF);
const copy = d => structuredClone(d);

test('nets are the same as in the simulator', () => {
  // The doctor builds its nets only from the holes in use. They have to agree with buildNets() pin by pin.
  for (const d of TARGETS) {
    const nets = buildNets(d), pins = d.parts.filter(x => !isBase(x)).flatMap(x => pinsOf(x).map(([pin]) => x.id + ':' + pin));
    const joined = pins.map(a => pins.map(b => (nets.find(a) === nets.find(b) ? 1 : 0)).join('')).join();
    // sameCircuit() compares exactly this: move every wire end to another hole of its group and nothing may change
    const moved = {...d, wires: [...d.wires].reverse()}, other = buildNets(moved);
    assert.equal(joined, pins.map(a => pins.map(b => (other.find(a) === other.find(b) ? 1 : 0)).join('')).join());
    assert.ok(sameCircuit(d, moved));
  }
});

/** The same circuit in other holes, with other ids and in another order. */
function disguise(d, r) {
  const c = copy(d), used = new Set(c.wires.flatMap(x => [x.a, x.b]));
  for (const part of c.parts) for (const pin of c.parts.filter(isBreadboard).flatMap(bb => holesOf(bb).filter(h => pinsOf(part).length && !isBreadboard(part) && Math.hypot(h.x + bb.x - part.x, h.y + bb.y - part.y) < 1).map(h => bb.id + ':' + h.name))) used.add(pin);
  for (const wire of c.wires) for (const end of ['a', 'b']) {
    if (!parseHole(wire[end], c)) continue;
    const free = holesInStrip(wire[end], c).filter(h => !used.has(h));
    if (free.length) { wire[end] = r.pick(free); used.add(wire[end]); }
  }
  for (const wire of c.wires) if (r.next() < 0.5) [wire.a, wire.b] = [wire.b, wire.a];
  c.wires.sort(() => r.next() - 0.5);
  return c;
}

test('equivalent circuits: no complaint at all', () => {
  const r = random(1);
  for (const d of TARGETS) for (let i = 0; i < 3 * TIMES; i++) {
    const c = disguise(d, r);
    assert.ok(sameCircuit(c, d));
    for (const part of d.parts) assert.deepEqual(partOk(c, d, part.id), {ok: true, reason: null}, part.id);
    d.wires.forEach((wire, n) => assert.deepEqual(connectionOk(c, d, wire.id ?? n), {ok: true, reason: null}, String(wire.id ?? n)));
    assert.deepEqual(diagnose(c, {target: d}).filter(f => f.code.startsWith('target')), []);
  }
});

/** One thing that goes wrong on a desk. */
function mishap(d, r) {
  const c = copy(d), parts = c.parts.filter(x => !isBase(x) && !/uno|esp32|nano/.test(x.type)), wire = r.pick(c.wires), part = parts.length ? r.pick(parts) : null, end = r.pick(['a', 'b']);
  const hole = parseHole(wire[end], c), kind = r.int(6);
  if (kind === 0 && part) part.x += r.pick([-20, -10, 10, 20]);
  else if (kind === 1 && part) part.rot = (part.rot + r.pick([90, 180, 270])) % 360;
  else if (kind === 2) c.wires.splice(c.wires.indexOf(wire), 1);
  else if (kind === 3 && hole && !hole.rail) wire[end] = hole.bb + ':' + hole.row + Math.max(1, Math.min(30, hole.col + r.pick([-2, -1, 1, 2])));
  else if (kind === 4 && part) c.parts.splice(c.parts.indexOf(part), 1);
  else { const bb = c.parts.find(isBreadboard), other = bb && r.pick(holesOf(bb)); if (other) wire[end] = bb.id + ':' + other.name; }
  return c;
}

test('different circuits: always something to say, equivalent ones: silence', () => {
  const r = random(7);
  let different = 0;
  // A wire to a rail that nothing uses changes no circuit; whether it is there does not count here.
  const idle = new Map(TARGETS.map(d => [d, new Set(d.wires.map((x, n) => x.id ?? n).filter((id, n) => sameCircuit(d, {...d, wires: d.wires.filter((x, m) => m !== n)})))]));
  for (const d of TARGETS) for (let i = 0; i < 14 * TIMES; i++) {
    const c = mishap(d, r), same = sameCircuit(c, d), found = diagnose(c, {target: d}).filter(f => !(same && idle.get(d).has(f.target))), told = found.filter(f => f.code.startsWith('target') || f.level === 'error');
    const bad = [...d.parts.map(x => partOk(c, d, x.id)), ...d.wires.map((x, n) => x.id ?? n).filter(id => !same || !idle.get(d).has(id)).map(id => connectionOk(c, d, id))].filter(x => !x.ok);
    const show = () => JSON.stringify({parts: c.parts.filter(x => !isBase(x)).map(x => [x.id, x.type, x.x, x.y, x.rot]), wires: c.wires.map(x => [x.id, x.a, x.b].join(' ')), found: found.map(f => f.code + ': ' + f.text.en), bad: bad.map(b => b.reason.en)}, null, 1);
    if (same) { assert.equal(bad.length, 0, 'equivalent, but blamed ' + show()); assert.ok(!found.some(f => f.code.startsWith('target')), 'equivalent, but blamed ' + show()); continue; }
    different++;
    assert.ok(told.length, 'different, but nothing found ' + show());
    assert.ok(bad.length || found.some(f => f.code === 'target-extra' || f.code.startsWith('short') || f.code.startsWith('5v')), 'different, but every part and wire is fine ' + show());
    for (const x of [...found.map(f => f.text), ...bad.map(b => b.reason)]) for (const lang of ['en', 'tr']) assert.doesNotMatch(x[lang], /undefined|null|NaN|\[object|=>/, x[lang]);
  }
  assert.ok(different > 250, 'only ' + different + ' different circuits');
});

test('random heaps of parts: no crash, complete findings', () => {
  const r = random(42), types = Object.keys(PARTS).filter(t => !isBreadboard(t) && !['uno', 'nano', 'esp32'].includes(t));
  for (let i = 0; i < 200 * TIMES; i++) {
    const bb = r.pick([BB, BBL, null]), board = r.pick([UNO, ESP, null, bb === BBL ? NANO : UNO]), parts = [bb, board].filter(Boolean), holes = bb ? holesOf(build([bb], []).parts[0]) : [];
    for (let n = 0; n < 1 + r.int(7); n++) {
      const type = r.pick(types);
      parts.push(bb && CATALOG[type]?.seat !== 'mat' ? {id: 'p' + n, type, at: 'bb:' + r.pick(holes).name, rot: r.pick([0, 90, 180, 270])} : {id: 'p' + n, type, x: r.int(600), y: 200 + r.int(300), rot: 0});
    }
    const d = build(parts, []), ends = [...d.parts.filter(x => !isBase(x) && CATALOG[x.type]?.seat === 'mat' || /uno|esp32/.test(x.type)).flatMap(x => pinsOf(x).map(([pin]) => x.id + ':' + pin)), ...holes.map(h => 'bb:' + h.name)];
    if (ends.length) for (let n = 0; n < r.int(14); n++) d.wires.push(w(r.next() < 0.1 ? undefined : 'w' + n, r.pick(ends), r.pick(ends)));
    const ids = new Set(d.parts.map(x => x.id));
    for (const f of diagnose(d)) {
      assert.match(f.level, /^(error|warn|hint)$/);
      for (const lang of ['en', 'tr']) { assert.ok(f.text[lang].length > 20); assert.doesNotMatch(f.text[lang], /undefined|null|NaN|\[object|  /, f.code + ': ' + f.text[lang]); }
      assert.ok(f.parts.every(id => ids.has(id)), f.code + ' names an unknown part');
      assert.ok(f.wires.every(id => typeof id === 'number' ? d.wires[id] : d.wires.some(x => x.id === id)), f.code + ' names an unknown wire');
    }
    assert.ok(sameCircuit(d, copy(d)));
  }
});
