// The ESP32 course in the new design: the path, a question, tasks on the 3D bench, the guided wiring, a checkpoint, the notebook.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { open, fits, player, BASE, WAIT } from './browser.mjs';
import { lessons } from '../dist/model.mjs'; import { MISSIONS } from '../dist/missions.mjs';

const upTo = id => ({ 'pin-by-pin-progress-v1': { version: 1, completed: lessons.slice(0, lessons.findIndex(l => l.id === id)).map(l => l.id), dates: ['2026-12-01'] } });
const bench = (page, id) => page.waitForFunction(id => window.__free?.task?.l.id === id && __free.bench.shown, id, WAIT), done = page => page.evaluate(() => JSON.parse(localStorage.getItem('pin-by-pin-progress-v1') || '{}').completed || []);
const type = (page, code) => page.evaluate(c => { document.querySelector('.ed-text').value = c; document.querySelector('.ed-text').dispatchEvent(new Event('input')); }, code);

test('the path: every task is open, the first one is suggested, and it fits a small phone in both languages', async () => {
  for (const [locale, phone] of [['en-US', 0], ['tr-TR', 360]]) {
    const page = await open('#/course', { locale, phone }); await page.waitForSelector('.unit'); assert.equal(await page.locator('.unit').count(), 18); assert.equal(await page.locator('.coming').count(), 0); assert.equal(await fits(page), true);
    const steps = await page.locator('.step').count(); assert.ok(steps > 40); assert.equal(await page.locator('a.step').count(), steps); assert.equal(await page.locator('.checkpoint a.btn').count(), 18); assert.equal(await page.locator('.lock').count(), 0); assert.equal(await page.locator('.step.now').getAttribute('href'), '#/lesson/hello');
    await page.click('[data-id="blink"]'); await page.waitForFunction(() => window.__free?.task, null, WAIT); assert.match(page.url(), /#\/lesson\/blink$/); await page.done();
  }
});

test('addresses of the first version lead to the new pages, and the 2D version still opens', async () => {
  for (const [hash, want, sel] of [['#/ders/hello', '#/lesson/hello', '.task .goals'], ['#/defter', '#/notebook', '.panel'], ['#/learn', '#/course', '.unit'], ['#/workshop', '#/bench', '.player.free']]) { const page = await open(hash); await page.waitForSelector(sel, WAIT); assert.ok(page.url().endsWith(want), page.url()); await page.done(); }
  const page = await open(''); await page.goto(BASE.replace('index.html', 'course.html') + '#/lesson/hello'); await page.waitForSelector('.mission-lab'); await page.done();
});

test('a task: the sketch reaches the goals, the progress and the work are kept, the next step opens', async () => {
  const page = await open('#/lesson/hello'); await bench(page, 'hello'); assert.equal(await page.locator('.goals li.ok').count(), 0);
  await page.click('[data-do=task-hint]'); assert.equal(await page.locator('.hint-list p').count(), 1);
  await page.click('#tab-code'); await type(page, MISSIONS.hello.solution.code); await page.click('[data-do=run]'); await page.waitForSelector('.won a', WAIT); assert.equal(await page.locator('.goals li.ok').count(), 3); assert.deepEqual(await done(page), ['hello']);
  // the first version reads the same saved work
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('pin-by-pin-work-v1')).hello.code), MISSIONS.hello.solution.code);
  await page.click('.won a'); await bench(page, 'hello2'); assert.match(await page.evaluate(() => __free.data.code), /Hello, ESP32!/); await page.done();
});

test('the wiring of a task: plugged in step by step, then the task goes on with the finished circuit', async () => {
  const page = await open('#/lesson/circuit', { seed: upTo('circuit') }); await bench(page, 'circuit'); assert.equal(await page.evaluate(() => __free.data.diagram.wires.length), 0);
  await page.click('[data-do=wire-guide], .guide-me'); await player(page, 'meet'); assert.equal(await page.locator('.phases button').count(), 2); await page.click('[data-do=start][data-arg=desk]'); await player(page, 'build');
  for (let i = 0; i < 40 && await page.evaluate(() => !!window.__player.at); i++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(60); }
  await bench(page, 'circuit'); assert.equal(await page.evaluate(() => __free.data.diagram.wires.length), MISSIONS.circuit.solution.diagram.wires.length);
  await page.click('[data-do=run]'); await page.waitForSelector('.won a', WAIT); assert.ok((await done(page)).includes('circuit')); await page.done();
});

test('solution, undo and start over on a phone; the page keeps its width', async () => {
  const page = await open('#/lesson/blink', { seed: upTo('blink'), phone: 390, locale: 'tr-TR' }); await bench(page, 'blink'); assert.equal(await fits(page), true);
  await page.click('[data-do=task-solution]'); await page.click('dialog button[value=all]'); await page.click('[data-do=run]'); await page.waitForSelector('.won a', WAIT); assert.ok((await done(page)).includes('blink'));
  await page.click('[data-do=run]'); await page.click('[data-do=task-reset]'); await page.click('dialog button[value=yes]'); assert.equal(await page.evaluate(() => __free.data.diagram.wires.length), MISSIONS.blink.starter.diagram.wires.length); assert.ok((await done(page)).includes('blink')); await page.done();
});

test('a question explains a wrong answer and accepts the right one; a checkpoint opens the next unit', async () => {
  const q = lessons.find(l => l.type === 'quiz'), page = await open('#/lesson/' + q.id, { seed: upTo(q.id) }); await page.waitForSelector('.choices');
  await page.click(`.choices [data-arg="${(q.answer + 1) % 3}"]`); await page.click('[data-do=check]'); assert.ok(await page.locator('.say.no').count()); await page.click(`.choices [data-arg="${q.answer}"]`); await page.click('[data-do=check]'); assert.ok(await page.locator('.say.yes').count()); assert.ok((await done(page)).includes(q.id));
  const c = lessons.find(l => l.type === 'checkpoint'); await page.goto(BASE + '#/lesson/' + c.id); await page.waitForSelector('.questions');
  const fill = async ok => { for (const [i, x] of c.questions.entries()) { if (x.choices) { const b = page.locator(`[data-arg="${i}-${ok ? x.answer : (x.answer + 1) % x.choices.length}"]`); if (await b.isEnabled()) await b.click(); } else { const f = page.locator(`[data-in="${i}"]`); if (await f.isEnabled()) await f.fill(String(ok ? x.answer : 99999)); } } };
  await fill(false); await page.click('[data-do=grade]'); assert.ok(await page.locator('.say.no').count()); assert.ok(!(await done(page)).includes(c.id)); await page.click('[data-do=again]'); await fill(true); await page.click('[data-do=grade]'); assert.ok(await page.locator('.say.yes').count()); assert.ok((await done(page)).includes(c.id));
  await page.goto(BASE + '#/course'); await page.waitForSelector('#unit-2 a.step'); await page.done();
});

test('the notebook: backup, another browser, reset', async () => {
  const page = await open('#/notebook', { seed: { ...upTo('circuit'), 'pin-by-pin-work-v1': { hello: MISSIONS.hello.solution } } }); await page.waitForSelector('.done-list'); const n = await page.locator('.done-list li').count(); assert.ok(n >= 5);
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('[data-do=export]')]), path = await file.path(); assert.equal(JSON.parse(fs.readFileSync(path, 'utf8')).format, 'pin-by-pin-backup');
  const other = await open('#/notebook'); await other.waitForSelector('.panel'); await other.setInputFiles('input[type=file]', path); await other.waitForSelector('.done-list'); assert.equal(await other.locator('.done-list li').count(), n); assert.ok(await other.evaluate(() => JSON.parse(localStorage.getItem('pin-by-pin-work-v1')).hello.code.length > 20));
  await other.setInputFiles('input[type=file]', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') }); await other.waitForSelector('.toast'); assert.equal(await other.locator('.done-list li').count(), n); await other.done();
  await page.click('[data-do=reset]'); await page.click('dialog button[value=yes]'); await page.waitForSelector('.empty'); assert.deepEqual(await done(page), []); await page.done();
});
