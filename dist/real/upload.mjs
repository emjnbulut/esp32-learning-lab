import { parseHex } from './hex.mjs';
import { uploadUno, UploadError, UPLOAD_BAUD, MAX_BYTES } from './stk500.mjs';
import { requestPort } from './port.mjs';
import { SerialMonitor, Plotter } from './monitor.mjs';

// Call directly from the click handler. The port chooser requires user activation.
export async function uploadProject(id, {
  baudRate = 9600, onProgress, onLine, onDisconnect, signal, port,
} = {}) {
  if (typeof id !== 'string' || !/^[a-z0-9_-]+$/i.test(id)) throw new Error('Invalid project id');
  if (signal?.aborted) throw new UploadError('aborted', 'Upload cancelled');
  port ??= await requestPort();
  const url = new URL(`./hex/${id}.hex`, import.meta.url);
  let image;
  try {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`Cannot load Uno sketch for ${id} (HTTP ${response.status})`);
    image = parseHex(await response.text(), MAX_BYTES);
  } catch (error) {
    if (signal?.aborted) throw new UploadError('aborted', 'Upload cancelled', error);
    if (error instanceof RangeError) throw new UploadError('too-big', error.message, error);
    throw error;
  }

  const plotter = new Plotter();
  const monitor = new SerialMonitor(port, {
    onLine(line) {
      plotter.push(line.text);
      onLine?.(line);
    },
  });
  if (port.baudRate !== undefined) throw new Error('Close the previous session before uploading');
  try {
    await port.open(UPLOAD_BAUD);
    await uploadUno(port, image, { signal, onProgress });
    if (baudRate !== UPLOAD_BAUD) await port.reopen(baudRate);
  } catch (error) {
    await port.close().catch(() => {});
    if (error instanceof UploadError) throw error;
    throw new UploadError('lost', 'Could not open the Uno serial port', error);
  }

  let stopped = false;
  async function close() {
    stopped = true;
    await port.close();
  }
  async function listen() {
    try {
      while (!stopped) monitor.push(await port.readChunk());
    } catch (error) {
      if (stopped) return;
      await close().catch(() => {});
      onDisconnect?.(error);
    }
  }
  const finished = listen();
  return { port, monitor, plotter, close, finished };
}
