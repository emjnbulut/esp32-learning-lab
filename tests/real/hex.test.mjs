import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHex } from '../../dist/real/hex.mjs';

const eof = ':00000001FF';
const data = ':0400000001020304F2';

test('Intel HEX accepts CRLF, lowercase digits and an entry point', () => {
  const text = [data.toLowerCase(), ':0400000300007E007B', eof, ''].join('\r\n');
  assert.deepEqual(parseHex(text), Uint8Array.of(1, 2, 3, 4));
});

test('gaps and extended segment addresses keep the flash offsets', () => {
  const text = [':020000020001FB', data, ':020000040000FA', data, eof].join('\n');
  const image = parseHex(text);
  assert.equal(image.length, 20);
  assert.deepEqual([...image], [1, 2, 3, 4, ...Array(12).fill(255), 1, 2, 3, 4]);
});

test('invalid checksum, syntax, lengths, overlaps and truncated files fail clearly', () => {
  assert.throws(() => parseHex(data.slice(0, -1) + '3\n' + eof), /line 1.*checksum/);
  assert.throws(() => parseHex(':0g000001FF'), /hex digit/);
  assert.throws(() => parseHex(':01000001FF'), /byte count/);
  assert.throws(() => parseHex(data + '\n:0100000002FD\n' + eof), /conflicting/);
  assert.throws(() => parseHex(data), /end-of-file/);
  assert.throws(() => parseHex(eof), /no flash data/);
  assert.throws(() => parseHex(eof + '\n' + data), /after end/);
});

test('rejects oversized images including high linear addresses before allocating them', () => {
  assert.throws(() => parseHex(data + '\n' + eof, 3), /exceeds 3/);
  assert.throws(() => parseHex(':02000004FFFFFC\n' + data + '\n' + eof), RangeError);
});
