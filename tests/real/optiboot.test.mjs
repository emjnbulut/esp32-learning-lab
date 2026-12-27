import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { parseHex } from '../../dist/real/hex.mjs';
import { uploadUno, MAX_BYTES } from '../../dist/real/stk500.mjs';

const avrPath = process.env.AVR8JS_PATH || '';
const bootPath = process.env.OPTIBOOT_HEX || join(process.env.LOCALAPPDATA || '',
  'Arduino15/packages/arduino/hardware/avr/1.8.8/bootloaders/optiboot/optiboot_atmega328.hex');
const skip = !existsSync(avrPath) ? 'Set AVR8JS_PATH to the installed avr8js package' :
  !existsSync(bootPath) ? 'Set OPTIBOOT_HEX to optiboot_atmega328.hex' : false;

// avr8js 0.21.1 decodes SPM as a no-op. The CPU already stores OUT writes
// to SPMCSR at data address 0x57. Execute the requested flash operation when
// SPM runs. Erase/write complete immediately, without simulating busy time.
function selfProgram(cpu, latch) {
  const z = cpu.dataView.getUint16(30, true);
  const page = z & ~127;
  switch (cpu.data[0x57]) {
    case 0x03: // PGERS
      assert.ok(page < MAX_BYTES);
      cpu.progBytes.fill(0xff, page, page + 128);
      break;
    case 0x01: // Load R1:R0 into the temporary page buffer.
      latch[z & 126] = cpu.data[0];
      latch[(z & 126) + 1] = cpu.data[1];
      break;
    case 0x05: // PGWRT
      assert.ok(page < MAX_BYTES);
      for (let i = 0; i < 128; i++) cpu.progBytes[page + i] &= latch[i];
      latch.fill(0xff);
      break;
    case 0x11: // RWWSRE
      break;
    default:
      assert.fail('Unexpected SPMCSR value ' + cpu.data[0x57]);
  }
  cpu.data[0x57] = 0;
  cpu.cycles += 4;
  cpu.pc++;
}

function board(boot) {
  const { CPU, avrInstruction, AVRUSART, usart0Config, AVRTimer, timer1Config } =
    createRequire(import.meta.url)(avrPath);
  const cpu = new CPU(new Uint16Array(16384));
  cpu.progBytes.set(boot);
  cpu.progBytes.fill(0, 0, MAX_BYTES); // Require a real erase before each write.
  new AVRTimer(cpu, timer1Config);
  const uart = new AVRUSART(cpu, usart0Config, 16000000);
  const output = [];
  uart.onByteTransmit = byte => output.push(byte);
  const latch = new Uint8Array(128).fill(0xff);

  function step() {
    if (cpu.progMem[cpu.pc] === 0x95e8) selfProgram(cpu, latch);
    else avrInstruction(cpu);
    cpu.tick();
  }

  return {
    cpu,
    setSignals({ dtr, rts }) {
      assert.equal(dtr, rts);
      if (!dtr) return;
      cpu.reset();
      cpu.data[0x54] = 2; // MCUSR.EXTRF selects Optiboot on external reset.
      cpu.pc = MAX_BYTES / 2;
      while (cpu.cycles < 6400000) step(); // 400 ms, including startup LED flashes.
      assert.ok(Math.abs(uart.baudRate - 115200) < 4000);
    },
    flushInput() {
      output.length = 0;
    },
    write(bytes) {
      for (const byte of bytes) {
        assert.equal(uart.writeByte(byte), true);
        const deadline = cpu.cycles + 2000;
        while (uart.rxBusy && cpu.cycles < deadline) step();
        assert.ok(!uart.rxBusy);
      }
    },
    read(n, timeoutMs) {
      const deadline = cpu.cycles + Math.min(timeoutMs, 25) * 16000;
      while (output.length < n && cpu.cycles < deadline) step();
      assert.equal(output.length, n, `USART stalled at PC ${cpu.pc.toString(16)}`);
      return Uint8Array.from(output.splice(0, n));
    },
  };
}

test('real Uno Optiboot over avr8js USART programs and verifies compiled Blink', { skip }, async () => {
  const boot = parseHex(readFileSync(bootPath, 'utf8'));
  const image = parseHex(readFileSync(new URL('blink.hex', import.meta.url), 'utf8'));
  const device = board(boot);
  const progress = [];
  await uploadUno(device, image, { onProgress: event => progress.push(event) });
  const flash = device.cpu.progBytes;
  assert.deepEqual(flash.slice(0, image.length), image);
  const end = Math.ceil(image.length / 128) * 128;
  assert.ok(flash.slice(image.length, end).every(byte => byte === 0xff));
  assert.equal(flash[end], 0);
  assert.deepEqual(flash.slice(MAX_BYTES), boot.slice(MAX_BYTES));
  assert.equal(device.cpu.data[0x60], 8); // Leave command armed the 16 ms watchdog.
  assert.deepEqual([...new Set(progress.map(p => p.phase))],
    ['reset', 'sync', 'write', 'verify', 'done']);
  assert.deepEqual(progress.at(-1), { phase: 'done', done: image.length, total: image.length });
});

test('Optiboot can write the last application page without erasing itself', { skip }, async () => {
  const boot = parseHex(readFileSync(bootPath, 'utf8'));
  const device = board(boot);
  // Above 0x7000 Optiboot delays page erase until it receives the page.
  const image = Uint8Array.from({ length: MAX_BYTES }, (_, i) => i ^ (i >> 8));
  await uploadUno(device, image);
  assert.deepEqual(device.cpu.progBytes.slice(0, MAX_BYTES), image);
  assert.deepEqual(device.cpu.progBytes.slice(MAX_BYTES), boot.slice(MAX_BYTES));
});
