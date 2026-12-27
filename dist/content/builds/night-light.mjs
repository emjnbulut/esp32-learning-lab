import { D, UNO, BB, L, at, wires } from '../kit.mjs';

export default {
  id: 'night-light', board: 'uno', level: 1, minutes: 30,
  title: L('Night light', 'Gece lambası'),
  tagline: L('A lamp that fades in when the room gets dark and goes out again in daylight.', 'Oda kararınca yavaşça yanan, gün ışığında kendiliğinden sönen bir lamba.'),
  learn: [
    L('How two resistances divide a voltage', 'İki direncin bir gerilimi nasıl böldüğü'),
    L('Why a switch needs two thresholds', 'Bir anahtarın neden iki eşiğe ihtiyacı olduğu'),
    L('How to fade without stopping the program', 'Program durmadan ışığın nasıl yavaşça değiştirildiği')
  ],
  diagram: D([
    UNO, BB, at('eye', 'photores', 'd7', { light: 0.75 }), at('r-eye', 'resistor', 'b8', { ohms: 10000 }),
    at('r1', 'resistor', 'b17', { ohms: 220 }), at('lamp', 'led', 'd20', { color: 'white' })
  ], wires(
    'w-5v uno:5V bb:bp3 red', 'w-gnd uno:GND.1 bb:bn4 black',
    'w-eye-5v bb:a7 bb:bp6 red', 'w-eye-gnd bb:a11 bb:bn11 black', 'w-lamp-gnd bb:a21 bb:bn21 black',
    'w-eye uno:A0 bb:c8 green', 'w-lamp uno:9 bb:e17 yellow'
  )),
  steps: [
    { id: 'base', parts: ['uno', 'bb'], wires: [], title: L('Get the desk ready', 'Masayı hazırla'),
      why: L('The board will measure the light of the room and decide on its own when the lamp is needed.', 'Kart odanın ışığını ölçecek ve lambaya ne zaman ihtiyaç olduğuna kendisi karar verecek.') },
    { id: 'rails', parts: [], wires: ['w-5v', 'w-gnd'], title: L('Power on the rails', 'Raylara güç ver'),
      why: L('The light sensor is measured between 5 volts (V) and GND (ground, 0 V). Both rails will be used.', 'Işık sensörü 5 volt (V) ile GND (toprak, 0 V) arasında ölçülür. İki ray da kullanılacak.') },
    { id: 'eye', parts: ['eye'], wires: ['w-eye-5v'], title: L('The light sensor', 'Işık sensörü'),
      why: L('In a photoresistor, light frees electrons that can carry current. In bright light its resistance falls to a few hundred ohms (Ω), in the dark it rises above 100,000 Ω.', 'Fotodirençte ışık, akım taşıyabilen elektronları serbest bırakır. Parlak ışıkta direnci birkaç yüz ohm’a (Ω) düşer, karanlıkta 100.000 Ω’un üstüne çıkar.'),
      tip: L('It has no plus or minus side. Both ways round are right.', 'Artı ya da eksi yönü yoktur. İki türlü de takılabilir.') },
    { id: 'divider', parts: ['r-eye'], wires: ['w-eye-gnd'], title: L('Turn resistance into voltage', 'Direnci gerilime çevir'),
      why: L('The Uno measures volts, not ohms. Together with a 10,000 Ω resistor the sensor divides the 5 V: the brighter it is, the less the sensor keeps for itself, and the higher the voltage in column 8.', 'Uno ohm değil, volt ölçer. Sensör 10.000 Ω’luk dirençle birlikte 5 V’u böler: ortam ne kadar aydınlıksa sensörde o kadar az gerilim kalır ve 8. sütundaki gerilim yükselir.') },
    { id: 'lamp', parts: ['r1', 'lamp'], wires: ['w-lamp-gnd'], title: L('The lamp', 'Lamba'),
      why: L('A white LED (light-emitting diode) takes about 3 V. The remaining 2 V drop across 220 Ω, so about 9 milliamps (mA) flow.', 'Beyaz bir LED (ışık yayan diyot) yaklaşık 3 V alır. Kalan 2 V 220 Ω’un üzerinde kalır, yani yaklaşık 9 miliamper (mA) akar.'),
      tip: L('Point the lamp away from the sensor, or it will see its own light.', 'Lambayı sensörden uzağa çevir, yoksa sensör lambanın kendi ışığını görür.') },
    { id: 'signals', parts: [], wires: ['w-eye', 'w-lamp'], title: L('Eye and lamp to the board', 'Sensörü ve lambayı karta bağla'),
      why: L('A0 can measure a voltage. Pin 9 has a ~ sign, so it can also set brightness steps between off and on.', 'A0 gerilim ölçebilir. 9 numaralı pinin ~ işareti vardır, yani sönük ile yanık arasındaki basamakları da verebilir.') }
  ],
  code: `//@ names
const int EYE_PIN = A0;
const int LAMP_PIN = 9;

const int DARK = 300;      // below this it is night
const int BRIGHT = 450;    // above this it is day again
const int FADE_MS = 4;     // time for one of 255 brightness steps

//@ memory
bool night = false;
int power = 0;                 // brightness now, 0 to 255
unsigned long lastStep = 0;

void setup() {
  pinMode(LAMP_PIN, OUTPUT);
  Serial.begin(9600);
}

//@ decide
void loop() {
  int light = analogRead(EYE_PIN);
  if (light < DARK) night = true;
  if (light > BRIGHT) night = false;

//@ fade
  if (millis() - lastStep >= FADE_MS) {
    lastStep = millis();
    if (night && power < 255) power++;
    if (!night && power > 0) power--;
    analogWrite(LAMP_PIN, power);
    if (power % 32 == 0) Serial.println(light);
  }
}
`,
  chunks: [
    { id: 'names', focus: ['w-eye', 'w-lamp'], title: L('Pins and thresholds', 'Pinler ve eşikler'),
      explain: L('The sensor gives a number from 0 (dark) to 1023 (bright). There are two thresholds on purpose: the lamp switches on below 300 and off only above 450. In between it keeps its state. With a single threshold it would flicker at dusk, because the value always trembles a little.', 'Sensör 0 (karanlık) ile 1023 (aydınlık) arasında bir sayı verir. Bilerek iki eşik var: lamba 300’ün altında yanar, ancak 450’nin üstünde söner. Arada durumunu korur. Tek eşik olsaydı değer hep biraz oynadığı için lamba alacakaranlıkta titrerdi.'),
      gaps: [{ text: 'A0', nth: 1, hint: L('The green wire starts there.', 'Yeşil kablo oradan başlar.') }, { text: '450', nth: 1, hint: L('It has to be higher than DARK. The text above names it.', 'DARK değerinden büyük olmalı. Yukarıdaki yazıda geçiyor.') }] },
    { id: 'memory', focus: ['uno'], title: L('What the program remembers', 'Programın hatırladıkları'),
      explain: L('`night` is a `bool`: it is either `true` or `false`. `power` is the brightness at this moment. Both stand outside of the functions, so they keep their value from one round to the next.', '`night` bir `bool` değişkenidir: ya `true` ya da `false` olur. `power` o andaki parlaklıktır. İkisi de fonksiyonların dışında durduğu için değerleri bir turdan diğerine korunur.'),
      gaps: [{ text: 'false', nth: 1, hint: L('We assume daylight at the start.', 'Başlangıçta gündüz olduğunu varsayıyoruz.') }] },
    { id: 'decide', focus: ['eye'], title: L('Day or night?', 'Gündüz mü, gece mi?'),
      explain: L('Two questions, no `else`: between 300 and 450 neither is true, so `night` stays as it was. This behaviour is called hysteresis.', 'İki soru var, `else` yok: 300 ile 450 arasında ikisi de doğru değildir, `night` olduğu gibi kalır. Bu davranışa histerezis denir.'),
      gaps: [{ text: '<', nth: 1, hint: L('Night means: the value is smaller than DARK.', 'Gece demek: değer DARK’tan küçük.') }, { text: 'BRIGHT', nth: 1, hint: L('The upper threshold.', 'Üst eşik.') }] },
    { id: 'fade', focus: ['lamp'], title: L('One small step at a time', 'Her seferinde küçük bir adım'),
      explain: L('Every 4 milliseconds the brightness moves by one step towards its goal. `power++` adds 1, `power--` takes 1 away. From dark to full it takes 255 steps, about one second. Because nothing waits, the sensor is read all the time.', 'Parlaklık her 4 milisaniyede hedefe doğru bir basamak ilerler. `power++` 1 ekler, `power--` 1 çıkarır. Karanlıktan tam parlaklığa 255 basamak, yani yaklaşık bir saniye sürer. Hiçbir yerde beklenmediği için sensör sürekli okunur.'),
      gaps: [{ text: '255', nth: 1, hint: L('The highest brightness step.', 'En yüksek parlaklık basamağı.') }, { text: 'power--', nth: 1, hint: L('The opposite of `power++`.', '`power++` ifadesinin tersi.') }] }
  ],
  play: [
    { do: L('Make the room dark: the lamp fades in.', 'Odayı karart: lamba yavaşça yanar.'), check: sim => sim.state('eye').light < 0.3 && sim.state('lamp').b > 0.5 },
    { do: L('Now slowly make it brighter. At first the lamp stays on, then it goes out.', 'Şimdi yavaş yavaş aydınlat. Lamba önce yanık kalır, sonra söner.'), check: (sim, mem) => { const b = sim.state('lamp').b; if (b > 0.5) mem.lit = true; return !!mem.lit && b < 0.02; } }
  ],
  script: { ms: 8000, actions: [[700, 0.6], [900, 0.45], [1100, 0.3], [1300, 0.18], [1500, 0.08], [4300, 0.2], [4600, 0.4], [4900, 0.6], [5200, 0.8]].map(([t, value]) => ({ at: t, set: 'eye', key: 'light', value })) },
  tune: [
    { name: 'DARK', min: 50, max: 440, step: 10, unit: '', label: L('Lamp on below', 'Şunun altında yan') },
    { name: 'BRIGHT', min: 450, max: 950, step: 10, unit: '', label: L('Lamp off above', 'Şunun üstünde sön') },
    { name: 'FADE_MS', min: 1, max: 20, step: 1, unit: 'ms', label: L('Time per brightness step', 'Basamak başına süre') }
  ],
  challenges: [
    { ...L('Find the thresholds for your own room.', 'Kendi odan için doğru eşikleri bul.'), hint: L('Watch the numbers in the serial monitor by day and in the evening, and put DARK and BRIGHT between them.', 'Gündüz ve akşam seri monitördeki sayılara bak, DARK ile BRIGHT değerlerini bunların arasına koy.') },
    { ...L('Let the lamp shine at half power only.', 'Lamba yalnızca yarı güçte yansın.'), hint: L('Replace the limit 255 with a constant such as `MAX_POWER`.', '255 sınırının yerine `MAX_POWER` gibi bir sabit koy.') },
    { ...L('Switch the lamp off by itself after ten minutes of darkness.', 'Lamba on dakika karanlıktan sonra kendiliğinden sönsün.'), hint: L('Store `millis()` at the moment `night` becomes true.', '`night` değeri true olduğu anda `millis()` değerini sakla.') }
  ],
  trouble: [
    { q: L('The lamp flickers when it switches on.', 'Lamba yanarken titriyor.'), a: L('The sensor sees the lamp. Turn them away from each other or put a piece of card between them.', 'Sensör lambayı görüyor. İkisini birbirinden uzağa çevir ya da aralarına bir karton koy.') },
    { q: L('The lamp is on by day and off at night.', 'Lamba gündüz yanıyor, gece sönüyor.'), a: L('Sensor and 10,000 Ω resistor have changed places: the sensor belongs on the + side, the resistor on the − side.', 'Sensör ile 10.000 Ω’luk direnç yer değiştirmiş: sensör + tarafına, direnç − tarafına takılır.') },
    { q: L('The value is always 1023.', 'Değer hep 1023.'), a: L('The way to GND is missing. Check the 10,000 Ω resistor and the black wire in column 11.', 'GND’ye giden yol eksik. 10.000 Ω’luk dirence ve 11. sütundaki siyah kabloya bak.') },
    { q: L('The lamp never comes on.', 'Lamba hiç yanmıyor.'), a: L('Cover the sensor completely and read the number. If it stays above 300, raise DARK a little.', 'Sensörü tamamen kapat ve sayıya bak. 300’ün üstünde kalıyorsa DARK değerini biraz yükselt.') }
  ]
};
