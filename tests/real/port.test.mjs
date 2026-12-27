import test from 'node:test';
import assert from 'node:assert/strict';
import { SerialPort, USB_VENDORS } from '../../dist/real/port.mjs';
import { uploadProject } from '../../dist/real/upload.mjs';

class Device extends EventTarget {
  rates = [];
  writes = [];
  getInfo() {
    return { usbVendorId: 0x2341 };
  }
  async open({ baudRate }) {
    this.rates.push(baudRate);
    this.readable = new ReadableStream({
      start: controller => {
        this.receive = (...bytes) => controller.enqueue(Uint8Array.from(bytes));
      },
    });
    this.writable = new WritableStream({
      write: bytes => this.writes.push([...bytes]),
    });
  }
  async setSignals(signals) {
    this.signals = signals;
  }
  async close() {
    this.lockedAtClose = this.readable.locked || this.writable.locked;
    this.closed = true;
  }
}

test('Web Serial buffers chunks, preserves partial reads on timeout and releases locks on reopen', async () => {
  const raw = new Device();
  const port = new SerialPort(raw);
  assert.equal(port.vendor, 'Arduino');
  assert.equal(USB_VENDORS[0x1a86], 'CH340');
  await port.open();
  await port.setSignals({ dtr: true, rts: false });
  assert.deepEqual(raw.signals, { dataTerminalReady: true, requestToSend: false });
  await port.write(Uint8Array.of(7));
  assert.deepEqual(raw.writes, [[7]]);
  raw.receive(1);
  await assert.rejects(port.read(2, 10), { name: 'TimeoutError' });
  raw.receive(2, 3, 4);
  assert.deepEqual(await port.read(3), Uint8Array.of(1, 2, 3));
  assert.deepEqual(await port.readChunk(), Uint8Array.of(4));
  raw.receive(5, 6);
  await port.read(1);
  port.flushInput();
  raw.receive(7);
  assert.deepEqual(await port.read(1), Uint8Array.of(7));
  await port.reopen(9600);
  assert.equal(raw.lockedAtClose, false);
  assert.deepEqual(raw.rates, [115200, 9600]);
  await port.close();
  assert.equal(raw.lockedAtClose, false);
});

test('removal rejects pending reads and releases both locks exactly once', async () => {
  const raw = new Device();
  const port = new SerialPort(raw);
  let disconnects = 0;
  port.addEventListener('disconnect', () => disconnects++);
  await port.open();
  const read = port.readChunk();
  raw.dispatchEvent(new Event('disconnect'));
  await assert.rejects(read, { name: 'NetworkError' });
  await port.close();
  assert.equal(disconnects, 1);
  assert.equal(raw.lockedAtClose, false);
  assert.equal(raw.closed, true);
  await assert.rejects(port.write(Uint8Array.of(0)), { name: 'NetworkError' });
});

test('disconnect interrupts a stalled driver write and bounds stream cleanup', async () => {
  const raw = new Device();
  const port = new SerialPort(raw);
  raw.writes.push = () => new Promise(() => {});
  await port.open();
  const write = port.write(Uint8Array.of(7));
  await new Promise(resolve => setImmediate(resolve));
  raw.dispatchEvent(new Event('disconnect'));
  await assert.rejects(write, { name: 'NetworkError' });
  await port.close();
  assert.equal(raw.lockedAtClose, false);
});

test('upload switches baud on the selected device and feeds monitor and plotter', async t => {
  const raw = new Device();
  const port = new SerialPort(raw);
  const hex = ':0400000001020304F2\n:00000001FF\n';
  t.mock.method(globalThis, 'fetch', async url => {
    assert.ok(url.pathname.endsWith('/real/hex/project.hex'));
    return new Response(hex);
  });
  let page;
  raw.writes.push = packet => {
    const command = packet[0];
    if (command === 0x64) page = packet.slice(4, -1);
    if (command === 0x75) raw.receive(0x14, 0x1e, 0x95, 0x0f, 0x10);
    else if (command === 0x74) raw.receive(0x14, ...page, 0x10);
    else raw.receive(0x14, 0x10);
  };
  const lines = [];
  const session = await uploadProject('project', { port, baudRate: 19200, onLine: l => lines.push(l) });
  assert.deepEqual(raw.rates, [115200, 19200]);
  raw.receive(...new TextEncoder().encode('x:50 y:60\r\n'));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(lines[0].text, 'x:50 y:60');
  assert.deepEqual(session.plotter.series.map(s => s.values), [[50], [60]]);
  await session.close();
  await session.finished;
  assert.equal(raw.lockedAtClose, false);
});
