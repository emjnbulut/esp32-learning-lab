// Screenshots of the 3D bench or any page (development only).
//   node tools/dev/shot.mjs <outDir> name=dev-parts.html?parts=servo name2=index.html#/parts ...
// env: PORT (4180), W, H (1280x800), WAIT ms (500). Several pages are taken in parallel. Prints console errors and failed requests.
import { chromium } from 'playwright';
const [out, ...jobs] = process.argv.slice(2);
const port = process.env.PORT || 4180, W = Number(process.env.W || 1280), H = Number(process.env.H || 800), WAIT = Number(process.env.WAIT || 500);
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--headless=new'] });
const seen = new Set(), say = (...a) => { const k = a.join(' '); if (!seen.has(k)) { seen.add(k); console.log(k); } };
await Promise.all(jobs.map(async job => {
  const i = job.indexOf('='), name = job.slice(0, i), url = job.slice(i + 1);
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('console', m => { if (m.type() === 'error') say(name, 'console:', m.text().slice(0, 300)); });
  page.on('pageerror', e => say(name, 'error:', e.message.slice(0, 400)));
  page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) say(name, r.status(), r.url()); });
  await page.goto(`http://127.0.0.1:${port}/${url}`);
  if (url.startsWith('dev-')) await page.waitForFunction('window.ready', null, { timeout: 9000 }).catch(() => say(name, 'page never became ready'));
  await page.waitForTimeout(WAIT);
  await page.screenshot({ path: `${out}/${name}.png` });
}));
process.exit(0); // closing the GPU process takes 12 s; Playwright ends the browser with this process
