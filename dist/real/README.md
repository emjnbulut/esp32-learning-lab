# Uno R3 upload

Use desktop Chrome or Edge on HTTPS or localhost. Check `isSupported()` from
`port.mjs` before showing the upload button. Close other serial monitors first.
Uploading replaces the sketch on the selected ATmega328P board. It uses the
precompiled guided sketch, so local edits and slider changes are excluded.

## App integration

Call `uploadProject` from `upload.mjs` directly in the button click handler.
Pass the project's ID and the baud rate from its `Serial.begin` call (default
9600). The chooser runs first. Upload and verification use 115200 baud, then
the same port feeds both views. Changing baud can reset the board again.

```js
const session = await uploadProject(project.id, {
  baudRate, signal, onProgress, onLine, onDisconnect,
})
// onLine receives { text, timestamp } in milliseconds since the Unix epoch.
// On a redraw, use a canvas with a CSS width and height.
drawPlot(canvas, session.plotter, theme) // from monitor.mjs
await session.monitor.send('42', '\n')
await session.close() // when leaving the page or before another upload
```

`session.monitor.lines` keeps the last 500 lines. The plot keeps 300 samples.
Render serial text as text content. Handle chooser cancellation separately
from `UploadError.code` in `stk500.mjs`. For `no-sync`, check the port and
disconnect wires on pins 0 and 1. For `wrong-chip`, select an Uno R3. For
`lost` or `verify`, check the USB cable and upload again. A `too-big` image
exceeds 32,256 bytes. After `aborted`, a partial upload may need repeating.

## Build and test

Run `node tools/real/build-hex.mjs` with Arduino CLI, the AVR core and sketch
libraries installed. The index records flash bytes, SHA-256 of the source
without chunk markers and the UTC build time. An empty index means no builds
are available.

Run `node --test tests/real/*.test.mjs`. Set `AVR8JS_PATH` and `OPTIBOOT_HEX`
if the local defaults differ. The tests run real Optiboot over the simulated
USART, compare flash against compiled Blink and exercise the full application
region. The Blink fixture was built from `tests/real/blink.ino` with AVR GCC
7.3.0 and Arduino AVR core 1.8.8. avr8js 0.21.1 lacks SPM and SPMCSR behavior,
so the harness emulates page erase, fill and write without hardware delays.
Web Serial tests use mock streams. No physical Uno, USB reset timing or
browser-to-device upload has been tested.
