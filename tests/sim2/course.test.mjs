// Every task of the course on the new bench: the circuit survives the check, the solution reaches its goals, the guide places everything.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { lessons } from '../../dist/model.mjs'; import { PUBLIC_RELEASED } from '../../dist/releases.mjs';
import { MISSIONS, checkGoals } from '../../dist/missions.mjs'; import { TR_MISSIONS } from '../../dist/i18n.mjs'; import { Simulator } from '../../dist/sim/runtime.mjs';
import { diagnose } from '../../dist/sim/doctor.mjs'; import * as C from '../../dist/app/course/data.mjs'; import { guideFrom } from '../../dist/app/bench/guide.mjs'; import { setLang } from '../../dist/app/ui.mjs';

const released = new Set(lessons.filter(l => PUBLIC_RELEASED.includes(l.unit)).map(l => l.id));   // units 11, 16-18 feed the PIR sensor and the relay from 3.3 V: settle that before they open
globalThis.document ??= { documentElement: {} };   // setLang writes the page language
for (const [id, m] of Object.entries(MISSIONS)) test('course task ' + id, () => {
  for (const lang of ['en', 'tr']) {
    setLang(lang); const s = C.solutionOf(id), a = C.starterOf(id), x = C.missionText(id); assert.ok(s && a); assert.ok(x.title && x.steps.length && x.goals.length === m.goals.length); if (lang === 'tr') assert.ok(TR_MISSIONS[id], 'Turkish text');
    for (const [now, was] of [[s, m.solution], [a, m.starter]]) { assert.equal(now.diagram.parts.length, was.diagram.parts.length); assert.deepEqual(now.diagram.wires.map(w => [w.a, w.b]), was.diagram.wires.map(w => [w.a, w.b])); }
    assert.deepEqual(diagnose(s.diagram).filter(f => f.level === 'error').map(f => f.code), []);
    if (released.has(id)) assert.ok(fs.existsSync(`dist/thumbs/course/${id}.webp`), 'picture');
    if (released.has(id)) assert.deepEqual(diagnose(s.diagram).filter(f => f.level !== 'hint').map(f => f.code), [], 'no warning on the official circuit');
    const steps = guideFrom(s).steps; assert.deepEqual(steps.flatMap(q => q.parts).sort(), s.diagram.parts.map(p => p.id).sort()); assert.deepEqual(steps.flatMap(q => q.wires).sort(), s.diagram.wires.map(w => w.id).sort());
    if (C.needs2D(id)) continue;
    // time passes in frames, like on the page, and the person's actions come from the test script of the task
    const sim = new Simulator(s.diagram, s.code, { nvs: { ...(m.script?.nvs || {}) } }); assert.equal(sim.start(), null); const todo = [...(C.script(id)?.actions || [])].sort((p, q) => p.at - q.at), end = (m.script?.ms || 1000) * 1000 + 2e5; let goals = [];
    assert.ok(todo.every(a => a.set || a.press !== undefined || a.release !== undefined), 'every action is known');
    while (sim.now < end) { while (todo.length && todo[0].at * 1000 <= sim.now) { const a = todo.shift(); if (a.set) sim.setInput(a.set, a.key, a.value); else sim.setInput(a.press ?? a.release, 'down', a.press !== undefined); } sim.advance(16667); goals = checkGoals(m, sim); if (goals.every(Boolean)) break; }
    assert.deepEqual(goals, goals.map(() => true), `${id}: goals reached`);
  }
});
