// npm run check: syntax of every file, generated lists up to date, all unit tests
import { spawn, spawnSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const files = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]);
const run = (args, env = {}) => { const r = spawnSync(process.execPath, args, { stdio: 'inherit', env: { ...process.env, ...env } }); if (r.status) process.exit(r.status || 1); };
for (const f of ['dist/index.html', 'dist/course.html', 'dist/style.css', 'dist/course.css', 'dist/favicon.svg', 'dist/vendor/three.mjs', 'dist/bench3d/room.bin']) if (!fs.existsSync(f)) throw new Error('Missing ' + f);
// every import and every stylesheet has to exist with exactly this spelling: the web server is case-sensitive, Windows is not
const all = new Set(files('dist').map(f => f.replaceAll('\\', '/')));
for (const f of [...all].filter(f => f.endsWith('.mjs') && !f.includes('/vendor/'))) {
  const text = fs.readFileSync(f, 'utf8');
  for (const m of text.matchAll(/^\s*(?:import|export)\b[^'"\n;]*?['"](\.[^'"]+)['"]|\bimport\(\s*['"](\.[^'"]+)['"]\s*\)/gm)) { const target = path.posix.join(path.posix.dirname(f), m[1] || m[2]); if (!all.has(target)) throw new Error(`${f} imports ${target}, which does not exist`); }
}
const queue = [...all, ...files('tools').map(f => f.replaceAll('\\', '/'))].filter(f => f.endsWith('.mjs') && !f.includes('/vendor/')); let broken = false;
await Promise.all(Array.from({ length: 4 }, async () => { for (let f; (f = queue.pop());) if (await new Promise(r => spawn(process.execPath, ['--check', f], { stdio: 'inherit' }).on('exit', r))) broken = true; }));
if (broken) process.exit(1);
run(['tools/content/index.mjs', '--check']); run(['tools/content/preload.mjs', '--check']);
const tests = dir => fs.readdirSync(dir).filter(f => f.endsWith('.test.mjs') && !/e2e/.test(f)).map(f => dir + '/' + f);
run(['--test', ...tests('tests'), ...tests('tests/sim2'), ...tests('tests/real')], { RELEASE_ALL: '1' });
