// Wrong circuits for the circuit doctor. All of them are things that really happen on a beginner's desk.
//   [name, expected code, expected level, diagram, more]
//   more.not   codes that must not appear next to it (a fault must not drown in follow-up messages)
//   more.has   words that the English text has to contain
//   more.wires / more.parts   ids that the finding has to point at
import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveDiagram} from '../../dist/sim/circuit.mjs';
import {MISSIONS} from '../../dist/missions.mjs';
import {UNO, BB, BBL, ESP, NANO, mat} from '../../dist/content/kit.mjs';
import {diagnose, sameCircuit} from '../../dist/sim/doctor.mjs';

const wire = (id, a, b, color = 'yellow') => ({id, a, b, color});
const uno = (parts, wires) => resolveDiagram({parts: [UNO, BB, ...parts], wires});
const esp = (parts, wires) => resolveDiagram({parts: [ESP, BB, ...parts], wires});
const R = (id, at, ohms = 220, more = {}) => ({id, type: 'resistor', at, attrs: {ohms}, ...more});
const LED = (id, at, color = 'red', more = {}) => ({id, type: 'led', at, attrs: {color}, ...more});
const part = (id, type, at, more = {}) => ({id, type, at, ...more});

const VCC = wire('v', 'uno:5V', 'bb:tp3', 'red'), GND = wire('g', 'uno:GND.2', 'bb:tn3', 'black');
const EV = wire('v', 'esp:3V3', 'bb:tp3', 'red'), EV5 = wire('v', 'esp:VIN', 'bb:tp3', 'red'), EG = wire('g', 'esp:GND.R', 'bb:tn3', 'black');

// The healthy circuit most cases start from: pin 9 → 220 Ω → LED → − rail.
const BLINK = [[R('r1', 'bb:c5'), LED('led1', 'bb:d8')], [GND, wire('s', 'uno:9', 'bb:a5'), wire('k', 'bb:a9', 'bb:tn9', 'black')]];

const WRONG = [
  // ---------- LEDs ----------
  ['LED without a resistor on a pin', 'led-no-resistor', 'error', uno([LED('led1', 'bb:d8')], [GND, wire('s', 'uno:9', 'bb:a8'), wire('k', 'bb:a9', 'bb:tn9')]), {parts: ['led1'], has: ['220 Ω', 'red LED']}],
  ['LED without a resistor between the rails', 'led-no-resistor', 'error', uno([LED('led1', 'bb:d8', 'green')], [VCC, GND, wire('p', 'bb:tp8', 'bb:a8', 'red'), wire('k', 'bb:a9', 'bb:tn9')])],
  ['two LEDs in series without a resistor', 'led-no-resistor', 'error', uno([LED('led1', 'bb:d8'), LED('led2', 'bb:d9', 'green')], [GND, wire('s', 'uno:9', 'bb:a8'), wire('k', 'bb:a10', 'bb:tn10')])],
  ['LED behind a button without a resistor', 'led-no-resistor', 'error', uno([LED('led1', 'bb:d8'), part('b', 'button', 'bb:f12')], [VCC, GND, wire('p', 'bb:tp12', 'bb:j12'), wire('q', 'bb:j14', 'bb:a8'), wire('k', 'bb:a9', 'bb:tn9')])],
  ['LED with a potentiometer as the only resistor', 'led-no-resistor', 'error', uno([LED('led1', 'bb:d8'), part('p1', 'pot', 'bb:d14')], [VCC, GND, wire('p', 'bb:tp14', 'bb:a14'), wire('q', 'bb:a15', 'bb:a8'), wire('k', 'bb:a9', 'bb:tn9')])],
  ['LED the wrong way round', 'led-backwards', 'error', uno([R('r1', 'bb:c5'), LED('led1', 'bb:d9', 'red', {rot: 180})], BLINK[1]), {parts: ['led1'], not: ['led-open', 'led-no-resistor']}],
  ['RGB LED with the common leg on plus', 'common-wrong', 'error', uno([part('rgb', 'rgb', 'bb:e8'), R('r1', 'bb:b8', 220, {rot: 0})], [VCC, GND, wire('p', 'bb:tp9', 'bb:a9', 'red'), wire('s', 'bb:a11', 'bb:tn11')])],
  ['RGB LED with one bare leg', 'led-no-resistor', 'error', uno([part('rgb', 'rgb', 'bb:e10'), R('r1', 'bb:c7')], [GND, wire('s', 'uno:9', 'bb:a7'), wire('t', 'uno:10', 'bb:a12'), wire('k', 'bb:a11', 'bb:tn11')]), {has: ['(G)']}],
  ['7-segment digit without resistors', 'led-no-resistor', 'error', uno([part('d', 'seg7', 'bb:g10')], [GND, wire('a', 'uno:2', 'bb:j13'), wire('b', 'uno:3', 'bb:j14'), wire('k', 'bb:j12', 'bb:tn12')])],
  ['LED on 9 V with 220 Ω', 'led-too-bright', 'warn', uno([R('r1', 'bb:c5'), LED('led1', 'bb:d8'), mat('bat', 'battery9v', 15)], [wire('p', 'bat:+', 'bb:a5', 'red'), wire('k', 'bat:-', 'bb:a9', 'black')]), {has: ['mA', '470 Ω'], not: ['no-common-ground']}],
  ['LED with 47 kΩ', 'led-dim', 'hint', uno([R('r1', 'bb:c5', 47000), LED('led1', 'bb:d8')], BLINK[1]), {has: ['yellow, violet, orange, gold']}],
  ['LED that never reaches ground', 'led-open', 'warn', uno([R('r1', 'bb:c5'), LED('led1', 'bb:d8'), R('r2', 'bb:b9')], [GND, wire('s', 'uno:9', 'bb:a5')])],

  // ---------- supplies ----------
  ['5V and GND on the same rail', 'short-5v-gnd', 'error', uno(BLINK[0], [...BLINK[1], wire('x', 'uno:5V', 'bb:tn5', 'red')]), {wires: ['x'], not: ['led-backwards', 'pin-on-rail', 'rail-no-ground']}],
  ['a wire from the + rail to the − rail', 'short-5v-gnd', 'error', uno([], [VCC, GND, wire('x', 'bb:tp10', 'bb:tn10', 'green')]), {wires: ['x']}],
  ['3V3 and GND joined', 'short-3v3-gnd', 'error', esp([], [EV, wire('x', 'esp:GND.L', 'bb:tp5', 'black')]), {wires: ['x']}],
  ['5V and 3V3 on one rail', 'short-5v-3v3', 'error', uno([], [VCC, wire('x', 'uno:3V3', 'bb:tp5', 'orange')])],
  ['battery on the 5V rail', 'battery-on-5v', 'error', uno([mat('bat', 'battery9v', 15)], [VCC, wire('x', 'bat:+', 'bb:tp9', 'red'), wire('y', 'bat:-', 'uno:GND.1', 'black')]), {wires: ['x'], has: ['The red wire (+) of the 9 V battery to']}],
  ['battery + and − joined', 'short-battery', 'error', uno([mat('bat', 'battery9v', 15)], [wire('x', 'bat:+', 'bb:bp9', 'red'), wire('y', 'bat:-', 'bb:bp12', 'black')])],
  ['battery on an I/O pin', 'battery-on-pin', 'error', uno([mat('bat', 'battery9v', 15)], [wire('x', 'bat:+', 'bb:a9', 'red'), wire('y', 'bat:-', 'uno:GND.1', 'black'), wire('z', 'bb:c9', 'uno:7')])],
  ['rail without power', 'rail-no-power', 'error', uno([mat('s', 'servo', 20)], [GND, wire('a', 's:V+', 'bb:tp20', 'red'), wire('b', 's:GND', 'bb:tn20', 'black'), wire('c', 's:SIG', 'uno:9')]), {not: ['no-power', 'rail-unused'], has: ['+ rail at the top', '5V']}],
  ['rail without ground', 'rail-no-ground', 'error', uno(BLINK[0], BLINK[1].slice(1)), {not: ['led-open', 'rail-unused'], has: ['− rail at the top']}],
  ['GND on the red rail', 'rail-colours', 'hint', uno([], [wire('g', 'uno:GND.1', 'bb:tp3', 'black')])],

  // ---------- legs, holes, wires ----------
  ['both legs of a resistor in one column', 'part-bridged', 'error', uno([part('r1', 'resistor', 'bb:d5', {rot: 90})], [GND, wire('s', 'uno:9', 'bb:e5')]), {parts: ['r1'], has: ['column 5']}],
  ['LED across one column', 'part-bridged', 'error', uno([LED('led1', 'bb:e5', 'red', {rot: 90})], [GND, wire('s', 'uno:9', 'bb:a5')])],
  ['button turned by 90 degrees', 'part-bridged', 'error', uno([part('b', 'button', 'bb:e10', {rot: 90})], [GND, wire('s', 'uno:2', 'bb:a10'), wire('k', 'bb:a7', 'bb:tn8')]), {has: ['quarter turn'], not: ['pin-on-rail']}],
  ['chip that does not cross the gap', 'part-bridged', 'error', uno([part('c', 'shift595', 'bb:e10')], [VCC, GND, wire('s', 'uno:2', 'bb:a10')]), {has: ['across the middle gap']}],
  ['resistor with a leg between two rail groups', 'leg-in-air', 'error', uno([part('r1', 'resistor', 'bb:c5', {rot: 0}), {id: 'r2', type: 'resistor', x: BB.x + 60, y: 160, rot: 270, attrs: {ohms: 220}}], [wire('s', 'uno:9', 'bb:d7')]), {parts: ['r2']}],
  ['two legs in one hole', 'hole-shared', 'error', uno([R('r1', 'bb:d5'), LED('led1', 'bb:d8')], BLINK[1]), {has: ['d8', 'c8']}],
  ['leg and wire in one hole', 'hole-busy', 'warn', uno([R('r1', 'bb:a5'), LED('led1', 'bb:d8')], BLINK[1]), {has: ['a5', 'b5']}],
  ['two wires on the 5V pin', 'pin-busy', 'warn', uno([mat('s', 'servo', 20), mat('l', 'lcd1602', 5, 'above')], [wire('a', 's:V+', 'uno:5V', 'red'), wire('b', 'l:VCC', 'uno:5V', 'red')]), {has: ['+ rail']}],
  ['wire with both ends in one column', 'wire-same-strip', 'hint', uno([], [wire('x', 'bb:a5', 'bb:d5')]), {wires: ['x']}],
  ['wire that ends one column too far', 'wire-loose', 'warn', uno(BLINK[0], [GND, wire('s', 'uno:9', 'bb:a5'), wire('k', 'bb:a10', 'bb:tn10', 'black')]), {wires: ['k'], has: ['one column too far to the right', 'column 9', 'short leg'], not: ['loose-leg']}],
  ['leg alone in its column', 'loose-leg', 'warn', uno(BLINK[0], [GND, wire('s', 'uno:9', 'bb:a5')]), {parts: ['led1'], has: ['column 9']}],
  ['wire that ends nowhere near a leg', 'wire-loose', 'warn', uno(BLINK[0], [...BLINK[1], wire('x', 'uno:5', 'bb:a20')]), {wires: ['x'], has: ['column 20']}],
  ['wire around a resistor', 'part-shorted', 'error', uno(BLINK[0], [...BLINK[1], wire('x', 'bb:b5', 'bb:b8')]), {parts: ['r1'], wires: ['x'], not: ['led-no-resistor']}],

  // ---------- buttons ----------
  ['both wires on the joined legs of a button', 'button-same-side', 'error', uno([part('b', 'button', 'bb:f14')], [GND, wire('s', 'uno:2', 'bb:j14'), wire('k', 'bb:a14', 'bb:tn14', 'black')]), {parts: ['b'], has: ['f14', 'e14'], not: ['part-shorted', 'pin-on-rail']}],
  ['button with one side open', 'button-open', 'warn', uno([part('b', 'button', 'bb:f14')], [wire('s', 'uno:2', 'bb:j14')])],
  ['button between 5V and GND', 'button-shorts', 'error', uno([part('b', 'button', 'bb:f14')], [VCC, GND, wire('p', 'bb:tp14', 'bb:j14'), wire('k', 'bb:a16', 'bb:tn16'), wire('s', 'uno:2', 'bb:b16')])],

  // ---------- modules ----------
  ['sensor without power', 'no-power', 'error', uno([part('u', 'hcsr04', 'bb:e10')], [GND, wire('k', 'bb:a13', 'bb:tn14'), wire('t', 'uno:7', 'bb:a11'), wire('e', 'uno:8', 'bb:a12')]), {has: ['VCC']}],
  ['sensor without ground', 'no-ground', 'error', uno([part('u', 'hcsr04', 'bb:e10')], [VCC, wire('p', 'bb:a10', 'bb:tp10'), wire('t', 'uno:7', 'bb:a11'), wire('e', 'uno:8', 'bb:a12')]), {has: ['GND']}],
  ['sensor with VCC and GND swapped', 'power-swapped', 'error', uno([part('u', 'hcsr04', 'bb:e10')], [VCC, GND, wire('p', 'bb:a10', 'bb:tn10'), wire('k', 'bb:a13', 'bb:tp14'), wire('t', 'uno:7', 'bb:a11'), wire('e', 'uno:8', 'bb:a12')]), {not: ['no-power', 'no-ground']}],
  ['echo pin forgotten', 'signal-open', 'warn', uno([part('u', 'hcsr04', 'bb:e10')], [VCC, GND, wire('p', 'bb:a10', 'bb:tp10'), wire('k', 'bb:a13', 'bb:tn14'), wire('t', 'uno:7', 'bb:a11')]), {has: ['ECHO']}],
  ['RFID reader on 5 V', 'needs-3v3', 'error', uno([mat('r', 'rfid', 10)], [wire('a', 'r:3V3', 'uno:5V', 'red'), wire('b', 'r:GND', 'uno:GND.1', 'black')])],
  ['LCD on 3.3 V', 'needs-5v', 'warn', uno([mat('l', 'lcd1602', 5)], [wire('a', 'l:VCC', 'uno:3V3', 'red'), wire('b', 'l:GND', 'uno:GND.1', 'black'), wire('c', 'l:SDA', 'uno:A4'), wire('d', 'l:SCL', 'uno:A5')])],
  ['servo on the battery', 'too-much-voltage', 'error', uno([mat('s', 'servo', 20), mat('bat', 'battery9v', 5)], [wire('a', 's:V+', 'bb:a20', 'red'), wire('x', 'bat:+', 'bb:b20', 'red'), wire('y', 'bat:-', 'bb:bn9', 'black'), wire('z', 's:GND', 'bb:bn12', 'black'), wire('w', 'uno:GND.1', 'bb:bn15', 'black'), wire('c', 's:SIG', 'uno:9')])],
  ['servo powered by a pin', 'load-on-pin', 'error', uno([mat('s', 'servo', 20)], [wire('a', 's:V+', 'uno:8', 'red'), wire('b', 's:GND', 'uno:GND.1', 'black'), wire('c', 's:SIG', 'uno:9')]), {parts: ['s'], has: ['40 mA']}],
  ['relay powered by a pin', 'load-on-pin', 'error', uno([part('k1', 'relay', 'bb:e10')], [GND, wire('a', 'bb:a10', 'uno:8'), wire('b', 'bb:a11', 'bb:tn11'), wire('c', 'bb:a12', 'uno:7')]), {parts: ['k1']}],
  ['motor on a pin', 'load-on-pin', 'error', uno([mat('m', 'motor', 20)], [wire('a', 'm:+', 'uno:9', 'red'), wire('b', 'm:-', 'uno:GND.1', 'black')]), {parts: ['m']}],
  ['I²C lines swapped', 'i2c-swapped', 'error', uno([mat('l', 'lcd1602', 5)], [wire('a', 'l:VCC', 'uno:5V', 'red'), wire('b', 'l:GND', 'uno:GND.1', 'black'), wire('c', 'l:SDA', 'uno:A5'), wire('d', 'l:SCL', 'uno:A4')]), {has: ['A4', 'A5'], not: ['i2c-wrong-pin']}],
  ['I²C lines on digital pins of the Uno', 'i2c-wrong-pin', 'error', uno([mat('l', 'lcd1602', 5)], [wire('a', 'l:VCC', 'uno:5V', 'red'), wire('b', 'l:GND', 'uno:GND.1', 'black'), wire('c', 'l:SDA', 'uno:2'), wire('d', 'l:SCL', 'uno:3')])],
  ['OLED on the ESP32 with swapped lines', 'i2c-swapped', 'error', esp([part('o', 'oled', 'bb:e10')], [EV, EG, wire('a', 'bb:a10', 'bb:tn10'), wire('b', 'bb:a11', 'bb:tp11'), wire('c', 'bb:a12', 'esp:D21'), wire('d', 'bb:a13', 'esp:D22')])],
  ['RFID reader with MOSI and MISO swapped', 'spi-wrong-pin', 'error', uno([mat('r', 'rfid', 10)], [wire('a', 'r:3V3', 'uno:3V3', 'red'), wire('b', 'r:GND', 'uno:GND.1', 'black'), wire('c', 'r:SDA', 'uno:10'), wire('d', 'r:SCK', 'uno:13'), wire('e', 'r:MOSI', 'uno:12'), wire('f', 'r:MISO', 'uno:11'), wire('h', 'r:RST', 'uno:9')]), {has: ['MISO and MOSI']}],
  ['joystick on digital pins', 'analog-pin', 'error', uno([mat('j', 'joystick', 10)], [wire('a', 'j:5V', 'uno:5V', 'red'), wire('b', 'j:GND', 'uno:GND.1', 'black'), wire('c', 'j:VRX', 'uno:4')])],

  // ---------- pins ----------
  ['part on pin 1', 'uart-pin', 'warn', uno(BLINK[0], [GND, wire('s', 'uno:1', 'bb:a5'), wire('k', 'bb:a9', 'bb:tn9', 'black')]), {has: ['Pin 1', 'USB']}],
  ['pin joined with GND', 'pin-on-rail', 'warn', uno([], [GND, wire('x', 'uno:7', 'bb:tn9')])],
  ['two pins in one column', 'pins-joined', 'warn', uno(BLINK[0], [...BLINK[1], wire('x', 'uno:10', 'bb:b5')]), {has: ['9', '10']}],
  ['ECHO at 5 V into the ESP32', '5v-signal', 'error', esp([part('u', 'hcsr04', 'bb:e10')], [EV5, EG, wire('p', 'bb:a10', 'bb:tp10', 'red'), wire('k', 'bb:a13', 'bb:tn14'), wire('t', 'esp:D5', 'bb:a11'), wire('e', 'esp:D18', 'bb:a12')]), {has: ['ECHO', '3.3 V', 'divider']}],
  ['button to 5 V on the ESP32', '5v-on-pin', 'error', esp([part('b', 'button', 'bb:f14')], [EV5, wire('p', 'bb:tp14', 'bb:j14'), wire('s', 'esp:D22', 'bb:j16')])],
  ['5 V straight on an ESP32 pin', '5v-on-pin', 'error', esp([], [EV5, wire('s', 'esp:D22', 'bb:tp9')])],
  ['LED on an input-only pin', 'input-only', 'error', esp([R('r1', 'bb:c5'), LED('led1', 'bb:d8')], [EG, wire('s', 'esp:D34', 'bb:a5'), wire('k', 'bb:a9', 'bb:tn9')]), {has: ['D34'], not: ['led-open']}],
  ['TRIG on an input-only pin', 'input-only', 'error', esp([part('u', 'hcsr04', 'bb:e10')], [EV5, EG, wire('p', 'bb:a10', 'bb:tp10', 'red'), wire('k', 'bb:a13', 'bb:tn14'), wire('t', 'esp:D35', 'bb:a11'), wire('e', 'esp:D18', 'bb:a12')])],
  ['button on D34 without a pull-up', 'no-pullup', 'warn', esp([part('b', 'button', 'bb:f14')], [EG, wire('k', 'bb:a16', 'bb:tn16'), wire('s', 'esp:D34', 'bb:j14')])],
  ['photoresistor without a partner', 'no-divider', 'error', uno([part('l', 'photores', 'bb:e10')], [VCC, wire('p', 'bb:tp10', 'bb:a10'), wire('s', 'uno:A0', 'bb:a11')]), {has: ['10 kΩ', 'GND']}],
  ['potentiometer with an open leg', 'pot-open', 'warn', uno([part('p1', 'pot', 'bb:e10')], [VCC, wire('p', 'bb:tp12', 'bb:a12'), wire('s', 'uno:A0', 'bb:a11')])],

  // ---------- motors, transistors, chips ----------
  ['driver on a battery without a common ground', 'no-common-ground', 'error', uno([part('c', 'l293d', 'bb:f10'), mat('bat', 'battery9v', 5), mat('m', 'motor', 25)], [
    VCC, wire('a', 'bb:a11', 'uno:5'), wire('b', 'bb:a10', 'uno:9'), wire('x', 'bat:+', 'bb:a17', 'red'), wire('y', 'bat:-', 'bb:a13', 'black'), wire('l', 'bb:j10', 'bb:tp10', 'red'), wire('m1', 'm:+', 'bb:a12', 'red'), wire('m2', 'm:-', 'bb:a15', 'black')]), {parts: ['bat', 'uno']}],
  ['base of a transistor without a resistor', 'npn-no-base-resistor', 'error', uno([part('q', 'npn', 'bb:e10'), mat('m', 'motor', 20)], [VCC, GND, wire('a', 'bb:a10', 'bb:tn10'), wire('b', 'uno:9', 'bb:a11'), wire('c', 'm:-', 'bb:a12', 'black'), wire('d', 'm:+', 'bb:tp12', 'red')])],
  ['transistor turned round', 'npn-backwards', 'error', uno([part('q', 'npn', 'bb:e10'), R('r', 'bb:b11', 1000), mat('m', 'motor', 20)], [VCC, GND, wire('a', 'bb:a12', 'bb:tn12'), wire('b', 'uno:9', 'bb:a14'), wire('c', 'm:-', 'bb:a10', 'black'), wire('d', 'm:+', 'bb:tp12', 'red')])],
  ['motor without a diode', 'motor-no-diode', 'warn', uno([part('q', 'npn', 'bb:e10'), R('r', 'bb:b11', 1000), mat('m', 'motor', 20)], [VCC, GND, wire('a', 'bb:a10', 'bb:tn10'), wire('b', 'uno:9', 'bb:a14'), wire('c', 'm:-', 'bb:a12', 'black'), wire('d', 'm:+', 'bb:tp12', 'red')])],
  ['diode across the motor the wrong way round', 'diode-backwards', 'error', uno([part('q', 'npn', 'bb:e10'), R('r', 'bb:b11', 1000), part('d1', 'diode', 'bb:d18'), mat('m', 'motor', 20)], [
    VCC, GND, wire('a', 'bb:a10', 'bb:tn10'), wire('b', 'uno:9', 'bb:a14'), wire('c', 'm:-', 'bb:a21', 'black'), wire('d', 'm:+', 'bb:a18', 'red'), wire('e', 'bb:b18', 'bb:tp18', 'red'), wire('f', 'bb:b21', 'bb:a12')]), {parts: ['d1']}],
  ['diode straight across the supply', 'diode-short', 'error', uno([part('d1', 'diode', 'bb:d18')], [VCC, GND, wire('a', 'bb:a18', 'bb:tp18'), wire('b', 'bb:a21', 'bb:tn21')])],
  ['capacitor the wrong way round', 'capacitor-backwards', 'error', uno([part('c1', 'capacitor', 'bb:d18')], [VCC, GND, wire('a', 'bb:a18', 'bb:tn18'), wire('b', 'bb:a19', 'bb:tp20')])],
  ['active buzzer the wrong way round', 'buzzer-backwards', 'warn', uno([part('z', 'buzzer', 'bb:d18', {attrs: {kind: 'active'}})], [GND, wire('a', 'bb:a18', 'uno:8'), wire('b', 'bb:a20', 'bb:tn20')])],
  ['595 with OE open', 'chip-pin', 'warn', uno([part('c', 'shift595', 'bb:f10')], [
    VCC, GND, wire('p', 'bb:j10', 'bb:tp10'), wire('k', 'bb:a17', 'bb:tn17'), wire('m', 'bb:j16', 'bb:tp16'), wire('a', 'uno:11', 'bb:j12'), wire('b', 'uno:12', 'bb:j14'), wire('c1', 'uno:8', 'bb:j15')]), {has: ['OE']}],
  ['L293D without a motor supply', 'chip-pin', 'error', uno([part('c', 'l293d', 'bb:f10'), mat('m', 'motor', 25)], [
    VCC, GND, wire('l', 'bb:j10', 'bb:tp10'), wire('k', 'bb:a13', 'bb:tn14'), wire('b', 'bb:a10', 'uno:9'), wire('a', 'bb:a11', 'uno:5'), wire('m1', 'm:+', 'bb:a12', 'red'), wire('m2', 'm:-', 'bb:a15', 'black')]), {has: ['VCC2']}],
  ['Nano: LED on TX1', 'uart-pin', 'warn', resolveDiagram({parts: [BBL, NANO, R('r1', 'bb:j15', 220), LED('led1', 'bb:h18')], wires: [wire('k', 'bb:f19', 'bb:tn19'), wire('g', 'bb:j12', 'bb:tn12', 'black')]}), {has: ['TX1']}]
];

const LEVELS = ['error', 'warn', 'hint'];

test('there are enough wrong circuits', () => assert.ok(WRONG.length >= 25, String(WRONG.length)));

for (const [name, code, level, diagram, {not = [], has = [], parts = [], wires = []} = {}] of WRONG) test(name, () => {
  const found = diagnose(diagram), hit = found.find(f => f.code === code && f.level === level), all = found.map(f => f.level + ' ' + f.code).join(', ');
  assert.ok(hit, code + ' expected, found: ' + (all || 'nothing'));
  for (const word of has) assert.ok(hit.text.en.includes(word), '“' + word + '” missing in: ' + hit.text.en);
  for (const id of parts) assert.ok(hit.parts.includes(id), 'part ' + id + ' not named');
  for (const id of wires) assert.ok(hit.wires.includes(id), 'wire ' + id + ' not named');
  for (const other of not) assert.ok(!found.some(f => f.code === other), 'unwanted follow-up: ' + other);
  const ranks = found.map(f => LEVELS.indexOf(f.level));
  assert.deepEqual(ranks, [...ranks].sort(), 'worst first: ' + all);
  for (const f of found) for (const lang of ['en', 'tr']) {
    const text = f.text[lang], sentences = text.split(/[.!?] (?=[A-ZÇĞİÖŞÜ0-9])/).length;
    assert.match(text, /^[A-ZÇĞİÖŞÜ0-9].*[.]$/, text);
    assert.ok(sentences <= 4 && text.length <= 300, 'too long (' + text.length + '): ' + text);
    assert.doesNotMatch(text, /undefined|null|NaN|\[object|  |!|\b(simply|just|easily)\b/, text);
    assert.doesNotMatch(text, /\p{Extended_Pictographic}/u, text);
  }
  for (const f of found) assert.doesNotMatch(f.text.tr, /'|\b(the|and|pin of|of the|is not)\b/, f.text.tr);
});

// ------------------------------------------------------------------------------------------------
// Healthy circuits: silence
// ------------------------------------------------------------------------------------------------
const HEALTHY = {
  'LED with 220 Ω': uno(...BLINK),
  'LED with the resistor on the ground side': uno([LED('led1', 'bb:d5'), R('r1', 'bb:c6')], [GND, wire('s', 'uno:9', 'bb:a5'), wire('k', 'bb:a9', 'bb:tn9')]),
  'button to GND with the pull-up of the chip': uno([part('b', 'button', 'bb:f14')], [GND, wire('s', 'uno:2', 'bb:j14'), wire('k', 'bb:a16', 'bb:tn16')]),
  'button with a pull-down resistor': uno([part('b', 'button', 'bb:f14'), R('r', 'bb:d16', 10000)], [VCC, GND, wire('p', 'bb:tp14', 'bb:j14'), wire('s', 'uno:2', 'bb:a16'), wire('k', 'bb:a19', 'bb:tn20')]),
  'photoresistor in a divider': uno([part('l', 'photores', 'bb:e10'), R('r', 'bb:d11', 10000)], [VCC, GND, wire('p', 'bb:tp10', 'bb:a10'), wire('s', 'uno:A0', 'bb:a11'), wire('k', 'bb:a14', 'bb:tn14')]),
  'potentiometer': uno([part('p1', 'pot', 'bb:e10')], [VCC, GND, wire('p', 'bb:tp12', 'bb:a12'), wire('s', 'uno:A0', 'bb:a11'), wire('k', 'bb:a10', 'bb:tn10')]),
  'servo from 5V': uno([mat('s', 'servo', 20)], [VCC, GND, wire('a', 's:V+', 'bb:tp20', 'red'), wire('b', 's:GND', 'bb:tn20', 'black'), wire('c', 's:SIG', 'uno:9')]),
  'LCD on A4 and A5': uno([mat('l', 'lcd1602', 5)], [wire('a', 'l:VCC', 'uno:5V', 'red'), wire('b', 'l:GND', 'uno:GND.1', 'black'), wire('c', 'l:SDA', 'uno:A4'), wire('d', 'l:SCL', 'uno:A5')]),
  'LCD on the SDA and SCL sockets': uno([mat('l', 'lcd1602', 5)], [wire('a', 'l:VCC', 'uno:5V', 'red'), wire('b', 'l:GND', 'uno:GND.1', 'black'), wire('c', 'l:SDA', 'uno:SDA'), wire('d', 'l:SCL', 'uno:SCL')]),
  'RFID reader on 3.3 V': uno([mat('r', 'rfid', 10)], [wire('a', 'r:3V3', 'uno:3V3', 'red'), wire('b', 'r:GND', 'uno:GND.1', 'black'), wire('c', 'r:SDA', 'uno:10'), wire('d', 'r:SCK', 'uno:13'), wire('e', 'r:MOSI', 'uno:11'), wire('f', 'r:MISO', 'uno:12'), wire('h', 'r:RST', 'uno:9')]),
  'ultrasonic sensor on the ESP32 behind a divider': esp([part('u', 'hcsr04', 'bb:e10'), R('r1', 'bb:b12', 1000), R('r2', 'bb:c15', 2000)], [
    EV5, EG, wire('p', 'bb:a10', 'bb:tp10', 'red'), wire('k', 'bb:a13', 'bb:tn14'), wire('t', 'esp:D5', 'bb:a11'), wire('e', 'esp:D18', 'bb:a15'), wire('x', 'bb:a18', 'bb:tn18')]),
  'motor behind a transistor with a diode': uno([part('q', 'npn', 'bb:e10'), R('r', 'bb:b11', 1000), part('d1', 'diode', 'bb:d18', {rot: 180}), mat('m', 'motor', 22)], [
    VCC, GND, wire('a', 'bb:a10', 'bb:tn10'), wire('b', 'uno:9', 'bb:a14'), wire('c', 'm:-', 'bb:a18', 'black'), wire('d', 'm:+', 'bb:a15', 'red'), wire('e', 'bb:b15', 'bb:tp15', 'red'), wire('f', 'bb:b18', 'bb:a12')]),
  'motor driver on a battery': uno([part('c', 'l293d', 'bb:f10'), mat('bat', 'battery9v', 5), mat('m', 'motor', 25)], [
    VCC, GND, wire('a', 'bb:a11', 'uno:5'), wire('b', 'bb:a10', 'uno:9'), wire('x', 'bat:+', 'bb:a17', 'red'), wire('y', 'bat:-', 'bb:tn20', 'black'), wire('z', 'bb:a13', 'bb:tn14', 'black'), wire('l', 'bb:j10', 'bb:tp10', 'red'),
    wire('h', 'bb:a16', 'uno:6'), wire('m1', 'm:+', 'bb:a12', 'red'), wire('m2', 'm:-', 'bb:a15', 'black')])
};
for (const [name, diagram] of Object.entries(HEALTHY)) test('healthy: ' + name, () => assert.deepEqual(diagnose(diagram).map(f => f.code + ': ' + f.text.en), []));

test('all circuits of the ESP32 missions are healthy', () => {
  let count = 0;
  for (const [id, mission] of Object.entries(MISSIONS)) {
    const diagram = mission.solution?.diagram;
    if (!diagram) continue;
    count++;
    assert.deepEqual(diagnose(diagram, {target: diagram}).map(f => f.code + ': ' + f.text.en), [], id);
    assert.ok(sameCircuit(diagram, diagram), id);
  }
  assert.ok(count > 40, count + ' missions');
});

test('nothing on the bench, no board, no breadboard', () => {
  assert.deepEqual(diagnose({parts: [], wires: []}), []);
  assert.deepEqual(diagnose(resolveDiagram({parts: [BB], wires: []})), []);
  assert.deepEqual(diagnose(uno([], [])), []);
  // a wire whose part has just been deleted
  assert.deepEqual(diagnose({parts: uno([], []).parts, wires: [wire('x', 'uno:9', 'gone:A')]}), []);
});
