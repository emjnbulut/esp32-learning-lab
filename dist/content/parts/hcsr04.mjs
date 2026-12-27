import { D, UNO, BB } from '../kit.mjs';

export default {
  type: 'hcsr04',
  what: {
    en: 'The HC-SR04 measures the distance to an object with ultrasound, sound that is too high for the ear. It reaches from 2 centimetres to about 4 metres.',
    tr: 'HC-SR04, bir cisme olan uzaklığı ultrasonla ölçer; ultrason, kulağın duyamayacağı kadar tiz sestir. 2 santimetreden yaklaşık 4 metreye kadar ölçebilir.'
  },
  how: [
    {
      en: 'The two metal cans look the same but do different jobs. The one marked T sends: a thin disc in it vibrates 40,000 times per second. The one marked R receives. When the Uno gives a pulse of 10 microseconds (µs) on TRIG, the board sends out a packet of eight vibrations.',
      tr: 'İki metal silindir birbirine benzer ama işleri farklıdır. T yazan gönderir: içindeki ince disk saniyede 40.000 kez titreşir. R yazan dinler. Uno, TRIG’e 10 mikrosaniyelik (µs) bir darbe verince kart sekiz titreşimlik bir ses paketi yollar.'
    },
    {
      en: 'At the same moment the board sets ECHO to HIGH. The sound flies to the object, bounces off and comes back to the receiver. Then ECHO goes LOW again. The length of this HIGH pulse is the travel time, and `pulseIn` measures it in microseconds.',
      tr: 'Paket çıkınca kart ECHO’yu HIGH yapar. Ses cisme gider, çarpıp geri döner ve alıcıya ulaşır. O anda ECHO yeniden LOW olur. Bu HIGH darbesinin uzunluğu sesin yolda geçirdiği süredir; `pulseIn` onu mikrosaniye olarak ölçer.'
    },
    {
      en: 'Sound covers about 343 metres per second in air at 20 °C, that is 1 cm in 29 µs. The way goes there and back, so each centimetre of distance costs 58 µs. Divide the time by 58 and you have centimetres. A pulse of 1160 µs means 20 cm.',
      tr: 'Ses 20 °C’lik havada saniyede yaklaşık 343 metre yol alır, yani 1 cm’yi 29 µs’de geçer. Yol gidiş ve dönüş olduğu için uzaklığın her santimetresi 58 µs tutar. Süreyi 58’e bölersen santimetreyi bulursun. 1160 µs’lik bir darbe 20 cm demektir.'
    },
    {
      en: 'The sound spreads as a cone of about 15° to each side at most. Soft things such as curtains and clothes swallow it, and a smooth surface at an angle reflects it away. In both cases no echo comes back, and the board ends the pulse by itself after about 38 milliseconds (some boards later).',
      tr: 'Ses, yaklaşık 15°’lik bir koni içinde yayılır. Perde ve giysi gibi yumuşak şeyler sesi yutar; eğik duran düz bir yüzey ise başka yöne yansıtır. İki durumda da yankı dönmez ve kart darbeyi yaklaşık 38 milisaniye sonra kendisi bitirir (bazı kartlarda daha geç).'
    }
  ],
  pins: {
    'VCC': { en: 'Supply, 5 volts (V).', tr: 'Besleme, 5 volt (V).' },
    'TRIG': { en: 'Trigger input: a HIGH pulse of at least 10 µs starts one measurement.', tr: 'Tetik girişi: en az 10 µs süren bir HIGH darbesi bir ölçüm başlatır.' },
    'ECHO': { en: 'Output: stays HIGH as long as the sound is on its way. It delivers 5 V.', tr: 'Çıkış: ses yolda olduğu sürece HIGH kalır. 5 V verir.' },
    'GND': { en: 'Ground, the 0 V point.', tr: 'Toprak, yani 0 V noktası.' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '5 V, about 15 milliamps (mA)', tr: '5 V, yaklaşık 15 miliamper (mA)' } },
    { k: { en: 'Range', tr: 'Ölçüm aralığı' }, v: { en: '2 to 400 cm; reliable up to about 2 to 3 metres', tr: '2–400 cm; güvenilir olduğu yer yaklaşık 2–3 metreye kadar' } },
    { k: { en: 'Accuracy', tr: 'Doğruluk' }, v: { en: 'about 3 mm at best', tr: 'en iyi durumda yaklaşık 3 mm' } },
    { k: { en: 'Time per centimetre', tr: 'Santimetre başına süre' }, v: { en: '58 µs (there and back)', tr: '58 µs (gidiş ve dönüş)' } },
    { k: { en: 'Pause between two measurements', tr: 'İki ölçüm arası bekleme' }, v: { en: 'about 60 milliseconds, so that old echoes die away', tr: 'yaklaşık 60 milisaniye; eski yankıların sönmesi için' } }
  ],
  connect: {
    en: 'Connect VCC to 5V, GND to GND, TRIG and ECHO to two digital pins, for example 9 and 8. Push it into the breadboard so that the two cans look away from your other parts. ECHO delivers 5 V: that suits the Uno, but an ESP32 stands only 3.3 V and needs a voltage divider of 1 kiloohm (kΩ) and 2 kΩ.',
    tr: 'VCC’yi 5V’a, GND’yi GND’ye; TRIG ile ECHO’yu iki dijital pine, örneğin 9 ve 8’e bağla. Breadboard’a, silindirler öteki parçalara bakmayacak şekilde tak. ECHO 5 V verir: Uno için uygundur, ama ESP32 en çok 3,3 V kaldırır ve 1 kiloohm (kΩ) ile 2 kΩ’dan oluşan bir gerilim bölücü ister.'
  },
  mistakes: [
    {
      en: 'The result is always 0. `pulseIn` waited in vain: TRIG and ECHO are swapped, or VCC is missing. Check the four names on the board against your wires.',
      tr: 'Sonuç hep 0. `pulseIn` boşuna beklemiştir: TRIG ile ECHO yer değiştirmiştir ya da VCC eksiktir. Karttaki dört adı kablolarınla karşılaştır.'
    },
    {
      en: 'The value jumps between a sensible number and a huge one. The object is soft, small or at an angle. Measure against a flat box or a wall, and use the middle one of three measurements.',
      tr: 'Değer, mantıklı bir sayı ile çok büyük bir sayı arasında gidip geliyor. Cisim yumuşak, küçük ya da eğiktir. Düz bir kutuya ya da duvara karşı ölç ve üç ölçümün ortancasını kullan.'
    },
    {
      en: 'Near objects are reported far away. Below 2 cm the receiver is still busy with the outgoing sound. Mount the sensor a few centimetres behind the front edge.',
      tr: 'Çok yakındaki cisim uzakta görünüyor. 2 cm’nin altında alıcı hâlâ giden sesle meşguldür. Sensörü ön kenardan birkaç santimetre geriye yerleştir.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'son1', type: 'hcsr04', at: 'bb:b9' },
      { id: 'r1', type: 'resistor', at: 'bb:b22', attrs: { ohms: 220 } },
      { id: 'led1', type: 'led', at: 'bb:d25', attrs: { color: 'red' } }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:bp2', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-sv', a: 'bb:a9', b: 'bb:bp9', color: 'red' },
      { id: 'w-sg', a: 'bb:a12', b: 'bb:bn12', color: 'black' },
      { id: 'w-trig', a: 'uno:9', b: 'bb:d10', color: 'yellow' },
      { id: 'w-echo', a: 'uno:8', b: 'bb:d11', color: 'green' },
      { id: 'w-led', a: 'uno:5', b: 'bb:e22', color: 'orange' },
      { id: 'w-lg', a: 'bb:a26', b: 'bb:bn26', color: 'black' }
    ]),
    code: `const int TRIG_PIN = 9;
const int ECHO_PIN = 8;
const int LED_PIN = 5;            // a pin with ~ can dim

void setup() {
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(TRIG_PIN, HIGH);   // 10 microseconds start it
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long time = pulseIn(ECHO_PIN, HIGH, 30000);   // 0 = no echo
  int cm = time / 58;
  Serial.println(cm);
  int light = 0;
  if (time > 0) {
    light = constrain(map(cm, 5, 60, 255, 0), 0, 255);
  }
  analogWrite(LED_PIN, light);    // the closer, the brighter
  delay(60);                      // let old echoes die away
}
`,
    try: { en: 'Move the distance down to a few centimetres: the closer the object, the brighter the red light.', tr: 'Mesafeyi birkaç santimetreye indir: cisim yaklaştıkça kırmızı ışık parlaklaşır.' },
    check: (sim, mem) => {
      const { cm } = sim.state('son1'), { b } = sim.state('led1');
      if (cm > 100 && b < 0.05) mem.far = true;
      if (mem.far && cm > 20 && cm < 40 && b > 0.1 && b < 0.85) mem.mid = b;
      if (mem.mid && cm < 8 && b > mem.mid) mem.near = true;
      return !!mem.near;
    },
    script: { ms: 4000, actions: [{ at: 500, set: 'son1', key: 'cm', value: 150 }, { at: 1500, set: 'son1', key: 'cm', value: 30 }, { at: 2600, set: 'son1', key: 'cm', value: 5 }] }
  }
};
