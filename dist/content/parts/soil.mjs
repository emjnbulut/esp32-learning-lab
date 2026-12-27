import { D, UNO, BB, mat } from '../kit.mjs';

export default {
  type: 'soil',
  what: {
    en: 'A fork with two metal prongs that you push into the soil of a plant pot, and a small board that turns the moisture into a voltage.',
    tr: 'Saksının toprağına batırılan iki metal uçlu bir çatal ve nemi gerilime çeviren küçük bir kart.'
  },
  how: [
    {
      en: 'The board sends a small current from one prong through the soil to the other. Pure earth hardly conducts, but the water in it does, because it contains dissolved salts. Wet soil therefore has a low resistance, dry soil a high one.',
      tr: 'Kart, bir uçtan ötekine toprağın içinden küçük bir akım geçirir. Kuru toprak akımı neredeyse hiç iletmez, içindeki su ise iletir, çünkü suda çözünmüş tuzlar vardır. Bu yüzden ıslak toprağın direnci düşük, kuru toprağınki yüksektir.'
    },
    {
      en: 'Together with a resistor of 10 kiloohms (kΩ) on the board, the soil forms a voltage divider, two resistances in a row that share the supply voltage. AO is the point between them. The board has the resistor on the supply side, so the logic is reversed: dry gives a high number up to 1023, wet a low one.',
      tr: 'Toprak, karttaki 10 kiloohm’luk (kΩ) dirençle birlikte bir gerilim bölücü oluşturur; yani besleme gerilimini art arda duran iki direnç paylaşır. AO ikisinin arasındaki noktadır. Kartta sabit direnç besleme tarafındadır, bu yüzden mantık terstir: kuru toprak 1023’e varan yüksek, ıslak toprak düşük sayı verir.'
    },
    {
      en: 'The current also attacks the prongs: metal dissolves on the plus side. Powered all the time, a fork can be worn out after a few weeks. If you supply it only for the short moment of measuring, a few times per day, it lasts far longer.',
      tr: 'Bu akım uçları da aşındırır: artı taraftaki metal çözülür. Sürekli beslenen bir çatal birkaç haftada kullanılmaz hâle gelebilir. Günde birkaç kez, yalnızca ölçüm anında beslersen çok daha uzun dayanır.'
    }
  ],
  pins: {
    'AO': { en: 'Analog output: high voltage when dry, low when wet. Goes to A0 to A5.', tr: 'Analog çıkış: kuruyken yüksek, ıslakken düşük gerilim. A0–A5 pinlerinden birine gider.' },
    'DO': { en: 'Digital output: LOW when the soil is wetter than the limit set with the blue screw.', tr: 'Dijital çıkış: toprak, mavi vidayla ayarlanan sınırdan ıslaksa LOW.' },
    'GND': { en: 'Ground, the 0 volt point.', tr: 'Toprak hattı, yani 0 volt noktası (saksıdaki toprakla ilgisi yok).' },
    'VCC': { en: 'Supply, 3.3 to 5 volts (V).', tr: 'Besleme, 3,3–5 volt (V).' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '3.3 to 5 V, less than 20 milliamps (mA)', tr: '3,3–5 V, 20 miliamperden (mA) az' } },
    { k: { en: 'In dry air', tr: 'Kuru havada' }, v: { en: 'about 1000 to 1023', tr: 'yaklaşık 1000–1023' } },
    { k: { en: 'In water', tr: 'Suda' }, v: { en: 'about 200 to 400, different for each fork', tr: 'yaklaşık 200–400, her çatalda farklı' } },
    { k: { en: 'Depth', tr: 'Batırma derinliği' }, v: { en: 'only the prongs, 4 to 6 cm; the board stays outside', tr: 'yalnızca uçlar, 4–6 cm; kart dışarıda kalır' } }
  ],
  connect: {
    en: 'The fork is joined to the board with two wires; their order does not matter. On the board connect AO to A0, GND to GND and VCC to a digital pin, for example 7, so that the sketch can switch the current off. DO stays free if you read AO. First write down the number in dry soil and right after watering, then choose the limit between them.',
    tr: 'Çatal karta iki kabloyla bağlanır, sıraları önemli değildir. Kartta AO’yu A0’a, GND’yi GND’ye, VCC’yi de 7 gibi bir dijital pine bağla; böylece program akımı kesebilir. AO’yu okuyorsan DO boş kalır. Önce kuru topraktaki ve suladıktan hemen sonraki sayıyı not et, sonra sınırı ikisinin arasında seç.'
  },
  mistakes: [
    {
      en: 'The number is 1023 although the soil is wet. The fork has no contact: a loose wire between fork and board, or the prongs stand in a gap. Press the soil against the prongs.',
      tr: 'Toprak ıslak ama sayı 1023. Çatal temas etmiyordur: çatalla kart arasındaki kablo gevşektir ya da uçlar boşlukta duruyordur. Toprağı uçlara doğru bastır.'
    },
    {
      en: 'The plant gets water when it is already wet. The sketch takes a high number for “wet”. On this board high means dry.',
      tr: 'Bitki zaten ıslakken sulanıyor. Program yüksek sayıyı “ıslak” sanıyordur. Bu kartta yüksek sayı kuru demektir.'
    },
    {
      en: 'The values drift from week to week and the prongs turn dark. They are corroding. Supply the board only while measuring; for long use take a capacitive sensor, whose metal is covered.',
      tr: 'Değerler haftadan haftaya kayıyor ve uçlar kararıyor. Uçlar aşınıyordur. Kartı yalnızca ölçerken besle; uzun süreli kullanımda metali kaplı olan kapasitif sensörü seç.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      mat('soil1', 'soil', 8, 'below'),
      { id: 'r1', type: 'resistor', at: 'bb:b20', attrs: { ohms: 220 } },
      { id: 'led1', type: 'led', at: 'bb:d23', attrs: { color: 'red' } }
    ], [
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-ao', a: 'uno:A0', b: 'soil1:AO', color: 'green' },
      { id: 'w-sg', a: 'soil1:GND', b: 'bb:bn9', color: 'black' },
      { id: 'w-sv', a: 'uno:7', b: 'soil1:VCC', color: 'red' },
      { id: 'w-led', a: 'uno:9', b: 'bb:e20', color: 'yellow' },
      { id: 'w-lg', a: 'bb:a24', b: 'bb:bn24', color: 'black' }
    ]),
    code: `const int SOIL_PIN = A0;
const int POWER_PIN = 7;     // supplies the sensor
const int LED_PIN = 9;
const int DRY = 700;         // above this number the plant is thirsty

int readSoil() {
  digitalWrite(POWER_PIN, HIGH);
  delay(10);                 // the voltage needs time to settle
  int value = analogRead(SOIL_PIN);
  digitalWrite(POWER_PIN, LOW);     // protects the metal prongs
  return value;
}

void setup() {
  pinMode(POWER_PIN, OUTPUT);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  bool thirsty = readSoil() > DRY;
  digitalWrite(LED_PIN, thirsty ? HIGH : LOW);
  delay(1000);               // for a real plant: once per hour
}
`,
    try: { en: 'Let the soil dry out: the red light asks for water. Raise the moisture and it goes out within a second.', tr: 'Toprağı kurut: kırmızı ışık su ister. Nemi artır, bir saniye içinde söner.' },
    check: (sim, mem) => {
      const { moist } = sim.state('soil1'), on = sim.state('led1').b > 0.3;
      if (moist < 0.2 && on) mem.dry = true;
      if (mem.dry && moist > 0.6 && !on) mem.watered = true;
      return !!mem.watered;
    },
    script: { ms: 4500, actions: [{ at: 700, set: 'soil1', key: 'moist', value: 0.1 }, { at: 2600, set: 'soil1', key: 'moist', value: 0.8 }] }
  }
};
