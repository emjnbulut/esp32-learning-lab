import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { promisify } from 'node:util';

const execute = promisify(execFile);

export async function compileUno(source) {
  const sketch = await mkdtemp(join(tmpdir(), 'pinbypin_'));
  const name = basename(sketch) + '.ino';
  const output = join(sketch, 'output');
  try {
    await writeFile(join(sketch, name), source);
    await execute('arduino-cli', [
      'compile', '-b', 'arduino:avr:uno', '--output-dir', output, sketch,
    ], { windowsHide: true });
    // Never use the .with_bootloader.hex variant.
    return await readFile(join(output, name + '.hex'), 'utf8');
  } finally {
    await rm(sketch, { recursive: true, force: true, maxRetries: 2 });
  }
}
