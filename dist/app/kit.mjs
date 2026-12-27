// The parts a person has at home, and which projects they are enough for.
import { load, save, KEYS } from './ui.mjs';
import { CATALOG, CLASSIC } from '../sim/catalog.mjs';

export const TYPES = [...Object.keys(CLASSIC), ...Object.keys(CATALOG)];
const SAME = { 'breadboard-full': 'breadboard', nano: 'uno' };           // either one will do
export const kitOf = () => load(KEYS.kit, {});
export const saveKit = kit => save(KEYS.kit, kit);
export const has = (kit, type) => !!(kit[type] || Object.entries(SAME).some(([a, b]) => (a === type && kit[b]) || (b === type && kit[a])));
export const missing = (build, kit) => build.parts.filter(t => !has(kit, t));
export const STARTER = ['uno', 'breadboard', 'led', 'rgb', 'resistor', 'button', 'pot', 'buzzer', 'photores', 'thermistor', 'dht11', 'hcsr04', 'servo', 'stepper', 'lcd1602', 'seg7', 'shift595', 'matrix8', 'joystick', 'keypad', 'irrecv', 'pir', 'relay', 'motor', 'l293d', 'tilt', 'diode', 'npn', 'capacitor', 'battery9v', 'rfid', 'rtc', 'sound', 'water'];
