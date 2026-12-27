// One browser and one server for a file of browser tests. Chrome refuses some ports (5060, 5061, 6000, 6566, 6665-6669, 6679, 6697), so stay away from them. GPU=1 uses the graphics card, without it everything is drawn in software.
import test from 'node:test'; import assert from 'node:assert/strict'; import { spawn } from 'node:child_process'; import { chromium } from 'playwright';
export const PORT = 7000 + Math.floor(Math.random() * 2500), BASE = `http://127.0.0.1:${PORT}/index.html`, WAIT = { timeout: 45000 };
export let browser; let server;
test.before(async () => {
  server = spawn(process.execPath, ['tools/serve.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise(r => server.stdout.once('data', r));
  browser = await chromium.launch({ args: process.env.GPU ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--headless=new'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--headless=new'] });
});
test.after(async () => { await browser?.close(); server?.kill(); });

export async function open(hash = '', { phone, locale = 'en-US', reduced, seed } = {}) {
  const context = await browser.newContext({ ...(phone ? { viewport: { width: phone === true ? 390 : phone, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } : { viewport: { width: 1280, height: 800 } }), locale, acceptDownloads: true, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await context.newPage(); page.errors = []; page.setDefaultTimeout(30000);
  page.on('pageerror', e => page.errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); }); page.on('response', r => { if (r.status() >= 400) page.errors.push(r.status() + ' ' + r.url()); });
  if (seed) await context.addInitScript(s => { if (sessionStorage.getItem('seeded')) return; for (const [k, v] of Object.entries(s)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); sessionStorage.setItem('seeded', '1'); }, seed);
  // SLOW=300 lets 300 ms pass before every picture, like a computer without a graphics card
  if (process.env.SLOW) await context.addInitScript(ms => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => setTimeout(() => raf(f), ms); window.cancelAnimationFrame = clearTimeout; }, +process.env.SLOW);
  await page.goto(BASE + hash); page.done = async () => { assert.deepEqual(page.errors, []); await context.close(); };
  return page;
}
export const fits = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
export const player = (page, phase) => page.waitForFunction(p => window.__player?.phase === p && window.__player.at, phase, WAIT);
