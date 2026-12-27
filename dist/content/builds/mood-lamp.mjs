import { D, UNO, BB, L, at, wires } from '../kit.mjs';

export default {
  id: 'mood-lamp', board: 'uno', level: 2, minutes: 35,
  title: L('Mood lamp', 'Renkli gece lambası'),
  tagline: L('Glides through all colours, flickers like a candle, or glows in warm white. A button chooses.', 'Bütün renkler arasında süzülür, mum gibi titrer ya da sıcak beyaz yanar. Seçim butonda.'),
  learn: [
    L('How three colours mix to all others', 'Üç rengin karışarak diğerlerini nasıl oluşturduğu'),
    L('How one button switches between programs', 'Tek bir butonun programlar arasında nasıl geçiş yaptığı'),
    L('How to run an animation without blocking the button', 'Butonu engellemeden animasyonun nasıl yürütüldüğü')
  ],
  diagram: D([
    UNO, BB, at('button', 'button', 'f8'), at('rgb', 'rgb', 'd20'), at('r-red', 'resistor', 'b17', { ohms: 220 }), at('r-green', 'resistor', 'c22', { ohms: 220 }), at('r-blue', 'resistor', 'a23', { ohms: 220 })
  ], wires(
    'w-gnd uno:GND.1 bb:bn3 black', 'w-button-gnd bb:a10 bb:bn10 black', 'w-rgb-gnd bb:a21 bb:bn21 black',
    'w-button uno:2 bb:a8 orange', 'w-red uno:9 bb:e17 red', 'w-green uno:10 bb:e25 green', 'w-blue uno:11 bb:c26 blue'
  )),
  steps: [
    { id: 'base', parts: ['uno', 'bb'], wires: [], title: L('Get the desk ready', 'Masayı hazırla'),
      why: L('At the end, a cup of milky plastic or a paper lantern over the LED turns the three points of light into one surface.', 'Bitince LED’in üstüne kapatacağın sütlü bir plastik bardak ya da kâğıt fener, üç ışık noktasını tek bir yüzeye dönüştürür.') },
    { id: 'ground', parts: [], wires: ['w-gnd'], title: L('Connect the ground', 'Toprağı bağla'),
      why: L('Everything returns to GND (ground, 0 volts) over the − rail.', 'Her şey − rayı üzerinden GND’ye (toprak, 0 volt) döner.') },
    { id: 'rgb', parts: ['rgb'], wires: ['w-rgb-gnd'], title: L('Three lights in one', 'Bir gövdede üç ışık'),
      why: L('An RGB LED (red, green, blue light-emitting diode) holds three small crystals. Their minus sides are joined at the longest leg, the common cathode. So one black wire is enough for all three.', 'RGB LED (kırmızı, yeşil, mavi ışık yayan diyot) içinde üç küçük kristal taşır. Eksi uçları en uzun bacakta birleşir, buna ortak katot denir. Bu yüzden üçüne tek siyah kablo yeter.'),
      tip: L('The longest leg goes into column 21.', 'En uzun bacak 21. sütuna girer.') },
    { id: 'resistors', parts: ['r-red', 'r-green', 'r-blue'], wires: [], title: L('A resistor for each colour', 'Her renge bir direnç'),
      why: L('Red takes about 2 volts (V), green and blue about 3 V. Behind equal 220 ohm (Ω) resistors red therefore gets more current: about 14 milliamps (mA) instead of 9.', 'Kırmızı yaklaşık 2 volt (V), yeşil ve mavi yaklaşık 3 V alır. Dirençler eşit, 220 ohm (Ω) olduğu için kırmızıdan daha çok akım geçer: 9 yerine yaklaşık 14 miliamper (mA).') },
    { id: 'button', parts: ['button'], wires: ['w-button-gnd', 'w-button'], title: L('The button', 'Buton'),
      why: L('Pressing joins pin 2 with GND. A resistor inside the Uno holds the pin at 5 V the rest of the time.', 'Basınca 2 numaralı pin GND ile birleşir. Diğer zamanlarda Uno’nun içindeki bir direnç pini 5 V’ta tutar.') },
    { id: 'signals', parts: [], wires: ['w-red', 'w-green', 'w-blue'], title: L('Three colour wires', 'Üç renk kablosu'),
      why: L('Pins 9, 10 and 11 carry the ~ sign: they can switch so quickly that the eye sees brightness steps.', '9, 10 ve 11 numaralı pinlerde ~ işareti vardır: o kadar hızlı açılıp kapanırlar ki göz bunu parlaklık basamağı olarak görür.') }
  ],
  code: `//@ names
const int RED_PIN = 9;
const int GREEN_PIN = 10;
const int BLUE_PIN = 11;
const int BUTTON_PIN = 2;
const int STEP_MS = 6;       // time for one colour step
const int MODES = 4;         // rainbow, candle, warm white, off

int mode = 0;
int hue = 0;                 // place on the colour circle, 0 to 767
unsigned long lastStep = 0;

//@ show
void show(int red, int green, int blue) {
  analogWrite(RED_PIN, red);
  analogWrite(GREEN_PIN, green);
  analogWrite(BLUE_PIN, blue);
}

void setup() {
  pinMode(RED_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(BLUE_PIN, OUTPUT);
  pinMode(BUTTON_PIN, INPUT_PULLUP);
}

//@ rainbow
void rainbow() {
  if (millis() - lastStep < STEP_MS) return;
  lastStep = millis();
  hue = (hue + 1) % 768;
  int up = hue % 256;         // the next colour rises
  int down = 255 - up;        // the last one falls
  if (hue < 256) show(down, up, 0);
  else if (hue < 512) show(0, down, up);
  else show(up, 0, down);
}

//@ candle
void candle() {
  if (millis() - lastStep < 70) return;
  lastStep = millis();
  int light = random(120, 256);
  show(light, light / 4, 0);
}

//@ loop
void loop() {
  static bool last = HIGH;
  bool now = digitalRead(BUTTON_PIN);
  if (last == HIGH && now == LOW) {
    mode = (mode + 1) % MODES;
    delay(30);                // the contacts bounce that long
  }
  last = now;

  if (mode == 0) rainbow();
  if (mode == 1) candle();
  if (mode == 2) show(255, 110, 25);
  if (mode == 3) show(0, 0, 0);
}
`,
  chunks: [
    { id: 'names', focus: ['rgb', 'button'], title: L('Pins, modes and a place', 'Pinler, modlar ve bir konum'),
      explain: L('`mode` says which of the four programs is running. `hue` is the place on a circle of 768 colours: from red over green and blue back to red.', '`mode` dört programdan hangisinin çalıştığını söyler. `hue`, 768 renkli bir çember üzerindeki konumdur: kırmızıdan yeşile, maviye ve yeniden kırmızıya.'),
      gaps: [{ text: '11', nth: 1, hint: L('The blue wire starts there.', 'Mavi kablo oradan başlar.') }, { text: '4', nth: 1, hint: L('Count the programs in the comment.', 'Yorumdaki programları say.') }] },
    { id: 'show', focus: ['rgb'], title: L('Mix a colour', 'Renk karıştır'),
      explain: L('`show` sets the three brightness values, each from 0 to 255. Your eye has receptors for red, green and blue light; the brain makes one colour out of their relation. `show(255, 255, 0)` looks yellow, although no yellow light is there.', '`show` üç parlaklık değerini ayarlar, her biri 0 ile 255 arasındadır. Gözünde kırmızı, yeşil ve mavi ışık için ayrı algılayıcılar var; beyin bunların oranından tek renk oluşturur. `show(255, 255, 0)`, ortada sarı ışık olmadığı hâlde sarı görünür.'),
      gaps: [{ text: 'blue', nth: 2, hint: L('Which value belongs to `BLUE_PIN`?', '`BLUE_PIN` için hangi değer gerekir?') }] },
    { id: 'rainbow', focus: ['r-red', 'r-green', 'r-blue'], title: L('Once around the circle', 'Çemberde bir tur'),
      explain: L('In every third of the circle one colour falls while the next rises. `%` gives the remainder of a division: after 767 comes 0 again, without an `if`.', 'Çemberin her üçte birinde bir renk azalırken sıradaki artar. `%` bölmeden kalanı verir: 767’den sonra `if` kullanmadan yeniden 0 gelir.'),
      gaps: [{ text: '768', nth: 1, hint: L('Three times 256.', '256’nın üç katı.') }, { text: '255 - up', nth: 1, hint: L('What one gains, the other loses.', 'Birinin kazandığını öteki kaybeder.') }] },
    { id: 'candle', focus: ['rgb'], title: L('A candle', 'Mum ışığı'),
      explain: L('A flame flickers without a rhythm. `random(120, 256)` picks a new brightness every 70 milliseconds. Green gets a quarter of red: together they give the orange of a flame.', 'Alevin titremesinde düzen yoktur. `random(120, 256)` her 70 milisaniyede yeni bir parlaklık seçer. Yeşil, kırmızının dörtte biri kadardır; ikisi birlikte alevin turuncusunu verir.'),
      gaps: [{ text: 'light / 4', nth: 1, hint: L('A quarter of the red value.', 'Kırmızı değerin dörtte biri.') }] },
    { id: 'loop', focus: ['button'], title: L('Change the program', 'Programı değiştir'),
      explain: L('Only the moment when the input falls from HIGH to LOW counts as a press. Without comparing with `last`, a held button would run through all modes in a flash.', 'Yalnızca girişin HIGH’dan LOW’a düştüğü an basış sayılır. `last` ile karşılaştırma olmasaydı basılı tutulan buton bütün modları bir anda gezerdi.'),
      gaps: [{ text: 'mode + 1', nth: 1, hint: L('The next program.', 'Sıradaki program.') }] }
  ],
  play: [
    { idle: true, do: L('Watch red, green and blue each have their turn.', 'Kırmızının, yeşilin ve mavinin sırayla öne çıkmasını izle.'), check: (sim, mem) => { const { r, g, b } = sim.state('rgb'); if (g > 0.3 && g > 2 * r && g > 2 * b) mem.g = 1; if (b > 0.3 && b > 2 * r && b > 2 * g) mem.b = 1; return !!(mem.g && mem.b && r > 2 * b && r > 2 * g); } },
    { do: L('Press the button: the lamp flickers like a candle.', 'Butona bas: lamba mum gibi titrer.'), check: (sim, mem) => { const { r, b } = sim.state('rgb'); if (sim.state('button').down) mem.p = 1; if (mem.p && r > 0.2 && b < 0.01) { if (Math.abs(r - (mem.r || 0)) > 0.03) mem.n = (mem.n || 0) + 1; mem.r = r; } return mem.n >= 6; } },
    { do: L('Press on until the lamp is off.', 'Lamba sönene kadar basmaya devam et.'), check: (sim, mem) => { const { r, g, b } = sim.state('rgb'); if (sim.state('button').down) mem.p = 1; mem.n = mem.p && r + g + b < 0.01 ? (mem.n || 0) + 1 : 0; return mem.n > 5; } }
  ],
  script: { ms: 11000, actions: [5600, 8000, 9500].flatMap(t => [{ at: t, set: 'button', key: 'down', value: true }, { at: t + 160, set: 'button', key: 'down', value: false }]) },
  tune: [{ name: 'STEP_MS', min: 1, max: 40, step: 1, unit: 'ms', label: L('Time per colour step', 'Renk adımı başına süre') }],
  challenges: [
    { ...L('Add your own colour as a fifth mode.', 'Beşinci mod olarak kendi rengini ekle.'), hint: L('`MODES` becomes 5, and one more `if` line calls `show`.', '`MODES` 5 olur, bir `if` satırı daha `show` çağırır.') },
    { ...L('The lamp should switch off softly instead of at once.', 'Lamba birden değil, yavaşça sönsün.'), hint: L('Count a brightness down and multiply the three values with it.', 'Bir parlaklık değerini geriye say, üç değeri onunla çarp.') },
    { ...L('Let a knob choose the colour.', 'Rengi bir düğme seçsin.'), hint: L('In `rainbow`, calculate the place directly: `hue = map(analogRead(A0), 0, 1023, 0, 767);`', '`rainbow` içinde konumu doğrudan hesapla: `hue = map(analogRead(A0), 0, 1023, 0, 767);`') }
  ],
  trouble: [
    { q: L('Dark where it should be bright, and the other way round.', 'Parlak olması gereken yerde sönük, sönük olması gerekende parlak.'), a: L('Your LED has a common anode: the longest leg belongs to 5 V. Then write `255 - red` and so on in `show`.', 'LED’in ortak anotlu: en uzun bacak 5 V’a gider. O zaman `show` içinde `255 - red` gibi ters değerler yaz.') },
    { q: L('Green and blue are swapped.', 'Yeşil ile mavi yer değiştirmiş.'), a: L('The order of the legs differs between makers. Swap the wires at pins 10 and 11.', 'Bacak sırası üreticiye göre değişir. 10 ve 11 numaralı pinlerdeki kabloların yerini değiştir.') },
    { q: L('White looks reddish.', 'Beyaz kırmızımsı görünüyor.'), a: L('Red gets more current than the others. Lower the red value or give red a 330 Ω resistor.', 'Kırmızıdan diğerlerinden çok akım geçer. Kırmızı değerini düşür ya da kırmızıya 330 Ω’luk direnç tak.') }
  ]
};
