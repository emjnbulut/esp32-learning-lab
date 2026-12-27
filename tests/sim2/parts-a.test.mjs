// The first half of the parts encyclopaedia: texts are complete and follow the writing rules, and every demo
// circuit can be built, has no fault, stays inside the limits of the Uno and does what its "try" sentence says.
//
//   node --test tests/sim2/parts-a.test.mjs              texts and simulator
//   COMPILE=1 node --test tests/sim2/parts-a.test.mjs    also builds every sketch with arduino-cli (two at a time)
//   ONLY=led,rgb …                                       a few types only
//   ARDUINO_LIBS=<folder> …                              folder with libraries that are not installed
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { PARTS, boxOf, isBreadboard, rotatePt } from '../../dist/sim/circuit.mjs';
import { diagnose } from '../../dist/sim/doctor.mjs';
import { Simulator } from '../../dist/sim/runtime.mjs';
import { footprint, stripMarkers } from '../../dist/content/kit.mjs';

const ALL = ['uno', 'nano', 'esp32', 'breadboard', 'breadboard-full', 'led', 'rgb', 'resistor', 'button', 'pot', 'buzzer', 'photores',
  'thermistor', 'tmp36', 'diode', 'capacitor', 'npn', 'slideswitch', 'tilt', 'neopixel', 'seg7', 'shift595', 'l293d'];
const WITHOUT_DEMO = new Set(['uno', 'nano', 'esp32', 'breadboard', 'breadboard-full']);
const TYPES = process.env.ONLY ? process.env.ONLY.split(',') : ALL;
const pages = new Map();
for (const type of TYPES) pages.set(type, (await import(`../../dist/content/parts/${type}.mjs`)).default);
const demos = [...pages].filter(([, page]) => page.demo).map(([type, page]) => ({ type, ...page.demo, code: stripMarkers(page.demo.code) }));

// ---------- texts ----------
const BANNED = { en: /\b(simply|just|easy|easily|obviously|of course)\b/i, tr: /\b(sadece|basitçe)\b/i };
function checkText(where, value) {
  for (const lang of ['en', 'tr']) {
    const text = value?.[lang];
    assert.ok(typeof text === 'string' && text.trim().length > 1, `${where}: ${lang} is missing`);
    assert.doesNotMatch(text, BANNED[lang], `${where} (${lang})`);
    assert.doesNotMatch(text, /!\s*!|\p{Extended_Pictographic}|\s—\s|\bTODO\b| {2}/u, `${where} (${lang})`);
    const prose = text.replace(/`[^`]*`/g, '');
    assert.doesNotMatch(prose, /['"]/, `${where} (${lang}): use ’ and “ ”`);
    assert.equal((text.match(/`/g) || []).length % 2, 0, `${where} (${lang}): a \` is not closed`);
  }
  if (/\b[a-z]{4,}\b/.test(value.en)) assert.notEqual(value.en, value.tr, `${where}: the Turkish text is the English one`);
  assert.doesNotMatch(value.tr.replace(/`[^`]*`/g, ''), /\d\.\d(?!\d\d\b)/, `${where}: Turkish decimals take a comma`);
}
const between = (list, min, max, where) => assert.ok(Array.isArray(list) && list.length >= min && list.length <= max, `${where}: needs ${min} to ${max} entries, has ${list?.length}`);

test('every page is complete, in both languages', () => {
  for (const [type, page] of pages) {
    assert.equal(page.type, type);
    checkText(type + ' what', page.what);
    between(page.how, 2, 4, type + ' how');
    page.how.forEach((t, i) => checkText(`${type} how ${i + 1}`, t));
    between(page.facts, 3, 5, type + ' facts');
    page.facts.forEach((f, i) => { checkText(`${type} fact ${i + 1} name`, f.k); checkText(`${type} fact ${i + 1}`, f.v); });
    checkText(type + ' connect', page.connect);
    between(page.mistakes, 2, 4, type + ' mistakes');
    page.mistakes.forEach((t, i) => checkText(`${type} mistake ${i + 1}`, t));
    for (const [pin, t] of Object.entries(page.pins)) checkText(`${type} pin ${pin}`, t);
    if (WITHOUT_DEMO.has(type)) assert.equal(page.demo, null, type + ' has no demo');
    else checkText(type + ' try', page.demo.try);
  }
});
test('every pin of the catalogue is explained, and no other', () => {
  for (const [type, page] of pages) {
    if (isBreadboard(type)) { assert.deepEqual(Object.keys(page.pins), ['a–e', 'f–j', 'tp', 'tn', 'bp', 'bn']); continue; }
    assert.deepEqual(Object.keys(page.pins).sort(), PARTS[type].pins.map(p => p[0]).sort(), type);
  }
});

// ---------- demo circuits ----------
// A resistor bridges several holes, but only its body in the middle is thick: 6.3 mm long and 2.4 mm across.
function bodyOf(part) {
  if (part.type !== 'resistor' && part.type !== 'diode') return footprint(part);
  const [x0, , x1] = boxOf(part), middle = (x0 + x1) / 2;
  const [ax, ay] = rotatePt(middle - 12.5, -4.8, part.rot), [bx, by] = rotatePt(middle + 12.5, 4.8, part.rot);
  return [part.x + Math.min(ax, bx), part.y + Math.min(ay, by), part.x + Math.max(ax, bx), part.y + Math.max(ay, by)];
}
test('the parts of every demo have room and the doctor finds no fault', () => {
  for (const { type, diagram } of demos) {
    const solid = diagram.parts.filter(p => !isBreadboard(p)).map(part => ({ part, box: bodyOf(part) }));
    solid.forEach((a, i) => solid.slice(i + 1).forEach(b => {
      const wide = Math.min(a.box[2], b.box[2]) - Math.max(a.box[0], b.box[0]), deep = Math.min(a.box[3], b.box[3]) - Math.max(a.box[1], b.box[1]);
      assert.ok(wide <= 0 || deep <= 0, `${type}: ${a.part.id} and ${b.part.id} overlap by ${wide} × ${deep}`);
    }));
    assert.deepEqual(diagnose(diagram).filter(f => f.level !== 'hint').map(f => f.code + ': ' + f.text.en), [], type);
    assert.ok(diagram.parts.some(p => p.type === type), type + ' is not in its own demo');
    for (const w of diagram.wires) if (/:(5V)$/.test(w.a)) assert.equal(w.color, 'red', `${type} ${w.id}`);
    for (const w of diagram.wires) if (/GND/.test(w.a) || /:(bn|tn)\d+$/.test(w.b)) assert.equal(w.color, 'black', `${type} ${w.id}`);
  }
});
test('every sketch is short and tidy', () => {
  for (const { type, code } of demos) {
    const lines = code.trimEnd().split('\n');
    assert.ok(lines.length <= 30, `${type}: ${lines.length} lines`);
    lines.forEach((l, i) => assert.ok(l.length <= 72 && !/\t|\s$/.test(l), `${type} line ${i + 1}: ${l.length} characters`));
  }
});

// Plays the script in steps of 20 ms, as the page does while it draws, and asks `check` after every step
function play({ type, diagram, code, check, script }, { actions = script.actions, ms = script.ms } = {}) {
  const sim = new Simulator(diagram, code), problem = sim.start(), mem = {}, todo = [...actions].sort((a, b) => a.at - b.at);
  assert.equal(problem, null, problem && `${type} line ${problem.line}: ${problem.message}`);
  let doneAt = null, worst = { mA: 0 };
  for (let t = 0; t <= ms; t += 20) {
    while (todo.length && todo[0].at <= t) { const a = todo.shift(); sim.setInput(a.set, a.key, a.value); }
    sim.advance(20000);
    assert.equal(sim.error, null, sim.error && `${type} line ${sim.error.line}: ${sim.error.message}`);
    if (check(sim, mem) && doneAt === null) doneAt = t;
    if (t % 100 === 0) {
      const { amps } = sim.electric();
      for (const w of diagram.wires) if (/^uno:(\d+|A\d)$/.test(w.a) && Math.abs(amps[w.id]) * 1000 > worst.mA) worst = { mA: Math.abs(amps[w.id]) * 1000, wire: w.id };
    }
  }
  return { sim, doneAt, worst };
}
for (const demo of demos) {
  test(`${demo.type}: the demo does what it promises`, () => {
    const { sim, doneAt, worst } = play(demo);
    assert.ok(doneAt !== null, 'the check never became true');
    assert.ok(doneAt > 300, `the check is already true after ${doneAt} ms`);
    assert.deepEqual(sim.warnings.map(w => w.key + ': ' + (w.msg || w.tpl)), []);
    assert.ok(worst.mA <= 20.5, `wire ${worst.wire} carries ${worst.mA.toFixed(1)} mA from a pin`);
    if (demo.script.actions.length) assert.equal(play(demo, { actions: [] }).doneAt, null, 'the check passes although nobody touched anything');
  });
}

// ---------- the real compiler ----------
if (process.env.COMPILE) {
  const run = promisify(execFile), extra = process.env.ARDUINO_LIBS;
  const libraries = extra && existsSync(extra) ? readdirSync(extra).flatMap(name => ['--library', join(extra, name)]) : [];
  test('every sketch compiles for the Uno', { concurrency: 2 }, async t => {
    const root = mkdtempSync(join(tmpdir(), 'parts-a-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    await Promise.all(demos.map(({ type, code }) => t.test(type, async () => {
      const dir = join(root, type);
      mkdirSync(dir);
      writeFileSync(join(dir, type + '.ino'), code);
      const args = ['compile', '-b', 'arduino:avr:uno', '--warnings', 'all', ...libraries, dir];
      const { stderr } = await run('arduino-cli', args).catch(e => assert.fail(`${type}: ${e.stderr || e.message}`));
      const own = stderr.split('\n').filter(l => l.includes(type + '.ino') && /warning|error/.test(l));
      assert.deepEqual(own, [], type);
    })));
  });
}
