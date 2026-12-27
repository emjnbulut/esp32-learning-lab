import { D, UNO, BB, mat } from '../kit.mjs';

export default {
  type: 'gas',
  what: {
    en: 'The MQ-2 reacts to flammable gases and smoke. It is good for experiments that show “more” or “less” gas. It is not a safety device.',
    tr: 'MQ-2, yanıcı gazlara ve dumana tepki verir. Gazın “arttığını” ya da “azaldığını” gösteren deneyler için uygundur. Bir güvenlik cihazı değildir.'
  },
  how: [
    {
      en: 'Under the steel mesh sits a small ceramic tube with a layer of tin dioxide, a semiconductor. A heating wire in the tube keeps it at a few hundred degrees. In clean air, oxygen settles on the hot layer and holds electrons there, so the resistance is high.',
      tr: 'Çelik ızgaranın altında, üzeri kalay dioksit adlı yarı iletkenle kaplı küçük bir seramik boru vardır. İçindeki ısıtma teli onu birkaç yüz derecede tutar. Temiz havada oksijen bu sıcak katmana yapışır ve elektronları tutar; direnç yüksektir.'
    },
    {
      en: 'Flammable gas reacts with this oxygen. The electrons become free again and the resistance falls, the more gas the lower. A second resistor on the board turns this into a voltage at AO that rises with the amount of gas.',
      tr: 'Yanıcı gaz bu oksijenle tepkimeye girer. Elektronlar yeniden serbest kalır ve direnç düşer; gaz ne kadar çoksa o kadar düşük olur. Karttaki ikinci direnç bunu AO’da gaz miktarıyla yükselen bir gerilime çevirir.'
    },
    {
      en: 'The heater has about 31 ohms (Ω). At 5 volts (V) this means about 160 milliamps (mA), and the metal cap gets warm to hot. That is normal. A pin of the Uno delivers only 20 mA, so the supply always comes from the 5V pin.',
      tr: 'Isıtıcının direnci yaklaşık 31 ohm’dur (Ω). 5 voltta (V) bu, yaklaşık 160 miliamper (mA) demektir ve metal başlık ılık ile sıcak arası olur. Bu normaldir. Uno’nun bir dijital pini yalnızca 20 mA verebilir, bu yüzden besleme her zaman 5V pininden gelir.'
    },
    {
      en: 'The layer must be hot before the numbers mean anything. After power-on the value starts high and sinks for a few minutes. For exact measurements the maker asks for more than 48 hours of heating. The sensor also cannot say which gas it is: lighter gas, alcohol vapour and smoke all raise the number.',
      tr: 'Sayıların anlamlı olması için katman ısınmalıdır. Açılışta değer yüksek başlar ve birkaç dakika boyunca düşer. Üretici, doğru ölçüm için 48 saatten uzun ısıtma ister. Sensör hangi gaz olduğunu da söyleyemez: çakmak gazı, alkol buharı ve duman sayıyı aynı şekilde yükseltir.'
    }
  ],
  pins: {
    'VCC': { en: 'Supply, 5 V, about 160 mA for the heater. Never from a digital pin.', tr: 'Besleme, 5 V; ısıtıcı yaklaşık 160 mA çeker. Asla dijital pinden besleme.' },
    'GND': { en: 'Ground, the 0 V point.', tr: 'Toprak, yani 0 V noktası.' },
    'DO': { en: 'Digital output: LOW when there is more gas than the limit set with the blue screw.', tr: 'Dijital çıkış: gaz, mavi vidayla ayarlanan sınırı aşınca LOW.' },
    'AO': { en: 'Analog output: more gas, higher voltage. Goes to A0 to A5.', tr: 'Analog çıkış: gaz arttıkça gerilim yükselir. A0–A5 pinlerinden birine gider.' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '5 V, about 160 mA', tr: '5 V, yaklaşık 160 mA' } },
    { k: { en: 'Warm-up', tr: 'Isınma' }, v: { en: 'some minutes for experiments, over 48 hours for exact values', tr: 'deney için birkaç dakika, kesin değerler için 48 saatten fazla' } },
    { k: { en: 'Range', tr: 'Ölçüm aralığı' }, v: { en: '300 to 10,000 ppm (parts per million) of flammable gas', tr: '300–10.000 ppm (milyonda bir parça) yanıcı gaz' } },
    { k: { en: 'Reacts to', tr: 'Tepki verdiği gazlar' }, v: { en: 'butane, propane, methane, hydrogen, alcohol, smoke', tr: 'bütan, propan, metan, hidrojen, alkol, duman' } }
  ],
  connect: {
    en: 'Connect VCC to 5V, GND to GND and AO to A0. Let it warm up, note the number in fresh air and set the limit about 100 to 200 above it. For a test, hold a cloth with some hand sanitiser near the mesh. Do not let lighter gas stream out in a room, and do not touch the hot cap.',
    tr: 'VCC’yi 5V’a, GND’yi GND’ye, AO’yu A0’a bağla. Isınmasını bekle, temiz havadaki sayıyı not et ve sınırı bunun 100–200 üstüne koy. Denemek için ızgaranın yanına biraz el dezenfektanı sürülmüş bir bez tut. Odaya çakmak gazı salma ve sıcak başlığa dokunma.'
  },
  mistakes: [
    {
      en: 'Right after switching on it reports gas. The layer is still cold. Ignore the values of the first minutes.',
      tr: 'Açar açmaz gaz bildiriyor. Katman henüz soğuktur. İlk dakikalardaki değerleri dikkate alma.'
    },
    {
      en: 'The Uno restarts or the sensor stays cold. The heater does not get enough current, because it hangs on a pin or shares the 5V pin with motors. Connect VCC directly to 5V and give motors their own supply.',
      tr: 'Uno yeniden başlıyor ya da sensör soğuk kalıyor. Isıtıcı yeterli akım alamıyordur; ya dijital pine bağlıdır ya da 5V pinini motorlarla paylaşıyordur. VCC’yi doğrudan 5V’a bağla, motorlara ayrı kaynak ver.'
    },
    {
      en: 'You want to protect your home from gas or carbon monoxide with it. Do not: the module is not tested for this, and the MQ-2 is not made for carbon monoxide. Buy a certified alarm.',
      tr: 'Evi gazdan ya da karbonmonoksitten bununla korumak istiyorsun. Yapma: modül bunun için sınanmamıştır, MQ-2 karbonmonoksit için de üretilmemiştir. Belgeli bir alarm cihazı al.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      mat('gas1', 'gas', 8, 'below'),
      { id: 'r1', type: 'resistor', at: 'bb:b20', attrs: { ohms: 220 } },
      { id: 'led1', type: 'led', at: 'bb:d23', attrs: { color: 'red' } }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:bp2', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-ao', a: 'uno:A0', b: 'gas1:AO', color: 'green' },
      { id: 'w-sg', a: 'gas1:GND', b: 'bb:bn10', color: 'black' },
      { id: 'w-sv', a: 'gas1:VCC', b: 'bb:bp11', color: 'red' },
      { id: 'w-led', a: 'uno:9', b: 'bb:e20', color: 'yellow' },
      { id: 'w-lg', a: 'bb:a24', b: 'bb:bn24', color: 'black' }
    ]),
    code: `const int GAS_PIN = A0;
const int LED_PIN = 9;
const int LIMIT = 400;       // fresh air plus about 200

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int gas = analogRead(GAS_PIN);
  Serial.println(gas);
  if (gas > LIMIT) {
    digitalWrite(LED_PIN, !digitalRead(LED_PIN));    // blink
  } else {
    digitalWrite(LED_PIN, LOW);
  }
  delay(150);
}
`,
    try: { en: 'Raise the gas above the limit: the red light starts to blink and stops in fresh air.', tr: 'Gazı sınırın üstüne çıkar: kırmızı ışık yanıp sönmeye başlar, temiz havada durur.' },
    check: (sim, mem) => {
      const { ppm } = sim.state('gas1'), on = sim.state('led1').b > 0.3;
      if (ppm > 0.6 && on !== mem.last) { mem.changes = (mem.changes || 0) + 1; mem.last = on; }
      if (mem.changes > 5 && ppm < 0.1) mem.dark = on ? 0 : (mem.dark || 0) + 1;
      return mem.dark > 25;
    },
    script: { ms: 4000, actions: [{ at: 700, set: 'gas1', key: 'ppm', value: 0.8 }, { at: 2300, set: 'gas1', key: 'ppm', value: 0 }] }
  }
};
