// The Arduino libraries the simulator knows: which classes, functions, members and constants a sketch may
// use, and the objects behind them. The language (arduino.mjs) reads the tables to check a sketch; at run
// time it calls createObject() once per declared object and then  object[method](args, {types, machine, set}).
//
//   methods: {n:[min,max], r:type, fnArg:i, out:[i]}
//            fnArg = argument i is the name of one of the sketch's own functions
//            out   = argument i is a variable that the function fills: ctx.set(i, value)
//   fields:  members a sketch can read with "." (nested structs and arrays allowed), writable with rw:true
//   A method that takes time returns a generator; the interpreter runs it with yield*.
//   Arguments that are library objects themselves (`&results`, `DateTime(...)`) arrive as those objects.
import { Servo, Stepper } from './libs/motion.mjs';
import { LiquidCrystal_I2C, Adafruit_SSD1306, TM1637Display, LedControl, Adafruit_NeoPixel } from './libs/displays.mjs';
import {
  DHT, Keypad, IRrecv, DecodeResults, MFRC522, RTC, DateTime, TimeSpan, Adafruit_MPU6050, MPU6050, SensorEvent
} from './libs/sensors.mjs';
import { TwoWire, SPIClass, SPISettings, EEPROMClass, Preferences, WiFiClass, WebServer } from './libs/system.mjs';

const f = (min, max, r = 'void', extra = {}) => ({ n: [min, max], r, ...extra });
const PRINT = { print: f(1, 2, 'uint'), println: f(0, 2, 'uint'), printf: f(1, 20, 'uint') };
const XYZ = { type: 'struct', rw: true, fields: { x: 'float', y: 'float', z: 'float' } };

// Other names for simple types that come with a library header
export const LIB_TYPES = { KeypadEvent: 'char', KeyState: 'int' };

export const LIB_CLASSES = {
  // ---------- motion ----------
  Servo: {
    headers: ['Servo.h', 'ESP32Servo.h'], ctor: [0, 0],
    methods: {
      attach: f(1, 3, 'byte'), detach: f(0, 0), write: f(1, 1), writeMicroseconds: f(1, 1),
      read: f(0, 0, 'int'), readMicroseconds: f(0, 0, 'int'), attached: f(0, 0, 'bool'), setPeriodHertz: f(1, 1)
    }
  },
  Stepper: {
    headers: ['Stepper.h'], ctor: [3, 6],
    methods: { setSpeed: f(1, 1), step: f(1, 1), version: f(0, 0, 'int') }
  },

  // ---------- displays ----------
  LiquidCrystal_I2C: {
    headers: ['LiquidCrystal_I2C.h'], ctor: [3, 4],
    methods: {
      init: f(0, 0), begin: f(0, 3), clear: f(0, 0), home: f(0, 0), setCursor: f(2, 2), ...PRINT, write: f(1, 2, 'uint'),
      createChar: f(2, 2), load_custom_character: f(2, 2), printstr: f(1, 1), command: f(1, 1),
      display: f(0, 0), noDisplay: f(0, 0), cursor: f(0, 0), noCursor: f(0, 0), blink: f(0, 0), noBlink: f(0, 0),
      cursor_on: f(0, 0), cursor_off: f(0, 0), blink_on: f(0, 0), blink_off: f(0, 0),
      backlight: f(0, 0), noBacklight: f(0, 0), setBacklight: f(1, 1),
      scrollDisplayLeft: f(0, 0), scrollDisplayRight: f(0, 0), autoscroll: f(0, 0), noAutoscroll: f(0, 0),
      leftToRight: f(0, 0), rightToLeft: f(0, 0)
    }
  },
  Adafruit_SSD1306: {
    headers: ['Adafruit_SSD1306.h'], ctor: [0, 6],
    methods: {
      begin: f(0, 4, 'bool'), clearDisplay: f(0, 0), display: f(0, 0), ...PRINT, write: f(1, 1, 'uint'),
      setTextSize: f(1, 2), setTextColor: f(1, 2), setTextWrap: f(1, 1), setCursor: f(2, 2), cp437: f(0, 1), setFont: f(0, 1),
      getCursorX: f(0, 0, 'int'), getCursorY: f(0, 0, 'int'), setRotation: f(1, 1), getRotation: f(0, 0, 'byte'),
      width: f(0, 0, 'int'), height: f(0, 0, 'int'), drawPixel: f(3, 3), getPixel: f(2, 2, 'bool'),
      drawLine: f(5, 5), drawFastHLine: f(4, 4), drawFastVLine: f(4, 4), drawRect: f(5, 5), fillRect: f(5, 5), fillScreen: f(1, 1),
      drawCircle: f(4, 4), fillCircle: f(4, 4), drawTriangle: f(7, 7), fillTriangle: f(7, 7),
      drawRoundRect: f(6, 6), fillRoundRect: f(6, 6), drawBitmap: f(6, 7), drawXBitmap: f(6, 6), drawChar: f(6, 7),
      getTextBounds: f(7, 7, 'void', { out: [3, 4, 5, 6] }), invertDisplay: f(1, 1), dim: f(1, 1), ssd1306_command: f(1, 1),
      startscrollright: f(2, 2), startscrollleft: f(2, 2), startscrolldiagright: f(2, 2), startscrolldiagleft: f(2, 2), stopscroll: f(0, 0)
    }
  },
  TM1637Display: {
    headers: ['TM1637Display.h'], ctor: [2, 3],
    methods: {
      setBrightness: f(1, 2), clear: f(0, 0), setSegments: f(1, 3), encodeDigit: f(1, 1, 'byte'),
      showNumberDec: f(1, 4), showNumberDecEx: f(1, 5), showNumberHexEx: f(1, 5)
    }
  },
  LedControl: {
    headers: ['LedControl.h'], ctor: [3, 4],
    methods: {
      shutdown: f(2, 2), setIntensity: f(2, 2), clearDisplay: f(1, 1), setLed: f(4, 4), setRow: f(3, 3), setColumn: f(3, 3),
      setDigit: f(4, 4), setChar: f(4, 4), setScanLimit: f(2, 2), getDeviceCount: f(0, 0, 'int')
    }
  },
  Adafruit_NeoPixel: {
    headers: ['Adafruit_NeoPixel.h'], ctor: [0, 3],
    methods: {
      begin: f(0, 0), show: f(0, 0), clear: f(0, 0), setPixelColor: f(2, 5), getPixelColor: f(1, 1, 'ulong'), fill: f(0, 3),
      setBrightness: f(1, 1), getBrightness: f(0, 0, 'byte'), numPixels: f(0, 0, 'uint'), canShow: f(0, 0, 'bool'),
      Color: f(3, 4, 'ulong', { static: true }), ColorHSV: f(1, 3, 'ulong', { static: true }),
      gamma8: f(1, 1, 'byte', { static: true }), gamma32: f(1, 1, 'ulong', { static: true }), sine8: f(1, 1, 'byte', { static: true }),
      rainbow: f(0, 5), setPin: f(1, 1), updateLength: f(1, 1), updateType: f(1, 1)
    }
  },

  // ---------- sensors and inputs ----------
  DHT: {
    headers: ['DHT.h'], ctor: [2, 3],
    methods: {
      begin: f(0, 1), readTemperature: f(0, 2, 'float'), readHumidity: f(0, 1, 'float'), read: f(0, 1, 'bool'),
      computeHeatIndex: f(0, 3, 'float'), convertCtoF: f(1, 1, 'float'), convertFtoC: f(1, 1, 'float')
    }
  },
  Keypad: {
    headers: ['Keypad.h'], ctor: [5, 5],
    methods: {
      getKey: f(0, 0, 'char'), getKeys: f(0, 0, 'bool'), waitForKey: f(0, 0, 'char'), getState: f(0, 0, 'int'), isPressed: f(1, 1, 'bool'),
      keyStateChanged: f(0, 0, 'bool'), setHoldTime: f(1, 1), setDebounceTime: f(1, 1), addEventListener: f(1, 1, 'void', { fnArg: 0 })
    },
    fields: { key: { type: 'struct', array: 10, fields: { kchar: 'char', kstate: 'int', stateChanged: 'bool' } } }
  },
  IRrecv: {
    headers: ['IRremote.h', 'IRremote.hpp'], ctor: [0, 3],
    methods: {
      begin: f(1, 3), enableIRIn: f(0, 0), disableIRIn: f(0, 0), start: f(0, 0), stop: f(0, 0), restartAfterSend: f(0, 0),
      decode: f(0, 1, 'bool'), resume: f(0, 0), isIdle: f(0, 0, 'bool'), available: f(0, 0, 'bool'), blink13: f(1, 1),
      printIRResultShort: f(1, 3), printIRSendUsage: f(1, 1), getProtocolString: f(0, 0, 'cstr')
    },
    fields: {
      decodedIRData: {
        type: 'struct', fields: {
          protocol: 'int', address: 'uint', command: 'uint', extra: 'uint', numberOfBits: 'uint', flags: 'byte', decodedRawData: 'ulong'
        }
      }
    }
  },
  decode_results: {
    headers: ['IRremote.h', 'IRremote.hpp'], ctor: [0, 0], methods: {},
    fields: { value: 'ulong', bits: 'int', decode_type: 'int', address: 'uint', command: 'uint', isRepeat: 'bool' }
  },
  MFRC522: {
    headers: ['MFRC522.h'], ctor: [0, 2],
    methods: {
      PCD_Init: f(0, 2), PCD_Reset: f(0, 0), PICC_IsNewCardPresent: f(0, 0, 'bool'), PICC_ReadCardSerial: f(0, 0, 'bool'),
      PICC_HaltA: f(0, 0, 'byte'), PCD_StopCrypto1: f(0, 0), PICC_GetType: f(1, 1, 'byte', { static: true }),
      PICC_GetTypeName: f(1, 1, 'cstr', { static: true }), PCD_DumpVersionToSerial: f(0, 0), PICC_DumpToSerial: f(1, 1),
      PICC_DumpDetailsToSerial: f(1, 1), PCD_SetAntennaGain: f(1, 1), PCD_GetAntennaGain: f(0, 0, 'byte'),
      PCD_AntennaOn: f(0, 0), PCD_AntennaOff: f(0, 0), PCD_PerformSelfTest: f(0, 0, 'bool')
    },
    fields: { uid: { type: 'struct', fields: { size: 'byte', uidByte: { type: 'byte', array: 10 }, sak: 'byte' } } }
  },
  RTC_DS3231: {
    headers: ['RTClib.h'], ctor: [0, 0],
    methods: {
      begin: f(0, 1, 'bool'), adjust: f(1, 1), now: f(0, 0, 'DateTime'), lostPower: f(0, 0, 'bool'), getTemperature: f(0, 0, 'float'),
      disable32K: f(0, 0), enable32K: f(0, 0), clearAlarm: f(1, 1), disableAlarm: f(1, 1), writeSqwPinMode: f(1, 1)
    }
  },
  RTC_DS1307: {
    headers: ['RTClib.h'], ctor: [0, 0],
    methods: { begin: f(0, 1, 'bool'), adjust: f(1, 1), now: f(0, 0, 'DateTime'), isrunning: f(0, 0, 'byte') }
  },
  DateTime: {
    headers: ['RTClib.h'], ctor: [0, 6],
    methods: {
      year: f(0, 0, 'uint'), month: f(0, 0, 'byte'), day: f(0, 0, 'byte'), hour: f(0, 0, 'byte'), minute: f(0, 0, 'byte'),
      second: f(0, 0, 'byte'), dayOfTheWeek: f(0, 0, 'byte'), twelveHour: f(0, 0, 'byte'), isPM: f(0, 0, 'byte'),
      unixtime: f(0, 0, 'ulong'), secondstime: f(0, 0, 'ulong'), isValid: f(0, 0, 'bool'), timestamp: f(0, 1, 'String')
    }
  },
  TimeSpan: {
    headers: ['RTClib.h'], ctor: [0, 4],
    methods: { days: f(0, 0, 'int'), hours: f(0, 0, 'char'), minutes: f(0, 0, 'char'), seconds: f(0, 0, 'char'), totalseconds: f(0, 0, 'long') }
  },
  Adafruit_MPU6050: {
    headers: ['Adafruit_MPU6050.h'], ctor: [0, 0],
    methods: {
      begin: f(0, 3, 'bool'), getEvent: f(3, 3, 'bool', { out: [0, 1, 2] }),
      setAccelerometerRange: f(1, 1), getAccelerometerRange: f(0, 0, 'int'), setGyroRange: f(1, 1), getGyroRange: f(0, 0, 'int'),
      setFilterBandwidth: f(1, 1), getFilterBandwidth: f(0, 0, 'int'), setSampleRateDivisor: f(1, 1), enableSleep: f(1, 1, 'bool')
    }
  },
  sensors_event_t: {
    headers: ['Adafruit_Sensor.h', 'Adafruit_MPU6050.h'], ctor: [0, 0], methods: {},
    fields: { acceleration: XYZ, gyro: XYZ, magnetic: XYZ, temperature: 'float', timestamp: 'long', type: 'long' }
  },
  MPU6050: {
    headers: ['MPU6050.h', 'MPU6050_light.h'], ctor: [0, 1],
    methods: {
      initialize: f(0, 0), testConnection: f(0, 0, 'bool'), getMotion6: f(6, 6, 'void', { out: [0, 1, 2, 3, 4, 5] }),
      getAcceleration: f(3, 3, 'void', { out: [0, 1, 2] }), getRotation: f(3, 3, 'void', { out: [0, 1, 2] }),
      getAccelerationX: f(0, 0, 'int'), getAccelerationY: f(0, 0, 'int'), getAccelerationZ: f(0, 0, 'int'),
      getRotationX: f(0, 0, 'int'), getRotationY: f(0, 0, 'int'), getRotationZ: f(0, 0, 'int'), getTemperature: f(0, 0, 'int'),
      setFullScaleAccelRange: f(1, 1), setFullScaleGyroRange: f(1, 1)
    }
  },

  // ---------- built into the board packages ----------
  TwoWire: {
    headers: ['Wire.h'], ctor: [0, 1],
    methods: {
      begin: f(0, 3, 'bool'), end: f(0, 0), setClock: f(1, 1), setPins: f(2, 2, 'bool'), beginTransmission: f(1, 1), write: f(1, 2, 'byte'),
      endTransmission: f(0, 1, 'byte'), requestFrom: f(2, 3, 'byte'), available: f(0, 0, 'int'), read: f(0, 0, 'int'), peek: f(0, 0, 'int')
    }
  },
  SPIClass: {
    headers: ['SPI.h'], ctor: [0, 1],
    methods: {
      begin: f(0, 4), end: f(0, 0), beginTransaction: f(1, 1), endTransaction: f(0, 0), transfer: f(1, 1, 'byte'), transfer16: f(1, 1, 'uint'),
      setBitOrder: f(1, 1), setDataMode: f(1, 1), setClockDivider: f(1, 1)
    }
  },
  SPISettings: { headers: ['SPI.h'], ctor: [0, 3], methods: {} },
  EEPROMClass: {
    headers: ['EEPROM.h'], ctor: [0, 0],
    // EEPROM[i] reads and writes one byte
    index: { get: 'read', set: 'write', type: 'byte' },
    methods: {
      begin: f(0, 1, 'bool'), commit: f(0, 0, 'bool'), end: f(0, 0), length: f(0, 0, 'uint'), read: f(1, 1, 'byte'),
      write: f(2, 2), update: f(2, 2), get: f(2, 2, 'void', { out: [1] }), put: f(2, 2)
    }
  },
  Preferences: {
    headers: ['Preferences.h'], ctor: [0, 0],
    methods: {
      begin: f(1, 2, 'bool'), end: f(0, 0), clear: f(0, 0, 'bool'), remove: f(1, 1, 'bool'), isKey: f(1, 1, 'bool'),
      getInt: f(1, 2, 'int'), putInt: f(2, 2, 'uint'), getUInt: f(1, 2, 'uint'), putUInt: f(2, 2, 'uint'),
      getLong: f(1, 2, 'long'), putLong: f(2, 2, 'uint'), getULong: f(1, 2, 'ulong'), putULong: f(2, 2, 'uint'),
      getShort: f(1, 2, 'int'), putShort: f(2, 2, 'uint'), getUShort: f(1, 2, 'uint'), putUShort: f(2, 2, 'uint'),
      getChar: f(1, 2, 'char'), putChar: f(2, 2, 'uint'), getUChar: f(1, 2, 'byte'), putUChar: f(2, 2, 'uint'),
      getBool: f(1, 2, 'bool'), putBool: f(2, 2, 'uint'), getFloat: f(1, 2, 'float'), putFloat: f(2, 2, 'uint'),
      getDouble: f(1, 2, 'float'), putDouble: f(2, 2, 'uint'), getString: f(1, 2, 'String'), putString: f(2, 2, 'uint')
    }
  },
  WiFiClass: {
    headers: ['WiFi.h'], ctor: [0, 0],
    methods: {
      mode: f(1, 1, 'bool'), begin: f(1, 2, 'int'), status: f(0, 0, 'int'), localIP: f(0, 0, 'String'), RSSI: f(0, 1, 'int'),
      scanNetworks: f(0, 0, 'int'), SSID: f(0, 1, 'String'), disconnect: f(0, 1, 'bool'), isConnected: f(0, 0, 'bool'), macAddress: f(0, 0, 'String')
    }
  },
  WebServer: {
    headers: ['WebServer.h'], ctor: [0, 1],
    methods: {
      on: f(2, 2, 'void', { fnArg: 1 }), onNotFound: f(1, 1, 'void', { fnArg: 0 }), begin: f(0, 1), stop: f(0, 0), close: f(0, 0),
      handleClient: f(0, 0), send: f(1, 3), sendHeader: f(2, 3), uri: f(0, 0, 'String'),
      arg: f(1, 1, 'String'), hasArg: f(1, 1, 'bool'), args: f(0, 0, 'int')
    }
  }
};
for (const cls of Object.values(LIB_CLASSES)) cls.fields ||= {};

// Objects that a library creates for the sketch. With the header they exist without a declaration.
export const LIB_GLOBALS = { IrReceiver: 'IRrecv', EEPROM: 'EEPROMClass', Wire: 'TwoWire', SPI: 'SPIClass', WiFi: 'WiFiClass' };

const ints = values => Object.fromEntries(Object.entries(values).map(([name, value]) => [name, [value, 'int']]));
export const LIB_CONSTANTS = {
  ...ints({
    DHT11: 11, DHT12: 12, DHT21: 21, DHT22: 22, AM2301: 21,
    SSD1306_EXTERNALVCC: 1, SSD1306_SWITCHCAPVCC: 2, SSD1306_BLACK: 0, SSD1306_WHITE: 1, SSD1306_INVERSE: 2, BLACK: 0, WHITE: 1, INVERSE: 2,
    LCD_5x8DOTS: 0, SEG_A: 1, SEG_B: 2, SEG_C: 4, SEG_D: 8, SEG_E: 16, SEG_F: 32, SEG_G: 64, SEG_DP: 128,
    NEO_RGB: 0x06, NEO_RBG: 0x09, NEO_GRB: 0x52, NEO_GBR: 0xA1, NEO_BRG: 0x58, NEO_BGR: 0xA4, NEO_RGBW: 0xC6, NEO_GRBW: 0xD2,
    NEO_KHZ800: 0, NEO_KHZ400: 0x100,
    IDLE: 0, PRESSED: 1, HOLD: 2, RELEASED: 3,
    UNKNOWN: 0, NEC: 8, ENABLE_LED_FEEDBACK: 1, DISABLE_LED_FEEDBACK: 0, IRDATA_FLAGS_EMPTY: 0, IRDATA_FLAGS_IS_REPEAT: 1,
    MPU6050_RANGE_2_G: 0, MPU6050_RANGE_4_G: 1, MPU6050_RANGE_8_G: 2, MPU6050_RANGE_16_G: 3,
    MPU6050_RANGE_250_DEG: 0, MPU6050_RANGE_500_DEG: 1, MPU6050_RANGE_1000_DEG: 2, MPU6050_RANGE_2000_DEG: 3,
    MPU6050_BAND_260_HZ: 0, MPU6050_BAND_184_HZ: 1, MPU6050_BAND_94_HZ: 2, MPU6050_BAND_44_HZ: 3, MPU6050_BAND_21_HZ: 4,
    MPU6050_BAND_10_HZ: 5, MPU6050_BAND_5_HZ: 6,
    MSBFIRST: 1, LSBFIRST: 0, SPI_MODE0: 0, SPI_MODE1: 4, SPI_MODE2: 8, SPI_MODE3: 12, SPI_CLOCK_DIV4: 0, SPI_CLOCK_DIV16: 1,
    WL_IDLE_STATUS: 0, WL_CONNECTED: 3, WL_DISCONNECTED: 6, WIFI_STA: 1, WIFI_AP: 2
  }),
  NO_KEY: [0, 'char']
};

const FACTORIES = {
  Servo, Stepper, LiquidCrystal_I2C, Adafruit_SSD1306, TM1637Display, LedControl, Adafruit_NeoPixel, DHT, Keypad, IRrecv,
  decode_results: DecodeResults, MFRC522, RTC_DS3231: RTC, RTC_DS1307: RTC, DateTime, TimeSpan, Adafruit_MPU6050, MPU6050,
  sensors_event_t: SensorEvent, TwoWire, SPIClass, SPISettings, EEPROMClass, Preferences, WiFiClass, WebServer
};
// host is the Simulator; ctx carries {types} of the constructor arguments. The object looks for its part
// through the nets of the pins it was given, never through its variable name.
export function createObject(host, cls, name, args = [], ctx = {}) {
  const Class = FACTORIES[cls];
  return Class ? new Class(host, args, { cls, name, ...ctx }) : null;
}
