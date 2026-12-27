// Writes dist/content/builds/index.mjs: the short list of all projects that the overview pages load first.
//   node tools/content/index.mjs          write it
//   node tools/content/index.mjs --check  only tell whether it is up to date (used by npm run check)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = path.resolve('dist/content/builds'), out = path.join(dir, 'index.mjs');
// the order of the overview: easy ones first, then as listed here
const ORDER = ['blink', 'traffic-light', 'dimmer', 'night-light', 'mood-lamp', 'pocket-piano', 'reaction-game', 'light-chaser', 'dice', 'parking-sensor', 'thermometer', 'motion-alarm', 'barrier', 'smart-fan', 'plant-guard', 'tilt-game', 'spirit-level', 'desk-clock', 'stepper-dial', 'safe', 'remote-lamp', 'radar', 'door-card', 'web-lamp'];
const builds = [];
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.mjs') && f !== 'index.mjs')) {
  const b = (await import(pathToFileURL(path.join(dir, f)).href)).default; if (b.id + '.mjs' !== f) throw new Error(`${f}: the id is "${b.id}"`);
  builds.push({ id: b.id, board: b.board, level: b.level, minutes: b.minutes, title: b.title, tagline: b.tagline, parts: [...new Set(b.diagram.parts.map(p => p.type))] });
}
const rank = b => { const i = ORDER.indexOf(b.id); return i < 0 ? 999 : i; };
builds.sort((a, b) => rank(a) - rank(b) || a.id.localeCompare(b.id));
const text = `// Written by tools/content/index.mjs. Do not edit by hand.\nexport const BUILDS = [\n${builds.map(b => '  ' + JSON.stringify(b)).join(',\n')}\n];\n`;
if (process.argv.includes('--check')) { if (fs.readFileSync(out, 'utf8').replace(/\r/g, '') !== text) { console.error('dist/content/builds/index.mjs is out of date: run node tools/content/index.mjs'); process.exit(1); } console.log(`project list is up to date (${builds.length})`); }
else { fs.writeFileSync(out, text); console.log(`${builds.length} projects`); }
