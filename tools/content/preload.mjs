// The browser learns the name of a module only after the file that imports it has arrived. On the home page that made ten
// round trips in a row. This list in dist/index.html names every module of the first page, so they arrive side by side.
//   node tools/content/preload.mjs           writes the list
//   node tools/content/preload.mjs --check   fails if the list is out of date
import fs from 'node:fs'; import path from 'node:path';
const PAGE = 'dist/index.html', MARK = [/<!-- modules of the first page: tools\/content\/preload\.mjs -->[\s\S]*?<!-- \/modules -->/, '<!-- modules of the first page: tools/content/preload.mjs -->', '<!-- /modules -->'];
const seen = new Set(), queue = ['dist/app/main.mjs', 'dist/app/pages/home.mjs', 'dist/bench3d/bench.mjs'];
const home = fs.readFileSync('dist/app/pages/home.mjs', 'utf8');
for (const m of home.matchAll(/\bimport\(\s*['"](\.[^'"]+)['"]\s*\)/g)) queue.push(path.posix.join('dist/app/pages', m[1]));
const hero = /\bHERO = '([\w-]+)'/.exec(home); if (hero) queue.push(`dist/content/builds/${hero[1]}.mjs`);   // the project that builds itself in the header
for (let f; (f = queue.shift());) {
  if (seen.has(f)) continue; seen.add(f);
  for (const m of fs.readFileSync(f, 'utf8').matchAll(/(?:^|[;\n])\s*(?:import|export)\b(?:[\w\s{},*$]*?\bfrom)?\s*['"](\.[^'"]+)['"]/g)) queue.push(path.posix.join(path.posix.dirname(f), m[1]));
}
const list = [MARK[1], ...[...seen].sort().map(f => `<link rel="modulepreload" href="./${f.slice(5)}">`), MARK[2]].join('\n'), page = fs.readFileSync(PAGE, 'utf8').replaceAll('\r\n', '\n');
if (process.argv.includes('--check')) { if (MARK[0].exec(page)?.[0] !== list) { console.error('The module list in dist/index.html is out of date: node tools/content/preload.mjs'); process.exit(1); } console.log(`module list is up to date (${seen.size})`); }
else { fs.writeFileSync(PAGE, MARK[0].test(page) ? page.replace(MARK[0], list) : page.replace('</head>', list + '\n</head>')); console.log(`${seen.size} modules`); }
