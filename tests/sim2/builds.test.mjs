// Every guided project: complete, can be built on a real desk, has no fault, and does in the simulator what it promises.
//   node --test tests/sim2/builds.test.mjs            ONLY=dimmer,dice …      a few projects only
//   COMPILE=1 node --test tests/sim2/builds.test.mjs  also builds every sketch with arduino-cli (two at a time)
import test from 'node:test'; import assert from 'node:assert/strict'; import { execFile } from 'node:child_process'; import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { promisify } from 'node:util';
import { diagnose } from '../../dist/sim/doctor.mjs'; import { Simulator } from '../../dist/sim/runtime.mjs'; import { chunksOf, stripMarkers, validateBuild } from '../../dist/content/kit.mjs';
const dir = new URL('../../dist/content/builds/', import.meta.url), only = process.env.ONLY?.split(','), builds = [];
for (const f of readdirSync(dir)) { const id = f.replace(/\.mjs$/, ''); if (id === 'index' || only && !only.includes(id)) continue; builds.push((await import(new URL(f, dir))).default); assert.equal(builds.at(-1).id, id); }

function run(build, { actions = build.script.actions, ms = build.script.ms, code = stripMarkers(build.code) } = {}) {
  const sim = new Simulator(build.diagram, code), problem = sim.start(), mem = build.play.map(() => ({})), done = build.play.map(() => null), todo = [...actions].sort((a, b) => a.at - b.at), worst = { mA: 0 }; let total = 0;
  assert.equal(problem, null, problem && `line ${problem.line}: ${problem.message}`);
  for (let t = 0; t <= ms; t += 20) {
    while (todo.length && todo[0].at <= t) { const a = todo.shift(); sim.setInput(a.set, a.key, a.value); }
    sim.advance(20000); assert.equal(sim.error, null, sim.error && `line ${sim.error.line}: ${sim.error.message}`);
    build.play.forEach((p, i) => { if (done[i] === null && p.check(sim, mem[i])) done[i] = t; });
    if (t % 100 === 0) { const { amps } = sim.electric(); let sum = 0; for (const w of build.diagram.wires) if (/^(uno|esp):(\d+|A\d|D\d+)$/.test(w.a)) { const mA = Math.abs(amps[w.id]) * 1000; sum += mA; if (mA > worst.mA) Object.assign(worst, { mA, wire: w.id }); } total = Math.max(total, sum); }
  }
  return { sim, done, worst, total };
}
for (const build of builds) {
  test(`${build.id}: complete and buildable`, () => {
    assert.deepEqual(validateBuild(build), []); assert.deepEqual(diagnose(build.diagram).filter(f => f.level !== 'note').map(f => f.text?.en), []);
    const lines = stripMarkers(build.code).split('\n'); assert.deepEqual(lines.filter(l => l.length > 78), [], 'lines that do not fit'); assert.ok(chunksOf(build).length >= 3);
    for (const t of build.tune) assert.match(build.code, new RegExp(`const \\w+ ${t.name} = `), t.name);
  });
  test(`${build.id}: does what it promises`, () => {
    const { sim, done, worst, total } = run(build), all = JSON.stringify(done); assert.ok(done.every(t => t !== null), `play checks reached at ${all}`); assert.ok(done.every(t => t > 300), `true from the start: ${all}`);
    assert.deepEqual((sim.warnings || []).map(w => w.key + ': ' + (w.msg || w.tpl)), []); assert.ok(worst.mA <= 20.5, `wire ${worst.wire} carries ${worst.mA.toFixed(1)} mA`); assert.ok(total <= 200, `all pins together: ${total.toFixed(0)} mA`);
    if (build.script.actions.length) { const idle = run(build, { actions: [] }).done; build.play.forEach((p, i) => assert.equal(idle[i] !== null, !!p.idle, `check ${i + 1} ${idle[i] !== null ? 'passes although nobody touched anything' : 'needs a hand, remove idle'}`)); }
  });
  test(`${build.id}: runs with the smallest and the largest settings`, () => {
    for (const end of ['min', 'max']) { let code = stripMarkers(build.code); for (const t of build.tune) code = code.replace(new RegExp(`(const \\w+ ${t.name} = )[^;]+`), `$1${t[end]}`); run(build, { code, ms: 1500 }); }
  });
}
if (process.env.COMPILE) test('every sketch compiles', { concurrency: 2 }, async t => {
  const root = mkdtempSync(join(tmpdir(), 'builds-')), cli = promisify(execFile); t.after(() => rmSync(root, { recursive: true, force: true }));
  await Promise.all(builds.map(b => t.test(b.id, async () => {
    const name = b.id.replace(/-/g, '_'), d = join(root, name); mkdirSync(d); writeFileSync(join(d, name + '.ino'), stripMarkers(b.code));
    const { stderr } = await cli('arduino-cli', ['compile', '-b', b.board === 'esp32' ? 'esp32:esp32:esp32' : 'arduino:avr:uno', '--warnings', 'all', d]).catch(e => assert.fail((e.stderr || e.message).slice(0, 600)));
    assert.deepEqual(stderr.split('\n').filter(l => l.includes(name + '.ino') && /warning|error/.test(l)), []);
  })));
});
