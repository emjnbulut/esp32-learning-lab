// The sketches in lang-fixtures/real print numbers and text in every way a beginner's sketch does. expected.json is
// what the real compiler (arduino-cli, arduino:avr:uno) and a simulated ATmega328P (avr8js) printed. The Fuzz
// sketches are random calculations over all number types. To record them again:
//   node <esp32-from-zero-uno2>/uno/sim/run.mjs tests/sim2/lang-fixtures/real/Text1 --ms 1500 --json out.json
// (in a copy outside the repo: the tool writes a build folder), then store the lines of "serial" in expected.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { run } from './lang-host.mjs';

const folder = new URL('./lang-fixtures/real/', import.meta.url);
for (const name of fs.readdirSync(folder)) {
  test(`${name}: prints exactly what the real Uno prints`, () => {
    const source = fs.readFileSync(new URL(`${name}/${name}.ino`, folder), 'utf8');
    const expected = JSON.parse(fs.readFileSync(new URL(`${name}/expected.json`, folder), 'utf8'));
    const printed = run(source, 1500).out.split('\r\n');
    assert.ok(expected.length > 2);
    expected.forEach((line, i) => assert.equal(printed[i], line, `output line ${i + 1}`));
    assert.equal(printed.length, expected.length);
  });
}
