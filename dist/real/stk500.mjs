export const UPLOAD_BAUD = 115200;
export const MAX_BYTES = 32768 - 512;
const PAGE = 128;
const SIGNATURE = [0x1e, 0x95, 0x0f];
const INSYNC = 0x14;
const OK = 0x10;
const EOP = 0x20;
const FLASH = 0x46; // 'F'

export class UploadError extends Error {
  constructor(code, message, cause) {
    super(message, { cause });
    this.name = 'UploadError';
    this.code = code;
  }
}

function checkAbort(signal) {
  if (signal?.aborted) throw new UploadError('aborted', 'Upload cancelled', signal.reason);
}

// A transport need not understand AbortSignal. Bound every wait, including
// writes to a USB driver which stopped responding in the middle of a page.
async function run(operation, signal, timeoutMs = 3000) {
  checkAbort(signal);
  let timer;
  let cancel;
  const deadline = new Promise((_, reject) => {
    cancel = () => reject(new UploadError('aborted', 'Upload cancelled', signal.reason));
    signal?.addEventListener('abort', cancel, { once: true });
    timer = setTimeout(() => reject(new DOMException('Serial timeout', 'TimeoutError')), timeoutMs);
  });
  try {
    return await Promise.race([operation(), deadline]);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}

export async function uploadUno(transport, image, { onProgress, signal } = {}) {
  checkAbort(signal);
  if (!(image instanceof Uint8Array) || !image.length) {
    throw new TypeError('Expected a nonempty Uint8Array of flash bytes');
  }
  if (image.length > MAX_BYTES) {
    throw new UploadError('too-big', `Sketch exceeds the Uno limit of ${MAX_BYTES} bytes`);
  }
  // Optiboot copies a full page from SRAM even for a short final record.
  const flash = new Uint8Array(Math.ceil(image.length / PAGE) * PAGE).fill(0xff);
  flash.set(image);
  function report(phase, done = 0) {
    onProgress?.({ phase, done: Math.min(done, image.length), total: image.length });
  }

  async function command(bytes, count = 0, syncing = false) {
    const timeout = syncing ? 180 : 1200;
    await run(() => transport.write(Uint8Array.of(...bytes, EOP)), signal);
    let response;
    try {
      response = await run(() => transport.read(count + 2, timeout), signal, timeout + 50);
    } catch (error) {
      if (syncing && (error.name === 'TimeoutError' || /time[ -]?out|timed out/i.test(error.message))) {
        return false;
      }
      throw error;
    }
    if (response?.length !== count + 2 || response[0] !== INSYNC || response[count + 1] !== OK) {
      if (syncing) return false;
      throw new UploadError('lost', 'Incomplete or unexpected Optiboot reply');
    }
    return response.slice(1, count + 1);
  }

  async function resetAndSync() {
    report('reset');
    const set = value => run(() => transport.setSignals({ dtr: value, rts: value }), signal);
    const wait = ms => run(() => new Promise(resolve => setTimeout(resolve, ms)), signal);
    // Asserting DTR pulls the physical pin low through the Uno reset capacitor.
    await set(false);
    await wait(60);
    await set(true);
    await wait(400); // Three startup LED flashes before Optiboot polls the UART.
    report('sync');
    for (let attempt = 0; attempt < 8; attempt++) {
      await run(() => transport.flushInput(), signal);
      if (await command([0x30], 0, true)) return;
    }
    throw new UploadError('no-sync', 'The Uno bootloader did not answer');
  }

  try {
    await resetAndSync();
    const signature = await command([0x75], 3);
    if (!SIGNATURE.every((byte, i) => signature[i] === byte)) {
      const actual = Array.from(signature, b => b.toString(16).padStart(2, '0')).join(' ');
      throw new UploadError('wrong-chip', `Expected ATmega328P (1e 95 0f), received ${actual}`);
    }
    await command([0x50]); // Enter programming mode.
    for (const phase of ['write', 'verify']) {
      report(phase);
      for (let offset = 0; offset < flash.length; offset += PAGE) {
        // LOAD_ADDRESS uses little-endian words. Page length is big-endian bytes.
        const word = offset / 2;
        await command([0x55, word & 0xff, word >> 8]);
        const page = flash.subarray(offset, offset + PAGE);
        if (phase === 'write') {
          await command([0x64, 0, PAGE, FLASH, ...page]);
        } else {
          const reply = await command([0x74, 0, PAGE, FLASH], PAGE);
          const bad = page.findIndex((byte, i) => byte !== reply[i]);
          if (bad !== -1) {
            throw new UploadError('verify', `Flash mismatch at byte ${offset + bad}`);
          }
        }
        report(phase, offset + PAGE);
      }
    }
    await command([0x51]); // Optiboot shortens its watchdog to start the sketch.
    report('done', image.length);
  } catch (error) {
    if (error instanceof UploadError) throw error;
    throw new UploadError('lost', 'Serial connection to the Uno was lost', error);
  }
}
