import { D, UNO, BB, L, at, mat, wires } from '../kit.mjs';

const text = sim => String.fromCharCode(...sim.state('lcd').cells);
export default {
  id: 'reaction-game', board: 'uno', level: 2, minutes: 40,
  title: L('Reaction game', 'Refleks oyunu'),
  tagline: L('Press as soon as the light comes on. The display shows your time in milliseconds.', 'Işık yanar yanmaz bas. Ekran süreni milisaniye olarak gösterir.'),
  learn: [
    L('How a button works without its own resistor', 'Bir butonun ayrı bir direnç olmadan nasıl çalıştığı'),
    L('How a game remembers what it is waiting for', 'Bir oyunun neyi beklediğini nasıl hatırladığı'),
    L('How chance gets into a program', 'Bir programa rastgeleliğin nasıl girdiği')
  ],
  diagram: D([
    UNO, BB, mat('lcd', 'lcd1602', 4, 'above'), at('button', 'button', 'f20'), at('r1', 'resistor', 'b6', { ohms: 220 }), at('lamp', 'led', 'd9', { color: 'green' })
  ], wires(
    'w-5v uno:5V bb:tp2 red', 'w-gnd uno:GND.1 bb:tn3 black', 'w-gnd-low uno:GND.2 bb:bn3 black',
    'w-lcd-gnd lcd:GND bb:tn4 black', 'w-lcd-5v lcd:VCC bb:tp5 red', 'w-sda uno:SDA lcd:SDA blue', 'w-scl uno:SCL lcd:SCL yellow',
    'w-lamp-gnd bb:a10 bb:bn10 black', 'w-lamp uno:9 bb:d6 green', 'w-button-gnd bb:a22 bb:bn22 black', 'w-button uno:2 bb:a20 orange'
  )),
  steps: [
    { id: 'base', parts: ['uno', 'bb'], wires: [], title: L('Get the desk ready', 'Masayı hazırla'),
      why: L('A light, a button and a display. Leave room in front of the button, your finger has to be fast.', 'Bir ışık, bir buton, bir ekran. Butonun önünü boş bırak, parmağının hızlı olması gerekecek.') },
    { id: 'rails', parts: [], wires: ['w-5v', 'w-gnd', 'w-gnd-low'], title: L('Power on the rails', 'Raylara güç ver'),
      why: L('5 volts (V) are needed only on the upper side, for the display. GND (ground, 0 V) is needed on both sides, and the two − rails are not joined inside.', '5 volt (V) yalnızca üst kenarda, ekran için gerekir. GND (toprak, 0 V) iki kenarda da gerekir ve iki − rayı içeride birbirine bağlı değildir.') },
    { id: 'display', parts: ['lcd'], wires: ['w-lcd-gnd', 'w-lcd-5v', 'w-sda', 'w-scl'], title: L('The display', 'Ekran'),
      why: L('The LCD (liquid crystal display) gets its text over two wires: SDA carries the data, SCL the clock.', 'LCD (sıvı kristal ekran) yazıları iki kablodan alır: SDA veriyi, SCL saat sinyalini taşır.') },
    { id: 'lamp', parts: ['r1', 'lamp'], wires: ['w-lamp-gnd', 'w-lamp'], title: L('The start signal', 'Başla işareti'),
      why: L('An LED (light-emitting diode) reaches full brightness in far less than a thousandth of a second. A filament lamp would steal about a tenth of a second from you.', 'LED (ışık yayan diyot) saniyenin binde birinden çok daha kısa sürede tam parlaklığa ulaşır. Telli bir ampul senden saniyenin yaklaşık onda birini çalardı.') },
    { id: 'button', parts: ['button'], wires: ['w-button-gnd', 'w-button'], title: L('The button', 'Buton'),
      why: L('Pressing joins pin 2 with GND. While nobody presses, a resistor inside the Uno (about 35,000 ohms) pulls the pin up to 5 V. So pressed means 0 V.', 'Basınca 2 numaralı pin GND ile birleşir. Kimse basmazken Uno’nun içindeki bir direnç (yaklaşık 35.000 ohm) pini 5 V’a çeker. Yani basılı demek 0 V demektir.'),
      tip: L('The button must sit across the gap in the middle, or its legs are joined all the time.', 'Buton ortadaki boşluğun iki yanına oturmalı, yoksa bacakları hep birbirine bağlı kalır.') }
  ],
  code: `//@ names
#include <LiquidCrystal_I2C.h>

const int BUTTON_PIN = 2;
const int LAMP_PIN = 9;
const int WAIT_MIN = 1000;    // shortest wait in ms
const int WAIT_MAX = 3000;    // longest wait in ms

LiquidCrystal_I2C lcd(0x27, 16, 2);

//@ states
enum State { READY, WAITING, GO };
State state = READY;
unsigned long lightTime = 0;   // when the lamp comes on
unsigned long best = 9999;

//@ helpers
void show(const char* first, const char* second) {
  lcd.clear();
  lcd.print(first);
  lcd.setCursor(0, 1);
  lcd.print(second);
}

// true exactly once per press
bool pressed() {
  static bool last = HIGH;
  static unsigned long changed = 0;
  bool now = digitalRead(BUTTON_PIN);
  if (now == last || millis() - changed < 30) return false;
  last = now;
  changed = millis();
  return now == LOW;
}

//@ setup
void setup() {
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  pinMode(LAMP_PIN, OUTPUT);
  lcd.init();
  lcd.backlight();
  show("Reaction game", "Press to start");
}

//@ wait
void loop() {
  bool press = pressed();

  if (state == READY && press) {
    randomSeed(micros());
    lightTime = millis() + random(WAIT_MIN, WAIT_MAX);
    show("Wait for the", "light ...");
    state = WAITING;
  } else if (state == WAITING && press) {
    show("Too early!", "Press to retry");
    state = READY;
  } else if (state == WAITING && millis() >= lightTime) {
    digitalWrite(LAMP_PIN, HIGH);
    lightTime = millis();
    state = GO;

//@ result
  } else if (state == GO && press) {
    unsigned long time = millis() - lightTime;
    digitalWrite(LAMP_PIN, LOW);
    if (time < best) best = time;
    show("You:  ", "Best: ");
    lcd.setCursor(6, 0);
    lcd.print(time);
    lcd.print(" ms");
    lcd.setCursor(6, 1);
    lcd.print(best);
    lcd.print(" ms");
    state = READY;
  }
}
`,
  chunks: [
    { id: 'names', focus: ['button', 'lamp'], title: L('Pins and waiting time', 'Pinler ve bekleme süresi'),
      explain: L('The light comes on after 1 to 3 seconds (1000 to 3000 milliseconds, ms). If the time were always the same, you would learn it and press by rhythm.', 'Işık 1 ile 3 saniye (1000 ile 3000 milisaniye, ms) arasında bir sürede yanar. Süre hep aynı olsaydı onu öğrenir, ritme göre basardın.'),
      gaps: [{ text: '3000', nth: 1, hint: L('Three seconds in milliseconds.', 'Üç saniye, milisaniye olarak.') }] },
    { id: 'states', focus: ['uno'], title: L('Three situations', 'Üç durum'),
      explain: L('The same button means different things at different moments. `enum` gives the three situations names: ready to start, waiting for the light, light is on. The variable `state` holds the current one.', 'Aynı buton farklı anlarda farklı anlama gelir. `enum` üç duruma isim verir: başlamaya hazır, ışığı bekliyor, ışık yandı. `state` değişkeni o anki durumu tutar.'),
      gaps: [{ text: 'READY', nth: 2, hint: L('In which of the three does the game begin?', 'Oyun üç durumdan hangisiyle başlar?') }] },
    { id: 'helpers', focus: ['button', 'lcd'], title: L('Two helpers', 'İki yardımcı'),
      explain: L('`show` writes both rows. `pressed` answers “was the button pressed right now?”. The metal contacts bounce for a few milliseconds after touching, so changes within 30 ms of the last one are ignored. `static` variables keep their value between two calls.', '`show` iki satırı birden yazar. `pressed` “butona tam şimdi mi basıldı?” sorusunu yanıtlar. Metal kontaklar değdikten sonra birkaç milisaniye sekerek açılıp kapanır; son değişiklikten sonraki 30 ms içindeki değişiklikler bu yüzden sayılmaz. `static` değişkenler iki çağrı arasında değerini korur.'),
      gaps: [{ text: '30', nth: 1, hint: L('Milliseconds until the contacts are quiet.', 'Kontaklar durulana kadar geçen milisaniye.') }, { text: 'LOW', nth: 1, hint: L('Pressed joins the pin with GND.', 'Basınca pin GND ile birleşir.') }] },
    { id: 'setup', focus: ['button', 'lcd'], title: L('Start position', 'Başlangıç'),
      explain: L('`INPUT_PULLUP` switches the resistor inside the chip on. Without it the pin would float while nobody presses and report random presses.', '`INPUT_PULLUP` çipin içindeki direnci devreye alır. O olmadan, kimse basmazken pin boşta kalır ve rastgele basışlar bildirir.'),
      gaps: [{ text: 'INPUT_PULLUP', nth: 1, hint: L('An input with the inner resistor to 5 V.', 'İç direnci 5 V’a bağlı bir giriş.') }] },
    { id: 'wait', focus: ['lamp', 'button'], title: L('Chance and cheating', 'Rastgelelik ve erken basanlar'),
      explain: L('`random` calculates numbers from a starting value. The microseconds at the moment of your press are different every time, so they make a good start. Pressing while the light is still off leads to “Too early!”. No `delay` is used: during a `delay` the button would not be noticed.', '`random` sayıları bir başlangıç değerinden hesaplar. Bastığın andaki mikrosaniye her seferinde farklıdır, bu yüzden iyi bir başlangıç değeridir. Işık yanmadan basarsan “Too early!” (çok erken) yazar. `delay` kullanılmıyor, çünkü `delay` sırasında buton fark edilmezdi.'),
      gaps: [{ text: 'WAIT_MAX', nth: 1, hint: L('From the shortest to the longest time.', 'En kısa süreden en uzun süreye.') }, { text: 'HIGH', nth: 1, hint: L('The light goes on.', 'Işık yanıyor.') }] },
    { id: 'result', focus: ['lcd'], title: L('Stop the clock', 'Saati durdur'),
      explain: L('Now minus the moment of the light is your time. If it is shorter than the best so far, it becomes the new record.', 'Şu an eksi ışığın yandığı an, senin süren. Şimdiye kadarki en iyi süreden kısaysa yeni rekor olur.'),
      gaps: [{ text: 'millis() - lightTime', nth: 1, hint: L('Now minus the start.', 'Şu an eksi başlangıç.') }] }
  ],
  play: [
    { do: L('Press to start, wait for the green light, then press again.', 'Başlamak için bas, yeşil ışığı bekle, sonra yeniden bas.'), check: sim => /You:\s+\d+ ms/.test(text(sim)) },
    { do: L('Try to cheat: press before the light comes on.', 'Hile yapmayı dene: ışık yanmadan bas.'), check: sim => /Too early/.test(text(sim)) }
  ],
  script: { ms: 8500, actions: [700, 4000, 6300, 6900].flatMap(t => [{ at: t, set: 'button', key: 'down', value: true }, { at: t + 140, set: 'button', key: 'down', value: false }]) },
  tune: [
    { name: 'WAIT_MIN', min: 300, max: 2500, step: 100, unit: 'ms', label: L('Shortest wait', 'En kısa bekleme') },
    { name: 'WAIT_MAX', min: 3000, max: 9000, step: 500, unit: 'ms', label: L('Longest wait', 'En uzun bekleme') }
  ],
  challenges: [
    { ...L('Compare your ear with your eye: add a buzzer that beeps instead of the light.', 'Kulağını gözünle karşılaştır: ışık yerine öten bir buzzer ekle.'), hint: L('Most people react about 30 to 40 ms faster to sound.', 'Çoğu insan sese yaklaşık 30–40 ms daha hızlı tepki verir.') },
    { ...L('Show the average of five rounds.', 'Beş turun ortalamasını göster.'), hint: L('Add the times up and count the rounds.', 'Süreleri topla, turları say.') },
    { ...L('Two players, two buttons: who was faster?', 'İki oyuncu, iki buton: kim daha hızlıydı?'), hint: L('A second button on pin 3. Give `pressed` the pin as a value.', '3 numaralı pine ikinci buton. `pressed` fonksiyonuna pini değer olarak ver.') }
  ],
  trouble: [
    { q: L('The game reacts without anyone pressing.', 'Kimse basmadan oyun tepki veriyor.'), a: L('The button has to sit across the middle gap. Turned by 90 degrees, two legs that always belong together would join pin 2 and GND.', 'Buton orta boşluğun iki yanına oturmalı. 90 derece dönük takılırsa hep birbirine bağlı olan iki bacak, pin 2 ile GND’yi birleştirir.') },
    { q: L('Pressing does nothing.', 'Basınca hiçbir şey olmuyor.'), a: L('Press the button firmly into the board, all four legs. Then check that the orange wire is in column 20 and the black one in column 22.', 'Butonun dört bacağını da sıkıca bastır. Sonra turuncu kablonun 20., siyah kablonun 22. sütunda olduğuna bak.') },
    { q: L('The display is lit but empty.', 'Ekran aydınlık ama boş.'), a: L('Turn the blue contrast screw on the back. If nothing appears, try the address 0x3F.', 'Arkadaki mavi kontrast vidasını çevir. Yine bir şey çıkmazsa 0x3F adresini dene.') }
  ]
};
