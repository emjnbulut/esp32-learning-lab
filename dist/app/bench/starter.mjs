// Writes a first sketch for a circuit: finds which board pin reaches which part and adds the matching lines.
import { buildNets, pinsOf } from '../../sim/circuit.mjs';
import { partInfo } from '../live.mjs';
import { T } from '../ui.mjs';

const BOARD = new Set(['uno', 'nano', 'esp32']);
// board pin -> name used in the sketch
const pinCode = (type, name) => { const n = name.replace(/\.\w+$/, ''); if (/^\d+$/.test(n) || /^A\d$/.test(n)) return n; const m = /^(?:D|IO|GPIO|G)(\d+)$/.exec(n); return m ? m[1] : null; };

export function starter(diagram) {
  const board = diagram.parts.find(p => BOARD.has(p.type)); if (!board) return null;
  const joined = buildNets(diagram), root = k => joined.find(k), io = new Map(), ground = new Set(), power = new Set();
  for (const [name] of pinsOf(board)) { const key = board.id + ':' + name, c = pinCode(board.type, name), r = root(key); if (/^GND/.test(name)) ground.add(r); else if (/^(5V|3V3|3\.3V|VIN)/.test(name)) power.add(r); else if (c !== null && !io.has(r)) io.set(r, c); }
  const passes = diagram.parts.filter(p => p.type === 'resistor').map(p => pinsOf(p).map(q => root(p.id + ':' + q[0])));
  // the board pin behind a leg, directly or through one resistor
  const pinOf = (p, leg) => { const r = root(p.id + ':' + leg); if (io.has(r)) return io.get(r); for (const [a, b] of passes) { const other = a === r ? b : b === r ? a : null; if (other !== null && io.has(other) && !ground.has(r) && !power.has(r)) return io.get(other); } return null; };
  const isGround = (p, leg) => ground.has(root(p.id + ':' + leg)), used = {}, inc = new Set(), top = [], setup = [], loop = [], notes = []; let serial = false, wait = 0;
  const name = base => { used[base] = (used[base] || 0) + 1; return used[base] > 1 ? base + used[base] : base; }, pin = (base, code) => { const n = name(base); top.push(`const int ${n} = ${code};`); return n; };
  const print = (label, value) => { serial = true; loop.push(`  Serial.print("${label}: ");`, `  Serial.println(${value});`); wait = Math.max(wait, 200); };
  const analog = (p, leg, base, label) => { const c = pinOf(p, leg); if (c) { const n = pin(base, c); print(label, `analogRead(${n})`); } };
  const digital = (p, leg, base, label) => { const c = pinOf(p, leg); if (c) { const n = pin(base, c); setup.push(`  pinMode(${n}, INPUT);`); print(label, `digitalRead(${n})`); } };
  for (const p of diagram.parts) switch (p.type) {
    case 'led': { const a = pinOf(p, 'A'), c = a === null ? pinOf(p, 'C') : null; if (a ?? c) { const n = pin('LED_PIN', a ?? c), on = a !== null; setup.push(`  pinMode(${n}, OUTPUT);`); loop.push(`  digitalWrite(${n}, ${on ? 'HIGH' : 'LOW'});`, '  delay(500);', `  digitalWrite(${n}, ${on ? 'LOW' : 'HIGH'});`, '  delay(500);'); } break; }
    case 'rgb': { const pins = ['R', 'G', 'B'].map(l => pinOf(p, l)); if (pins.every(Boolean)) { const n = pins.map((c, i) => pin(['RED_PIN', 'GREEN_PIN', 'BLUE_PIN'][i], c)); n.forEach(x => setup.push(`  pinMode(${x}, OUTPUT);`)); loop.push(`  analogWrite(${n[0]}, 255);`, `  analogWrite(${n[1]}, 60);`, `  analogWrite(${n[2]}, 0);`); } break; }
    case 'button': { const legs = pinsOf(p).map(q => q[0]), leg = legs.find(l => pinOf(p, l) !== null); if (leg) { const n = pin('BUTTON_PIN', pinOf(p, leg)), low = legs.some(l => isGround(p, l)) && !passes.some(q => q.includes(root(p.id + ':' + leg))); setup.push(`  pinMode(${n}, ${low ? 'INPUT_PULLUP' : 'INPUT'});`); loop.push(`  if (digitalRead(${n}) == ${low ? 'LOW' : 'HIGH'}) {`, `    Serial.println("${T('pressed', 'basili')}");`, '  }'); serial = true; wait = Math.max(wait, 100); } break; }
    case 'pot': { const leg = pinsOf(p).map(q => q[0]).find(l => pinOf(p, l) !== null); if (leg) analog(p, leg, 'KNOB_PIN', 'knob'); break; }
    case 'photores': case 'thermistor': { const leg = pinsOf(p).map(q => q[0]).find(l => io.has(root(p.id + ':' + l))); if (leg) analog(p, leg, p.type === 'photores' ? 'LIGHT_PIN' : 'TEMP_PIN', p.type === 'photores' ? 'light' : 'temperature'); break; }
    case 'tmp36': analog(p, 'OUT', 'TEMP_PIN', 'temperature'); break;
    case 'ldr': analog(p, 'SIG', 'LIGHT_PIN', 'light'); break;
    case 'sound': case 'soil': case 'flame': case 'gas': analog(p, 'AO', 'SENSOR_PIN', p.type); digital(p, 'DO', 'ALARM_PIN', p.type); break;
    case 'water': analog(p, 'S', 'WATER_PIN', 'water'); break;
    case 'pir': digital(p, 'OUT', 'MOTION_PIN', 'motion'); break;
    case 'irobst': digital(p, 'OUT', 'OBSTACLE_PIN', 'obstacle'); break;
    case 'touch': digital(p, 'SIG', 'TOUCH_PIN', 'touch'); break;
    case 'joystick': analog(p, 'VRx', 'X_PIN', 'x'); analog(p, 'VRy', 'Y_PIN', 'y'); break;
    case 'buzzer': { const c = pinOf(p, '+'); if (c) { const n = pin('BUZZER_PIN', c); loop.push(`  tone(${n}, 880, 150);`, '  delay(1000);'); } break; }
    case 'relay': { const leg = pinsOf(p).map(q => q[0]).find(l => pinOf(p, l) !== null); if (leg) { const n = pin('RELAY_PIN', pinOf(p, leg)); setup.push(`  pinMode(${n}, OUTPUT);`); loop.push(`  digitalWrite(${n}, HIGH);`, '  delay(1000);', `  digitalWrite(${n}, LOW);`, '  delay(1000);'); } break; }
    case 'hcsr04': { const t = pinOf(p, 'TRIG'), e = pinOf(p, 'ECHO'); if (t && e) { const a = pin('TRIG_PIN', t), b = pin('ECHO_PIN', e), v = name('duration'); setup.push(`  pinMode(${a}, OUTPUT);`, `  pinMode(${b}, INPUT);`); loop.push(`  digitalWrite(${a}, HIGH);`, '  delayMicroseconds(10);', `  digitalWrite(${a}, LOW);`, `  long ${v} = pulseIn(${b}, HIGH);`); print('cm', `${v} * 0.0343 / 2`); } break; }
    case 'servo': { const c = pinOf(p, 'SIG'); if (c) { inc.add('Servo.h'); const n = pin('SERVO_PIN', c), v = name('servo'); top.push(`Servo ${v};`); setup.push(`  ${v}.attach(${n});`); loop.push(`  ${v}.write(0);`, '  delay(1000);', `  ${v}.write(180);`, '  delay(1000);'); } break; }
    case 'dht11': { const c = pinOf(p, 'DATA'); if (c) { inc.add('DHT.h'); const n = pin('DHT_PIN', c), v = name('dht'); top.push(`DHT ${v}(${n}, DHT11);`); setup.push(`  ${v}.begin();`); print('C', `${v}.readTemperature()`); wait = Math.max(wait, 2000); } break; }
    case 'lcd1602': inc.add('Wire.h'); inc.add('LiquidCrystal_I2C.h'); top.push('LiquidCrystal_I2C lcd(0x27, 16, 2);'); setup.push('  lcd.init();', '  lcd.backlight();', '  lcd.print("Pin by Pin Lab");'); break;
    default: { const info = partInfo(p.type); if (!BOARD.has(p.type) && !p.type.startsWith('breadboard') && !['passive', 'power'].includes(info.group)) notes.push(p.type); }
  }
  if (!top.length) return null; if (serial) setup.unshift(`  Serial.begin(${board.type === 'esp32' ? 115200 : 9600});`); if (wait) loop.push(`  delay(${wait});`);
  return { code: [...[...inc].map(i => `#include <${i}>`), ...(inc.size ? [''] : []), ...top, '', 'void setup() {', ...setup, '}', '', 'void loop() {', ...loop, '}', ''].join('\n'), rest: [...new Set(notes)] };
}
