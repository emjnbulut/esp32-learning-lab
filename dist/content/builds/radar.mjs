import { D, UNO, BB, L, at, mat, wires } from '../kit.mjs';

const lit = (fb, x, y) => x >= 0 && x < 128 && y >= 0 && y < 64 && fb[x + (y >> 3) * 128] >> (y & 7) & 1;
// how many of 13 directions show an echo at this distance (range 100 cm = 60 dots)
const echoes = (fb, cm) => { let n = 0; for (let a = 30; a <= 150; a += 10) { const r = 60 * cm / 100, x = Math.round(64 - r * Math.cos(a * Math.PI / 180)), y = Math.round(63 - r * Math.sin(a * Math.PI / 180)); let hit = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) hit += lit(fb, x + i, y + j) ? 1 : 0; if (hit >= 3) n++; } return n; };
export default {
  id: 'radar', board: 'uno', level: 3, minutes: 75,
  title: L('Mini radar', 'Mini radar'),
  tagline: L('A sensor sweeps the room, and the screen draws every echo where it was found.', 'Bir sensör odayı tarar, ekran her yankıyı bulunduğu yere çizer.'),
  learn: [
    L('How angle and distance become a point on the screen', 'Açı ve mesafenin ekranda nasıl bir noktaya dönüştüğü'),
    L('How a picture is prepared in memory and shown at once', 'Bir resmin bellekte hazırlanıp nasıl tek seferde gösterildiği'),
    L('How a list remembers a whole sweep', 'Bir listenin bütün bir taramayı nasıl sakladığı')
  ],
  diagram: D([
    UNO, BB, at('sonar', 'hcsr04', 'b9', { cm: 70 }), at('screen', 'oled', 'd24'), mat('turn', 'servo', 22, 'below')
  ], wires(
    'w-5v uno:5V bb:bp2 red', 'w-gnd uno:GND.1 bb:bn3 black', 'w-vcc bb:a9 bb:bp9 red', 'w-sgnd bb:a12 bb:bn12 black', 'w-trig uno:8 bb:d10 blue', 'w-echo uno:7 bb:d11 purple',
    'w-screen-gnd bb:a24 bb:bn24 black', 'w-screen-5v bb:a25 bb:bp26 red', 'w-scl uno:SCL bb:e26 yellow', 'w-sda uno:SDA bb:e27 green',
    'w-turn-gnd turn:GND bb:bn21 black', 'w-turn-5v turn:V+ bb:bp22 red', 'w-turn uno:9 turn:SIG orange'
  )),
  steps: [
    { id: 'base', parts: ['uno', 'bb'], wires: [], title: L('Get the desk ready', 'Masayı hazırla'),
      why: L('First everything is built and tested flat on the desk. The sensor moves onto the servo at the very end.', 'Önce her şey masada düz kurulur ve denenir. Sensör servonun üstüne en son çıkar.') },
    { id: 'rails', parts: [], wires: ['w-5v', 'w-gnd'], title: L('Power on the rails', 'Raylara güç ver'),
      why: L('Sensor, screen and servo share 5 volts (V) and GND (ground, 0 V).', 'Sensör, ekran ve servo aynı 5 voltu (V) ve GND’yi (toprak, 0 V) paylaşır.') },
    { id: 'sensor', parts: ['sonar'], wires: ['w-vcc', 'w-sgnd', 'w-trig', 'w-echo'], title: L('The distance sensor', 'Mesafe sensörü'),
      why: L('It sends a sound too high for your ears and measures the time until the echo returns. A real radar does the same with radio waves.', 'Kulağın duyamayacağı kadar tiz bir ses gönderir ve yankının dönüş süresini ölçer. Gerçek radar aynı işi radyo dalgalarıyla yapar.') },
    { id: 'screen', parts: ['screen'], wires: ['w-screen-gnd', 'w-screen-5v', 'w-scl', 'w-sda'], title: L('The screen', 'Ekran'),
      why: L('The OLED (organic light-emitting diode) screen has 128 by 64 dots, and each one makes its own light. The picture arrives over two wires: SDA carries the data, SCL the clock.', 'OLED (organik ışık yayan diyot) ekranda 128’e 64 nokta vardır ve her biri kendi ışığını üretir. Resim iki kablodan gelir: SDA veriyi, SCL saat sinyalini taşır.'),
      tip: L('On some modules GND and VCC are swapped. Read the letters before you connect it.', 'Bazı modüllerde GND ile VCC yer değiştirmiştir. Bağlamadan önce harfleri oku.') },
    { id: 'servo', parts: ['turn'], wires: ['w-turn-gnd', 'w-turn-5v', 'w-turn'], title: L('The turntable', 'Döner tabla'),
      why: L('The servo can turn to any angle between 0 and 180 degrees and stays there. So the program always knows in which direction the sensor is looking.', 'Servo 0 ile 180 derece arasında istenen açıya döner ve orada durur. Program böylece sensörün hangi yöne baktığını her an bilir.'),
      tip: L('When everything runs: fix the sensor to the servo arm with double-sided tape and extend its four wires with socket-to-pin jumper wires.', 'Her şey çalışınca sensörü çift taraflı bantla servonun koluna yapıştır, dört kablosunu dişi-erkek jumper kablolarla uzat.') }
  ],
  code: `//@ names
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <Servo.h>

const int TRIG_PIN = 8;
const int ECHO_PIN = 7;
const int TURN_PIN = 9;
const int RANGE_CM = 100;      // distance at the edge of the screen
const int STEP = 4;            // degrees per measurement

const int CENTER_X = 64;       // the radar stands at the bottom
const int CENTER_Y = 63;
const int RADIUS = 60;         // dots from the centre to the edge

//@ memory
Adafruit_SSD1306 display(128, 64, &Wire, -1);
Servo turn;
const int PLACES = 180 / STEP + 1;
byte echo[PLACES];             // distance for each direction, 0 = none
int place = 0;
int direction = 1;

//@ setup
void setup() {
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  turn.attach(TURN_PIN);
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  display.setTextColor(SSD1306_WHITE);
}

//@ measure
byte measure() {
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long cm = pulseIn(ECHO_PIN, HIGH, 12000) / 58;
  if (cm > RANGE_CM) return 0;
  return cm;
}

//@ point
// From angle and length (in dots) to a place on the screen
int xOf(int angle, int length) {
  return CENTER_X - round(length * cos(radians(angle)));
}
int yOf(int angle, int length) {
  return CENTER_Y - round(length * sin(radians(angle)));
}

//@ draw
void draw(int angle) {
  display.clearDisplay();
  for (int r = 20; r <= RADIUS; r += 20) {
    display.drawCircle(CENTER_X, CENTER_Y, r, SSD1306_WHITE);
  }
  int x = xOf(angle, RADIUS);
  int y = yOf(angle, RADIUS);
  display.drawLine(CENTER_X, CENTER_Y, x, y, SSD1306_WHITE);

//@ echoes
  for (int i = 0; i < PLACES; i++) {
    if (echo[i] == 0) continue;
    int length = map(echo[i], 0, RANGE_CM, 0, RADIUS);
    int ex = xOf(i * STEP, length);
    int ey = yOf(i * STEP, length);
    display.fillCircle(ex, ey, 1, SSD1306_WHITE);
  }
  display.setCursor(0, 0);
  if (echo[place] > 0) display.print(echo[place]);
  display.display();
}

//@ loop
void loop() {
  turn.write(place * STEP);
  delay(20);                   // the servo needs time to arrive
  echo[place] = measure();
  draw(place * STEP);
  place += direction;
  if (place == PLACES - 1 || place == 0) direction = -direction;
}
`,
  chunks: [
    { id: 'names', focus: ['sonar', 'screen', 'turn'], title: L('The screen as a map', 'Harita olarak ekran'),
      explain: L('The radar sits in the middle of the lower edge, at column 64 and row 63. On screens, rows are counted from top to bottom. 100 centimetres (cm) in the room become 60 dots on the screen.', 'Radar alt kenarın ortasında, 64. sütun ve 63. satırda durur. Ekranlarda satırlar yukarıdan aşağı sayılır. Odadaki 100 santimetre (cm), ekranda 60 nokta olur.'),
      gaps: [{ text: '64', nth: 1, hint: L('Half of 128 dots.', '128 noktanın yarısı.') }] },
    { id: 'memory', focus: ['screen'], title: L('Room for one sweep', 'Bir taramalık yer'),
      explain: L('One measurement every 4 degrees makes 46 directions between 0 and 180. The list `echo` keeps the last distance for each. A `byte` holds 0 to 255 and takes one place in memory; the picture itself already needs 1024 of the 2048 bytes of the Uno.', '4 derecede bir ölçüm, 0 ile 180 arasında 46 yön eder. `echo` listesi her yönün son mesafesini saklar. `byte` 0 ile 255 arası değer tutar ve bellekte tek yer kaplar; Uno’nun 2048 baytının 1024’ü zaten resme gider.'),
      gaps: [{ text: '180 / STEP + 1', nth: 1, hint: L('How many steps fit into 180, plus the first direction.', '180’e kaç adım sığar, artı ilk yön.') }] },
    { id: 'setup', focus: ['screen', 'turn'], title: L('Start screen and servo', 'Ekranı ve servoyu başlat'),
      explain: L('0x3C is the address of the screen on the two shared wires. `SSD1306_SWITCHCAPVCC` tells it to produce the higher voltage for its dots itself.', '0x3C, ekranın ortak iki kablo üzerindeki adresidir. `SSD1306_SWITCHCAPVCC` ona, noktaları için gereken yüksek gerilimi kendisinin üretmesini söyler.'),
      gaps: [{ text: '0x3C', nth: 1, hint: L('The address, named in the text above.', 'Yukarıdaki yazıda geçen adres.') }] },
    { id: 'measure', focus: ['sonar'], title: L('Listen into one direction', 'Bir yönü dinle'),
      explain: L('58 microseconds of echo time are one centimetre. No echo gives 0, and everything beyond the range is treated in the same way.', '58 mikrosaniyelik yankı süresi bir santimetre eder. Yankı gelmezse sonuç 0’dır, menzilin ötesindekiler de aynı sayılır.'),
      gaps: [{ text: 'cm > RANGE_CM', nth: 1, hint: L('Farther away than the edge of the screen.', 'Ekranın kenarından daha uzak.') }] },
    { id: 'point', focus: ['screen'], title: L('Angle and length become a point', 'Açı ve uzunluk noktaya dönüşür'),
      explain: L('In a right-angled triangle with a long side of length 1, `cos` is the width and `sin` the height that belong to an angle. Multiplied by the length they give the way sideways and upwards. The functions expect the angle in radians, so `radians` converts the degrees.', 'Uzun kenarı 1 olan bir dik üçgende `cos` o açının genişliğini, `sin` yüksekliğini verir. Uzunlukla çarpılınca yana ve yukarı gidilecek yol bulunur. Fonksiyonlar açıyı radyan olarak ister, `radians` dereceyi buna çevirir.'),
      gaps: [{ text: 'sin', nth: 1, hint: L('Height, not width.', 'Genişlik değil, yükseklik.') }] },
    { id: 'draw', focus: ['screen'], title: L('Rings and pointer', 'Halkalar ve ibre'),
      explain: L('The drawing first happens only in the memory of the Uno. The rings stand for 33, 67 and 100 cm; their lower halves fall outside of the screen. The line shows where the sensor is looking now.', 'Çizim önce yalnızca Uno’nun belleğinde yapılır. Halkalar 33, 67 ve 100 cm’yi gösterir, alt yarıları ekranın dışında kalır. Çizgi, sensörün şu an baktığı yönü gösterir.'),
      gaps: [{ text: 'clearDisplay', nth: 1, hint: L('Empty the picture first.', 'Önce resmi boşalt.') }] },
    { id: 'echoes', focus: ['screen'], title: L('Draw all echoes', 'Bütün yankıları çiz'),
      explain: L('The loop goes through all directions. `continue` skips those without an echo. `map` converts centimetres into dots. Only `display.display()` sends the finished picture, so you never see half of it.', 'Döngü bütün yönleri gezer. `continue` yankısı olmayanları atlar. `map` santimetreyi noktaya çevirir. Hazır resmi yalnızca `display.display()` gönderir, bu yüzden yarım resim görmezsin.'),
      gaps: [{ text: 'continue', nth: 1, hint: L('Go on with the next direction.', 'Sıradaki yönle devam et.') }, { text: 'i * STEP', nth: 1, hint: L('Number of the direction times degrees per step.', 'Yönün numarası çarpı adım başına derece.') }] },
    { id: 'loop', focus: ['turn'], title: L('Back and forth', 'Bir o yana, bir bu yana'),
      explain: L('Turn, wait, measure, draw, go on. At both ends the sign of `direction` changes, so the sweep runs back.', 'Dön, bekle, ölç, çiz, ilerle. İki uçta `direction` işaret değiştirir ve tarama geri döner.'),
      gaps: [{ text: '-direction', nth: 1, hint: L('The same step, the other way.', 'Aynı adım, ters yöne.') }] }
  ],
  play: [
    { idle: true, do: L('Watch one full sweep of the servo.', 'Servonun tam bir taramasını izle.'), check: (sim, mem) => { const { angle } = sim.state('turn'); if (angle < 15) mem.a = 1; if (angle > 165) mem.b = 1; return !!(mem.a && mem.b); } },
    { do: L('Put a wall at 50 cm. During one sweep the echoes form an arc between the rings.', '50 cm’ye bir duvar koy. Bir tarama boyunca yankılar halkaların arasında bir yay oluşturur.'), check: sim => Math.abs(sim.state('sonar').cm - 50) <= 3 && echoes(sim.state('screen').fb, sim.state('sonar').cm) >= 10 }
  ],
  script: { ms: 11000, actions: [[1800, 62], [2300, 50]].map(([t, value]) => ({ at: t, set: 'sonar', key: 'cm', value })) },
  tune: [
    { name: 'RANGE_CM', min: 30, max: 200, step: 10, unit: 'cm', label: L('Range', 'Menzil') },
    { name: 'STEP', min: 2, max: 10, step: 1, unit: '°', label: L('Degrees per measurement', 'Ölçüm başına derece') }
  ],
  challenges: [
    { ...L('Beep when something is closer than 20 cm.', '20 cm’den yakında bir şey varsa öt.'), hint: L('A passive buzzer on pin 6 and `tone` right after `measure()`.', '6 numaralı pine pasif buzzer, `measure()` satırından hemen sonra `tone`.') },
    { ...L('Mark what has moved since the last sweep.', 'Son taramadan beri hareket eden şeyi işaretle.'), hint: L('Compare the new distance with the old one before you store it.', 'Yeni mesafeyi saklamadan önce eskisiyle karşılaştır.') },
    { ...L('Let the servo stop and point at the nearest object.', 'Servo durup en yakın cismi göstersin.'), hint: L('Search the list for the smallest value that is not 0.', 'Listede 0 olmayan en küçük değeri ara.') }
  ],
  trouble: [
    { q: L('The screen stays black.', 'Ekran siyah kalıyor.'), a: L('Check the four letters on the module first. If the wiring is right, try the address 0x3D.', 'Önce modüldeki dört yazıyı kontrol et. Kablolar doğruysa 0x3D adresini dene.') },
    { q: L('The echoes look scattered.', 'Yankılar dağınık görünüyor.'), a: L('The sound spreads in a cone of about 15 degrees, and slanted surfaces throw it aside. Large, straight objects give the best picture.', 'Ses yaklaşık 15 derecelik bir koni hâlinde yayılır, eğik yüzeyler onu yana yansıtır. En iyi resmi büyük ve düz cisimler verir.') },
    { q: L('Wires get caught when the sensor turns.', 'Sensör dönerken kablolar takılıyor.'), a: L('Lead the four wires in a loose loop upwards and turn the arm once by hand, without power, from end to end.', 'Dört kabloyu gevşek bir halka hâlinde yukarıdan geçir ve güç yokken kolu elinle bir uçtan diğerine çevirip dene.') },
    { q: L('The board restarts during the sweep.', 'Tarama sırasında kart yeniden başlıyor.'), a: L('The servo pulls the voltage down. Give it its own 5 V supply and join both grounds.', 'Servo gerilimi düşürüyor. Ona ayrı bir 5 V kaynağı ver ve iki GND’yi birleştir.') }
  ]
};
