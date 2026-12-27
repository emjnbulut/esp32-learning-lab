import { D, UNO, BB, L, at, mat, wires } from '../kit.mjs';

const lamp = (id, col, color) => [at(id, 'led', 'e' + col, { color }), at('r-' + id, 'resistor', 'a' + (col + 1), { ohms: 220 }, { rot: 90 })];
export default {
  id: 'barrier', board: 'uno', level: 2, minutes: 45,
  title: L('Car park barrier', 'Otopark bariyeri'),
  tagline: L('Sees a car coming, lifts the barrier and closes it softly behind the car.', 'Gelen arabayı görür, bariyeri kaldırır ve araba geçince yavaşça kapatır.'),
  learn: [
    L('How a servo is told its angle', 'Servoya gideceği açının nasıl söylendiği'),
    L('How to move softly instead of jerkily', 'Hareketin nasıl sarsıntısız yapıldığı'),
    L('How a waiting time keeps the barrier safe', 'Bekleme süresinin bariyeri nasıl güvenli yaptığı')
  ],
  diagram: D([
    UNO, BB, at('sonar', 'hcsr04', 'b9', { cm: 90 }), mat('arm', 'servo', 24, 'below'), ...lamp('red', 22, 'red'), ...lamp('green', 26, 'green')
  ], wires(
    'w-5v uno:5V bb:bp2 red', 'w-gnd uno:GND.1 bb:bn3 black', 'w-vcc bb:a9 bb:bp9 red', 'w-sgnd bb:a12 bb:bn12 black',
    'w-trig uno:8 bb:d10 blue', 'w-echo uno:7 bb:d11 purple', 'w-arm-5v arm:V+ bb:bp24 red', 'w-arm-gnd arm:GND bb:bn22 black', 'w-arm uno:9 arm:SIG orange',
    'w-red uno:4 bb:c22 red', 'w-green uno:3 bb:c26 green'
  )),
  steps: [
    { id: 'base', parts: ['uno', 'bb'], wires: [], title: L('Get the desk ready', 'Masayı hazırla'),
      why: L('Keep some space in front of the breadboard: there the cars will drive up.', 'Breadboard’un önünde yer bırak: arabalar oradan gelecek.') },
    { id: 'rails', parts: [], wires: ['w-5v', 'w-gnd'], title: L('Power on the rails', 'Raylara güç ver'),
      why: L('Sensor and servo both need 5 volts (V) and GND (ground, 0 V).', 'Sensör de servo da 5 volt (V) ve GND (toprak, 0 V) ister.') },
    { id: 'sensor', parts: ['sonar'], wires: ['w-vcc', 'w-sgnd', 'w-trig', 'w-echo'], title: L('The eye of the barrier', 'Bariyerin gözü'),
      why: L('The sensor sends a sound you cannot hear and waits for the echo. A pulse on TRIG starts it; ECHO stays at 5 V until the echo is back.', 'Sensör duyamayacağın bir ses gönderip yankısını bekler. TRIG’deki darbe ölçümü başlatır; ECHO, yankı dönene kadar 5 V’ta kalır.') },
    { id: 'servo', parts: ['arm'], wires: ['w-arm-gnd', 'w-arm-5v', 'w-arm'], title: L('The servo', 'Servo motor'),
      why: L('A servo is a motor with gears, a position sensor and a small controller. The orange wire tells it an angle, fifty times a second; the motor turns until sensor and order agree.', 'Servo; dişlileri, konum sensörü ve küçük bir denetleyicisi olan bir motordur. Turuncu kablo ona saniyede elli kez bir açı bildirir, motor sensördeki konum bu açıya eşit olana kadar döner.'),
      tip: L('Fit a straw or a strip of card to the arm later, when the servo stands at 0 degrees.', 'Pipet ya da karton şeridi kola sonra tak, servo 0 derecedeyken.') },
    { id: 'lamps', parts: ['red', 'r-red', 'green', 'r-green'], wires: ['w-red', 'w-green'], title: L('Stop and go', 'Dur ve geç'),
      why: L('Two LEDs (light-emitting diodes), each with a 220 ohm (Ω) resistor to the − rail, show whether the way is free.', 'İki LED (ışık yayan diyot), her biri − rayına giden 220 ohm’luk (Ω) bir dirençle, yolun açık olup olmadığını gösterir.') }
  ],
  code: `//@ names
#include <Servo.h>

const int TRIG_PIN = 8;
const int ECHO_PIN = 7;
const int ARM_PIN = 9;
const int RED_PIN = 4;
const int GREEN_PIN = 3;

const int CAR_CM = 20;       // closer than this is a car
const int OPEN_ANGLE = 90;
const int CLOSED_ANGLE = 5;
const int HOLD_MS = 2000;    // stays open that long after the car
const int STEP_MS = 12;      // time for one degree

//@ setup
Servo arm;
int angle = CLOSED_ANGLE;
unsigned long lastPing = 0;
unsigned long lastStep = 0;
unsigned long lastCar = 0;
bool open = false;

void setup() {
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(RED_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  arm.write(angle);
  arm.attach(ARM_PIN);
}

//@ measure
int measure() {
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long time = pulseIn(ECHO_PIN, HIGH, 12000);
  if (time == 0) return 400;
  return time / 58;
}

//@ decide
void loop() {
  if (millis() - lastPing >= 100) {
    lastPing = millis();
    if (measure() < CAR_CM) {
      lastCar = millis();
      open = true;
    }
  }
  if (open && millis() - lastCar >= HOLD_MS) open = false;

//@ move
  int target = open ? OPEN_ANGLE : CLOSED_ANGLE;
  if (angle != target && millis() - lastStep >= STEP_MS) {
    lastStep = millis();
    angle += angle < target ? 1 : -1;
    arm.write(angle);
  }

//@ lamps
  bool free = angle == OPEN_ANGLE;
  digitalWrite(GREEN_PIN, free);
  digitalWrite(RED_PIN, !free);
}
`,
  chunks: [
    { id: 'names', focus: ['sonar', 'arm'], title: L('Pins and rules', 'Pinler ve kurallar'),
      explain: L('The `Servo` library produces the control pulses in the background. Below the pins stand the rules of the barrier: distance in centimetres (cm), angles in degrees, times in milliseconds (ms).', '`Servo` kütüphanesi kontrol darbelerini arka planda üretir. Pinlerin altında bariyerin kuralları var: mesafe santimetre (cm), açılar derece, süreler milisaniye (ms) olarak.'),
      gaps: [{ text: '9', nth: 1, hint: L('The orange wire starts there.', 'Turuncu kablo oradan başlar.') }, { text: '90', nth: 1, hint: L('Upright: a right angle.', 'Dimdik: dik açı.') }] },
    { id: 'setup', focus: ['arm'], title: L('Start closed', 'Kapalı başla'),
      explain: L('`arm.write` comes before `attach` on purpose: so the first pulse already carries the closed angle, and the arm does not jump to the middle.', '`arm.write` bilerek `attach`’ten önce gelir: böylece ilk darbe kapalı açıyı taşır ve kol ortaya sıçramaz.'),
      gaps: [{ text: 'attach', nth: 1, hint: L('Connects the servo object with its pin.', 'Servo nesnesini piniyle bağlar.') }] },
    { id: 'measure', focus: ['sonar'], title: L('How far is it?', 'Ne kadar uzakta?'),
      explain: L('Sound needs about 58 microseconds per centimetre for the way there and back. After 12,000 microseconds without an echo `pulseIn` gives up, because a car two metres away is not interesting.', 'Ses, gidiş dönüş her santimetre için yaklaşık 58 mikrosaniye harcar. `pulseIn` 12.000 mikrosaniye yankı gelmezse vazgeçer, çünkü iki metre uzaktaki araba bizi ilgilendirmez.'),
      gaps: [{ text: 'HIGH, 12000', nth: 1, hint: L('Measure how long the pin is at 5 V, and give up after 12000.', 'Pinin 5 V’ta kaldığı süreyi ölç, 12000’den sonra vazgeç.') }] },
    { id: 'decide', focus: ['sonar'], title: L('When may it close?', 'Ne zaman kapanabilir?'),
      explain: L('As long as a car is seen, `lastCar` is set to now again and again. Only when the last sighting is two seconds old does the barrier close. So it can never come down on a car standing under it.', 'Araba göründüğü sürece `lastCar` her seferinde şu ana ayarlanır. Bariyer ancak arabanın son görülmesinin üstünden iki saniye geçince kapanır. Böylece altında duran arabanın üstüne inmez.'),
      gaps: [{ text: 'CAR_CM', nth: 1, hint: L('Closer than this distance is a car.', 'Bu mesafeden yakındaki şey arabadır.') }, { text: 'lastCar', nth: 2, hint: L('Now minus the last sighting.', 'Şu an eksi son görülme.') }] },
    { id: 'move', focus: ['arm'], title: L('Degree by degree', 'Derece derece'),
      explain: L('`target` is where the arm should go, `angle` where it is told to be now. Every 12 ms the order moves by one degree. If you wrote the target directly, the servo would tear the arm up at full speed.', '`target` kolun gitmesi gereken yer, `angle` ise şu anki emirdir. Emir her 12 ms’de bir derece ilerler. Hedefi doğrudan yazsaydın servo kolu tam hızla yukarı fırlatırdı.'),
      gaps: [{ text: 'angle < target', nth: 1, hint: L('Is the arm still below its goal? Then plus 1.', 'Kol hedefin altında mı? O zaman artı 1.') }] },
    { id: 'lamps', focus: ['red', 'green'], title: L('Green only when it is really open', 'Ancak tam açılınca yeşil'),
      explain: L('`!` turns a truth value around. Exactly one of the two lights is on at any time, and green appears only after the arm has arrived at the top.', '`!` doğruyu yanlışa, yanlışı doğruya çevirir. Her an iki ışıktan yalnızca biri yanar; yeşil, kol en üste varınca gelir.'),
      gaps: [{ text: '!free', nth: 1, hint: L('Red shows the opposite of green.', 'Kırmızı, yeşilin tersini gösterir.') }] }
  ],
  play: [
    { do: L('Let a car drive up: closer than 20 cm. The barrier opens and the light turns green.', 'Bir araba yaklaşsın: 20 cm’den yakına. Bariyer açılır, ışık yeşile döner.'), check: sim => sim.state('sonar').cm < 20 && sim.state('arm').angle > 80 && sim.state('green').b > 0.3 },
    { do: L('Drive on. After two seconds the barrier closes again.', 'Araba geçsin. İki saniye sonra bariyer yeniden kapanır.'), check: (sim, mem) => { const { angle } = sim.state('arm'); if (angle > 80 && sim.state('sonar').cm < 20) mem.up = true; return !!mem.up && angle < 10 && sim.state('red').b > 0.3; } }
  ],
  script: { ms: 9500, actions: [[700, 60], [1000, 35], [1300, 15], [1600, 9], [4000, 30], [4300, 90]].map(([t, value]) => ({ at: t, set: 'sonar', key: 'cm', value })) },
  tune: [
    { name: 'CAR_CM', min: 5, max: 80, step: 5, unit: 'cm', label: L('Sees a car from', 'Arabayı görme mesafesi') },
    { name: 'HOLD_MS', min: 500, max: 8000, step: 250, unit: 'ms', label: L('Stays open for', 'Açık kalma süresi') },
    { name: 'STEP_MS', min: 3, max: 40, step: 1, unit: 'ms', label: L('Time per degree', 'Derece başına süre') }
  ],
  challenges: [
    { ...L('Count the cars and print the number.', 'Arabaları say ve sayıyı yazdır.'), hint: L('Count at the moment when `open` changes from false to true.', '`open` false iken true olduğu anda say.') },
    { ...L('Let the red light blink while the arm is moving.', 'Kol hareket ederken kırmızı ışık yanıp sönsün.'), hint: L('`millis() / 200 % 2` changes between 0 and 1 five times a second.', '`millis() / 200 % 2` saniyede beş kez 0 ile 1 arasında değişir.') },
    { ...L('The car park has three places. When it is full, the barrier stays closed.', 'Otoparkta üç yer var. Doluyken bariyer kapalı kalsın.'), hint: L('A counter, and a button that counts one car out.', 'Bir sayaç ve çıkan her arabayı düşen bir buton.') }
  ],
  trouble: [
    { q: L('The servo hums or trembles at the end position.', 'Servo uç konumda vızıldıyor ya da titriyor.'), a: L('It pushes against its stop. Use 5 to 175 degrees instead of 0 to 180.', 'Kendi sınırına dayanıyor. 0 ile 180 yerine 5 ile 175 derece arasını kullan.') },
    { q: L('The board restarts when the servo moves.', 'Servo hareket edince kart yeniden başlıyor.'), a: L('At the start a servo draws several hundred milliamps, and the voltage breaks down. Plug the cable directly into the computer or a charger, and put a 470 µF (microfarad) capacitor between + and − rail, long leg to +.', 'Servo kalkışta birkaç yüz miliamper çeker ve gerilim düşer. USB kablosunu doğrudan bilgisayara ya da şarj adaptörüne tak, + ve − rayı arasına uzun bacağı + tarafında olacak şekilde 470 µF (mikrofarad) kondansatör koy.') },
    { q: L('The barrier opens although no car is there.', 'Araba yokken bariyer açılıyor.'), a: L('The sensor sees the table or your hand. Tilt it slightly upwards or lower CAR_CM.', 'Sensör masayı ya da elini görüyor. Hafifçe yukarı kaldır ya da CAR_CM değerini küçült.') }
  ]
};
