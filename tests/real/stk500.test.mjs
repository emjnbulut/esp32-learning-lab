import test from 'node:test';
import assert from 'node:assert/strict';
import { uploadUno, UploadError, MAX_BYTES } from '../../dist/real/stk500.mjs';

const sketch = new Uint8Array(139).fill(42);
const hasCode = code => error => error instanceof UploadError && error.code === code;

function transport(fault) {
  let reply;
  let address;
  const flash = new Uint8Array(32768);
  return {
    commands: [],
    signals: [],
    setSignals(value) {
      this.signals.push(value);
    },
    flushInput() {
      reply = undefined;
    },
    write(packet) {
      const [op, a, b] = packet;
      this.commands.push(op);
      assert.equal(packet.at(-1), 0x20);
      let data = [];
      if (op === 0x30 && (fault === 'silent' || this.commands.length === 1)) return;
      if (op === 0x75) data = [0x1e, 0x95, fault === 'wrong' ? 0x14 : 0x0f];
      if (op === 0x55) address = 2 * (a + b * 256);
      if (op === 0x64) {
        if (address && fault === 'lost') throw new DOMException('Unplugged', 'NetworkError');
        flash.set(packet.slice(4, -1), address);
      }
      if (op === 0x74) {
        data = flash.slice(address, address + 128);
        if (fault === 'corrupt') data[55] ^= 1;
      }
      reply = Uint8Array.of(0x14, ...data, 0x10);
    },
    read() {
      if (!reply) throw new DOMException('No response', 'TimeoutError');
      return reply;
    },
  };
}

test('retries sync, pulses reset and leaves after the last verification', async () => {
  const port = transport();
  await uploadUno(port, sketch);
  assert.deepEqual(port.signals, [{ dtr: false, rts: false }, { dtr: true, rts: true }]);
  assert.deepEqual(port.commands.slice(0, 3), [0x30, 0x30, 0x75]);
  assert.deepEqual(port.commands.slice(-2), [0x74, 0x51]);
});

for (const [fault, code] of [
  ['silent', 'no-sync'], ['wrong', 'wrong-chip'], ['corrupt', 'verify'], ['lost', 'lost'],
]) {
  test(`${fault} transport fails with ${code}`, async () => {
    const port = transport(fault);
    await assert.rejects(uploadUno(port, sketch), hasCode(code));
    if (fault === 'wrong' || fault === 'silent') assert.ok(!port.commands.includes(0x64));
    if (fault === 'lost') assert.equal(port.commands.filter(op => op === 0x64).length, 2);
  });
}

test('abort interrupts a stalled read and stops further commands', async () => {
  const port = transport();
  const controller = new AbortController();
  port.read = () => {
    queueMicrotask(() => controller.abort());
    return new Promise(() => {});
  };
  await assert.rejects(uploadUno(port, sketch, { signal: controller.signal }), hasCode('aborted'));
  assert.deepEqual(port.commands, [0x30]);
});

test('protects bootloader and handles pre-cancelled uploads before reset', async () => {
  const port = transport();
  await assert.rejects(uploadUno(port, new Uint8Array(MAX_BYTES + 1)), hasCode('too-big'));
  await assert.rejects(uploadUno(port, sketch, { signal: AbortSignal.abort() }), hasCode('aborted'));
  assert.equal(port.signals.length, 0);
});
