import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseHex } from '../../dist/real/hex.mjs';
import { MAX_BYTES } from '../../dist/real/stk500.mjs';
import { compileUno } from './compile.mjs';

async function optional(action, fallback) {
  try {
    return await action();
  } catch (error) {
    if (error.code === 'ENOENT') return fallback;
    throw error;
  }
}

export async function buildHex({
  builds = fileURLToPath(new URL('../../dist/content/builds/', import.meta.url)),
  output = fileURLToPath(new URL('../../dist/real/hex/', import.meta.url)),
  compile = compileUno,
} = {}) {
  await mkdir(output, { recursive: true });
  const manifest = join(output, 'index.json');
  const previous = JSON.parse(await optional(() => readFile(manifest, 'utf8'), '{}'));
  const files = await optional(() => readdir(builds), []);
  const jobs = new Map();
  const rows = [];
  const index = Object.create(null);
  for (const file of files.filter(name => name.endsWith('.mjs') && name !== 'index.mjs').sort()) {
    try {
      const { default: project } = await import(pathToFileURL(join(builds, file)));
      if (project.board !== 'uno') continue;
      const { id, code } = project;
      if (typeof id !== 'string' || !/^[a-z0-9_-]+$/i.test(id) || jobs.has(id)) {
        throw new Error('Invalid or duplicate Uno id ' + id);
      }
      const source = code.split(/\r?\n/).filter(line => !/^\s*\/\/@/.test(line)).join('\n');
      jobs.set(id, source);
    } catch (error) {
      rows.push({ id: file, status: 'failed', error: error.message });
    }
  }

  const queue = jobs.entries();
  async function worker() {
    for (const [id, source] of queue) {
      try {
        const file = join(output, id + '.hex');
        const sha256 = createHash('sha256').update(source).digest('hex');
        const cached = previous[id];
        if (cached?.sha256 === sha256) {
          const hex = await optional(() => readFile(file, 'utf8'), '');
          if (hex && parseHex(hex, MAX_BYTES).length === cached.bytes) {
            index[id] = cached;
            rows.push({ id, status: 'unchanged', bytes: cached.bytes });
            continue;
          }
        }
        const hex = await compile(source);
        const bytes = parseHex(hex, MAX_BYTES).length;
        await writeFile(file, hex);
        index[id] = { bytes, sha256, built: new Date().toISOString() };
        rows.push({ id, status: 'built', bytes });
      } catch (error) {
        rows.push({ id, status: 'failed', error: error.stderr || error.message });
      }
    }
  }

  await Promise.all([worker(), worker(), worker()]);
  // Parallel builds can finish in any order. Keep the manifest stable across runs.
  const sorted = Object.fromEntries(Object.entries(index).sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(manifest, JSON.stringify(sorted, null, 2) + '\n');
  return rows.sort((a, b) => a.id.localeCompare(b.id));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = await buildHex();
  console.table(rows.map(({ id, status, bytes }) => ({ id, status, bytes })));
  if (!rows.length) console.log('No guided Uno projects found.');
  for (const row of rows) {
    if (row.status === 'failed') {
      console.error(row.id, row.error);
      process.exitCode = 1;
    }
  }
}
