import { D, UNO, BB, L, at, mat, wires } from '../kit.mjs';

const press = (from, keys, gap = 260) => [...keys].flatMap((k, i) => [{ at: from + i * gap, set: 'pad', key: 'key', value: k }, { at: from + i * gap + 130, set: 'pad', key: 'key', value: null }]);
export default {
  id: 'safe', board: 'uno', level: 3, minutes: 60,
  title: L('Safe with a code', 'Şifreli kasa'),
  tagline: L('Four digits move the bolt. After three wrong tries the keypad is locked for a while.', 'Dört rakam sürgüyü açar. Üç yanlış denemeden sonra tuş takımı bir süre kilitlenir.'),
  learn: [
    L('How 16 keys manage with 8 wires', '16 tuşa 8 kablonun nasıl yettiği'),
    L('How to collect and compare characters', 'Karakterlerin nasıl toplanıp karşılaştırıldığı'),
    L('Why a waiting time protects better than a longer code', 'Bekleme süresinin şifreyi neden bu kadar iyi koruduğu')
  ],
  diagram: D([
    UNO, BB, mat('pad', 'keypad', 8, 'above'), mat('bolt', 'servo', 9, 'below'),
    at('r-red', 'resistor', 'b5', { ohms: 220 }), at('red', 'led', 'd8', { color: 'red' }), at('r-green', 'resistor', 'b13', { ohms: 220 }), at('green', 'led', 'd16', { color: 'green' }),
    at('buzzer', 'buzzer', 'e24', { kind: 'passive' }), at('r-buzzer', 'resistor', 'b23', { ohms: 220 })
  ], wires(
    'w-5v uno:5V bb:bp2 red', 'w-gnd uno:GND.1 bb:bn3 black',
    ...['R1', 'R2', 'R3', 'R4', 'C1', 'C2', 'C3', 'C4'].map((p, i) => `w-${p.toLowerCase()} uno:${9 - i} pad:${p} ${['orange', 'orange', 'orange', 'orange', 'blue', 'blue', 'blue', 'blue'][i]}`),
    'w-bolt uno:10 bolt:SIG yellow', 'w-bolt-5v bolt:V+ bb:bp10 red', 'w-bolt-gnd bolt:GND bb:bn11 black',
    'w-red-gnd bb:a9 bb:bn9 black', 'w-green-gnd bb:a17 bb:bn17 black', 'w-red uno:13 bb:e5 red', 'w-green uno:12 bb:e13 green', 'w-buzzer-gnd bb:a24 bb:bn24 black', 'w-buzzer uno:11 bb:a23 purple'
  )),
  steps: [
    { id: 'base', parts: ['uno', 'bb'], wires: [], title: L('Get the desk ready', 'Masayı hazırla'),
      why: L('This project uses twelve pins. Work through it step by step and tick off each wire.', 'Bu proje on iki pin kullanır. Adım adım ilerle, taktığın her kabloyu işaretle.') },
    { id: 'rails', parts: [], wires: ['w-5v', 'w-gnd'], title: L('Power on the rails', 'Raylara güç ver'),
      why: L('The servo needs 5 volts (V), everything needs GND (ground, 0 V).', 'Servoya 5 volt (V), hepsine GND (toprak, 0 V) gerekir.') },
    { id: 'rows', parts: ['pad'], wires: ['w-r1', 'w-r2', 'w-r3', 'w-r4'], title: L('Keypad: the four rows', 'Tuş takımı: dört satır'),
      why: L('The keys sit at the crossings of four row wires and four column wires. A pressed key joins its row with its column.', 'Tuşlar, dört satır kablosu ile dört sütun kablosunun kesiştiği yerlerdedir. Basılan tuş kendi satırını kendi sütunuyla birleştirir.') },
    { id: 'columns', parts: [], wires: ['w-c1', 'w-c2', 'w-c3', 'w-c4'], title: L('Keypad: the four columns', 'Tuş takımı: dört sütun'),
      why: L('The library sets one line after the other to 0 V and looks where the 0 V comes out again. Line and exit together give the key. One round takes far less than a hundredth of a second.', 'Kütüphane hatları sırayla 0 V’a çeker ve 0 V’un nereden çıktığına bakar. Çekilen hat ile çıkış birlikte tuşu verir. Bir tur saniyenin yüzde birinden çok daha kısa sürer.') },
    { id: 'bolt', parts: ['bolt'], wires: ['w-bolt-gnd', 'w-bolt-5v', 'w-bolt'], title: L('The bolt', 'Sürgü'),
      why: L('The servo turns its arm to a given angle and holds it there. Closed is 0 degrees, open is 90.', 'Servo kolunu verilen açıya çevirir ve orada tutar. 0 derece kapalı, 90 derece açık.') },
    { id: 'lamps', parts: ['r-red', 'red', 'r-green', 'green'], wires: ['w-red-gnd', 'w-green-gnd', 'w-red', 'w-green'], title: L('Closed or open', 'Kapalı mı, açık mı'),
      why: L('Two LEDs (light-emitting diodes) with 220 ohm (Ω) resistors show the state from a distance.', '220 ohm’luk (Ω) dirençleriyle iki LED (ışık yayan diyot), durumu uzaktan gösterir.') },
    { id: 'buzzer', parts: ['buzzer', 'r-buzzer'], wires: ['w-buzzer-gnd', 'w-buzzer'], title: L('The buzzer', 'Buzzer'),
      why: L('A short click for every key tells your finger that the press has arrived. You do not have to look.', 'Her tuştaki kısa ses, basışın ulaştığını parmağına bildirir. Bakman gerekmez.') }
  ],
  code: `//@ names
#include <Keypad.h>
#include <Servo.h>

const char SECRET[] = "2580";      // your code
const int CODE_LENGTH = 4;
const int MAX_TRIES = 3;
const int BLOCK_SECONDS = 4;

const int BOLT_PIN = 10;
const int BUZZER_PIN = 11;
const int GREEN_PIN = 12;
const int RED_PIN = 13;

//@ keypad
const byte ROWS = 4;
const byte COLS = 4;
char keys[ROWS][COLS] = {
  {'1', '2', '3', 'A'},
  {'4', '5', '6', 'B'},
  {'7', '8', '9', 'C'},
  {'*', '0', '#', 'D'}
};
byte rowPins[ROWS] = {9, 8, 7, 6};
byte colPins[COLS] = {5, 4, 3, 2};
Keypad pad = Keypad(makeKeymap(keys), rowPins, colPins, ROWS, COLS);

//@ setup
Servo bolt;
String typed = "";
int wrong = 0;

void setOpen(bool open) {
  bolt.write(open ? 90 : 0);
  digitalWrite(GREEN_PIN, open);
  digitalWrite(RED_PIN, !open);
}

void setup() {
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(RED_PIN, OUTPUT);
  bolt.attach(BOLT_PIN);
  setOpen(false);
}

//@ block
void blockKeypad() {
  for (int i = 0; i < BLOCK_SECONDS * 2; i++) {
    digitalWrite(RED_PIN, i % 2);
    tone(BUZZER_PIN, 220, 120);
    delay(500);
  }
  digitalWrite(RED_PIN, HIGH);
  wrong = 0;
}

//@ check
void checkCode() {
  if (typed == SECRET) {
    wrong = 0;
    setOpen(true);
    tone(BUZZER_PIN, 1319, 300);       // a high, friendly tone
  } else {
    wrong++;
    tone(BUZZER_PIN, 165, 400);        // a low hum
    if (wrong == MAX_TRIES) blockKeypad();
  }
  typed = "";
}

//@ loop
void loop() {
  char key = pad.getKey();
  if (!key) return;                    // nothing new
  tone(BUZZER_PIN, 880, 30);
  if (key == '#') {
    setOpen(false);                    // lock again
    typed = "";
  } else if (key == '*') {
    typed = "";                        // start again
  } else {
    typed += key;
    if (typed.length() == CODE_LENGTH) checkCode();
  }
}
`,
  chunks: [
    { id: 'names', focus: ['bolt', 'buzzer'], title: L('Code and rules', 'Şifre ve kurallar'),
      explain: L('`SECRET` is a chain of characters, not a number: 0258 would lose its first zero as a number. A four-digit code has 10,000 possibilities.', '`SECRET` bir sayı değil, karakter dizisidir: 0258 sayı olsaydı baştaki sıfırını kaybederdi. Dört haneli bir şifrenin 10.000 olasılığı vardır.'),
      gaps: [{ text: '"2580"', nth: 1, hint: L('Four digits in straight quotation marks: the middle column of the keypad from top to bottom.', 'Düz tırnak içinde dört rakam: tuş takımının orta sütunu, yukarıdan aşağı.') }] },
    { id: 'keypad', focus: ['pad'], title: L('The map of the keys', 'Tuşların haritası'),
      explain: L('The table looks like the keypad itself. With the row and column pins the library knows which character belongs to which crossing. Single quotation marks stand for exactly one character.', 'Tablo tuş takımının kendisi gibi görünür. Satır ve sütun pinleriyle kütüphane, hangi kesişimin hangi karaktere ait olduğunu bilir. Tek tırnak tam olarak bir karakter demektir.'),
      gaps: [{ text: '5, 4, 3, 2', nth: 1, hint: L('The pins of the four blue wires, from C1 to C4.', 'Dört mavi kablonun pinleri, C1’den C4’e.') }] },
    { id: 'setup', focus: ['bolt', 'red', 'green'], title: L('One function for the door', 'Kapı için tek fonksiyon'),
      explain: L('`setOpen` moves bolt and lights together, so they can never contradict each other. `open ? 90 : 0` means: if open, then 90, otherwise 0.', '`setOpen` sürgüyü ve ışıkları birlikte değiştirir, böylece hiç çelişmezler. `open ? 90 : 0` şu demektir: açıksa 90, değilse 0.'),
      gaps: [{ text: 'open ? 90 : 0', nth: 1, hint: L('Question mark and colon: 90 when open, otherwise 0.', 'Soru işareti ve iki nokta: açıksa 90, değilse 0.') }] },
    { id: 'block', focus: ['red', 'buzzer'], title: L('Make guessing slow', 'Tahmin etmeyi yavaşlat'),
      explain: L('Here the waiting `delay` is wanted: while it runs, no key is read. With 4 seconds after every three tries, someone who tests all 10,000 codes would spend almost four hours on waiting alone.', 'Burada `delay` ile beklemek tam istediğimiz şey: o sırada tuşlar okunmaz. Her üç denemede 4 saniye bekleyince, 10.000 şifrenin hepsini deneyen biri yalnızca beklemeye neredeyse dört saat harcar.'),
      gaps: [{ text: 'i % 2', nth: 1, hint: L('Alternates between 0 and 1.', 'Sırayla 0 ve 1 olur.') }] },
    { id: 'check', focus: ['bolt'], title: L('Right or wrong?', 'Doğru mu, yanlış mı?'),
      explain: L('`==` compares the whole chain, character by character. Afterwards `typed` is emptied in both cases, ready for the next try.', '`==` diziyi karakter karakter karşılaştırır. Ardından iki durumda da `typed` boşaltılır, sıradaki denemeye hazır olur.'),
      gaps: [{ text: 'typed == SECRET', nth: 1, hint: L('Two equals signs compare.', 'İki eşittir işareti karşılaştırır.') }, { text: 'MAX_TRIES', nth: 1, hint: L('After how many mistakes?', 'Kaç hatadan sonra?') }] },
    { id: 'loop', focus: ['pad'], title: L('Collect the keys', 'Tuşları topla'),
      explain: L('`getKey` reports each press once. `#` closes the safe, `*` clears a mistake, everything else is added to the end of `typed`.', '`getKey` her basışı bir kez bildirir. `#` kasayı kapatır, `*` yanlış tuşlamayı siler, geri kalan her tuş `typed` dizisinin sonuna eklenir.'),
      gaps: [{ text: "'#'", nth: 1, hint: L('The key for closing, in single quotation marks.', 'Kapatma tuşu, tek tırnak içinde.') }] }
  ],
  play: [
    { do: L('Open the safe with 2 5 8 0.', 'Kasayı 2 5 8 0 ile aç.'), check: sim => sim.state('bolt').angle > 80 && sim.state('green').b > 0.3 },
    { do: L('Lock it with #.', '# ile kilitle.'), check: (sim, mem) => { const { angle } = sim.state('bolt'); if (angle > 80 && sim.state('green').b > 0.3) mem.open = true; return !!mem.open && angle < 10 && sim.state('red').b > 0.3; } },
    { do: L('Enter a wrong code three times and see what happens.', 'Üç kez yanlış şifre gir ve ne olduğuna bak.'), check: (sim, mem) => { const on = sim.state('red').b > 0.3; if (on !== mem.on && sim.state('green').b < 0.1) mem.n = (mem.n || 0) + 1; mem.on = on; return mem.n >= 7; } }
  ],
  script: { ms: 11500, actions: [...press(700, '2580'), ...press(2900, '#'), ...press(4000, '111122223333', 250)] },
  tune: [
    { name: 'BLOCK_SECONDS', min: 1, max: 30, step: 1, unit: 's', label: L('Locked for', 'Kilitli kalma süresi') },
    { name: 'MAX_TRIES', min: 1, max: 6, step: 1, unit: '', label: L('Tries allowed', 'İzin verilen deneme') }
  ],
  challenges: [
    { ...L('Let the safe close by itself after ten seconds.', 'Kasa on saniye sonra kendiliğinden kapansın.'), hint: L('Remember the time of opening and check it in `loop()`, before `getKey`.', 'Açılma zamanını sakla ve `loop()` içinde, `getKey` satırından önce kontrol et.') },
    { ...L('Double the waiting time after every lock.', 'Her kilitlenmeden sonra bekleme süresi iki katına çıksın.'), hint: L('Make a variable out of the constant and multiply it by 2.', 'Sabiti değişkene çevir ve 2 ile çarp.') },
    { ...L('Change the code from the keypad, and keep it without power.', 'Şifreyi tuş takımından değiştir, güç kesilince de kalsın.'), hint: L('The EEPROM library writes into a memory that survives without power.', 'EEPROM kütüphanesi, güç olmadan da saklanan bir belleğe yazar.') }
  ],
  trouble: [
    { q: L('Every key gives a wrong character.', 'Her tuş yanlış karakter veriyor.'), a: L('The connector is the wrong way round, or shifted by one pin. Seen from the front, the left wire of the keypad is row 1.', 'Fiş ters ya da bir pin kaymış takılmış. Önden bakınca tuş takımının en soldaki kablosu 1. satırdır.') },
    { q: L('One whole row or column is dead.', 'Bir satır ya da sütun hiç çalışmıyor.'), a: L('One of the eight wires is loose. The dead row or column tells you which.', 'Sekiz kablodan biri gevşek. Çalışmayan satır ya da sütun hangisi olduğunu söyler.') },
    { q: L('The servo trembles.', 'Servo titriyor.'), a: L('Several hundred milliamps at the start make the voltage dip. A 470 µF (microfarad) capacitor between the rails helps, long leg to +.', 'Kalkışta çekilen birkaç yüz miliamper gerilimi düşürür. Raylar arasına, uzun bacağı + tarafında, 470 µF (mikrofarad) kondansatör koymak yardımcı olur.') }
  ]
};
