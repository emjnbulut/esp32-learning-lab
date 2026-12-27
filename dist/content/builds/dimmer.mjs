import { D, UNO, BB, L, at, wires } from '../kit.mjs';

export default {
  id: 'dimmer', board: 'uno', level: 1, minutes: 25,
  title: L('Light with a knob', 'Düğmeyle ayarlanan ışık'),
  tagline: L('Turn the knob, and the LED follows from dark to full brightness.', 'Düğmeyi çevir, LED karanlıktan tam parlaklığa kadar seni izlesin.'),
  learn: [
    L('How a knob becomes a number between 0 and 1023', 'Bir düğmenin nasıl 0 ile 1023 arasında bir sayıya dönüştüğü'),
    L('How fast switching makes an LED look dimmer', 'Hızlı açıp kapamanın LED’i neden daha sönük gösterdiği'),
    L('How to read values on the serial monitor', 'Seri monitörde değerlerin nasıl okunduğu')
  ],
  diagram: D([
    UNO, BB, at('knob', 'pot', 'd8'),
    at('r1', 'resistor', 'b17', { ohms: 220 }), at('led1', 'led', 'd20', { color: 'yellow' })
  ], wires(
    'w-5v uno:5V bb:bp3 red', 'w-gnd uno:GND.1 bb:bn4 black',
    'w-knob-gnd bb:a8 bb:bn8 black', 'w-knob-5v bb:a10 bb:bp10 red', 'w-led-gnd bb:a21 bb:bn21 black',
    'w-knob uno:A0 bb:b9 green', 'w-led uno:9 bb:e17 yellow'
  )),
  steps: [
    { id: 'base', parts: ['uno', 'bb'], wires: [], title: L('Get the desk ready', 'Masayı hazırla'),
      why: L('This time the board does two jobs: it measures a voltage and it drives a light.', 'Kart bu kez iki iş yapar: bir gerilimi ölçer ve bir ışığı sürer.') },
    { id: 'rails', parts: [], wires: ['w-5v', 'w-gnd'], title: L('Power on the rails', 'Raylara güç ver'),
      why: L('The knob needs 5 volts (V) and GND (ground, 0 V). On the rails both are in reach of every column.', 'Düğmeye 5 volt (V) ve GND (toprak, 0 V) gerekir. Raylarda ikisi de her sütunun yanındadır.') },
    { id: 'knob', parts: ['knob'], wires: ['w-knob-gnd', 'w-knob-5v'], title: L('The knob', 'Döner düğme'),
      why: L('Inside the potentiometer a contact slides along a strip of resistance. One end of the strip is at 0 V, the other at 5 V, so the contact picks up a voltage in between: in the middle about 2.5 V.', 'Potansiyometrenin içinde bir kontak, dirençli bir şerit üzerinde kayar. Şeridin bir ucu 0 V, öteki ucu 5 V olduğu için kontak aradaki gerilimi alır: ortada yaklaşık 2,5 V.') },
    { id: 'light', parts: ['r1', 'led1'], wires: ['w-led-gnd'], title: L('The light', 'Işık'),
      why: L('The 220 ohm (Ω) resistor limits the current through the LED (light-emitting diode) to about 14 milliamps (mA). The program will not change this value, only the time during which it flows.', '220 ohm’luk (Ω) direnç, LED’den (ışık yayan diyot) geçen akımı yaklaşık 14 miliamperle (mA) sınırlar. Program bu değeri değil, akımın geçtiği süreyi değiştirecek.') },
    { id: 'signals', parts: [], wires: ['w-knob', 'w-led'], title: L('In at A0, out at 9', 'A0’dan gir, 9’dan çık'),
      why: L('Only the pins A0 to A5 can measure a voltage. Only the pins with a ~ sign (3, 5, 6, 9, 10, 11) can dim. That is why the wires go exactly there.', 'Gerilimi yalnızca A0 ile A5 arasındaki pinler ölçebilir. Parlaklığı ise yalnızca ~ işaretli pinler (3, 5, 6, 9, 10, 11) ayarlayabilir. Kablolar bu yüzden tam buralara gider.') }
  ],
  code: `//@ names
const int KNOB_PIN = A0;
const int LED_PIN = 9;       // a pin with the ~ sign
const int REPORT_MS = 200;   // how often the numbers are printed

unsigned long lastReport = 0;

//@ setup
void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
}

//@ read
void loop() {
  int knob = analogRead(KNOB_PIN);            // 0 to 1023
  int power = map(knob, 0, 1023, 0, 255);     // 0 to 255

//@ write
  analogWrite(LED_PIN, power);

//@ report
  if (millis() - lastReport >= REPORT_MS) {
    lastReport = millis();
    Serial.print("knob ");
    Serial.print(knob);
    Serial.print("  power ");
    Serial.println(power);
  }
}
`,
  chunks: [
    { id: 'names', focus: ['w-knob', 'w-led'], title: L('Name the pins', 'Pinlere isim ver'),
      explain: L('`A0` is the name of the first analog input. `lastReport` will remember when the last line was printed; `unsigned long` is a type with room for large numbers.', '`A0` ilk analog girişin adıdır. `lastReport` son satırın ne zaman yazıldığını hatırlayacak; `unsigned long` büyük sayılar için yeterli yeri olan bir türdür.'),
      gaps: [{ text: 'A0', nth: 1, hint: L('The green wire ends there.', 'Yeşil kablo orada biter.') }, { text: '9', nth: 1, hint: L('The yellow wire starts at this pin.', 'Sarı kablo bu pinden başlar.') }] },
    { id: 'setup', focus: ['uno'], title: L('Open the line to the computer', 'Bilgisayara giden hattı aç'),
      explain: L('`Serial.begin(9600)` starts the connection over the USB cable at 9600 bits per second. The monitor has to use the same speed.', '`Serial.begin(9600)` USB kablosu üzerinden saniyede 9600 bitlik bağlantıyı başlatır. Monitörde de aynı hız seçili olmalı.'),
      gaps: [{ text: '9600', nth: 1, hint: L('The usual speed, in bits per second.', 'Alışılmış hız, saniyedeki bit sayısı.') }] },
    { id: 'read', focus: ['knob'], title: L('Measure the knob', 'Düğmeyi ölç'),
      explain: L('`analogRead` compares the voltage with 5 V and gives a number: 0 V is 0, 5 V is 1023. The output only knows 256 levels, so `map` converts the range 0–1023 into 0–255.', '`analogRead` gerilimi 5 V ile karşılaştırıp bir sayı verir: 0 V için 0, 5 V için 1023. Çıkışta yalnızca 256 basamak vardır, bu yüzden `map` 0–1023 aralığını 0–255 aralığına çevirir.'),
      gaps: [{ text: '1023', nth: 2, hint: L('The largest number `analogRead` can give.', '`analogRead` fonksiyonunun verebileceği en büyük sayı.') }, { text: '255', nth: 2, hint: L('The largest number for the output.', 'Çıkış için en büyük sayı.') }] },
    { id: 'write', focus: ['led1'], title: L('Set the brightness', 'Parlaklığı ayarla'),
      explain: L('The pin still knows only 0 V and 5 V. `analogWrite` switches between them about 490 times a second and changes how long the 5 V part lasts. This is called PWM (pulse width modulation). At 64 the LED is on for a quarter of the time, and your eye sees the average.', 'Pin yine yalnızca 0 V ve 5 V verebilir. `analogWrite` saniyede yaklaşık 490 kez ikisi arasında geçiş yapar ve 5 V’luk bölümün süresini değiştirir. Buna PWM (darbe genişlik modülasyonu) denir. 64 değerinde LED zamanın dörtte birinde yanar, gözün ortalamayı görür.'),
      gaps: [{ text: 'power', nth: 1, hint: L('The value from 0 to 255 that you calculated in the last line.', 'Son satırda hesapladığın, 0 ile 255 arasındaki değer.') }] },
    { id: 'report', focus: ['uno'], title: L('Show the numbers', 'Sayıları göster'),
      explain: L('`millis()` counts the milliseconds since the start. The numbers are printed only when 200 of them have passed. A `delay` would do that too, but the light would then follow the knob in jerks.', '`millis()` başlangıçtan beri geçen milisaniyeleri sayar. Sayılar ancak 200 milisaniye geçince yazılır. Bunu `delay` ile de yapabilirdin ama o zaman ışık düğmeyi takılarak izlerdi.'),
      gaps: [{ text: 'lastReport', nth: 1, hint: L('Now minus the time of the last line.', 'Şu an eksi son satırın zamanı.') }] }
  ],
  play: [
    { do: L('Turn the knob all the way down: the LED goes dark.', 'Düğmeyi sonuna kadar kıs: LED söner.'), check: sim => sim.state('knob').pos < 0.02 && sim.state('led1').b < 0.02 },
    { do: L('Turn it all the way up.', 'Sonuna kadar aç.'), check: sim => sim.state('knob').pos > 0.97 && sim.state('led1').b > 0.6 }
  ],
  script: { ms: 5000, actions: [[600, 0.35], [900, 0.2], [1200, 0.08], [1500, 0], [2300, 0.15], [2600, 0.35], [2900, 0.6], [3200, 0.85], [3500, 1]].map(([t, value]) => ({ at: t, set: 'knob', key: 'pos', value })) },
  tune: [{ name: 'REPORT_MS', min: 50, max: 1000, step: 50, unit: 'ms', label: L('Time between two lines', 'İki satır arasındaki süre') }],
  challenges: [
    { ...L('Turn the direction around: left bright, right dark.', 'Yönü ters çevir: solda parlak, sağda karanlık.'), hint: L('Swap the last two numbers of `map`.', '`map` içindeki son iki sayının yerini değiştir.') },
    { ...L('The lower half of the knob changes a lot, the upper half hardly anything. Make the steps look even.', 'Düğmenin alt yarısı çok, üst yarısı az değişiklik yapıyor. Adımlar göze eşit görünsün.'), hint: L('Eyes react to ratios. Try `power = (long)power * power / 255;`.', 'Göz oranlara tepki verir. `power = (long)power * power / 255;` satırını dene.') },
    { ...L('Use the knob for the speed of a blinking light.', 'Düğmeyle yanıp sönme hızını ayarla.'), hint: L('Convert the value into a time, for example 50 to 1000 milliseconds.', 'Değeri bir süreye çevir, örneğin 50 ile 1000 milisaniye arasına.') }
  ],
  trouble: [
    { q: L('The LED is on or off, but nothing in between.', 'LED ya tam yanıyor ya sönüyor, arası yok.'), a: L('The wire is on a pin without the ~ sign. Only 3, 5, 6, 9, 10 and 11 can dim.', 'Kablo ~ işareti olmayan bir pinde. Parlaklığı yalnızca 3, 5, 6, 9, 10 ve 11 ayarlayabilir.') },
    { q: L('The numbers jump around although nobody touches the knob.', 'Düğmeye dokunmadığın hâlde sayılar zıplıyor.'), a: L('A0 is not connected to the middle leg. An open input picks up any voltage near it. Check the green wire and column 9.', 'A0 orta bacağa bağlı değil. Boşta kalan bir giriş çevresindeki gerilimleri toplar. Yeşil kabloya ve 9. sütuna bak.') },
    { q: L('The monitor shows strange characters.', 'Monitörde anlamsız karakterler çıkıyor.'), a: L('The speed in the monitor is different from the sketch. Set both to 9600.', 'Monitördeki hız programdakinden farklı. İkisini de 9600 yap.') }
  ]
};
