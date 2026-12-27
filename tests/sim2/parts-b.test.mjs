// The second half of the parts encyclopaedia (modules, displays, motors): texts are complete and follow the writing rules,
// and every demo circuit can be built, has no fault, stays inside the limits of the Uno and does what its "try" says.
//
//   node --test tests/sim2/parts-b.test.mjs              texts and simulator
//   COMPILE=1 node --test tests/sim2/parts-b.test.mjs    also builds every sketch with arduino-cli (two at a time)
//   ONLY=servo,rtc …                                     a few types only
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

const ALL = ['ldr', 'dht11', 'oled', 'pir', 'relay', 'tm1637', 'lcd1602', 'matrix8', 'hcsr04', 'joystick', 'keypad', 'encoder', 'touch',
  'irobst', 'sound', 'water', 'soil', 'flame', 'gas', 'mpu6050', 'irrecv', 'rfid', 'rtc', 'servo', 'motor', 'stepper', 'battery9v'];
const TYPES = process.env.ONLY ? process.env.ONLY.split(',').filter(t => ALL.includes(t)) : ALL;
const pages = new Map();
for (const type of TYPES) pages.set(type, (await import(`../../dist/content/parts/${type}.mjs`)).default);
const demos = [...pages].map(([type, page]) => ({ type, ...page.demo, code: stripMarkers(page.demo.code) }));

// ---------- texts ----------
const BANNED = { en: /\b(simply|just|easy|easily|obviously|of course|as if|like a (?:door|water|pipe|tap))\b/i, tr: /\b(sadece|basitçe|kolayca|tıpkı)\b/i };
function checkText(where, value) {
  for (const lang of ['en', 'tr']) {
    const text = value?.[lang];
    assert.ok(typeof text === 'string' && text.trim().length > 1, `${where}: ${lang} is missing`);
    const prose = text.replace(/`[^`]*`/g, '');
    assert.doesNotMatch(prose, BANNED[lang], `${where} (${lang})`);
    assert.doesNotMatch(text, /!\s*!|\p{Extended_Pictographic}|\s—\s|\bTODO\b| {2}/u, `${where} (${lang})`);
    assert.doesNotMatch(prose, /['"]/, `${where} (${lang}): use ’ and “ ”`);
    assert.equal((text.match(/`/g) || []).length % 2, 0, `${where} (${lang}): a \` is not closed`);
  }
  if (/\b[a-z]{4,}\b/.test(value.en)) assert.notEqual(value.en, value.tr, `${where}: the Turkish text is the English one`);
  const tr = value.tr.replace(/`[^`]*`/g, '');
  assert.doesNotMatch(tr, /\d\.\d(?!\d\d\b)/, `${where}: Turkish decimals take a comma`);
  assert.doesNotMatch(tr, /[+−] hattı/, `${where}: the rails are called "+ rayı" and "− rayı"`);
}
const between = (list, min, max, where) => assert.ok(Array.isArray(list) && list.length >= min && list.length <= max, `${where}: needs ${min} to ${max} entries, has ${list?.length}`);
const allTexts = page => [page.what, ...page.how, ...Object.values(page.pins), ...page.facts.flatMap(f => [f.k, f.v]), page.connect, ...page.mistakes, page.demo.try];

test('every page is complete, in both languages', () => {
  for (const [type, page] of pages) {
    assert.equal(page.type, type);
    between(page.how, 2, 4, type + ' how');
    between(page.facts, 3, 5, type + ' facts');
    between(page.mistakes, 2, 4, type + ' mistakes');
    allTexts(page).forEach((t, i) => checkText(`${type} text ${i + 1}`, t));
  }
});
test('every pin of the catalogue is explained, and no other', () => {
  for (const [type, page] of pages) assert.deepEqual(Object.keys(page.pins).sort(), PARTS[type].pins.map(p => p[0]).sort(), type);
});
// The page shows these sections from top to bottom, so an abbreviation has to be written out where it is first met.
const LONG = {
  LED: ['light-emitting diode', 'ışık yayan diyot'], GND: ['round', 'oprak'], PWM: ['pulse width modulation', 'darbe genişlik modülasyonu'],
  LCD: ['liquid crystal display', 'sıvı kristal ekran'], OLED: ['organic light-emitting diode', 'organik ışık yayan diyot'],
  RTC: ['real-time clock', 'gerçek zamanlı saat'], RFID: ['radio-frequency identification', 'radyo frekansıyla tanıma'],
  PIR: ['passive infrared', 'pasif kızılötesi'], SPI: ['serial peripheral interface', 'seri çevre birimi arayüzü'], UID: ['unique identifier', 'benzersiz kimlik'],
  LDR: ['light-dependent resistor', 'ışığa bağlı bir direnç'], NTC: ['resistor whose resistance falls', 'direnci düşen bir direnç'], ppm: ['parts per million', 'milyonda bir parça'],
  mAh: ['milliamp-hour', 'miliamper-saat'], 'I²C': ['bus', 'veri yolu'], kHz: ['kilohertz', 'kilohertz'], MHz: ['megahertz', 'megahertz'],
  nm: ['nanometre', 'nanometre'], nF: ['nanofarad', 'nanofarad'], 'µF': ['microfarad', 'mikrofarad'], pF: ['picofarad', 'pikofarad'], 'µs': ['microsecond', 'mikrosaniye'],
  'µA': ['microamp', 'mikroamper'], mA: ['milliamp', 'miliamper'], ms: ['millisecond', 'milisaniye'], 'Ω': ['ohm', 'ohm'], 'kΩ': ['kiloohm', 'kiloohm'], 'MΩ': ['megaohm', 'megaohm'], V: ['volt', 'volt']
};
test('abbreviations and units are written out on the page that uses them', () => {
  const missing = [];
  for (const [type, page] of pages) {
    ['en', 'tr'].forEach((lang, i) => {
      const text = allTexts(page).map(t => t[lang].replace(/`[^`]*`/g, '')).join(' \n ');
      for (const [short, long] of Object.entries(LONG)) {
        const used = new RegExp(`(?<![\\p{L}\\d+])(?:\\d[\\d.,]*\\s?)?${short}(?![\\p{L}\\d+])`, 'u').test(text);
        if (used && !text.includes(long[i])) missing.push(`${type} ${lang}: ${short}`);
      }
    });
  }
  assert.deepEqual(missing, []);
});
test('the safety rules are on the pages that need them', () => {
  const says = (type, en, tr) => {
    if (!pages.has(type)) return;
    for (const [lang, want] of [['en', en], ['tr', tr]]) assert.match(allTexts(pages.get(type)).map(t => t[lang]).join('\n'), want, `${type} ${lang}`);
  };
  says('relay', /Never connect mains voltage \(230 V\)/, /asla şebeke gerilimi \(230 V\) bağlama/);
  for (const type of ['servo', 'motor', 'stepper']) says(type, /20 mA/, /20 mA/);
  says('gas', /not a safety device/, /güvenlik cihazı değildir/);
  says('flame', /not a fire alarm/, /yangın alarmı değildir/);
  says('rfid', /Never 5 V/, /Asla 5 V verme/);
  says('battery9v', /never to 5V or to a pin/, /5V’a ya da bir pine asla bağlanmaz/);
});

// ---------- demo circuits ----------
// A resistor bridges several holes, but only its body in the middle is thick: 6.3 mm long and 2.4 mm across.
function bodyOf(part) {
  if (part.type !== 'resistor') return footprint(part);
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
    for (const w of diagram.wires) {
      const ends = [w.a, w.b];
      if (ends.some(e => /:(5V|3V3|[bt]p\d+)$/.test(e))) assert.equal(w.color, 'red', `${type} ${w.id}`);
      if (ends.some(e => /:(GND(\.\d)?|[bt]n\d+)$/.test(e))) assert.equal(w.color, 'black', `${type} ${w.id}`);
    }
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
    assert.ok(demo.script.actions.length, 'the visitor has something to do');
    assert.equal(play(demo, { actions: [] }).doneAt, null, 'the check passes although nobody touched anything');
    // each action matters: without the last one the check must not pass
    const wanted = demo.script.actions.slice(0, -1);
    if (wanted.length) {
      const last = demo.script.actions.at(-1), release = last.value === null || last.value === false;
      if (!release) assert.equal(play(demo, { actions: wanted }).doneAt, null, 'the check passes without the last action');
    }
  });
}

// ---------- the real compiler ----------
if (process.env.COMPILE) {
  const run = promisify(execFile), extra = process.env.ARDUINO_LIBS;
  const libraries = extra && existsSync(extra) ? readdirSync(extra).flatMap(name => ['--library', join(extra, name)]) : [];
  test('every sketch compiles for the Uno', { concurrency: 2 }, async t => {
    const root = mkdtempSync(join(tmpdir(), 'parts-b-'));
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
