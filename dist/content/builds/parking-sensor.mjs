import { D, UNO, BB, L, at, wires } from '../kit.mjs';

const lamp = (id, col, color) => [at(id, 'led', 'e' + col, { color }), at('r-' + id, 'resistor', 'a' + (col + 1), { ohms: 220 }, { rot: 90 })];
export default {
  id: 'parking-sensor', board: 'uno', level: 2, minutes: 40,
  title: L('Parking sensor', 'Park sensörü'),
  tagline: L('Measures the distance to the wall and beeps faster the closer you get.', 'Duvara olan mesafeyi ölçer, sen yaklaştıkça daha hızlı öter.'),
  learn: [
    L('How an echo turns into centimetres', 'Bir yankının nasıl santimetreye çevrildiği'),
    L('How to let two things run at their own pace without `delay()`', '`delay()` kullanmadan iki işin kendi hızında nasıl yürütüldüğü'),
    L('How `map()` turns a distance into a pause', '`map()` fonksiyonunun mesafeyi nasıl bekleme süresine çevirdiği')
  ],
  diagram: D([
    UNO, BB, at('sonar', 'hcsr04', 'b9', { cm: 120 }), ...lamp('green', 20, 'green'), ...lamp('yellow', 23, 'yellow'), ...lamp('red', 26, 'red'),
    at('buzzer', 'buzzer', 'h16', { kind: 'passive' }), at('r-buzzer', 'resistor', 'g18', { ohms: 220 })
  ], wires(
    'w-5v uno:5V bb:bp2 red', 'w-gnd uno:GND.1 bb:bn3 black', 'w-gnd2 uno:GND.2 bb:tn3 black',
    'w-vcc bb:a9 bb:bp9 red', 'w-sgnd bb:a12 bb:bn12 black', 'w-trig uno:9 bb:d10 blue', 'w-echo uno:8 bb:d11 purple',
    'w-bgnd bb:j16 bb:tn16 black', 'w-buzzer uno:6 bb:j21 orange',
    'w-green uno:5 bb:c20 green', 'w-yellow uno:4 bb:c23 yellow', 'w-red uno:3 bb:c26 red'
  )),
  steps: [
    { id: 'base', parts: ['uno', 'bb'], wires: [], title: L('Get the desk ready', 'Masayı hazırla'),
      why: L('This circuit has one sensor and four outputs. A tidy start saves searching later.', 'Bu devrede bir sensör ve dört çıkış var. Düzenli bir başlangıç, sonradan arıza aramayı azaltır.') },
    { id: 'rails', parts: [], wires: ['w-5v', 'w-gnd', 'w-gnd2'], title: L('Power on the rails', 'Raylara güç ver'),
      why: L('The two long sides of the breadboard are not connected to each other. That is why the upper − rail gets its own wire to GND (ground, 0 V).', 'Breadboard’un iki uzun kenarındaki raylar birbirine bağlı değildir. Bu yüzden üstteki − rayı GND’ye (toprak, 0 V) kendi kablosuyla bağlanır.') },
    { id: 'sensor', parts: ['sonar'], wires: ['w-vcc', 'w-sgnd'], title: L('The distance sensor', 'Mesafe sensörü'),
      why: L('One of the two silver cans sends a sound of 40,000 vibrations per second, too high for your ears. The other one listens for the echo. The sensor needs 5 volts (V).', 'İki gümüş silindirden biri saniyede 40.000 titreşimli bir ses gönderir; bu ses kulağın duyamayacağı kadar tizdir. Diğeri yankıyı dinler. Sensör 5 volt (V) ile çalışır.'),
      tip: L('The cans look away from the breadboard, so nothing stands in the way of the sound.', 'Silindirler breadboard’un dışına baksın ki sesin önünde bir şey durmasın.') },
    { id: 'sensor-wires', parts: [], wires: ['w-trig', 'w-echo'], title: L('Ask and answer', 'Soru ve cevap'),
      why: L('A short pulse on TRIG starts one measurement. ECHO then stays at 5 V for as long as the sound is on its way.', 'TRIG pinine gelen kısa bir darbe ölçümü başlatır. Ardından ECHO, ses yolda olduğu sürece 5 V’ta kalır.') },
    { id: 'lamps', parts: ['green', 'r-green', 'yellow', 'r-yellow', 'red', 'r-red'], wires: [], title: L('Three warning lights', 'Üç uyarı ışığı'),
      why: L('Here the resistors stand behind the LEDs (light-emitting diodes) and lead straight to the − rail. The current is the same everywhere in a loop, so it does not matter on which side the resistor sits.', 'Burada dirençler LED’lerden (ışık yayan diyot) sonra gelir ve doğrudan − rayına gider. Akım bir devrenin her noktasında aynıdır, yani direncin hangi tarafta olduğu fark etmez.') },
    { id: 'buzzer', parts: ['buzzer', 'r-buzzer'], wires: ['w-bgnd'], title: L('The buzzer', 'Buzzer'),
      why: L('A passive buzzer has a small membrane that moves once with every change of the voltage. The 220 ohm (Ω) resistor keeps its current below the 20 milliamps (mA) a pin may give.', 'Pasif buzzer’ın içinde, gerilim her değiştiğinde bir kez hareket eden küçük bir zar vardır. 220 ohm’luk (Ω) direnç akımı, bir pinin verebileceği 20 miliamperin (mA) altında tutar.') },
    { id: 'signals', parts: [], wires: ['w-green', 'w-yellow', 'w-red', 'w-buzzer'], title: L('The four outputs', 'Dört çıkış'),
      why: L('Each output has its own pin, so sound and light can change independently.', 'Her çıkışın kendi pini var, böylece ses ve ışık birbirinden bağımsız değişebilir.') }
  ],
  code: `//@ names
const int TRIG_PIN = 9;
const int ECHO_PIN = 8;
const int BUZZER_PIN = 6;
const int GREEN_PIN = 5;
const int YELLOW_PIN = 4;
const int RED_PIN = 3;

const int FAR_CM = 80;     // the beeping starts here
const int NEAR_CM = 10;    // from here on one long tone

//@ setup
int distance = 400;
unsigned long lastPing = 0;
unsigned long lastBeep = 0;

void setup() {
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(YELLOW_PIN, OUTPUT);
  pinMode(RED_PIN, OUTPUT);
}

//@ measure
int measure() {
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long time = pulseIn(ECHO_PIN, HIGH, 25000);  // in microseconds
  if (time == 0) return 400;                   // no echo: nothing there
  return time / 58;
}

//@ lamps
void lamps() {
  digitalWrite(GREEN_PIN, distance < FAR_CM);
  digitalWrite(YELLOW_PIN, distance < FAR_CM / 2);
  digitalWrite(RED_PIN, distance < FAR_CM / 4);
}

//@ beep
void beep() {
  if (distance >= FAR_CM) {
    noTone(BUZZER_PIN);
  } else if (distance <= NEAR_CM) {
    tone(BUZZER_PIN, 1500);
  } else {
    unsigned long pause = map(distance, NEAR_CM, FAR_CM, 100, 900);
    if (millis() - lastBeep >= pause) {
      lastBeep = millis();
      tone(BUZZER_PIN, 1500, 60);              // 60 ms long
    }
  }
}

//@ loop
void loop() {
  if (millis() - lastPing >= 60) {
    lastPing = millis();
    distance = measure();
    lamps();
  }
  beep();
}
`,
  chunks: [
    { id: 'names', focus: ['sonar', 'buzzer'], title: L('Pins and distances', 'Pinler ve mesafeler'),
      explain: L('Six pins and two distances in centimetres (cm). Everything else in the sketch is calculated from them.', 'Altı pin ve santimetre (cm) cinsinden iki mesafe. Programdaki diğer her şey bunlardan hesaplanır.'),
      gaps: [{ text: '9', nth: 1, hint: L('The blue wire to TRIG.', 'TRIG’e giden mavi kablo.') }, { text: '8', nth: 1, hint: L('The purple wire from ECHO.', 'ECHO’dan gelen mor kablo.') }] },
    { id: 'setup', focus: ['uno'], title: L('Memory and directions', 'Hafıza ve yönler'),
      explain: L('The program remembers the last distance and two times. ECHO is the only input: there the sensor talks to the board.', 'Program son mesafeyi ve iki zamanı aklında tutar. Tek giriş ECHO’dur: orada sensör kartla konuşur.'),
      gaps: [{ text: 'INPUT', nth: 1, hint: L('On this pin the board listens.', 'Kart bu pinde dinler.') }] },
    { id: 'measure', focus: ['sonar'], title: L('Measure the echo', 'Yankıyı ölç'),
      explain: L('`pulseIn` measures how long ECHO stays at 5 V, in microseconds. Sound needs about 29 microseconds for one centimetre, and it travels there and back: 58 per centimetre of distance. If no echo comes within 25,000 microseconds, the result is 0.', '`pulseIn`, ECHO’nun kaç mikrosaniye 5 V’ta kaldığını ölçer. Ses bir santimetreyi yaklaşık 29 mikrosaniyede alır ve yolu gidip geri döner: her santimetre mesafe için 58 eder. 25.000 mikrosaniye içinde yankı gelmezse sonuç 0 olur.'),
      gaps: [{ text: '10', nth: 1, hint: L('The start pulse lasts ten microseconds.', 'Başlatma darbesi on mikrosaniye sürer.') }, { text: '58', nth: 1, hint: L('Twice 29.', '29’un iki katı.') }] },
    { id: 'lamps', focus: ['green', 'yellow', 'red'], title: L('Lights as a scale', 'Işıklar cetvel gibi'),
      explain: L('A comparison is either true or false, and `digitalWrite` accepts that directly. The closer the wall, the more comparisons are true: green below 80 cm, yellow below 40, red below 20.', 'Bir karşılaştırma ya doğru ya yanlıştır, `digitalWrite` bunu doğrudan kabul eder. Duvar yaklaştıkça daha çok karşılaştırma doğru olur: 80 cm altında yeşil, 40 altında sarı, 20 altında kırmızı.'),
      gaps: [{ text: 'FAR_CM / 4', nth: 1, hint: L('A quarter of the starting distance.', 'Başlangıç mesafesinin dörtte biri.') }] },
    { id: 'beep', focus: ['buzzer'], title: L('Closer means faster', 'Yaklaştıkça hızlan'),
      explain: L('`map` converts 10–80 cm into a pause of 100–900 milliseconds. A beep starts only when that pause has passed since the last one. The third value of `tone` is the length, so the sound ends by itself.', '`map`, 10–80 cm aralığını 100–900 milisaniyelik bir beklemeye çevirir. Son bipten beri bu süre geçtiyse yeni bip başlar. `tone` fonksiyonunun üçüncü değeri uzunluktur, ses kendiliğinden biter.'),
      gaps: [{ text: 'NEAR_CM', nth: 2, hint: L('The smaller distance comes first.', 'Önce küçük mesafe gelir.') }, { text: 'pause', nth: 2, hint: L('Has this much time passed?', 'Bu kadar zaman geçti mi?') }] },
    { id: 'loop', focus: ['sonar', 'buzzer'], title: L('Two rhythms', 'İki ayrı ritim'),
      explain: L('A new measurement every 60 milliseconds, so that old echoes have died away. `beep()` is called in every round and checks its own clock.', 'Eski yankılar kaybolsun diye 60 milisaniyede bir yeni ölçüm yapılır. `beep()` ise her turda çağrılır ve kendi saatine bakar.'),
      gaps: [{ text: '60', nth: 1, hint: L('Milliseconds between two measurements.', 'İki ölçüm arasındaki milisaniye.') }] }
  ],
  play: [
    { do: L('Bring the obstacle closer than 60 cm: green light and slow beeps.', 'Engeli 60 cm’den yakına getir: yeşil ışık ve yavaş bipler.'), check: (sim, mem) => { if (sim.state('sonar').cm < 60 && sim.state('green').b > 0.3 && sim.state('buzzer').f > 0) mem.ok = true; return !!mem.ok; } },
    { do: L('Go below 10 cm: all three lights and one long tone.', '10 cm’nin altına in: üç ışık birden ve kesintisiz ses.'), check: (sim, mem) => { const all = sim.state('red').b > 0.3 && sim.state('green').b > 0.3 && sim.state('buzzer').f > 0; mem.n = all ? (mem.n || 0) + 1 : 0; return mem.n > 12; } },
    { do: L('Drive away again until it is quiet.', 'Ses kesilene kadar yeniden uzaklaş.'), check: (sim, mem) => { if (sim.state('red').b > 0.3) mem.near = true; return !!mem.near && sim.state('green').b < 0.02 && sim.state('buzzer').f === 0; } }
  ],
  script: { ms: 9000, actions: [[600, 100], [1000, 75], [1800, 55], [2800, 38], [3700, 25], [4500, 14], [5200, 7], [7000, 45], [7600, 100]].map(([t, value]) => ({ at: t, set: 'sonar', key: 'cm', value })) },
  tune: [
    { name: 'FAR_CM', min: 30, max: 200, step: 5, unit: 'cm', label: L('Beeping starts at', 'Bipler şurada başlar') },
    { name: 'NEAR_CM', min: 4, max: 25, step: 1, unit: 'cm', label: L('Long tone below', 'Uzun ses şunun altında') }
  ],
  challenges: [
    { ...L('Let the tone get higher the closer you come.', 'Yaklaştıkça ses de incelsin.'), hint: L('Calculate the frequency with a second `map`, for example 600 to 2500.', 'Frekansı ikinci bir `map` ile hesapla, örneğin 600 ile 2500 arasında.') },
    { ...L('Make it silent when nothing has moved for ten seconds.', 'On saniye hiçbir şey hareket etmezse sussun.'), hint: L('Remember the distance and the time of the last change of more than 3 cm.', '3 cm’den büyük son değişikliğin mesafesini ve zamanını sakla.') },
    { ...L('Print the distance and draw it with the serial plotter.', 'Mesafeyi yazdır ve seri çizici ile grafiğini çiz.'), hint: L('One `Serial.println(distance);` after each measurement.', 'Her ölçümden sonra bir `Serial.println(distance);`.') }
  ],
  trouble: [
    { q: L('It always acts as if nothing were there.', 'Hep karşısında bir şey yokmuş gibi davranıyor.'), a: L('TRIG and ECHO are swapped, or one of them sits a column too far. Blue goes to column 10, purple to column 11.', 'TRIG ile ECHO yer değiştirmiş ya da biri bir sütun kaymış. Mavi 10. sütuna, mor 11. sütuna gider.') },
    { q: L('The lights jump back and forth.', 'Işıklar bir yanıp bir sönüyor.'), a: L('Soft or slanted surfaces throw the sound away. Test with a book held straight in front of the sensor.', 'Yumuşak ya da eğik yüzeyler sesi başka yöne dağıtır. Sensörün tam karşısında düz tuttuğun bir kitapla dene.') },
    { q: L('The buzzer clicks once and stays silent.', 'Buzzer bir kez tıklayıp susuyor.'), a: L('Then it is an active buzzer: it makes its own tone and needs `digitalWrite` instead of `tone`. A passive one often shows its green circuit board underneath.', 'O zaman bu bir aktif buzzer’dır: sesi kendi üretir, `tone` yerine `digitalWrite` ister. Pasif olanın altında çoğu zaman yeşil devre kartı görünür.') }
  ]
};
