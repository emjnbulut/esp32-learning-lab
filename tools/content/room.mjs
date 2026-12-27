// Bakes the light of the room (reflections on metal and plastic) into dist/bench3d/room.bin.
// The browser would need up to a second and a half to compute it on every first visit.
// Run again only after three.js was updated:  node tools/content/room.mjs
// Format: gzip of Uint16 [size, levels], then for every level from 1 and every side of the cube all red, green and blue values:
// half floats without their last three bits, each as the difference to the one before. Level 0 is made from level 1.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../dist/', import.meta.url));
const server = createServer(async (q, r) => { try { const f = normalize(new URL(q.url, 'http://x').pathname); if (f.includes('blank')) { r.setHeader('content-type', 'text/html'); r.end('<!doctype html>'); return; } r.setHeader('content-type', extname(f) === '.mjs' ? 'text/javascript' : 'application/octet-stream'); r.end(await readFile(join(root, f))); } catch { r.statusCode = 404; r.end(); } });
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage(); await page.goto(`http://127.0.0.1:${server.address().port}/blank.html`);
  const [size, levels, text] = await page.evaluate(async () => {
    const THREE = await import('/vendor/three.mjs'), r = new THREE.WebGLRenderer(), pm = new THREE.PMREMGenerator(r), gl = r.getContext();
    const t = pm.fromScene(new THREE.RoomEnvironment(), 0.04), tex = r.properties.get(t.texture).__webglTexture, levels = t.texture.mipmaps.length;
    const half = v => { v = Math.min(65504, Math.max(0, v)); if (v < 6.1e-5) return Math.round(v / 5.960464477539063e-8); const x = Math.min(15, Math.floor(Math.log2(v))), m = Math.round((v / 2 ** x - 1) * 1024); return ((x + 15) << 10) + m; };
    const out = []; gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());
    for (let k = 1; k < levels; k++) for (let face = 0; face < 6; face++) {
      const n = t.width >> k, f = new Float32Array(n * n * 4); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + face, tex, k);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error(`level ${k} is not complete`); gl.readPixels(0, 0, n, n, gl.RGBA, gl.FLOAT, f);
      if (gl.getError() || !f.some((v, i) => v && i % 4 < 3)) throw new Error(`level ${k} is empty`); for (let c = 0; c < 3; c++) for (let i = 0, last = 0; i < n * n; i++) { const v = half(f[i * 4 + c]) + 4 >> 3; out.push(v - last & 65535); last = v; }
    }
    const b = new Uint8Array(new Uint16Array(out).buffer); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return [t.width, levels, btoa(s)];
  });
  const file = gzipSync(Buffer.concat([Buffer.from(new Uint16Array([size, levels]).buffer), Buffer.from(text, 'base64')]), { level: 9 });
  await writeFile(join(root, 'bench3d/room.bin'), file); console.log(`${size} points, ${levels} levels, ${Math.round(file.length / 1024)} KB`);
} finally { await browser.close(); server.close(); }
