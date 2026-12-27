import { D, UNO, BB, mat } from '../kit.mjs';

export default {
  type: 'battery9v',
  what: {
    en: 'A rectangular 9 volt battery with a clip and two wires. It suits small loads for a short time: a sensor, a few lights, a small motor for tests.',
    tr: 'Başlığı ve iki kablosu olan dikdörtgen 9 voltluk pil. Kısa süreli küçük yükler için uygundur: bir sensör, birkaç ışık, deneme için küçük bir motor.'
  },
  how: [
    {
      en: 'In the metal case sit six small cells in a row, each with 1.5 volts (V). In every cell zinc gives off electrons, and manganese dioxide on the other side takes them up. They can only get there through your circuit: that is the current. When the zinc is used up, the battery is empty.',
      tr: 'Metal kutunun içinde, her biri 1,5 volt (V) olan altı küçük hücre art arda bağlıdır. Her hücrede çinko elektron verir, öbür taraftaki mangan dioksit bu elektronları alır. Elektronlar karşıya yalnızca senin devrenden geçerek ulaşır; akım budur. Çinko tükenince pil biter.'
    },
    {
      en: 'Six small cells have little room for material. A 9 V block holds about 500 milliamp-hours (mAh), a normal AA cell about 2500. At 50 milliamps (mA), an Uno with nothing attached, the block is empty after roughly 10 hours or less.',
      tr: 'Altı küçük hücrede malzeme için az yer vardır. 9 V’luk pil yaklaşık 500 miliamper-saat (mAh) taşır, normal bir AA pil ise yaklaşık 2500. Üstünde hiçbir şey takılı olmayan bir Uno bile yaklaşık 50 miliamper (mA) çeker; pil en çok 10 saat kadar dayanır.'
    },
    {
      en: 'The cells also have an inner resistance, together about 1.5 to 2 ohms (Ω) when new and more when used. If a motor draws 500 mA, about 1 V is already lost inside the battery. So its voltage sinks under load and rises again at rest.',
      tr: 'Hücrelerin bir iç direnci de vardır; yeni pilde toplam yaklaşık 1,5–2 ohm (Ω) olur, pil kullanıldıkça artar. Motor 500 mA çekerse yaklaşık 1 V daha pilin içinde kaybolur. Bu yüzden gerilim yük altında düşer, dinlenince yeniden yükselir.'
    }
  ],
  pins: {
    '-': { en: 'Minus, the black wire. It is joined with GND (ground, 0 V) of the Uno.', tr: 'Eksi, siyah kablo. Uno’nun GND’siyle (toprak, 0 V) birleşir.' },
    '+': { en: 'Plus, the red wire: about 9.5 V when new. Goes to VIN or to the motor supply of a driver, never to 5V or to a pin.', tr: 'Artı, kırmızı kablo: yeni pilde yaklaşık 9,5 V. VIN’e ya da sürücünün motor beslemesine gider; 5V’a ya da bir pine asla bağlanmaz.' }
  },
  facts: [
    { k: { en: 'Voltage', tr: 'Gerilim' }, v: { en: 'about 9.5 V new, empty below about 7 V for an Uno', tr: 'yeniyken yaklaşık 9,5 V; Uno için yaklaşık 7 V’un altında bitmiş sayılır' } },
    { k: { en: 'Capacity', tr: 'Kapasite' }, v: { en: 'about 500 to 600 mAh at a small current', tr: 'küçük akımda yaklaşık 500–600 mAh' } },
    { k: { en: 'Good for', tr: 'Uygun akım' }, v: { en: 'up to about 100 mA for longer, 500 mA only for moments', tr: 'uzun süre yaklaşık 100 mA’e kadar, 500 mA yalnızca kısa anlar için' } }
  ],
  connect: {
    en: 'To run an Uno from it, connect plus to VIN and minus to GND, or use the round socket. The board makes 5 V from it. To measure the battery with a pin, you must divide the voltage first, because a pin stands 5 V at most: 10 kiloohms (kΩ) and 4.7 kΩ in a row turn 9 V into 2.9 V. Do not let the metal contacts touch each other or a coin in your pocket.',
    tr: 'Uno’yu pille çalıştırmak için artıyı VIN’e, eksiyi GND’ye bağla ya da yuvarlak girişi kullan. Kart bundan 5 V üretir. Pili bir pinle ölçmek istersen önce gerilimi bölmelisin, çünkü pin en fazla 5 V kaldırır: art arda 10 kiloohm (kΩ) ve 4,7 kΩ, 9 V’u 2,9 V’a indirir. Metal uçlar birbirine ya da cebindeki bir bozuk paraya değmesin.'
  },
  mistakes: [
    {
      en: 'Plus is connected to 5V or to a pin. The chip on the Uno takes 5 V, and 9 V destroys it in a moment. Use VIN.',
      tr: 'Artı ucu 5V’a ya da bir pine bağlı. Uno’daki çip 5 V ile çalışır, 9 V onu anında bozar. VIN’i kullan.'
    },
    {
      en: 'The motor or servo runs weakly, and the Uno restarts. The small battery cannot supply the current. Use four AA cells (6 V) for motors.',
      tr: 'Motor ya da servo güçsüz çalışıyor, Uno yeniden başlıyor. Bu küçük pil gereken akımı veremez. Motorlar için dört AA pil (6 V) kullan.'
    },
    {
      en: 'The driver does not react although everything is connected. The minus side of the battery is not joined with GND of the Uno. Both circuits need this common point.',
      tr: 'Her şey bağlı ama sürücü tepki vermiyor. Pilin eksisi Uno’nun GND’siyle birleşmemiştir. İki devrenin bu ortak noktaya ihtiyacı vardır.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      mat('bat1', 'battery9v', 8, 'below'),
      { id: 'sw1', type: 'slideswitch', at: 'bb:e7', attrs: { pos: 1 } },
      { id: 'r1', type: 'resistor', at: 'bb:c8', attrs: { ohms: 10000 } },
      { id: 'r2', type: 'resistor', at: 'bb:c12', attrs: { ohms: 4700 } },
      { id: 'r3', type: 'resistor', at: 'bb:b21', attrs: { ohms: 220 } },
      { id: 'led1', type: 'led', at: 'bb:d24', attrs: { color: 'green' } }
    ], [
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-bm', a: 'bat1:-', b: 'bb:bn9', color: 'black' },
      { id: 'w-bp', a: 'bat1:+', b: 'bb:a7', color: 'red' },
      { id: 'w-mid', a: 'bb:a11', b: 'bb:a12', color: 'green' },
      { id: 'w-a0', a: 'uno:A0', b: 'bb:d11', color: 'green' },
      { id: 'w-rg', a: 'bb:a15', b: 'bb:bn15', color: 'black' },
      { id: 'w-led', a: 'uno:9', b: 'bb:e21', color: 'yellow' },
      { id: 'w-lg', a: 'bb:a25', b: 'bb:bn26', color: 'black' }
    ]),
    code: `const int BATTERY_PIN = A0;
const int LED_PIN = 9;
const float R_TOP = 10.0;      // kiloohms, on the battery side
const float R_BOTTOM = 4.7;    // kiloohms, on the ground side
const float GOOD = 7.0;        // volts

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  float atPin = analogRead(BATTERY_PIN) * 5.0 / 1023.0;
  float battery = atPin * (R_TOP + R_BOTTOM) / R_BOTTOM;
  Serial.println(battery);
  digitalWrite(LED_PIN, battery > GOOD ? HIGH : LOW);
  delay(200);
}
`,
    try: { en: 'Slide the switch to connect the battery: the green light says that it has more than 7 V.', tr: 'Pili bağlamak için anahtarı kaydır: yeşil ışık, pilde 7 V’tan fazla olduğunu söyler.' },
    check: (sim, mem) => {
      const { pos } = sim.state('sw1'), on = sim.state('led1').b > 0.3;
      if (pos === mem.first && !on) mem.off = true;
      if (mem.first === undefined) mem.first = pos;
      if (mem.off && pos !== mem.first && on) mem.on = true;
      return !!mem.on;
    },
    script: { ms: 2500, actions: [{ at: 800, set: 'sw1', key: 'pos', value: 0 }] }
  }
};
