// Board profiles: everything the simulator, the checks and the language need to know about a board.
//
//   vcc          logic HIGH in volts            adcMax     largest analogRead() value
//   gpioPin      number in the sketch -> pin name in the diagram (13 -> '13', 14 -> 'A0')
//   pwm          pins where analogWrite() really dims          pwmHz   its frequency per pin
//   inputOnly    pins without an output driver  analog     pins that analogRead() accepts
//   interrupts   pins that attachInterrupt() accepts           uart    pins shared with USB serial
//   ledBuiltin   pin of the LED on the board    maxPinMa   absolute limit of one pin
//   rails        supply pins that give power    gnd        ground pins
//   intBits      size of `int`                  constants  pin names a sketch can use without declaring them
//   rOut, rPull  resistance of an output driver and of the built-in pull-up, in ohms

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

const ESP_LEFT = ['EN', 'VP', 'VN', 'D34', 'D35', 'D32', 'D33', 'D25', 'D26', 'D27', 'D14', 'D12', 'D13', 'GND.L', 'VIN'];
const ESP_RIGHT = ['D23', 'D22', 'TX0', 'RX0', 'D21', 'D19', 'D18', 'D5', 'TX2', 'RX2', 'D4', 'D2', 'D15', 'GND.R', '3V3'];
export const ESP_SIDES = { left: ESP_LEFT, right: ESP_RIGHT };
export const ESP_GPIO = { VP: 36, VN: 39, TX0: 1, RX0: 3, TX2: 17, RX2: 16 };
for (const name of [...ESP_LEFT, ...ESP_RIGHT]) {
  const match = name.match(/^D(\d+)$/);
  if (match) ESP_GPIO[name] = Number(match[1]);
}
export const GPIO_PIN = Object.fromEntries(Object.entries(ESP_GPIO).map(([pin, gpio]) => [gpio, pin]));
export const INPUT_ONLY = new Set([34, 35, 36, 39]);

const digital = Object.fromEntries(range(0, 13).map(n => [n, String(n)]));
const analogNames = (from, count) => Object.fromEntries(range(0, count - 1).map(i => [from + i, 'A' + i]));

// The ATmega328P boards share everything except the number of pins that reach the edge of the board.
const AVR = {
  vcc: 5,
  adcMax: 1023,
  pwm: new Set([3, 5, 6, 9, 10, 11]),
  pwmHz: { 3: 490, 5: 980, 6: 980, 9: 490, 10: 490, 11: 490 },
  interrupts: new Set([2, 3]),
  ledBuiltin: 13,
  maxPinMa: 40,
  maxTotalMa: 200,
  intBits: 16,
  uart: new Set([0, 1]),
  rOut: 25,
  rPull: 35000,
  avr: true,
  i2c: { sda: 18, scl: 19 },
  spi: { sck: 13, miso: 12, mosi: 11, ss: 10 }
};
const AVR_CONSTANTS = {
  LED_BUILTIN: 13, A0: 14, A1: 15, A2: 16, A3: 17, A4: 18, A5: 19,
  SDA: 18, SCL: 19, SS: 10, MOSI: 11, MISO: 12, SCK: 13
};

export const BOARDS = {
  uno: {
    ...AVR,
    type: 'uno',
    label: 'Arduino Uno R3',
    gpioPin: { ...digital, ...analogNames(14, 6) },
    inputOnly: new Set(),
    analog: new Set(range(14, 19)),
    rails: [{ pin: '5V', v: 5 }, { pin: '3V3', v: 3.3 }],
    gnd: ['GND.1', 'GND.2', 'GND.3'],
    vin: 'VIN',
    constants: AVR_CONSTANTS
  },
  nano: {
    ...AVR,
    type: 'nano',
    label: 'Arduino Nano',
    gpioPin: { ...digital, ...analogNames(14, 8) },
    // A6 and A7 go straight to the analog converter: they have no digital part at all
    inputOnly: new Set([20, 21]),
    analogOnly: new Set([20, 21]),
    analog: new Set(range(14, 21)),
    rails: [{ pin: '5V', v: 5 }, { pin: '3V3', v: 3.3 }],
    gnd: ['GND.1', 'GND.2'],
    vin: 'VIN',
    constants: { ...AVR_CONSTANTS, A6: 20, A7: 21 }
  },
  esp32: {
    type: 'esp32',
    label: 'ESP32 DevKit',
    vcc: 3.3,
    adcMax: 4095,
    gpioPin: GPIO_PIN,
    pwm: new Set(Object.keys(GPIO_PIN).map(Number).filter(n => !INPUT_ONLY.has(n))),
    pwmHz: {},
    inputOnly: INPUT_ONLY,
    analog: new Set([32, 33, 34, 35, 36, 39, 4, 0, 2, 15, 13, 12, 14, 27, 25, 26]),
    interrupts: new Set(Object.keys(GPIO_PIN).map(Number)),
    ledBuiltin: 2,
    maxPinMa: 40,
    maxTotalMa: 0,
    rails: [{ pin: '3V3', v: 3.3 }, { pin: 'VIN', v: 5 }],
    gnd: ['GND.L', 'GND.R'],
    intBits: 32,
    uart: new Set([1, 3]),
    rOut: 10,
    rPull: 45000,
    i2c: { sda: 21, scl: 22 },
    spi: { sck: 18, miso: 19, mosi: 23, ss: 5 },
    constants: {
      LED_BUILTIN: 2, A0: 36, A3: 39, A4: 32, A5: 33, A6: 34, A7: 35, A10: 4, A13: 15, A14: 13, A15: 12,
      A16: 14, A17: 27, A18: 25, A19: 26, SDA: 21, SCL: 22, SS: 5, MOSI: 23, MISO: 19, SCK: 18, TX: 1, RX: 3
    }
  }
};

export const isBoard = type => type in BOARDS;

// The first board of the diagram decides how the sketch runs. Without one the simulator still runs the code.
export function boardOf(diagram) {
  const part = diagram.parts.find(p => isBoard(p.type)) || null;
  return { part, profile: part ? BOARDS[part.type] : null, count: diagram.parts.filter(p => isBoard(p.type)).length };
}

// 'A0' or '13' -> number used in the sketch, null for power pins. SDA/SCL of the Uno are A4/A5 a second time.
const reverse = {};
export function gpioOfPin(type, pin) {
  const board = BOARDS[type];
  if (!board) return null;
  if (!reverse[type]) {
    reverse[type] = Object.fromEntries(Object.entries(board.gpioPin).map(([gpio, name]) => [name, Number(gpio)]));
    if (type === 'uno') Object.assign(reverse[type], { SDA: 18, SCL: 19 });
  }
  return reverse[type][pin] ?? null;
}
