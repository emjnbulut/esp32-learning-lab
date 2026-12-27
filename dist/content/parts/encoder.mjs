import { D, UNO, BB, mat } from '../kit.mjs';

export default {
  type: 'encoder',
  what: {
    en: 'A knob that can be turned without end and clicks at every step. It reports steps and direction, not a position. You can also press it.',
    tr: 'Sonsuz çevrilebilen ve her adımda tıklayan bir düğme. Konumunu değil, attığı adımları ve yönünü bildirir. Üstüne basılabilir de.'
  },
  how: [
    {
      en: 'Inside turns a disc with metal fields. Two contacts slide over it, CLK and DT. On metal a contact is joined to GND (ground, 0 volts) and reads LOW; between the fields a resistor pulls it HIGH. One full turn has 20 clicks, and in every click position both contacts are open.',
      tr: 'İçinde, üstünde metal alanlar olan bir disk döner. Üzerinde CLK ve DT adlı iki kontak kayar. Metale değen kontak GND’ye (toprak, 0 volt) bağlanır ve LOW okunur; alanların arasında bir direnç onu HIGH’a çeker. Tam turda 20 tık vardır ve her tık konumunda iki kontak da açıktır.'
    },
    {
      en: 'The two contacts are shifted a little against each other. Turning clockwise, CLK reaches the metal first; turning the other way, DT does. So the sketch waits until CLK falls and looks at DT in this moment: DT still HIGH means clockwise, DT already LOW means counter-clockwise.',
      tr: 'İki kontak birbirine göre biraz kaydırılmıştır. Saat yönünde çevirince metale önce CLK, ters yönde önce DT değer. Program bu yüzden CLK’nin düşmesini bekler ve o anda DT’ye bakar: DT hâlâ HIGH ise yön saat yönüdür, çoktan LOW olmuşsa ters yöndür.'
    },
    {
      en: 'The contacts are bare metal and bounce for a few milliseconds when they touch. One click can then be counted twice. A pause of 1 to 2 milliseconds after a change, or a small capacitor of 100 nanofarads (nF) from CLK to GND, calms the signal.',
      tr: 'Kontaklar çıplak metaldir ve değdikleri anda birkaç milisaniye sekerler. Bu yüzden bir tık iki kez sayılabilir. Değişimden sonra 1–2 milisaniye beklemek ya da CLK ile GND arasına 100 nanofaradlık (nF) küçük bir kondansatör koymak sinyali sakinleştirir.'
    }
  ],
  pins: {
    'GND': { en: 'Ground, the 0 V point of all three contacts.', tr: 'Toprak; üç kontağın da ortak 0 V noktası.' },
    '+': { en: 'Supply for the two pull-up resistors on the board, 5 V (3.3 V for an ESP32).', tr: 'Karttaki iki yukarı çeken direncin beslemesi, 5 V (ESP32’de 3,3 V).' },
    'SW': { en: 'The push button: LOW while pressed. Use `INPUT_PULLUP`, because many boards have no resistor here.', tr: 'Buton: basılıyken LOW. `INPUT_PULLUP` kullan, çünkü birçok kartta burada direnç yoktur.' },
    'DT': { en: 'Second contact. Its level tells the direction at the moment CLK falls.', tr: 'İkinci kontak. CLK düştüğü andaki seviyesi yönü söyler.' },
    'CLK': { en: 'First contact. Every click gives one LOW pulse.', tr: 'Birinci kontak. Her tık bir LOW darbesi verir.' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '3.3 to 5 V, less than 2 milliamps', tr: '3,3–5 V, 2 miliamperden az' } },
    { k: { en: 'Clicks per turn', tr: 'Bir turdaki tık' }, v: { en: '20, so one click is 18°', tr: '20, yani bir tık 18°' } },
    { k: { en: 'Resistors on the board', tr: 'Karttaki dirençler' }, v: { en: '10 kiloohms (kΩ) at CLK and DT', tr: 'CLK ve DT’de 10 kiloohm (kΩ)' } }
  ],
  connect: {
    en: 'Connect + to 5V, GND to GND, and CLK, DT and SW to three digital pins, for example 2, 3 and 4. Pins 2 and 3 are a good choice for CLK and DT, because the Uno can react to a change there with an interrupt, even while the sketch is busy.',
    tr: '+ ucunu 5V’a, GND’yi GND’ye; CLK, DT ve SW’yi üç dijital pine, örneğin 2, 3 ve 4’e bağla. CLK ve DT için 2 ile 3 iyi bir seçimdir, çünkü Uno bu pinlerdeki değişime, program başka bir işle uğraşırken bile kesmeyle (interrupt) tepki verebilir.'
  },
  mistakes: [
    {
      en: 'The number goes down when you turn clockwise. CLK and DT are swapped. Exchange the two wires or the two numbers in the sketch.',
      tr: 'Saat yönünde çevirince sayı azalıyor. CLK ile DT yer değiştirmiştir. İki kabloyu ya da koddaki iki numarayı değiştir.'
    },
    {
      en: 'Steps are missing when you turn fast. A `delay()` or long printing in `loop()` makes the sketch look too rarely. Keep `loop()` short or use `attachInterrupt`.',
      tr: 'Hızlı çevirince adımlar kayboluyor. `loop()` içindeki `delay()` ya da uzun yazdırmalar yüzünden program pine çok seyrek bakıyordur. `loop()`’u kısa tut ya da `attachInterrupt` kullan.'
    },
    {
      en: 'One click counts two or three. The contact bounces. Wait 2 milliseconds after each counted step before you look again.',
      tr: 'Bir tık iki, üç sayılıyor. Kontak sekiyordur. Her sayılan adımdan sonra pine yeniden bakmadan önce 2 milisaniye bekle.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      mat('enc1', 'encoder', 6, 'above'),
      { id: 'r1', type: 'resistor', at: 'bb:g18', attrs: { ohms: 220 } },
      { id: 'led1', type: 'led', at: 'bb:i21', attrs: { color: 'blue' } }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:tp2', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:tn3', color: 'black' },
      { id: 'w-eg', a: 'enc1:GND', b: 'bb:tn6', color: 'black' },
      { id: 'w-ev', a: 'enc1:+', b: 'bb:tp8', color: 'red' },
      { id: 'w-sw', a: 'uno:4', b: 'enc1:SW', color: 'blue' },
      { id: 'w-dt', a: 'uno:3', b: 'enc1:DT', color: 'green' },
      { id: 'w-clk', a: 'uno:2', b: 'enc1:CLK', color: 'yellow' },
      { id: 'w-led', a: 'uno:9', b: 'bb:f18', color: 'orange' },
      { id: 'w-lg', a: 'bb:j22', b: 'bb:tn22', color: 'black' }
    ]),
    code: `const int CLK_PIN = 2;
const int DT_PIN = 3;
const int BUTTON_PIN = 4;
const int LED_PIN = 9;

int level = 0;                   // 0 to 10
int lastClk = HIGH;

void setup() {
  pinMode(CLK_PIN, INPUT_PULLUP);
  pinMode(DT_PIN, INPUT_PULLUP);
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  int clk = digitalRead(CLK_PIN);
  if (clk != lastClk && clk == LOW) {      // one click
    level += digitalRead(DT_PIN) == HIGH ? 1 : -1;
    level = constrain(level, 0, 10);
  }
  if (digitalRead(BUTTON_PIN) == LOW) {
    level = 0;
  }
  analogWrite(LED_PIN, level * 25);
  lastClk = clk;
  delay(1);                      // skips short bounces
}
`,
    try: { en: 'Turn the knob to the right, click by click: the light gets brighter. Turning left dims it, pressing switches it off.', tr: 'Düğmeyi tık tık sağa çevir: ışık parlaklaşır. Sola çevirince kısılır, basınca söner.' },
    check: (sim, mem) => {
      const { steps, down } = sim.state('enc1'), { b } = sim.state('led1');
      if (steps === 8 && b > 0.6) mem.up = b;
      if (mem.up && steps === 3 && b > 0.05 && b < mem.up - 0.1) mem.down = true;
      if (mem.down && down && b < 0.02) mem.off = true;
      return !!mem.off;
    },
    script: { ms: 4000, actions: [{ at: 700, set: 'enc1', key: 'steps', value: 4 }, { at: 1300, set: 'enc1', key: 'steps', value: 4 }, { at: 2200, set: 'enc1', key: 'steps', value: -5 }, { at: 3200, set: 'enc1', key: 'down', value: true }, { at: 3600, set: 'enc1', key: 'down', value: false }] }
  }
};
