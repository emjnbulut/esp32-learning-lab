import { D, UNO, BB, mat } from '../kit.mjs';

export default {
  type: 'tm1637',
  what: {
    en: 'A display with four digits and a colon, as on a clock. The TM1637 chip on its back looks after all the lights, so the Uno needs only two signal wires.',
    tr: 'Saatlerdeki gibi dört haneli, ortasında iki nokta olan bir gösterge. Bütün ışıklarla arkasındaki TM1637 çipi ilgilenir, bu yüzden Uno’ya yalnızca iki sinyal kablosu gider.'
  },
  how: [
    {
      en: 'Every digit consists of seven bars, called segments a to g. Each bar is an LED (light-emitting diode). A byte says which bars are lit: bit 0 is a, bit 1 is b, up to bit 6 for g. The digit 1 needs the bars b and c, so its byte is 0b0000110.',
      tr: 'Her hane, a’dan g’ye kadar adlandırılan yedi çubuktan (segment) oluşur. Her çubuk bir LED’dir (ışık yayan diyot). Hangi çubukların yanacağını bir bayt söyler: bit 0 a’yı, bit 1 b’yi, bit 6 da g’yi gösterir. 1 rakamı için b ve c çubukları gerekir, yani baytı 0b0000110 olur.'
    },
    {
      en: 'The chip stores one byte per digit and lights only one digit at a time. It moves on so fast that the eye sees all four at once. The brightness has eight levels: at the lowest a digit is lit for 1/16 of its time, at the highest for 14/16.',
      tr: 'Çip her hane için bir bayt saklar ve aynı anda yalnızca bir haneyi yakar. Haneler arasında o kadar hızlı geçer ki göz dördünü birden yanıyor görür. Parlaklığın sekiz basamağı vardır: en düşükte hane kendi süresinin 1/16’sında, en yüksekte 14/16’sında yanar.'
    },
    {
      en: 'CLK gives the beat, DIO carries the bits. This looks like I²C (the common two-wire bus for sensors), but there is no address. Two such displays therefore cannot share both wires; each one needs its own DIO pin.',
      tr: 'CLK tempoyu verir, DIO bitleri taşır. Bu, I²C’ye (sensörlerin yaygın iki kablolu veri yolu) benzer ama burada adres yoktur. Bu yüzden iki gösterge aynı iki kabloyu paylaşamaz; her birine ayrı bir DIO pini gerekir.'
    }
  ],
  pins: {
    'CLK': { en: 'Clock: the Uno tells the chip here when the next bit is ready.', tr: 'Saat hattı: Uno, sıradaki bitin hazır olduğunu buradan bildirir.' },
    'DIO': { en: 'Data line. The bits go to the chip, and after every byte the chip confirms on the same wire.', tr: 'Veri hattı. Bitler çipe buradan gider, çip de her bayttan sonra aynı kablodan onay verir.' },
    'VCC': { en: 'Supply, 5 volts (V). It also works with 3.3 V, a little darker.', tr: 'Besleme, 5 volt (V). 3,3 V ile de çalışır, biraz sönük yanar.' },
    'GND': { en: 'Ground, the 0 V point.', tr: 'Toprak, yani 0 V noktası.' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '3.3 to 5 V, up to about 80 milliamps (mA) at full brightness', tr: '3,3–5 V; tam parlaklıkta yaklaşık 80 miliampere (mA) kadar' } },
    { k: { en: 'Signal wires', tr: 'Sinyal kablosu' }, v: { en: '2, any digital pins', tr: '2 adet, istediğin dijital pinler' } },
    { k: { en: 'Brightness', tr: 'Parlaklık' }, v: { en: '8 levels, 0 to 7', tr: '8 basamak, 0–7' } },
    { k: { en: 'Range of numbers', tr: 'Gösterebildiği sayılar' }, v: { en: '−999 to 9999, or a time such as 12:34', tr: '−999 ile 9999 arası ya da 12:34 gibi bir saat' } }
  ],
  connect: {
    en: 'Connect VCC to 5V, GND to GND, and CLK and DIO to two digital pins, for example 2 and 3. No resistors are needed: the chip limits the current of the segments itself. Install the library “TM1637” by Avishay Orpaz.',
    tr: 'VCC’yi 5V’a, GND’yi GND’ye, CLK ile DIO’yu iki dijital pine, örneğin 2 ve 3’e bağla. Dirence gerek yoktur: çubukların akımını çip kendisi sınırlar. Kütüphane yöneticisinden Avishay Orpaz’ın “TM1637” kütüphanesini kur.'
  },
  mistakes: [
    {
      en: 'The display stays dark although the wiring is right. `setBrightness()` is missing in `setup()`. Without it the library keeps the display switched off.',
      tr: 'Bağlantılar doğru ama gösterge karanlık. `setup()` içinde `setBrightness()` eksiktir. Bu satır olmadan kütüphane göstergeyi kapalı tutar.'
    },
    {
      en: 'Random bars light up, or nothing changes. CLK and DIO are swapped. Compare the order in `TM1637Display display(CLK, DIO)` with your wires.',
      tr: 'Rastgele çubuklar yanıyor ya da hiçbir şey değişmiyor. CLK ile DIO yer değiştirmiştir. `TM1637Display display(CLK, DIO)` satırındaki sırayı kablolarınla karşılaştır.'
    },
    {
      en: 'You want to show 3.14, but there is no decimal point. Most of these boards have only the colon in the middle wired up. Show 314, or use a board with decimal points.',
      tr: '3,14 göstermek istiyorsun ama ondalık noktası yok. Bu kartların çoğunda yalnızca ortadaki iki nokta bağlıdır. 314 göster ya da noktalı bir kart kullan.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      mat('disp1', 'tm1637', 8, 'above'),
      { id: 'btn1', type: 'button', at: 'bb:f20' }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:tp3', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:tn4', color: 'black' },
      { id: 'w-dv', a: 'disp1:VCC', b: 'bb:tp10', color: 'red' },
      { id: 'w-dg', a: 'disp1:GND', b: 'bb:tn11', color: 'black' },
      { id: 'w-clk', a: 'uno:2', b: 'disp1:CLK', color: 'yellow' },
      { id: 'w-dio', a: 'uno:3', b: 'disp1:DIO', color: 'green' },
      { id: 'w-btn', a: 'uno:4', b: 'bb:b20', color: 'blue' },
      { id: 'w-bg', a: 'bb:j22', b: 'bb:tn22', color: 'black' }
    ]),
    code: `#include <TM1637Display.h>

const int CLK_PIN = 2;
const int DIO_PIN = 3;
const int BUTTON_PIN = 4;

TM1637Display display(CLK_PIN, DIO_PIN);
int count = 0;
bool wasDown = false;

void setup() {
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  display.setBrightness(3);        // 0 to 7, needed to see anything
  display.showNumberDec(count);
}

void loop() {
  bool down = digitalRead(BUTTON_PIN) == LOW;
  if (down && !wasDown) {          // only the moment of pressing
    count++;
    display.showNumberDec(count);
  }
  wasDown = down;
  delay(20);                       // longer than the button bounces
}
`,
    try: { en: 'Press the button a few times: the number goes up by one with every press.', tr: 'Butona birkaç kez bas: her basışta sayı bir artar.' },
    check: (sim, mem) => {
      const d = sim.state('disp1').digits.map(b => b & 127).join();
      if (d === '0,0,0,63') mem.zero = true;        // "   0"
      if (mem.zero && d === '0,0,0,91') mem.two = true; // "   2"
      return !!mem.two;
    },
    script: { ms: 2500, actions: [{ at: 700, set: 'btn1', key: 'down', value: true }, { at: 950, set: 'btn1', key: 'down', value: false }, { at: 1500, set: 'btn1', key: 'down', value: true }, { at: 1750, set: 'btn1', key: 'down', value: false }] }
  }
};
