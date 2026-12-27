// 15 sketches in the style of the books that come with Arduino kits. All of them compile with the real compiler
// (arduino:avr:uno with the real libraries); expected.json is what a simulated ATmega328P with the same buttons,
// knobs and cards printed. Here the parts are scripted by lang-host.mjs, the parts of the simulator are not needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { run } from './lang-host.mjs';

const folder = new URL('./lang-fixtures/kit/', import.meta.url);
const between = (ms, ...spans) => spans.some(([from, to]) => ms >= from && ms < to);
const pressed = (button, ...spans) => ({ digital: (pin, ms) => (pin === button ? (between(ms, ...spans) ? 0 : 1) : 0) });
const calls = (host, object, method) => host.calls.filter(c => c[0] === object && c[1] === method).map(c => c.slice(2));

// Runs a sketch for 3 seconds. `same`: how many lines have to be equal to the recording (default: all of it).
function kit(name, options, check, same) {
  test(name, () => {
    const host = run(fs.readFileSync(new URL(`${name}/${name}.ino`, folder), 'utf8'), 3000, options);
    const real = JSON.parse(fs.readFileSync(new URL(`${name}/expected.json`, folder), 'utf8')).filter(line => line !== '');
    const ours = host.out.split('\r\n').filter(line => line !== '');
    const count = same ?? real.length;
    assert.ok(count > 0);
    assert.deepEqual(ours.slice(0, count), real.slice(0, count));
    if (same === undefined) assert.equal(ours.length, real.length);
    check?.(host);
  });
}

kit('traffic_light', pressed(2, [700, 850]), host => {
  const last = pin => host.edges.filter(e => e[1] === pin).at(-1);
  assert.deepEqual([last(13)[2], last(12)[2], last(11)[2]], [0, 0, 1], 'only red is on at the end');
});
kit('knight_rider', { analog: () => 512 }, host => {
  const lit = host.edges.filter(e => e[2] === 1).map(e => e[1]);
  assert.deepEqual(lit.slice(0, 16), [2, 3, 4, 5, 6, 7, 8, 9, 8, 7, 6, 5, 4, 3, 2, 3]);
});
kit('parking_sensor', { pulse: (pin, ms) => (ms < 1000 ? 5930 : ms < 2000 ? 1280 : 465) }, host => {
  assert.deepEqual(calls(host, 'pin', 'tone')[0], [8, 1000, 60]);
  assert.deepEqual(calls(host, 'pin', 'tone').at(-1), [8, 1000, undefined]);
}, 1);
kit('servo_knob', {
  analog: (pin, ms) => (ms < 1500 ? 512 : 1023),
  objects: { Servo: () => { let angle = 0; return { write: ([v]) => { angle = v; }, read: () => angle }; } }
}, host => {
  assert.deepEqual(calls(host, 'gate', 'write').slice(0, 3), [[0], [1], [2]]);
  assert.deepEqual(calls(host, 'flags[1]', 'write')[0], [90]);
  assert.deepEqual(calls(host, 'flags[0]', 'attach')[0], [9, 544, 2400]);
}, 3);
kit('lcd_thermometer', { objects: { DHT: () => ({ readTemperature: NaN, readHumidity: NaN }) } });
kit('keypad_safe', {
  objects: {
    Keypad: host => {
      const keys = [...'11#2580#'].map((key, i) => [300 + i * 250, key.charCodeAt(0)]);
      return { getKey: () => (keys.length && keys[0][0] <= host.ms ? keys.shift()[1] : 0) };
    }
  }
}, host => {
  const [keys, rows, columns] = host.calls.find(c => c[1] === 'new Keypad').slice(2);
  assert.equal(String.fromCharCode(...keys[3]), '*0#D');
  assert.deepEqual([rows, columns], [[9, 8, 7, 6], [5, 4, 3, 2]]);
  assert.deepEqual(calls(host, 'bolt', 'write'), [[0], [90]]);
});
kit('card_lock', {
  objects: {
    MFRC522: host => {
      const cards = [[500, [0xDE, 0xAD, 0xBE, 0xEF]], [1500, [1, 2, 0xA3, 4]]];
      const uid = { size: 4, uidByte: new Array(10).fill(0), sak: 8 };
      return {
        uid,
        PICC_IsNewCardPresent: () => cards.length > 0 && cards[0][0] <= host.ms,
        PICC_ReadCardSerial: () => { cards.shift()[1].forEach((v, i) => { uid.uidByte[i] = v; }); return true; }
      };
    }
  }
}, host => assert.deepEqual(host.edges.filter(e => e[2] === 1).map(e => e[1]), [3, 4]));
kit('shift_register', {}, host => {
  // the 24 edges of the first byte: data is set before the clock rises
  const first = host.edges.filter(e => e[1] === 9).slice(0, 16);
  assert.equal(first.filter(e => e[2] === 1).length, 8);
}, 40);
kit('seven_segment', {}, host => assert.equal(host.levels[8], 0), 28);
kit('simon', { digital: () => 1 }, host => assert.deepEqual(calls(host, 'pin', 'tone')[0], [8, 392, undefined]));
kit('melody', {}, host => assert.deepEqual(calls(host, 'pin', 'tone').slice(0, 2), [[8, 262, 250], [8, 196, 125]]));
kit('snake', { analog: (pin, ms) => (pin === 15 && ms >= 900 ? 1023 : 512) }, host => {
  assert.deepEqual(host.calls.find(c => c[1] === 'new LedControl'), ['matrix', 'new LedControl', 12, 11, 10, 1]);
  assert.deepEqual(calls(host, 'matrix', 'setLed')[0], [0, 4, 4, 1]);
});
kit('reaction_timer', { edges: [[525, 2], [1200, 2]] });
kit('serial_commands', { typed: [[1000, 'blink 2\r\n'], [2000, 'speed=120\nhello\n']] }, host => {
  assert.deepEqual(host.out.split('\r\n').slice(4, 7), ['ok blink 2', 'speed -> 120', 'Unknown: "hello" (5 letters)']);
  assert.equal(host.edges.filter(e => e[1] === 13 && e[2] === 1).length, 1 + 3 - 1 + 2, 'on, three blinks (the LED is on already), two blinks');
}, 4);
kit('night_light', { analog: (pin, ms) => (ms < 250 ? 819 : 205) }, host => {
  assert.equal(calls(host, 'pin', 'analogWrite').at(-1)[1], 204);
});
