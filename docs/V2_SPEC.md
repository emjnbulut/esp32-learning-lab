# Pin by Pin Lab v2: shared contract

The site becomes a **3D workbench with an instruction manual**. Slogan (the channel's, approved): "See inside it. Then build it."
A person picks a project, the bench shows every part and every wire going to its place in 3D, they do it themselves
(on the screen or on their real desk), the code is built up the same way, and the circuit runs in the simulator.

Everything is a static, buildless ES-module site in `dist/` (GitHub Pages, works in a sub-folder, no server, no accounts,
no analytics). `three.js` is vendored in `dist/vendor/three.mjs`. No other runtime dependency.

## Folders and owners

| Folder | What | Owner |
|---|---|---|
| `dist/sim/catalog.mjs` | the parts catalogue: pins, sizes, controls, `state` shape. **The contract. Do not change pins without asking.** | Claude (lead) |
| `dist/sim/` (rest) | interpreter, circuit solver, runtime, device models, `doctor.mjs` | SIM |
| `dist/bench3d/` | three.js bench: `bench.mjs`, `kit.mjs`, `models/*.mjs` | lead (`bench`, `kit`), MODELS |
| `dist/app/` | shell, router, pages, guided build player, styles | lead |
| `dist/content/builds/*.mjs` | guided projects | CONTENT |
| `dist/content/parts/*.mjs` | parts encyclopaedia | CONTENT |
| `dist/real/` | Web Serial: upload to a real Uno, real serial monitor and plotter | REAL |
| `dist/*.mjs` (old app, lab, missions, i18n) | the ESP32 course with its missions. Keep working. | lead |

Work only in your own files. If you need a change in somebody else's file, say so in your report.
Nobody but the lead commits, pushes or touches `dist/releases.mjs`.

## Diagram format (unchanged from v1, more parts)

`{parts:[{id,type,x,y,rot,attrs}],wires:[{id,a,b,color}]}`. 10 units = one hole (2.54 mm), x right, y towards the person.
`rot` is 0/90/180/270 clockwise seen from above. Pin keys: `partId:pinName`, breadboard holes `bb:e12`, rails `bb:tp3`
(top +), `bb:tn3` (top −), `bb:bp3`, `bb:bn3`. Authors place parts with `at:'bb:e12'` (anchor = first pin) through `resolveDiagram`.
A part leg that falls on a breadboard hole is connected to it. Holes a–e of a column are joined, f–j of a column are joined,
each rail is joined along its whole length. Wires need an `id` in new content.

Row order: on a real breadboard with column 1 on the left, row a is near the person and row j is far. New content uses that order
(`attrs.front:'a'` on the 400-hole board, set by `D()`; the 830-hole board always has it). A 400-hole board without the attribute keeps the
mirrored v1 order, because the ESP32 missions and saved projects were drawn with it.

`pinsOf(part)` in `sim/circuit.mjs` replaces direct use of `PARTS[type].pins` where the span matters (resistor, diode).

## Simulator API (SIM owns it, everybody uses it)

```js
const sim=new Simulator(diagram,code,{nvs});   // the board in the diagram decides the profile: uno, nano or esp32
const err=sim.start();                          // null or CodeError{message,line,col}
sim.advance(us); sim.runFor(ms,actions);        // virtual time
sim.setInput(partId,key,value);                 // keys = catalogue `controls`; press keys take true/false;
                                                // keypad key: '5' or null; remote ir: 'OK' ; card: 'blue' or null ; encoder steps: +1/-1
sim.state(partId)                               // the `state` shape documented in the catalogue, for every part type
sim.line                                        // source line being executed (1-based), for the live line highlight
sim.stepLine()                                  // run until the next source line starts (slow-motion mode)
sim.electric()                                  // {volts:{pinKey:V|null}, amps:{wireId:A signed a->b}, parts:{partId:A}}
sim.warnings                                    // [{key,tpl,vars,msg,t}] as before
actions: [{at:ms,set:partId,key,value}]         // plus the old press/release/pot/... forms
```

Board profiles in `sim/boards.mjs`: Uno/Nano = 5 V, 10-bit ADC, 16-bit `int`, PWM on 3 5 6 9 10 11, interrupts on 2 3,
`LED_BUILTIN` 13, `A0`=14 … `A5`=19, 40 mA per pin limit warning above 40 mA, 5 V rail. ESP32 = as in v1.
All old tests stay green without edits.

Language on top of v1: 16-bit AVR types, two-dimensional arrays, `struct`, `enum`, `static` locals, `F("…")`, reference
parameters, `#define` as before, `pulseIn`, `shiftOut`, `shiftIn`, `bitWrite/bitSet/bitClear`, `isnan`, `lowByte/highByte`,
objects of library classes with any variable name:

`Servo` (`<Servo.h>`, `<ESP32Servo.h>`), `LiquidCrystal_I2C`, `Adafruit_SSD1306` (real 128×64 framebuffer, 5×7 font, text, lines,
rects, circles, triangles, bitmaps), `DHT`, `Keypad` (`makeKeymap`), `Stepper`, `Adafruit_NeoPixel`, `TM1637Display`, `LedControl` (MAX7219),
`IRrecv`/`IrReceiver` (IRremote 4 style: `IrReceiver.begin(pin)`, `decode()`, `decodedIRData.command`, `resume()`),
`MFRC522` (PICC_IsNewCardPresent, PICC_ReadCardSerial, uid), `RTC_DS3231` (`now()`, `DateTime`), `Adafruit_MPU6050` + `sensors_event_t`,
`EEPROM`, `Preferences`, `Wire`, `SPI`, `WiFi`, `WebServer`.

## Guided project format (`dist/content/builds/<id>.mjs`)

```js
import {D} from '../kit.mjs';           // resolveDiagram + layout helpers
export default {
 id:'night-light', board:'uno', level:1|2|3, minutes:20,
 title:{en,tr}, tagline:{en,tr},        // tagline: what the finished thing does, one short sentence
 learn:[{en,tr} x3],                    // what the person understands afterwards
 diagram:D([parts…],[wires…]),          // the finished circuit, every wire with an id
 steps:[{id,parts:['r1'],wires:['w1'],title:{en,tr},why:{en,tr},tip:{en,tr}?}],   // every part and wire appears in exactly one step
 code:`…`,                              // the finished sketch; a line `//@ chunkId` starts a chunk (removed for the user)
 chunks:[{id,title:{en,tr},explain:{en,tr},gaps:[{text:'220',nth:1,hint:{en,tr},accept:['220']}],focus:['led1']}],
 play:[{do:{en,tr},check:(sim,mem)=>bool}],   // things to try while it runs, checked live
 script:{ms:4000,actions:[…]},          // drives the automatic test: with it every play check passes
 tune:[{name:'DELAY_MS',min,max,step,unit,label:{en,tr}}],   // constants people can change with a slider
 challenges:[{en,tr,hint:{en,tr}}],
 trouble:[{q:{en,tr},a:{en,tr},focus:['led1','w2']}]          // "it does not work" on the real desk
};
```

The sentence that says where a part goes ("Push the long leg into e12, the short leg into e13") is **generated from the diagram**, never
typed by hand, so text and picture cannot disagree. Authors write only the title, the why and the tip.

## Writing rules (EN and TR, both written, never machine-literal)

- Beginner level. Short sentences. Active voice. Say what happens and why, with real numbers (volts, milliamps, microseconds).
- Explain the mechanism itself; do not teach with analogies. Spell out every abbreviation the first time it appears on a page
  ("PWM (pulse width modulation)", TR: "PWM (darbe genişlik modülasyonu)").
- Turkish: natural spoken Turkish, "sen" form, normal Turkish letters. Technical words the reader sees on the part stay (GND, TRIG).
- No hype, no emoji, no exclamation marks in a row, no "simply/just/easy".
- Everything must be true for the real part, not only for the simulator.

## Sketch rules

- Every sketch compiles with the real toolchain (`arduino-cli compile -b arduino:avr:uno`) with zero errors, and runs in our interpreter.
- Named constants at the top, `const int` for pins, 2-space indent, comments in English explain why.
- Lines at most 72 characters.

## Quality bar

- Desktop, laptop and phone (360 px wide). Keyboard reachable. `prefers-reduced-motion` respected. No flashing, no camera shake.
- The bench renders on demand, not in a constant loop, when nothing moves.
- No claim that something was tested on real hardware unless it was.
