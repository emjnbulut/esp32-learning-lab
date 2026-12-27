import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { buildHex } from '../../tools/real/build-hex.mjs';

test('builder filters boards, strips markers, limits concurrency, records failures and skips cached images', async t => {
  const builds = await mkdtemp(fileURLToPath(new URL('./projects-', import.meta.url)));
  t.after(() => rm(builds, { recursive: true, force: true }));
  const output = join(builds, 'hex');
  const manifest = join(output, 'index.json');
  const options = { builds, output };
  assert.deepEqual(await buildHex(options), []);
  assert.deepEqual(JSON.parse(await readFile(manifest, 'utf8')), {});
  for (const id of ['one', 'two', 'three', 'four', 'bad', 'other']) {
    const board = id === 'other' ? 'esp32' : 'uno';
    const code = ` //@ setup\r\nvoid setup() {}\r\n//@ loop\r\nvoid loop() {} // ${id}`;
    const project = JSON.stringify({ board, id, code });
    await writeFile(join(builds, id + '.mjs'), 'export default ' + project);
  }
  let active = 0;
  let peak = 0;
  const sources = [];
  options.compile = async source => {
    sources.push(source);
    peak = Math.max(peak, ++active);
    await new Promise(resolve => setTimeout(resolve, 10));
    active--;
    if (source.endsWith('bad')) throw new Error('Sketch failed');
    return ':0400000001020304F2\n:00000001FF\n';
  };
  const rows = await buildHex(options);
  assert.equal(peak, 3);
  assert.equal(rows.length, 5);
  assert.equal(rows.filter(r => r.status === 'built').length, 4);
  assert.equal(rows.find(r => r.id === 'bad').error, 'Sketch failed');
  const index = JSON.parse(await readFile(manifest, 'utf8'));
  const source = 'void setup() {}\nvoid loop() {} // one';
  assert.ok(sources.includes(source));
  assert.equal(index.one.bytes, 4);
  assert.equal(index.one.sha256, createHash('sha256').update(source).digest('hex'));
  assert.ok(Date.parse(index.one.built));
  sources.length = 0;
  const again = await buildHex(options);
  assert.equal(again.filter(r => r.status === 'unchanged').length, 4);
  assert.equal(sources.length, 1);
});
