// The old address: every link opens the same page at the new address, and saved work comes along once.
import test from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import * as B from './browser.mjs'; import { MISSIONS } from '../dist/missions.mjs'; import { lessons } from '../dist/model.mjs';
const { BASE, WAIT } = B, NEW = 'https://pinbypinlab.github.io/', HERE = BASE.replace('index.html', '');
let old, OLD;
test.before(async () => {
  old = http.createServer((q, r) => {
    let name = new URL(q.url, 'http://x').pathname, code = 200; if (name.endsWith('/')) name += 'index.html'; let file = path.resolve('old-address', '.' + name); if (!fs.existsSync(file)) { file = path.resolve('old-address/404.html'); code = 404; }
    r.writeHead(code, { 'Content-Type': file.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' }).end(fs.readFileSync(file, 'utf8').replaceAll(NEW, HERE));
  }).listen(0, '127.0.0.1'); await new Promise(r => old.once('listening', r)); OLD = `http://127.0.0.1:${old.address().port}/esp32-learning-lab/`;
});
test.after(() => { old?.closeAllConnections(); old?.close(); });
const done = lessons.filter(l => l.unit < 3).map(l => l.id), P = 'pin-by-pin-', blink = MISSIONS.blink.starter.diagram;
const mine = { [P + 'lang']: 'tr', [P + 'progress-v1']: { version: 1, completed: done, dates: ['2026-11-20'] }, [P + 'work-v1']: { blink: { code: '// çalışmam ✓\nvoid setup(){}\nvoid loop(){}', diagram: blink }, hello: { code: 5 } }, [P + 'projects-v1']: { current: 'pa', list: [{ id: 'pa', name: 'Gece lambası', code: 'void setup(){}\nvoid loop(){}', diagram: blink, updated: 1 }, { id: 'broken' }] }, [P + 'builds-v1']: { blink: { done: true, progress: { build: 3 } } }, [P + 'kit-v1']: { servo: 1 }, [P + 'settings-v1']: { sound: false } };
async function visitor(saved) {   // a browser that used the old address
  const context = await B.browser.newContext({ locale: 'en-US', acceptDownloads: true }), page = await context.newPage(); page.setDefaultTimeout(30000); page.errors = []; page.on('pageerror', e => page.errors.push(e.message));
  await page.route(OLD + 'seed', r => r.fulfill({ contentType: 'text/html', body: 'seed' })); await page.goto(OLD + 'seed');
  await page.evaluate(s => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, saved); return page;
}
const kept = (page, key) => page.evaluate(k => JSON.parse(localStorage.getItem(k)), P + key), at = (page, url) => page.waitForURL(url, WAIT);

test('old links open the same page at the new address', async () => {
  const page = await visitor({});
  for (const [from, to] of [['', ''], ['#/course', '#/course'], ['index.html#/build/blink', '#/build/blink'], ['#/ders/hello', '#/lesson/hello'], ['course.html#/lesson/hello', 'course.html#/lesson/hello'], ['licensing.html', 'licensing.html'], ['old/page#/parts', '#/parts']]) {
    await page.goto(OLD + from).catch(e => { if (!/interrupted|ERR_ABORTED/.test(e.message)) throw e; }); await at(page, u => u.href.replace('index.html', '') === HERE + to); await page.waitForSelector('h1');
  }
  assert.deepEqual(page.errors, []); await page.context().close();
});
test('the address of 27 December 2026 opens the same pages, and an unknown address says so', async () => {
  const page = await visitor({});
  for (const [from, to] of [['', ''], ['index.html#/build/blink', '#/build/blink'], ['course.html#/lesson/hello', 'course.html#/lesson/hello'], ['licensing.html', 'licensing.html'], ['some/page#/parts', '#/parts']]) {
    await page.goto(HERE + 'pbyp-learninglab/' + from).catch(e => { if (!/interrupted|ERR_ABORTED/.test(e.message)) throw e; }); await at(page, u => u.href.replace('index.html', '') === HERE + to); await page.waitForSelector('h1');
  }
  const r = await page.goto(HERE + 'nothing-here'); assert.equal(r.status(), 404); await page.click('a'); await at(page, HERE); assert.deepEqual(page.errors, []); await page.context().close();
});
test('progress, code, projects and parts come along; a damaged piece does not hold back the rest; nothing is added twice', async () => {
  const page = await visitor(mine); await page.goto(OLD + '#/course').catch(() => {}); await at(page, HERE + '#/course'); await page.waitForSelector('.step.done');
  assert.match(await page.textContent('.toast'), /adresi değişti/); assert.equal(await page.evaluate(() => document.documentElement.lang), 'tr');
  assert.deepEqual((await kept(page, 'progress-v1')).completed, done);
  const work = await kept(page, 'work-v1'); assert.deepEqual(Object.keys(work), ['blink']); assert.match(work.blink.code, /çalışmam ✓/);
  const projects = await kept(page, 'projects-v1'); assert.deepEqual(projects.list.map(p => p.name), ['Gece lambası']); assert.equal(projects.current, 'pa');
  assert.equal((await kept(page, 'builds-v1')).blink.done, true); assert.deepEqual(await kept(page, 'kit-v1'), { servo: 1 }); assert.deepEqual(await kept(page, 'settings-v1'), { sound: false });
  // the visitor goes on here, then uses an old link again
  await page.evaluate(k => { const v = JSON.parse(localStorage.getItem(k)); v.list[0].code = '// newer'; localStorage.setItem(k, JSON.stringify(v)); }, P + 'projects-v1');
  await page.goto(OLD + '#/builds').catch(() => {}); await at(page, HERE + '#/builds'); await page.waitForSelector('.card'); assert.equal(await page.locator('.toast').count(), 0);
  assert.deepEqual((await kept(page, 'projects-v1')).list.map(p => p.code), ['// newer']);
  await page.goto(OLD + 'seed'); assert.equal(await page.evaluate(k => JSON.parse(localStorage.getItem(k)).list.length, P + 'projects-v1'), 2, 'the old address keeps its copy');
  assert.deepEqual(page.errors, []); await page.context().close();
});
test('what is already at the new address wins, and a damaged or hostile link changes nothing', async () => {
  const page = await visitor(mine); await page.goto(BASE); await page.waitForSelector('h1'); await page.evaluate(([k, d]) => localStorage.setItem(k, JSON.stringify({ blink: { code: '// here', diagram: d } })), [P + 'work-v1', blink]);
  await page.goto(OLD + '#/course').catch(() => {}); await at(page, HERE + '#/course'); await page.waitForSelector('.step.done'); assert.equal((await kept(page, 'work-v1')).blink.code, '// here');
  const before = await page.evaluate(() => JSON.stringify(localStorage));
  for (const bad of ['zAAAA?', 'r!!', 'zzzzzzzzzz?https%3A%2F%2Fexample.com', 'r' + Buffer.from('[]').toString('base64url') + '?%2F%2Fexample.com', 'x?%']) { await page.goto('about:blank'); await page.goto(HERE + '#/moved/' + bad); await page.waitForSelector('h1'); assert.ok(page.url().startsWith(HERE), page.url()); }
  const now = JSON.parse(await page.evaluate(() => JSON.stringify(localStorage))); delete now[P + 'moved-v1']; const was = JSON.parse(before); delete was[P + 'moved-v1']; assert.deepEqual(now, was);
  await page.context().close();
});
test('work that is too large for a link is offered as a backup file', async () => {
  const noise = n => { let s = '// ', x = 7; while (s.length < n) { x = (x * 48271) % 2147483647; s += x.toString(36); } return s.slice(0, n); };
  const page = await visitor({ ...mine, [P + 'work-v1']: {}, [P + 'projects-v1']: { current: 'p0', list: Array.from({ length: 18 }, (_, i) => ({ id: 'p' + i, name: 'P' + i, code: i + noise(99000 + i), diagram: blink })) } });
  await page.goto(OLD + 'seed'); await page.evaluate(k => { const v = JSON.parse(localStorage.getItem(k)); for (const p of v.list) p.code = '// ' + Array.from(crypto.getRandomValues(new Uint8Array(48000)), b => b.toString(16)).join(''); localStorage.setItem(k, JSON.stringify(v)); }, P + 'projects-v1');
  await page.goto(OLD); await page.waitForSelector('#save:not([hidden])'); const [file] = await Promise.all([page.waitForEvent('download'), page.click('#save')]), where = await file.path();
  await page.click('#go'); await at(page, HERE + '#/notebook'); await page.setInputFiles('input[type=file]', where); await page.waitForSelector('.toast'); assert.equal((await kept(page, 'projects-v1')).list.length, 18);
  await page.context().close();
});
