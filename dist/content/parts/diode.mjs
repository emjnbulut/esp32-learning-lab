import { D, UNO, BB } from '../kit.mjs';

export default {
  type: 'diode',
  what: {
    en: 'A diode lets current through in one direction and blocks it in the other. The 1N4007 is the usual one for supplies and for protection next to motors.',
    tr: 'Diyot akımı bir yönde geçirir, ters yönde durdurur. 1N4007, beslemelerde ve motorların yanında koruma için en çok kullanılan diyottur.'
  },
  how: [
    {
      en: 'Inside lies a silicon crystal of two layers: one has electrons to spare, in the other electrons are missing. Where they touch, the spare electrons have already filled the empty places. A very thin zone without free charges remains, and it does not conduct.',
      tr: 'İçinde iki katmanlı bir silisyum kristali vardır: birinde fazladan elektron bulunur, diğerinde elektron eksiktir. İkisinin değdiği yerde fazla elektronlar boş yerleri çoktan doldurmuştur. Orada serbest yük taşımayan, çok ince ve iletmeyen bir bölge kalır.'
    },
    {
      en: 'Voltage in the forward direction pushes charges into this zone. From about 0.6 volts (V) on it disappears and current flows; the diode keeps 0.6 to 0.7 V for itself, at 1 ampere (A) up to 1.1 V. Voltage the other way round pulls the charges apart, the zone gets wider, and the 1N4007 blocks up to 1000 V.',
      tr: 'İletim yönündeki gerilim bu bölgeye yük iter. Yaklaşık 0,6 volttan (V) sonra bölge ortadan kalkar ve akım geçer; diyotun üzerinde 0,6–0,7 V kalır, 1 amperde (A) en fazla 1,1 V. Ters gerilim yükleri birbirinden uzaklaştırır, bölge genişler ve 1N4007 1000 V’a kadar akımı durdurur.'
    },
    {
      en: 'Its most important job sits next to motors and relays. Their coils store energy in a magnetic field. When a transistor switches the current off, the coil keeps pushing it on and creates a voltage peak that can destroy the transistor. A diode across the coil gives this current a way round until the energy is used up.',
      tr: 'En önemli görevi motorların ve rölelerin yanındadır. Bobinler manyetik alanda enerji depolar. Transistör akımı kesince bobin akımı sürdürmeye çalışır ve transistörü bozabilecek yüksek bir gerilim darbesi üretir. Bobinin uçlarına bağlanan diyot, enerji bitene kadar bu akıma dönecek bir yol açar.'
    }
  ],
  pins: {
    'A': { en: 'Anode, the end without the stripe. Current goes in here.', tr: 'Anot, çizgisiz uç. Akım buradan girer.' },
    'K': { en: 'Cathode, the end with the silver stripe. Current comes out here.', tr: 'Katot, gümüş çizgili uç. Akım buradan çıkar.' }
  },
  facts: [
    { k: { en: 'Current', tr: 'Akım' }, v: { en: 'up to 1 A', tr: 'en fazla 1 A' } },
    { k: { en: 'Voltage lost in the forward direction', tr: 'İletim yönünde üzerinde kalan gerilim' }, v: { en: '0.6 to 0.7 V at small currents, up to 1.1 V at 1 A', tr: 'küçük akımlarda 0,6–0,7 V, 1 A’de en fazla 1,1 V' } },
    { k: { en: 'Blocks up to', tr: 'Durdurduğu ters gerilim' }, v: { en: '1000 V', tr: '1000 V’a kadar' } },
    { k: { en: 'Marking', tr: 'İşaret' }, v: { en: 'silver stripe = the end where current leaves', tr: 'gümüş çizgi = akımın çıktığı uç' } }
  ],
  connect: {
    en: 'The diode goes into the path with the stripe towards GND (ground, 0 V), so that the current leaves at the stripe. As protection for a motor or a relay it sits the other way round, across the two wires of the coil with the stripe towards plus: there it does nothing in normal operation and conducts only at the moment of switching off. It does not limit the current; a light still needs its resistor.',
    tr: 'Diyotu akımın yoluna, çizgisi GND (toprak, 0 V) tarafına bakacak şekilde tak; akım çizgili uçtan çıkar. Motoru ya da röleyi korurken ise tersine durur: bobinin iki ucu arasına, çizgisi artıya bakacak şekilde bağlanır. Orada normal çalışmada hiçbir şey yapmaz, yalnızca akım kesildiği anda iletir. Diyot akımı sınırlamaz; ışığın yine kendi direncine ihtiyacı vardır.'
  },
  mistakes: [
    {
      en: 'Nothing works behind the diode. It is turned around and blocks. Find the stripe and turn it towards the side where the current should come out.',
      tr: 'Diyottan sonraki hiçbir şey çalışmıyor. Diyot ters takılmıştır, akımı durdurur. Çizgiyi bul ve akımın çıkacağı tarafa çevir.'
    },
    {
      en: 'The protective diode at the motor is turned around. It then joins plus and minus directly: the battery and the transistor get hot, the motor does not turn. The stripe has to point to plus.',
      tr: 'Motorun koruma diyotu ters takılmış. O zaman artı ile eksiyi doğrudan birleştirir: pil ve transistör ısınır, motor dönmez. Çizgi artıya bakmalı.'
    },
    {
      en: 'A sensor behind the diode shows wrong values. Of 5 V only about 4.3 V are left after it. Give sensors their power without a diode in front.',
      tr: 'Diyottan sonra bağlanan sensör yanlış değer gösteriyor. 5 V’tan geriye yaklaşık 4,3 V kalır. Sensörlerin beslemesini diyottan geçirme.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'btn1', type: 'button', at: 'bb:f4' },
      { id: 'led-red', type: 'led', at: 'bb:d9', attrs: { color: 'red' } },
      { id: 'r-red', type: 'resistor', at: 'bb:b9', attrs: { ohms: 330 } },
      { id: 'd1', type: 'diode', at: 'bb:d12', attrs: { span: 4 } },
      { id: 'r-green', type: 'resistor', at: 'bb:b16', attrs: { ohms: 330 } },
      { id: 'led-green', type: 'led', at: 'bb:d19', attrs: { color: 'green' } }
    ], [
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-btn', a: 'uno:2', b: 'bb:a4', color: 'blue' },
      { id: 'w-btn-gnd', a: 'bb:a6', b: 'bb:bn6', color: 'black' },
      { id: 'w-front', a: 'uno:8', b: 'bb:a12', color: 'orange' },
      { id: 'w-behind', a: 'uno:9', b: 'bb:a16', color: 'yellow' },
      { id: 'w-red-gnd', a: 'bb:a10', b: 'bb:bn10', color: 'black' },
      { id: 'w-green-gnd', a: 'bb:a20', b: 'bb:bn20', color: 'black' }
    ]),
    code: `const int BUTTON_PIN = 2;
const int FRONT_PIN = 8;    // the end without the stripe
const int BEHIND_PIN = 9;   // the end with the stripe

void feed(int on, int off) {
  pinMode(off, INPUT);      // this pin lets go of its wire
  pinMode(on, OUTPUT);
  digitalWrite(on, HIGH);   // this one gives 5 V
}

void setup() {
  pinMode(BUTTON_PIN, INPUT_PULLUP);   // pressed reads LOW
}

void loop() {
  if (digitalRead(BUTTON_PIN) == LOW) {
    feed(BEHIND_PIN, FRONT_PIN);
  } else {
    feed(FRONT_PIN, BEHIND_PIN);
  }
}
`,
    try: {
      en: 'At first the current enters in front of the diode and both lights are on. Hold the button: now it enters behind the diode, cannot go back, and the red light goes out.',
      tr: 'Başta akım diyotun önünden girer ve iki ışık da yanar. Butonu basılı tut: akım şimdi diyotun arkasından girer, geri dönemez ve kırmızı ışık söner.'
    },
    check: (sim, mem) => {
      const red = sim.state('led-red').b, green = sim.state('led-green').b;
      if (red > 0.3 && green > 0.3 && sim.state('d1').on) mem.both = true;
      return !!mem.both && red < 0.05 && green > 0.3 && !sim.state('d1').on;
    },
    script: { ms: 3000, actions: [{ at: 900, set: 'btn1', key: 'down', value: true }, { at: 2200, set: 'btn1', key: 'down', value: false }] }
  }
};
