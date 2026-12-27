// Renders the pictures of all parts and projects from the same 3D models as the bench.
//   node tools/content/thumbs.mjs [parts|builds|ways|course] [name ...]     (needs Playwright and a GPU or software WebGL)
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const [what = 'all', ...only] = process.argv.slice(2), dist = path.resolve('dist'), PORT = 4300 + Math.floor(Math.random() * 600);
const server = spawn(process.execPath, ['tools/serve.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise(r => server.stdout.once('data', r));
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--headless=new'] });
const page = await browser.newPage({ viewport: { width: 1300, height: 900 } });
page.on('pageerror', e => console.log('page error:', e.message)); page.on('console', m => { if (m.type() === 'error') console.log('console:', m.text()); });
await page.goto(`http://127.0.0.1:${PORT}/licensing.html`); await page.addStyleTag({ url: '/fonts/fonts.css' });
await page.evaluate(async () => {
  document.body.innerHTML = '<div id="s" style="position:fixed;left:0;top:0"></div>';
  await Promise.all(['600 20px "Barlow Semi Condensed"', '700 20px "Barlow Semi Condensed"', '500 20px "JetBrains Mono"'].map(f => document.fonts.load(f)));
  const [{ Bench }, { THREE }, { PARTS }, cat] = await Promise.all([import('/bench3d/bench.mjs'), import('/bench3d/kit.mjs'), import('/sim/circuit.mjs'), import('/sim/catalog.mjs')]);
  const size = (w, h) => { const s = document.getElementById('s'); s.replaceChildren(); s.style.width = w + 'px'; s.style.height = h + 'px'; return s; };
  const webp = async (bench, w, h, q) => { bench.renderer.setPixelRatio(1); bench.renderer.setSize(w, h, false); bench.camera.aspect = w / h; bench.camera.updateProjectionMatrix(); bench.renderer.shadowMap.needsUpdate = true; bench.renderer.render(bench.scene, bench.camera); const out = document.createElement('canvas'); return shrink(bench.renderer.domElement, out, w / 2, h / 2).toDataURL('image/webp', q); };
  const shrink = (src, out, w, h) => { out.width = w; out.height = h; const x = out.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, h); return out; };
  // what the small OLED shows on its picture, in the byte order of the SSD1306 (one byte = 8 pixels, lowest bit on top)
  window.screenArt = () => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.font = '700 21px "Barlow Semi Condensed"'; x.fillText('Pin by Pin', 20, 25); x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); for (let i = 8; i < 120; i++) x.lineTo(i, 47 - Math.sin(i / 9) * 9); x.stroke(); const d = x.getImageData(0, 0, 128, 64).data, fb = new Uint8Array(1024); for (let y = 0; y < 64; y++) for (let i = 0; i < 128; i++) if (d[(y * 128 + i) * 4 + 3] > 120) fb[(y >> 3) * 128 + i] |= 1 << (y & 7); return fb; };
  const SHOW = { oled: { on: true, fb: window.screenArt() }, lcd1602: { on: true, backlight: true, cells: [...'Pin by Pin Lab  '.padEnd(32)].map(c => c.charCodeAt(0)), custom: [], cursor: {} }, seg7: { segs: { A: 1, B: 1, C: 1, D: 1, G: 1 } }, tm1637: { digits: [6, 219, 79, 102], bright: 7, on: true }, matrix8: { rows: [60, 66, 165, 129, 165, 153, 66, 60], bright: 8, on: true }, neopixel: { px: Array.from({ length: 16 }, (_, i) => { const c = new THREE.Color().setHSL(i / 8 % 1, 1, 0.5); return [c.r * 255, c.g * 255, c.b * 255]; }) }, servo: { angle: 60 }, uno: { power: true }, nano: { power: true }, esp32: { power: true } };
  window.partPicture = async (type, attrs) => {
    const bench = new Bench(size(512, 512), { mat: false, controls: false, maxRatio: 1, reduced: true }); const part = { id: 'p', type, x: 0, y: 0, rot: 0, attrs: { ...(PARTS[type].attrs || {}), ...attrs } };
    bench.setDiagram({ parts: [part], wires: [] }); try { bench.parts.get('p').model.update({ ...part.attrs, ...(SHOW[type] || {}) }, 0); } catch (e) { console.error(type + ' ' + e.message); }
    const box = new THREE.Box3(); bench.parts.get('p').model.object.traverse(o => { for (let q = o; q; q = q.parent) if (!q.visible) return; if (!o.isMesh) return; o.updateWorldMatrix(true, false); o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); }); const floor = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.ShadowMaterial({ opacity: 0.2 })); floor.rotation.x = -Math.PI / 2; floor.position.y = box.min.y - 0.05; floor.receiveShadow = true; bench.world.add(floor); bench.aimLights(box);
    const flat = (cat.CATALOG[type] || cat.CLASSIC[type]).seat === 'mat', v = bench.fitView(box, { az: 24, el: flat ? 48 : 22, pad: 1.02 }); bench.camera.position.copy(v.pos); bench.camera.lookAt(v.target); const url = await webp(bench, 512, 512, 0.86); bench.destroy(); return url;
  };
  // the finished circuit of a course task
  const task = async id => { const { MISSIONS } = await import('/missions.mjs'), m = MISSIONS[id], acts = (m.script?.actions || []).map(a => (a.pot ? { at: a.at, set: a.pot, key: 'pos', value: a.pos } : a)); return { diagram: { parts: m.solution.diagram.parts, wires: m.solution.diagram.wires.map((x, i) => ({ id: 'w' + i, ...x })) }, code: m.solution.code, script: { ms: m.script?.ms, actions: acts } }; };
  window.buildPicture = async (id, course, w = 1280, h = 840) => {
    const [b, { Simulator }, { stripMarkers }] = await Promise.all([course ? task(id) : import(`/content/builds/${id}.mjs`).then(m => m.default), import('/sim/runtime.mjs'), import('/content/kit.mjs')]);
    const bench = new Bench(size(w, h), { controls: false, maxRatio: 1, reduced: true }); bench.setDiagram(b.diagram); bench.usb(true);
    const sim = new Simulator(b.diagram, stripMarkers(b.code)); const err = sim.start(); if (err) throw new Error(id + ': ' + err.message); const at = b.picture ?? Math.round((b.script?.ms || 2000) * 0.6); sim.runFor(at, (b.script?.actions || []).filter(a => a.at <= at));
    bench.run(p => sim.state(p)); for (let i = 0; i < 30; i++) for (const e of bench.parts.values()) e.model.update(sim.state(e.part.id) || {}, 0.05); bench.updateLamps(); bench.live = false;
    const v = bench.fitView(bench.fullBounds(), { az: 14, el: 40, pad: 0.98 }); bench.camera.position.copy(v.pos); bench.camera.lookAt(v.target); let url = await webp(bench, w, h, 0.84); bench.destroy();
    if (course && b.diagram.parts.length < 3 && sim.out.trim()) url = await monitor(url, sim.out.trim().split('\n').slice(0, 5));   // only the board: what matters is its message
    return url;
  };
  const monitor = async (url, lines) => { const im = new Image(); im.src = url; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'), w = c.width, h = c.height; x.drawImage(im, 0, 0); const bh = 56 + lines.length * 38, y = h - bh - 26; x.fillStyle = 'rgba(10,17,32,.94)'; x.beginPath(); x.roundRect(w * 0.3, y, w * 0.7 - 26, bh, 14); x.fill(); x.fillStyle = '#2fe0cf'; x.fillRect(w * 0.3, y + 16, 5, bh - 32); x.font = '500 27px "JetBrains Mono"'; x.fillStyle = '#e8eefb'; lines.forEach((s, i) => x.fillText(s.trim().slice(0, 24), w * 0.3 + 28, y + 50 + i * 38)); return c.toDataURL('image/webp', 0.86); };
  // the three ways to build, and the LED of the code example, for the home page
  window.wayPicture = async name => {
    const [{ default: b }] = await Promise.all([import('/content/builds/blink.mjs')]), d = b.diagram, w = 960, h = 720, part = t => d.parts.find(p => p.type === t), led = part('led');
    if (name.startsWith('led')) { const bench = new Bench(size(840, 840), { mat: false, controls: false, maxRatio: 1, reduced: true }); bench.setDiagram({ parts: [{ ...led, x: 0, y: 0 }], wires: [] }); if (name === 'led-on') { bench.run(() => ({ b: 1 })); bench.parts.get(led.id).model.update({ b: 1 }, 0.5); bench.updateLamps(); bench.live = false; } const v = bench.fitView(bench.partBox({ ...led, x: 0, y: 0 }), { az: 20, el: 16, pad: 1.5 }); bench.camera.position.copy(v.pos); bench.camera.lookAt(v.target); const u = await webp(bench, 840, 840, 0.9); bench.destroy(); return u; }
    const bench = new Bench(size(w, h), { controls: false, maxRatio: 1, reduced: true }), wires = d.wires.map(x => x.id), look = o => { const v = o.pins ? null : bench.fitView(bench.fullBounds(), o); if (v) { bench.camera.position.copy(v.pos); bench.camera.lookAt(v.target); } else { bench.closeUp({ parts: o.parts, pins: o.pins }, { ms: 0, ...o }); } };
    if (name === 'place') { bench.setDiagram(d, { parts: new Set(d.parts.filter(p => p !== led).map(p => p.id)), wires: new Set() }); bench.addPart(led); bench.parts.get(led.id).model.object.position.y += 9; bench.ghost(led, true); look({ parts: [led.id], pins: [], el: 40, az: 12, min: 92 }); }
    if (name === 'desk') { bench.setDiagram(d, { wires: new Set(wires.slice(0, 1)) }); bench.focusGlow([led.id]); const x = d.wires.at(-1); bench.addWire(x); bench.mark(x.a, ''); bench.mark(x.b, ''); look({ parts: [], pins: [x.a, x.b], el: 46, az: -14, min: 120 }); }
    if (name === 'watch') { bench.setDiagram(d); bench.usb(true); bench.run(p => ({ b: 1, power: true, on: true, l: 1 })); for (let i = 0; i < 20; i++) for (const e of bench.parts.values()) e.model.update({ b: 1, power: true, l: 1 }, 0.05); bench.updateLamps(); bench.live = false; look({ az: 24, el: 34, pad: 0.86 }); }
    const u = await webp(bench, w, h, 0.84); bench.destroy(); return u;
  };
});
const save = (file, url) => { fs.mkdirSync(path.dirname(file), { recursive: true }); const data = Buffer.from(url.split(',')[1], 'base64'); fs.writeFileSync(file, data); return data.length; };
let total = 0, failed = 0;
if (what === 'ways' || what === 'all') for (const n of ['place', 'desk', 'watch', 'led-on', 'led-off']) try { total += save(path.join(dist, 'thumbs/ways', n + '.webp'), await page.evaluate(x => window.wayPicture(x), n)); } catch (e) { failed++; console.log(n, e.message.slice(0, 300)); }
if (what === 'course' || what === 'all') {
  const { lessons, isReleased } = await import('../../dist/model.mjs');
  for (const { id } of lessons.filter(l => l.type === 'mission' && isReleased(l))) if (!only.length || only.includes(id)) try { total += save(path.join(dist, 'thumbs/course', id + '.webp'), await page.evaluate(i => window.buildPicture(i, true), id)); } catch (e) { failed++; console.log(id, e.message.slice(0, 200)); }
}
if (what === 'parts' || what === 'all') {
  const { TYPES } = await import('../../dist/app/kit.mjs'), jobs = TYPES.map(t => [t, t, {}]);
  for (const c of ['red', 'green', 'yellow', 'blue', 'white', 'orange']) jobs.push([`led-${c}`, 'led', { color: c }]); jobs.push(['neopixel-ring', 'neopixel', { shape: 'ring', count: 16 }]);
  for (const [name, type, attrs] of jobs) if (!only.length || only.includes(name)) try { total += save(path.join(dist, 'thumbs/parts', name + '.webp'), await page.evaluate(([t, a]) => window.partPicture(t, a), [type, attrs])); } catch (e) { failed++; console.log(name, e.message.slice(0, 200)); }
}
if (what === 'builds' || what === 'all') {
  for (const f of fs.readdirSync(path.join(dist, 'content/builds')).filter(f => f !== 'index.mjs')) { const id = f.replace('.mjs', ''); if (only.length && !only.includes(id)) continue; try { total += save(path.join(dist, 'thumbs/builds', id + '.webp'), await page.evaluate(i => window.buildPicture(i), id)); } catch (e) { failed++; console.log(id, e.message.slice(0, 200)); } }
}
console.log(`pictures written, ${Math.round(total / 1024)} KB, ${failed} failed`); server.kill(); process.exit(failed ? 1 : 0);
