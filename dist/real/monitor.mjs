export class SerialMonitor {
  #decoder = new TextDecoder();
  #afterCR = false;

  constructor(port, { maxLines = 500, maxLineLength = 4096, onLine } = {}) {
    if (![maxLines, maxLineLength].every(n => Number.isInteger(n) && n > 0)) {
      throw new RangeError('Serial buffer limits must be positive integers');
    }
    this.port = port;
    this.maxLines = maxLines;
    this.maxLineLength = maxLineLength;
    this.onLine = onLine;
    this.lines = [];
    this.partial = '';
  }

  push(chunk, timestamp = Date.now()) {
    const text = typeof chunk === 'string' ? chunk : this.#decoder.decode(chunk, { stream: true });
    for (const char of text) {
      const skip = this.#afterCR && char === '\n';
      this.#afterCR = char === '\r';
      if (skip) continue;
      if (char !== '\r' && char !== '\n') {
        // Limit memory even if a device sends an endless line without a newline.
        if (this.partial.length < this.maxLineLength) this.partial += char;
        continue;
      }
      const line = { text: this.partial, timestamp };
      this.partial = '';
      this.lines.push(line);
      if (this.lines.length > this.maxLines) this.lines.shift();
      this.onLine?.(line);
    }
  }

  clear() {
    this.lines.length = 0;
    this.partial = '';
    this.#decoder = new TextDecoder();
    this.#afterCR = false;
  }

  send(text, ending = '\n') {
    return this.port.write(new TextEncoder().encode(text + ending));
  }
}

const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;
const MAX_CHANNELS = 16;

function parseSample(line) {
  const fields = line.trim().replace(/:[ \t]+/g, ':').split(/\s*,\s*|\s+/);
  if (fields.length > MAX_CHANNELS) return;
  const sample = new Map();
  for (const [i, field] of fields.entries()) {
    const colon = field.indexOf(':');
    const name = colon < 0 ? String(i + 1) : field.slice(0, colon);
    const value = field.slice(colon + 1);
    if (!name || sample.has(name) || !NUMBER.test(value) || !Number.isFinite(Number(value))) return;
    sample.set(name, Number(value));
  }
  return sample;
}

export class Plotter {
  #channels = new Map();
  #cursor = 0;

  constructor(capacity = 300) {
    if (!Number.isInteger(capacity) || capacity < 1) throw new RangeError('Invalid plot capacity');
    this.capacity = capacity;
    this.size = 0;
  }

  clear() {
    this.#channels.clear();
    this.#cursor = 0;
    this.size = 0;
  }

  push(line) {
    const sample = parseSample(line);
    if (!sample) return false;
    const names = [...sample.keys()].filter(name => !this.#channels.has(name));
    if (this.#channels.size + names.length > MAX_CHANNELS) return false;
    for (const name of names) {
      this.#channels.set(name, new Float64Array(this.capacity).fill(NaN));
    }
    // One cursor keeps channels aligned even if labels change order or vanish.
    for (const [name, values] of this.#channels) {
      values[this.#cursor] = sample.get(name) ?? NaN;
    }
    this.#cursor = (this.#cursor + 1) % this.capacity;
    this.size = Math.min(this.size + 1, this.capacity);
    return true;
  }

  get series() {
    const first = this.size === this.capacity ? this.#cursor : 0;
    return Array.from(this.#channels, ([name, ring]) => ({
      name,
      values: Array.from({ length: this.size }, (_, i) => ring[(first + i) % this.capacity]),
    }));
  }

  autoscale() {
    let min = Infinity;
    let max = -Infinity;
    for (const ring of this.#channels.values()) {
      for (const value of ring) {
        if (value < min) min = value;
        if (value > max) max = value;
      }
    }
    if (min === Infinity) return { min: 0, max: 1 };
    const pad = min === max ? Math.max(1, Math.abs(min) * 0.05) : (max - min) * 0.05;
    return { min: min - pad, max: max + pad };
  }
}

export function drawPlot(canvas, plotter, theme = {}) {
  const { background = '#ffffff', grid = '#dbe4ec', text = '#334155',
    colors = ['#007b74', '#bc461c', '#7556bf', '#1265ad', '#ab3378', '#527412'] } = theme;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;
  const scale = globalThis.devicePixelRatio || 1;
  const w = Math.round(width * scale);
  const h = Math.round(height * scale);
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  ctx.font = '12px system-ui';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const left = 60;
  const right = width - 12;
  const bottom = height - 24;
  const series = plotter.series;
  const color = i => colors[i % colors.length];
  let x = 8;
  let y = 13;
  for (const [i, channel] of series.entries()) {
    const length = Math.min(ctx.measureText(channel.name).width, 90);
    if (x + length + 16 > right) {
      x = 8;
      y += 18;
    }
    if (y > bottom - 45) break;
    ctx.fillStyle = color(i);
    ctx.fillRect(x, y - 4, 8, 8);
    ctx.fillStyle = text;
    ctx.fillText(channel.name, x + 13, y, 90);
    x += length + 28;
  }
  const top = y + 18;
  if (bottom <= top || right <= left) return;
  const { min, max } = plotter.autoscale();
  ctx.strokeStyle = grid;
  ctx.fillStyle = text;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.textAlign = 'right';
  for (let i = 0; i <= 4; i++) {
    const y = bottom - (bottom - top) * i / 4;
    const label = Number((min + (max - min) * i / 4).toPrecision(4));
    ctx.fillText(String(label), left - 6, y, left - 9);
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    const x = left + (right - left) * i / 4;
    ctx.moveTo(x, top);
    ctx.lineTo(x, bottom);
  }
  ctx.stroke();
  ctx.fillText(String(plotter.size), right, bottom + 13);
  ctx.textAlign = 'left';
  ctx.fillText(plotter.size ? '1' : '0', left, bottom + 13);
  ctx.lineWidth = 1.8;
  for (const [i, { values }] of series.entries()) {
    ctx.strokeStyle = color(i);
    ctx.beginPath();
    let drawing = false;
    for (const [index, value] of values.entries()) {
      if (!Number.isFinite(value)) {
        drawing = false;
        continue;
      }
      const x = left + index * (right - left) / Math.max(1, values.length - 1);
      const y = bottom - (value - min) * (bottom - top) / (max - min);
      if (drawing) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
      drawing = true;
    }
    ctx.stroke();
  }
}
