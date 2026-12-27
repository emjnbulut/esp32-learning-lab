// Addresses in Intel HEX are byte addresses. Keep holes (including an
// initial offset) so that byte i always belongs at flash address i.
export function parseHex(text, maxBytes = 32768) {
  if (!Number.isSafeInteger(maxBytes) || maxBytes <= 0) {
    throw new RangeError('Expected a positive flash size in bytes');
  }
  const flash = new Uint8Array(maxBytes).fill(0xff);
  const written = new Uint8Array(maxBytes);
  let base = 0;
  let end = 0;
  let eof = false;

  for (const [index, raw] of text.split(/\r\n?|\n/).entries()) {
    const line = raw.trim();
    if (!line) continue;
    function fail(message) {
      throw new Error(`Intel HEX line ${index + 1} — ${message}`);
    }
    if (eof) fail('record after end of file');
    if (!/^:(?:[\da-f]{2}){5,260}$/i.test(line)) fail('invalid record or hex digit');
    const bytes = line.slice(1).match(/../g).map(pair => parseInt(pair, 16));
    const [count, hi, lo, type] = bytes;
    if (bytes.length !== count + 5) fail('wrong byte count');
    if (bytes.reduce((sum, byte) => sum + byte, 0) & 0xff) fail('bad checksum');
    const offset = hi * 256 + lo;
    const data = bytes.slice(4, -1);
    if (type === 0) {
      const start = base + offset;
      if (start + count > maxBytes) {
        throw new RangeError(`Intel HEX line ${index + 1} exceeds ${maxBytes} bytes of flash`);
      }
      for (const [i, value] of data.entries()) {
        const address = start + i;
        if (written[address] && flash[address] !== value) fail('conflicting data at ' + address);
        flash[address] = value;
        written[address] = 1;
        end = Math.max(end, address + 1);
      }
      continue;
    }

    // 03 and 05 specify execution entry points. The AVR starts at its reset vector.
    const lengths = [0, 0, 2, 4, 2, 4];
    if (type >= lengths.length) fail('unsupported record type ' + type);
    if (offset || count !== lengths[type]) fail('invalid fields for record type ' + type);
    if (type === 1) eof = true;
    if (type === 2 || type === 4) {
      base = (data[0] * 256 + data[1]) * (type === 2 ? 16 : 65536);
    }
  }
  if (!eof) throw new Error('Intel HEX is missing its end-of-file record');
  if (!end) throw new Error('Intel HEX contains no flash data');
  return flash.slice(0, end);
}
