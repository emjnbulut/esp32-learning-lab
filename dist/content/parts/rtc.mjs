import { D, UNO, BB, mat } from '../kit.mjs';

export default {
  type: 'rtc',
  what: {
    en: 'A clock that keeps running when the Uno has no power. RTC stands for real-time clock. A coin cell on its back supplies the chip DS3231.',
    tr: 'Uno’nun elektriği kesilse de çalışmaya devam eden bir saat. RTC, gerçek zamanlı saat demektir. DS3231 çipini arkasındaki düğme pil besler.'
  },
  how: [
    {
      en: 'In the chip a crystal of quartz vibrates 32,768 times per second. This number is a power of two: halve it 15 times and exactly one pulse per second remains. Counters in the chip make seconds, minutes, hours, days and years from it, including leap years.',
      tr: 'Çipin içinde bir kuvars kristali saniyede 32.768 kez titreşir. Bu sayı ikinin bir kuvvetidir: 15 kez ikiye bölersen saniyede tam bir darbe kalır. Çipteki sayaçlar bundan saniye, dakika, saat, gün ve yılı üretir, artık yılları da hesaba katar.'
    },
    {
      en: 'The vibration of quartz depends a little on temperature. The DS3231 therefore measures its own temperature every 64 seconds and corrects the crystal. That way it is wrong by about one minute per year at most in a room. The Uno, counting with `millis()`, can be off by minutes per day.',
      tr: 'Kuvarsın titreşimi sıcaklığa göre biraz değişir. DS3231 bu yüzden 64 saniyede bir kendi sıcaklığını ölçer ve kristali düzeltir. Böylece oda koşullarında yılda en fazla yaklaşık bir dakika şaşar. `millis()` ile sayan Uno ise günde dakikalarca şaşabilir.'
    },
    {
      en: 'As soon as the supply is missing, the chip switches to the coin cell. It needs only about 1 to 3 microamps (µA), so a cell lasts for years. The time is set once; the sketch asks for it over I²C, a bus with two wires.',
      tr: 'Besleme kesilince çip düğme pile geçer. O sırada yalnızca 1–3 mikroamper (µA) kadar çeker, bu yüzden bir pil yıllarca yeter. Saat bir kez ayarlanır; program onu iki kablolu bir veri yolu olan I²C üzerinden sorar.'
    }
  ],
  pins: {
    '32K': { en: 'Output with 32,768 pulses per second. Usually stays free.', tr: 'Saniyede 32.768 darbe veren çıkış. Genelde boş kalır.' },
    'SQW': { en: 'Output for an alarm or for one pulse per second. Usually stays free.', tr: 'Alarm ya da saniyede bir darbe için çıkış. Genelde boş kalır.' },
    'SCL': { en: 'Clock line of I²C. On the Uno: A5 or the pin marked SCL.', tr: 'I²C’nin saat hattı. Uno’da A5’e ya da SCL yazan pine gider.' },
    'SDA': { en: 'Data line of I²C. On the Uno: A4 or the pin marked SDA.', tr: 'I²C’nin veri hattı. Uno’da A4’e ya da SDA yazan pine gider.' },
    'VCC': { en: 'Supply, 3.3 to 5 volts (V).', tr: 'Besleme, 3,3–5 volt (V).' },
    'GND': { en: 'Ground, the 0 V point.', tr: 'Toprak, yani 0 V noktası.' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '3.3 to 5 V, less than 5 milliamps', tr: '3,3–5 V, 5 miliamperden az' } },
    { k: { en: 'Accuracy', tr: 'Doğruluk' }, v: { en: 'about 1 minute per year between 0 and 40 °C', tr: '0–40 °C arasında yılda yaklaşık 1 dakika' } },
    { k: { en: 'I²C address', tr: 'I²C adresi' }, v: { en: '0x68, the same as the motion sensor MPU-6050', tr: '0x68; MPU-6050 hareket sensörüyle aynı' } },
    { k: { en: 'Extra', tr: 'Ek özellik' }, v: { en: 'a thermometer, ± 3 °C', tr: 'termometre, ± 3 °C' } }
  ],
  connect: {
    en: 'Connect VCC to 5V, GND to GND, SDA to A4 and SCL to A5; 32K and SQW stay free. Many of these boards contain a small charging circuit that is meant for a rechargeable LIR2032 cell. A normal CR2032 must not be charged. With such a cell supply the board from 3.3 V instead of 5 V, or have the charging resistor taken off.',
    tr: 'VCC’yi 5V’a, GND’yi GND’ye, SDA’yı A4’e, SCL’yi A5’e bağla; 32K ile SQW boş kalır. Bu kartların çoğunda, şarj edilebilen LIR2032 pili için küçük bir şarj devresi vardır. Normal CR2032 pil şarj edilmemelidir. Böyle bir pil kullanıyorsan kartı 5 V yerine 3,3 V’tan besle ya da şarj direncini söktür.'
  },
  mistakes: [
    {
      en: 'After every restart the clock shows the moment of the upload. The line `rtc.adjust(…)` runs each time. Put it behind `if (rtc.lostPower())`, then it sets the clock only once.',
      tr: 'Uno her yeniden başladığında saat, programın yüklendiği âna dönüyor. `rtc.adjust(…)` satırı her seferinde çalışıyordur. Satırı `if (rtc.lostPower())` koşuluna al; o zaman saat yalnızca bir kez ayarlanır.'
    },
    {
      en: 'Without USB the time is lost. The coin cell is missing, empty or in the wrong way round. The side marked + faces upwards, away from the board.',
      tr: 'USB çıkınca saat kayboluyor. Düğme pil yoktur, bitmiştir ya da ters takılmıştır. + yazan yüz yukarı, kartın dışına bakmalı.'
    },
    {
      en: 'The clock is about 10 to 20 seconds slow from the start. `__TIME__` is the moment at which the computer translated the sketch, not the moment it arrived. Add these seconds when you set the clock.',
      tr: 'Saat baştan 10–20 saniye geri. `__TIME__`, programın Uno’ya ulaştığı değil, bilgisayarda derlendiği andır. Saati ayarlarken bu saniyeleri ekle.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      mat('rtc1', 'rtc', 8, 'below'),
      mat('disp1', 'tm1637', 8, 'above'),
      { id: 'btn1', type: 'button', at: 'bb:f20' }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:tp3', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:tn4', color: 'black' },
      { id: 'w-dv', a: 'disp1:VCC', b: 'bb:tp10', color: 'red' },
      { id: 'w-dg', a: 'disp1:GND', b: 'bb:tn11', color: 'black' },
      { id: 'w-clk', a: 'uno:2', b: 'disp1:CLK', color: 'yellow' },
      { id: 'w-dio', a: 'uno:3', b: 'disp1:DIO', color: 'blue' },
      { id: 'w-rv', a: 'bb:tp14', b: 'rtc1:VCC', color: 'red' },
      { id: 'w-rg', a: 'uno:GND.2', b: 'rtc1:GND', color: 'black' },
      { id: 'w-sda', a: 'uno:SDA', b: 'rtc1:SDA', color: 'green' },
      { id: 'w-scl', a: 'uno:SCL', b: 'rtc1:SCL', color: 'orange' },
      { id: 'w-btn', a: 'uno:4', b: 'bb:b20', color: 'purple' },
      { id: 'w-bg', a: 'bb:j22', b: 'bb:tn22', color: 'black' }
    ]),
    code: `#include <RTClib.h>
#include <TM1637Display.h>

const int CLK_PIN = 2;
const int DIO_PIN = 3;
const int BUTTON_PIN = 4;
const int COLON = 0x40;              // lights the two dots

RTC_DS3231 rtc;
TM1637Display display(CLK_PIN, DIO_PIN);

void setup() {
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  rtc.begin();
  if (rtc.lostPower()) {             // only after an empty battery
    rtc.adjust(DateTime(F(__DATE__), F(__TIME__)));
  }
  display.setBrightness(3);
}

void loop() {
  DateTime now = rtc.now();
  int digits = now.minute() * 100 + now.second();
  if (digitalRead(BUTTON_PIN) == LOW) {
    digits = now.hour() * 100 + now.minute();
  }
  display.showNumberDecEx(digits, COLON, true);
  delay(100);
}
`,
    try: { en: 'Watch minutes and seconds run; hold the button to see hours and minutes.', tr: 'Dakika ve saniyenin ilerleyişini izle; saat ve dakikayı görmek için butonu basılı tut.' },
    check: (sim, mem) => {
      const FONT = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111], raw = sim.state('disp1').digits;
      const shown = raw.map(b => FONT.indexOf(b & 127)).join(''), { h, m, s } = sim.state('rtc1');
      const text = (a, b) => String(a).padStart(2, '0') + String(b).padStart(2, '0');
      if (shown === text(m, s) && shown !== mem.last) { mem.last = shown; mem.seconds = (mem.seconds || 0) + 1; }
      if (mem.seconds >= 2 && sim.state('btn1').down && shown === text(h, m) && raw[1] & 128) mem.hours = true;
      return !!mem.hours;
    },
    script: { ms: 4000, actions: [{ at: 2300, set: 'btn1', key: 'down', value: true }, { at: 3400, set: 'btn1', key: 'down', value: false }] }
  }
};
