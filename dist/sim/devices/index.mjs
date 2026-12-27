// Which model belongs to which part type
import {
  Board, Led, Rgb, Seg7, Resistor, Diode, Capacitor, Npn, Battery9V, Button, SlideSwitch, Tilt, Pot, Photoresistor, Thermistor, Buzzer, Motor
} from './basic.mjs';
import {
  LdrModule, Dht11, Pir, Relay, Tmp36, Water, Soil, Flame, Gas, Sound, Touch, IrObstacle, Hcsr04, Joystick, KeypadPart, Encoder
} from './modules.mjs';
import { Shift595, L293d } from './chips.mjs';
import { Servo, Stepper } from './motion.mjs';
import { Mpu6050, Ds3231 } from './bus.mjs';
import { Lcd1602, Oled, Tm1637, Matrix8, NeoPixels } from './displays.mjs';
import { IrReceiver, Rc522 } from './wireless.mjs';

export const DEVICES = {
  uno: Board, nano: Board, esp32: Board,
  led: Led, rgb: Rgb, seg7: Seg7, resistor: Resistor, diode: Diode, capacitor: Capacitor, npn: Npn, battery9v: Battery9V,
  button: Button, slideswitch: SlideSwitch, tilt: Tilt, pot: Pot, photores: Photoresistor, thermistor: Thermistor,
  buzzer: Buzzer, motor: Motor,
  ldr: LdrModule, dht11: Dht11, pir: Pir, relay: Relay, tmp36: Tmp36, water: Water, soil: Soil, flame: Flame, gas: Gas,
  sound: Sound, touch: Touch, irobst: IrObstacle, hcsr04: Hcsr04, joystick: Joystick, keypad: KeypadPart, encoder: Encoder,
  shift595: Shift595, l293d: L293d, servo: Servo, stepper: Stepper,
  mpu6050: Mpu6050, rtc: Ds3231, lcd1602: Lcd1602, oled: Oled, tm1637: Tm1637, matrix8: Matrix8, neopixel: NeoPixels,
  irrecv: IrReceiver, rfid: Rc522
};
// null for breadboards and for types nobody knows
export const createDevice = (sim, part) => (DEVICES[part.type] ? new DEVICES[part.type](sim, part) : null);
export const inputsOf = part => DEVICES[part.type]?.inputs(part.attrs || {}) || null;
