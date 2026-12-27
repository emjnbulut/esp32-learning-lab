// Drawing on a one-colour picture as the Adafruit GFX library does it, pixel by pixel the same.
// The picture has the page layout of the SSD1306: byte x + (y >> 3) * width, bit y & 7.
// Colours: 0 black, 1 white, 2 inverts. As in the library, any other value draws nothing.
import { FONT } from './font5x7.mjs';

export class Gfx {
  constructor(width, height) {
    this.W = width;
    this.H = height;
    this.pixels = new Uint8Array(width * ((height + 7) >> 3));
    this.turn = 0;
    this.x = this.y = 0;
    this.sizeX = this.sizeY = 1;
    this.color = this.background = 0xffff;
    this.wrap = true;
    this.cp437 = false;
  }
  get w() { return this.turn & 1 ? this.H : this.W; }
  get h() { return this.turn & 1 ? this.W : this.H; }
  pixel(x, y, color) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    if (this.turn === 1) [x, y] = [this.W - 1 - y, x];
    else if (this.turn === 2) x = this.W - 1 - x, y = this.H - 1 - y;
    else if (this.turn === 3) [x, y] = [y, this.H - 1 - x];
    const at = x + (y >> 3) * this.W, bit = 1 << (y & 7);
    if (color === 1) this.pixels[at] |= bit;
    else if (color === 0) this.pixels[at] &= ~bit;
    else if (color === 2) this.pixels[at] ^= bit;
  }
  get(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    if (this.turn === 1) [x, y] = [this.W - 1 - y, x];
    else if (this.turn === 2) x = this.W - 1 - x, y = this.H - 1 - y;
    else if (this.turn === 3) [x, y] = [y, this.H - 1 - x];
    return (this.pixels[x + (y >> 3) * this.W] >> (y & 7)) & 1;
  }
  // a negative length runs to the left or upwards
  hline(x, y, w, color) {
    if (w < 0) x += w + 1, w = -w;
    for (let i = Math.max(0, -x), end = Math.min(w, this.w - x); i < end; i++) this.pixel(x + i, y, color);
  }
  vline(x, y, h, color) {
    if (h < 0) y += h + 1, h = -h;
    for (let i = Math.max(0, -y), end = Math.min(h, this.h - y); i < end; i++) this.pixel(x, y + i, color);
  }
  line(x0, y0, x1, y1, color) {
    const steep = Math.abs(y1 - y0) > Math.abs(x1 - x0);
    if (steep) [x0, y0, x1, y1] = [y0, x0, y1, x1];
    if (x0 > x1) [x0, y0, x1, y1] = [x1, y1, x0, y0];
    const dx = x1 - x0, dy = Math.abs(y1 - y0), step = y0 < y1 ? 1 : -1;
    let error = Math.trunc(dx / 2);
    for (; x0 <= x1; x0++) {
      if (steep) this.pixel(y0, x0, color);
      else this.pixel(x0, y0, color);
      error -= dy;
      if (error < 0) y0 += step, error += dx;
    }
  }
  rect(x, y, w, h, color) {
    this.hline(x, y, w, color);
    this.hline(x, y + h - 1, w, color);
    this.vline(x, y, h, color);
    this.vline(x + w - 1, y, h, color);
  }
  fill(x, y, w, h, color) { for (let i = 0; i < w; i++) this.vline(x + i, y, h, color); }
  // Walks along an eighth of a circle; both circle functions of the library use the same rule
  static *arc(r) {
    let f = 1 - r, stepX = 1, stepY = -2 * r, x = 0, y = r;
    while (x < y) {
      if (f >= 0) y--, stepY += 2, f += stepY;
      x++;
      stepX += 2;
      f += stepX;
      yield [x, y];
    }
  }
  circle(x0, y0, r, color) {
    for (const [x, y] of [[0, r], [0, -r], [r, 0], [-r, 0]]) this.pixel(x0 + x, y0 + y, color);
    this.corners(x0, y0, r, 15, color);
  }
  // corners: 1 top left, 2 top right, 4 bottom right, 8 bottom left
  corners(x0, y0, r, which, color) {
    for (const [x, y] of Gfx.arc(r)) {
      if (which & 4) this.pixel(x0 + x, y0 + y, color), this.pixel(x0 + y, y0 + x, color);
      if (which & 2) this.pixel(x0 + x, y0 - y, color), this.pixel(x0 + y, y0 - x, color);
      if (which & 8) this.pixel(x0 - y, y0 + x, color), this.pixel(x0 - x, y0 + y, color);
      if (which & 1) this.pixel(x0 - y, y0 - x, color), this.pixel(x0 - x, y0 - y, color);
    }
  }
  disc(x0, y0, r, color) {
    this.vline(x0, y0 - r, 2 * r + 1, color);
    this.halves(x0, y0, r, 3, 0, color);
  }
  // sides: 1 right, 2 left; stretch: extra length, for rounded rectangles
  halves(x0, y0, r, sides, stretch, color) {
    let px = 0, py = r;
    stretch++;
    for (const [x, y] of Gfx.arc(r)) {
      if (x < y + 1) {
        if (sides & 1) this.vline(x0 + x, y0 - y, 2 * y + stretch, color);
        if (sides & 2) this.vline(x0 - x, y0 - y, 2 * y + stretch, color);
      }
      if (y !== py) {
        if (sides & 1) this.vline(x0 + py, y0 - px, 2 * px + stretch, color);
        if (sides & 2) this.vline(x0 - py, y0 - px, 2 * px + stretch, color);
        py = y;
      }
      px = x;
    }
  }
  roundRect(x, y, w, h, r, color) {
    r = Math.min(r, Math.trunc(Math.min(w, h) / 2));
    this.hline(x + r, y, w - 2 * r, color);
    this.hline(x + r, y + h - 1, w - 2 * r, color);
    this.vline(x, y + r, h - 2 * r, color);
    this.vline(x + w - 1, y + r, h - 2 * r, color);
    this.corners(x + r, y + r, r, 1, color);
    this.corners(x + w - r - 1, y + r, r, 2, color);
    this.corners(x + w - r - 1, y + h - r - 1, r, 4, color);
    this.corners(x + r, y + h - r - 1, r, 8, color);
  }
  fillRoundRect(x, y, w, h, r, color) {
    r = Math.min(r, Math.trunc(Math.min(w, h) / 2));
    this.fill(x + r, y, w - 2 * r, h, color);
    this.halves(x + w - r - 1, y + r, r, 1, h - 2 * r - 1, color);
    this.halves(x + r, y + r, r, 2, h - 2 * r - 1, color);
  }
  triangle(x0, y0, x1, y1, x2, y2, color) {
    this.line(x0, y0, x1, y1, color);
    this.line(x1, y1, x2, y2, color);
    this.line(x2, y2, x0, y0, color);
  }
  fillTriangle(...args) {
    const color = args[6];
    const [[x0, y0], [x1, y1], [x2, y2]] = [[args[0], args[1]], [args[2], args[3]], [args[4], args[5]]].sort((p, q) => p[1] - q[1]);
    if (y0 === y2) {
      const left = Math.min(x0, x1, x2);
      this.hline(left, y0, Math.max(x0, x1, x2) - left + 1, color);
      return;
    }
    const between = (xa, ya, xb, yb, y) => xa + Math.trunc((xb - xa) * (y - ya) / (yb - ya));
    const last = y1 === y2 ? y1 : y1 - 1;
    for (let y = y0; y <= y2; y++) {
      const a = y <= last ? between(x0, y0, x1, y1, y) : between(x1, y1, x2, y2, y), b = between(x0, y0, x2, y2, y);
      this.hline(Math.min(a, b), y, Math.abs(b - a) + 1, color);
    }
  }
  // rows of bits, highest bit = left pixel; XBM files store the lowest bit first
  bitmap(x, y, bytes, w, h, color, background, lowFirst) {
    const rowBytes = (w + 7) >> 3;
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const byte = bytes[j * rowBytes + (i >> 3)] ?? 0;
        if (byte & (lowFirst ? 1 << (i & 7) : 128 >> (i & 7))) this.pixel(x + i, y + j, color);
        else if (background !== undefined) this.pixel(x + i, y + j, background);
      }
    }
  }
  char(x, y, code, color, background, sizeX, sizeY) {
    if (x >= this.w || y >= this.h || x + 6 * sizeX - 1 < 0 || y + 8 * sizeY - 1 < 0) return;
    if (!this.cp437 && code >= 176) code++; // the old table of the library misses one character
    for (let i = 0; i < 6; i++) {
      let column = i < 5 ? FONT[code * 5 + i] : 0;
      for (let j = 0; j < 8; j++, column >>= 1) {
        const c = column & 1 ? color : background;
        if (!(column & 1) && background === color) continue; // see-through letters
        if (sizeX === 1 && sizeY === 1) this.pixel(x + i, y + j, c);
        else this.fill(x + i * sizeX, y + j * sizeY, sizeX, sizeY, c);
      }
    }
  }
  write(code) {
    if (code === 10) this.x = 0, this.y += this.sizeY * 8;
    else if (code !== 13) {
      if (this.wrap && this.x + this.sizeX * 6 > this.w) this.x = 0, this.y += this.sizeY * 8;
      this.char(this.x, this.y, code, this.color, this.background, this.sizeX, this.sizeY);
      this.x += this.sizeX * 6;
    }
  }
  // {x, y, w, h} of a text without drawing it
  bounds(text, x, y) {
    let left = 0x7fff, top = 0x7fff, right = -1, bottom = -1;
    const start = { x, y };
    for (const letter of text) {
      if (letter === '\n') x = 0, y += this.sizeY * 8;
      else if (letter !== '\r') {
        if (this.wrap && x + this.sizeX * 6 > this.w) x = 0, y += this.sizeY * 8;
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x + this.sizeX * 6 - 1);
        bottom = Math.max(bottom, y + this.sizeY * 8 - 1);
        x += this.sizeX * 6;
      }
    }
    return { x: right >= left ? left : start.x, y: bottom >= top ? top : start.y, w: right >= left ? right - left + 1 : 0, h: bottom >= top ? bottom - top + 1 : 0 };
  }
}
