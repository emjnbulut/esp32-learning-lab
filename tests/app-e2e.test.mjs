// The new site in a real browser: every page, a guided build with real clicks, the code coach, running, the free bench.
//   node --test tests/app-e2e.test.mjs            software 3D (slow, works everywhere)
//   GPU=1 node --test tests/app-e2e.test.mjs      uses the graphics card
import test from 'node:test'; import assert from 'node:assert/strict'; import { spawn } from 'node:child_process'; import { chromium } from 'playwright';
const PORT = 5300 + Math.floor(Math.random() * 500), BASE = `http://127.0.0.1:${PORT}/index.html`, WAIT = { timeout: 45000 };
let server, browser;
test.before(async () => {
  server = spawn(process.execPath, ['tools/serve.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise(r => server.stdout.once('data', r));
  browser = await chromium.launch({ args: process.env.GPU ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--headless=new'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--headless=new'] });
});
test.after(async () => { await browser?.close(); server?.kill(); });

async function open(hash = '', { phone, locale = 'en-US', reduced, seed } = {}) {
  const context = await browser.newContext({ ...(phone ? { viewport: { width: phone === true ? 390 : phone, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } : { viewport: { width: 1280, height: 800 } }), locale, acceptDownloads: true, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await context.newPage(); page.errors = []; page.setDefaultTimeout(30000);
  page.on('pageerror', e => page.errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); }); page.on('response', r => { if (r.status() >= 400) page.errors.push(r.status() + ' ' + r.url()); });
  if (seed) await context.addInitScript(s => { if (sessionStorage.getItem('seeded')) return; for (const [k, v] of Object.entries(s)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); sessionStorage.setItem('seeded', '1'); }, seed);
  await page.goto(BASE + hash); page.done = async () => { assert.deepEqual(page.errors, []); await context.close(); };
  return page;
}
const fits = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
const player = (page, phase) => page.waitForFunction(p => window.__player?.phase === p && window.__player.at, phase, WAIT);

test('every page opens in both languages without errors and fits a small phone', async () => {
  for (const [locale, phone] of [['en-US', 0], ['tr-TR', 360]]) {
    const page = await open('', { locale, phone });
    for (const h of ['#/', '#/builds', '#/parts', '#/part/servo', '#/build/blink/meet', '#/bench']) {
      await page.goto(BASE + h); await page.waitForSelector(h === '#/bench' ? '.fb-add, [data-do=add]' : 'main h1, main h2', { state: 'attached', timeout: 45000 }); await page.waitForTimeout(400);
      assert.equal(await page.evaluate(() => document.documentElement.lang), locale.slice(0, 2)); assert.equal(await fits(page), true, `${h} is wider than the screen`);
      const small = await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.offsetParent && !b.textContent.trim() && !b.getAttribute('aria-label') && !b.title).map(b => b.outerHTML.slice(0, 120))); assert.deepEqual(small, [], `${h}: buttons without a name`);
    }
    await page.done();
  }
});

test('addresses of the first version still open the course', async () => {
  for (const [hash, want] of [['#/lesson/hello', 'course.html#/lesson/hello'], ['#/workshop', 'course.html#/workshop'], ['#/notebook', 'course.html#/notebook']]) { const page = await open(hash); await page.waitForURL('**/' + want, WAIT); await page.waitForSelector('.site-bar nav a'); await page.done(); }
});

test('a first project on the screen: wrong hole, right holes, code, gaps, run, make it real', async () => {
  const page = await open('#/build/blink/meet'); await player(page, 'meet'); await page.click('[data-do=start][data-arg=place]'); await player(page, 'build');
  const hint = () => page.locator('.pl-hint').innerText(), at = key => page.evaluate(k => { const s = __player.bench.pinScreen(k); return [s.x, s.y]; }, key); let wrong = false;
  for (let guard = 0; guard < 60; guard++) {
    const t = await page.evaluate(() => { const a = __player.at; if (__player.phase !== 'build') return { out: true }; if (a.finished) return { next: true }; const k = a.armed; if (!k) return { wait: true };
      if (k.kind === 'part') { const q = a.part(k.id); if (!a.loose) { const s = __player.bench.screen(__player.bench.partBox(q).getCenter(__player.bench.controls.target.clone())); return { xy: [s.x, s.y] }; } return { key: a.legs(q)[0].key }; }
      const w = a.wire(k.id); return { key: a.first ? w[a.end] : w.a }; });
    if (t.out) break; if (t.wait) { await page.waitForTimeout(150); continue; } if (t.next) { await page.click('[data-do=next]'); await page.waitForTimeout(200); continue; }
    await page.waitForTimeout(1100);                                         // the camera flies to the place
    if (t.xy) await page.mouse.click(...t.xy);
    else {
      if (!wrong && t.key.startsWith('bb:')) { wrong = true; const count = () => page.evaluate(() => __player.bench.parts.size); const n = await count(); await page.mouse.click(...await at(t.key.replace(/\d+$/, v => Number(v) + 2))); await page.waitForTimeout(150); assert.match(await hint(), /\S{3}/); assert.equal(await count(), n, 'a wrong hole does not count'); }
      await page.mouse.click(...await at(t.key));
    }
    await page.waitForTimeout(700);
  }
  await player(page, 'code'); assert.equal(wrong, true);
  await page.click('[data-do=how][data-arg=fill]'); await page.waitForSelector('[data-gap]'); const add = page.locator('[data-do=add]'); assert.equal(await add.isDisabled(), true); await page.fill('[data-gap="0"]', '12'); assert.equal(await add.isDisabled(), true);
  await page.fill('[data-gap="0"]', '13'); await page.fill('[data-gap="1"]', '500'); assert.equal(await add.isDisabled(), false, 'right values open the next piece'); await add.click();
  await page.click('[data-do=how][data-arg=type]'); await page.waitForSelector('.ed-mini textarea'); await page.fill('.ed-mini textarea', 'void setup() {\n  pinMode(LED_PIN, INPUT);\n}'); assert.match(await page.locator('.coach-say').innerText(), /OUTPUT|INPUT/); await page.fill('.ed-mini textarea', 'void setup(){ pinMode( LED_PIN , OUTPUT ); }'); assert.equal(await add.isDisabled(), false, 'spaces and line breaks do not matter');
  await page.click('[data-do=all]'); await page.waitForSelector('[data-do=copy]'); await page.goto(BASE + '#/build/blink/run'); await player(page, 'run');
  await page.waitForFunction(() => { const s = __player.live.sim?.state('led1'); return s && (window.__b = Math.max(window.__b || 0, s.b)) > 0.3; }, null, WAIT);
  await page.goto(BASE + '#/build/blink/more'); await player(page, 'more'); const saved = page.waitForEvent('download'); await page.click('[data-do=ino]'); assert.match((await saved).suggestedFilename(), /\.ino$/);
  const store = await page.evaluate(() => localStorage.getItem('pin-by-pin-builds-v1')); assert.match(store, /"built":true/); await page.done();
});

test('the free bench: parts, wires with real clicks, starter sketch, run, undo, share link, guide', async () => {
  const page = await open('#/bench'); await page.waitForFunction(() => window.__free?.bench.parts.size === 2, null, WAIT);
  const pos = k => page.evaluate(k => { const s = __free.bench.pinScreen(k); return [s.x, s.y]; }, k), tap = async k => { await page.mouse.click(...await pos(k)); await page.waitForTimeout(250); };
  for (const t of ['led', 'resistor']) { await page.click(`[data-do=add][data-arg=${t}]`); await page.waitForTimeout(1000); }
  const legs = await page.evaluate(async () => { const { legsOf, holes } = await import('/app/bench/layout.mjs'), m = holes(__free.d), o = {}; for (const p of __free.d.parts.slice(2)) o[p.type] = legsOf(p, m).map(l => l.hole?.key); return o; }), strip = k => k.replace(/:([a-e])(\d+)/, ':a$2').replace(/:([f-j])(\d+)/, ':f$2');
  const ledNames = await page.evaluate(async () => { const { legsOf, holes } = await import('/app/bench/layout.mjs'); return legsOf(__free.d.parts.find(p => p.type === 'led'), holes(__free.d)).map(l => l.name); }), led = Object.fromEntries(ledNames.map((n, i) => [n, legs.led[i]]));
  for (const k of ['uno:13', strip(legs.resistor[0]), strip(legs.resistor[1]), strip(led.A), strip(led.C), 'uno:GND.1']) await tap(k);
  assert.equal(await page.evaluate(() => __free.d.wires.length), 3); await page.waitForTimeout(500); assert.deepEqual(await page.evaluate(() => __free.findings.filter(f => f.level !== 'note').map(f => f.text.en)), []);
  await page.click('[data-do=starter]'); await page.click('.run'); await page.waitForFunction(() => { const s = __free.live.sim?.state('led1'); return s && (window.__b = Math.max(window.__b || 0, s.b)) > 0.3; }, null, WAIT); await page.click('.run');
  await page.keyboard.press('Escape'); await page.evaluate(() => document.activeElement?.blur()); await page.keyboard.press('Control+z'); await page.waitForTimeout(200); await page.keyboard.press('Control+y'); await page.waitForTimeout(200); assert.equal(await page.evaluate(() => __free.d.wires.length), 3);
  const link = await page.evaluate(async () => { const m = await import('/app/bench/project.mjs'), t = await m.pack(__free.data), q = await m.unpack(t); return { t, n: q.diagram.parts.length, bad: await m.unpack('x' + t.slice(4)) }; }); assert.equal(link.n, 4); assert.equal(link.bad, null);
  await page.click('[data-do=guide]'); await player(page, 'meet'); assert.ok(await page.evaluate(() => __player.build.steps.length) >= 3);
  const other = await open('#/bench/' + link.t); await other.waitForFunction(() => window.__free?.bench.parts.size === 4, null, WAIT); await other.done(); await page.done();
});

test('phone: the free bench zooms in with the first tap and takes the hole with the second', async () => {
  for (const [phone, reduced] of [[390, true], [320, false]]) {
    const page = await open('#/bench', { phone, locale: 'tr-TR', reduced }); await page.waitForFunction(() => window.__free?.bench.parts.size === 2, null, WAIT);
    const pos = k => page.evaluate(k => { const s = __free.bench.pinScreen(k); return [s.x, s.y]; }, k), far = () => page.evaluate(() => { __free.far(); }), tap = async k => { await page.touchscreen.tap(...await pos(k)); await page.waitForTimeout(700); assert.equal(await page.evaluate(() => !!__free.near), true, 'comes closer'); await page.touchscreen.tap(...await pos(k)); await page.waitForTimeout(700); };
    await tap('uno:13'); await far(); await page.waitForTimeout(700); await tap('bb:a10'); assert.deepEqual(await page.evaluate(() => __free.d.wires.map(w => [w.a, w.b])), [['uno:13', 'bb:a10']]); assert.equal(await fits(page), true); await page.done();
  }
});

test('progress, kit and language survive a reload; a damaged store does not break the page', async () => {
  const page = await open('#/parts'); await page.waitForSelector('main h1'); await page.click('[data-do=lang][data-arg=tr]'); await page.reload(); assert.equal(await page.evaluate(() => document.documentElement.lang), 'tr'); await page.done();
  const bad = await open('#/builds', { seed: { 'pin-by-pin-builds-v1': '{broken', 'pin-by-pin-kit-v1': '[1,', 'pin-by-pin-projects-v1': 'null', 'pin-by-pin-settings-v1': '"x"' } }); await bad.waitForSelector('main h1'); await bad.goto(BASE + '#/bench'); await bad.waitForFunction(() => window.__free?.bench.parts.size === 2, null, WAIT); await bad.done();
});

test('no freezing: pages share one 3D engine, and the bench comes back after the graphics card was taken away', async () => {
  const page = await open('#/build/blink/run'); const runs = () => page.waitForFunction(() => window.__player?.live.running && __player.bench.shown, null, WAIT); await runs();
  await page.evaluate(() => { window.__first = __player.bench.renderer; window.__opened = 0; const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { if (/webgl/.test(t)) __opened++; return get.call(this, t, ...a); }; });
  for (const id of ['radar', 'blink']) { await page.evaluate(id => { location.hash = `#/build/${id}/run`; }, id); await page.waitForFunction(id => window.__player?.build.id === id, id, WAIT); await runs(); }
  assert.deepEqual(await page.evaluate(() => [__player.bench.renderer === __first, __opened, document.querySelectorAll('.b3 canvas').length]), [true, 0, 1]);
  await page.evaluate(() => { window.__gl = __first.getContext().getExtension('WEBGL_lose_context'); __gl.loseContext(); }); await page.waitForFunction(() => __player.bench.lost === true, null, WAIT);
  await page.evaluate(() => { window.__drawn = 0; const r = __first, f = r.render; r.render = function (...a) { __drawn++; return f.apply(this, a); }; __gl.restoreContext(); }); await page.waitForFunction(() => __player.bench.lost === false && __drawn > 3 && __player.live.running, null, WAIT); await page.done();
});

test('a browser without 3D is sent to the 2D workshop', async () => {
  const context = await browser.newContext(); const page = await context.newPage(); await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : get.call(this, t, ...a); }; });
  await page.goto(BASE + '#/bench'); await page.waitForSelector('a[href="./course.html#/workshop"]'); await page.goto(BASE + '#/'); await page.waitForSelector('main h1'); await context.close();
});
