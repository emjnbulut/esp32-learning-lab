import test from 'node:test';
import assert from 'node:assert/strict';
import { SerialMonitor, Plotter, drawPlot } from '../../dist/real/monitor.mjs';

test('split UTF-8, CRLF across reads, lone CR, timestamps and bounded history', () => {
  const events = [];
  const monitor = new SerialMonitor(null, { maxLines: 2, maxLineLength: 4, onLine: l => events.push(l) });
  const bytes = new TextEncoder().encode('ışık\r');
  monitor.push(bytes.slice(0, 1), 12);
  monitor.push(bytes.slice(1), 13);
  monitor.push('\na\rb\n1234567', 14);
  assert.deepEqual(events[0], { text: 'ışık', timestamp: 13 });
  assert.deepEqual(events.map(l => l.text), ['ışık', 'a', 'b']);
  assert.deepEqual(monitor.lines.map(l => l.text), ['a', 'b']);
  assert.equal(monitor.partial, '1234');
  monitor.clear();
  assert.equal(monitor.partial, '');
  assert.equal(monitor.lines.length, 0);
});

test('send writes UTF-8 and the chosen line ending', async () => {
  const monitor = new SerialMonitor({ write: bytes => new TextDecoder().decode(bytes) });
  assert.equal(await monitor.send('ölç', '\r\n'), 'ölç\r\n');
  assert.equal(await monitor.send('42', ''), '42');
});

test('numbers separated by commas and tabs share a bounded window and scale', () => {
  const plotter = new Plotter(2);
  for (const text of ['debug message', '', '1,,3', 'NaN', 'Infinity', '12V', 'a:1 a:2']) {
    assert.equal(plotter.push(text), false);
  }
  assert.deepEqual(plotter.autoscale(), { min: 0, max: 1 });
  plotter.push('1000, -500');
  plotter.push(' -2.5\t.1 ');
  plotter.push('1e1, +3');
  assert.deepEqual(plotter.series, [
    { name: '1', values: [-2.5, 10] },
    { name: '2', values: [0.1, 3] },
  ]);
  const { min, max } = plotter.autoscale();
  assert.ok(min < -2.5 && min > -5 && max > 10 && max < 15);
});

test('named channels preserve identity, missing values leave gaps and flat lines have range', () => {
  const plotter = new Plotter();
  plotter.push('temp: 23 raw:501');
  plotter.push('raw:490 temp:22');
  plotter.push('raw:488');
  assert.deepEqual(plotter.series, [
    { name: 'temp', values: [23, 22, NaN] },
    { name: 'raw', values: [501, 490, 488] },
  ]);
  plotter.clear();
  plotter.push('0');
  const { min, max } = plotter.autoscale();
  assert.ok(min < 0 && max > 0);
});

test('canvas includes channel labels and finite drawing coordinates', () => {
  const plotter = new Plotter();
  plotter.push('temp:1');
  plotter.push('temp:2');
  const labels = [];
  const point = (x, y) => assert.ok(Number.isFinite(x) && Number.isFinite(y));
  const ctx = {
    setTransform() {}, fillRect() {}, beginPath() {}, stroke() {},
    moveTo: point, lineTo: point, measureText: () => ({ width: 25 }),
    fillText: label => labels.push(label),
  };
  const canvas = { clientWidth: 320, clientHeight: 160, getContext: () => ctx };
  drawPlot(canvas, plotter);
  assert.equal(canvas.width, 320);
  assert.ok(labels.includes('temp'));
});
