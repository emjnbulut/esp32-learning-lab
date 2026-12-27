export const USB_VENDORS = Object.freeze({
  0x2341: 'Arduino',
  0x2a03: 'Arduino',
  0x1a86: 'CH340',
  0x0403: 'FTDI',
  0x10c4: 'CP210x',
});

export function isSupported() {
  return typeof globalThis.navigator?.serial?.requestPort === 'function';
}

export async function requestPort() {
  if (!isSupported()) throw new Error('Web Serial is unavailable in this browser or context');
  return new SerialPort(await navigator.serial.requestPort());
}

function disconnected() {
  return new DOMException('Serial port disconnected or closed', 'NetworkError');
}

// Driver operations may stay pending after removal, even during close().
async function bounded(promise, ms, signal) {
  let timer;
  let stop;
  const deadline = new Promise((_, reject) => {
    stop = () => reject(disconnected());
    timer = setTimeout(() => reject(new DOMException('Serial timeout', 'TimeoutError')), ms);
    signal?.addEventListener('abort', stop, { once: true });
    if (signal?.aborted) stop();
  });
  try {
    return await Promise.race([promise, deadline]);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }
}

export class SerialPort extends EventTarget {
  #device;
  #session;
  #closing;
  #buffer = new Uint8Array(65536);
  #size = 0;
  #pending;

  constructor(device) {
    super();
    this.#device = device;
  }

  get vendor() {
    return USB_VENDORS[this.#device.getInfo().usbVendorId];
  }

  get baudRate() {
    return this.#session?.baudRate;
  }

  async open(baudRate = 115200) {
    if (this.#closing) await this.#closing;
    if (this.#session) throw new Error('Serial port is already open');
    const session = { baudRate, stop: new AbortController() };
    this.#session = session;
    session.disconnect = () => this.#lost(session);
    this.#device.addEventListener('disconnect', session.disconnect);
    try {
      await bounded(this.#device.open({ baudRate }), 5000, session.stop.signal);
      if (session !== this.#session) throw disconnected();
      session.writer = this.#device.writable.getWriter();
      session.reader = this.#device.readable.getReader();
      this.#pump(session).catch(() => this.#lost(session));
    } catch (error) {
      if (session === this.#session) await this.close().catch(() => {});
      throw error;
    }
  }

  async reopen(baudRate) {
    await this.close();
    await this.open(baudRate);
  }

  #lost(session) {
    if (session !== this.#session) return;
    this.close().catch(() => {}); // The removed device may already be closed.
    this.dispatchEvent(new Event('disconnect'));
  }

  async #pump(session) {
    // One reader for the session. Timing out a request never leaves a second
    // stream read behind that can steal the next Optiboot response.
    while (this.#session === session) {
      try {
        const { value, done } = await session.reader.read();
        if (this.#session !== session) return;
        if (done || this.#size + value.length > this.#buffer.length) {
          this.#lost(session);
          return;
        }
        this.#buffer.set(value, this.#size);
        this.#size += value.length;
        this.#pending?.ready();
      } catch (error) {
        if (this.#session !== session) return;
        // The previous sketch may still be transmitting at a different baud
        // during reset. Web Serial replaces the stream after a framing error.
        if (['FramingError', 'ParityError', 'BreakError', 'BufferOverrunError'].includes(error.name)) {
          session.reader.releaseLock();
          if (this.#device.readable) {
            session.reader = this.#device.readable.getReader();
            continue;
          }
        }
        this.#lost(session);
        return;
      }
    }
  }

  flushInput() {
    this.#size = 0;
  }

  read(n, timeoutMs = 1000) {
    return this.#receive(n, n, timeoutMs);
  }

  // Wait for at least one byte and return all available data to the monitor.
  readChunk() {
    return this.#receive(1, this.#buffer.length);
  }

  #receive(min, max, timeoutMs) {
    return new Promise((resolve, reject) => {
      if (!this.#session?.reader) throw disconnected();
      if (this.#pending) throw new Error('A serial read is already pending');
      if (!Number.isInteger(min) || min < 1 || min > this.#buffer.length) {
        throw new RangeError('Invalid serial read length');
      }
      let timer;
      const finish = (error) => {
        clearTimeout(timer);
        this.#pending = undefined;
        if (error) return reject(error);
        const count = Math.min(max, this.#size);
        const data = this.#buffer.slice(0, count);
        this.#buffer.copyWithin(0, count, this.#size);
        this.#size -= count;
        resolve(data);
      };
      if (this.#size >= min) return finish();
      this.#pending = {
        ready: () => {
          if (this.#size >= min) finish();
        },
        reject: finish,
      };
      if (timeoutMs !== undefined) {
        timer = setTimeout(() => finish(new DOMException('Serial read timeout', 'TimeoutError')), timeoutMs);
      }
    });
  }

  async write(bytes) {
    const session = this.#session;
    if (!session?.writer) throw disconnected();
    try {
      await bounded(session.writer.write(bytes), 2500, session.stop.signal);
    } catch (error) {
      this.#lost(session);
      throw error;
    }
  }

  async setSignals({ dtr, rts }) {
    const session = this.#session;
    if (!session?.writer) throw disconnected();
    const signals = { dataTerminalReady: dtr, requestToSend: rts };
    await bounded(this.#device.setSignals(signals), 2500, session.stop.signal);
  }

  async close() {
    const session = this.#session;
    if (!session) return this.#closing;
    this.#session = undefined;
    this.#device.removeEventListener('disconnect', session.disconnect);
    session.stop.abort();
    this.#pending?.reject(disconnected());
    this.flushInput();
    this.#closing = this.#release(session);
    try {
      await this.#closing;
    } finally {
      this.#closing = undefined;
    }
  }

  async #release({ reader, writer }) {
    // Cancel before unlocking so a waiting read settles on normal close too.
    await Promise.allSettled([
      reader && bounded(reader.cancel(), 500),
      writer && bounded(writer.abort(), 500),
    ]);
    reader?.releaseLock();
    writer?.releaseLock();
    await bounded(this.#device.close(), 1500);
  }
}
