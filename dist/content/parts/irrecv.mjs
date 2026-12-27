import { D, UNO, BB } from '../kit.mjs';

export default {
  type: 'irrecv',
  what: {
    en: 'The eye for a remote control. It receives the flashing infrared (IR) light of a remote and passes it on as a clean digital signal.',
    tr: 'Uzaktan kumandanın gözü. Kumandanın yanıp sönen kızılötesi (IR) ışığını alır ve temiz bir dijital sinyal olarak iletir.'
  },
  how: [
    {
      en: 'Every key of a remote has a number. The remote sends it with an LED (light-emitting diode) whose infrared light the eye cannot see. Infrared light is everywhere, from the sun and from lamps. To stand out, the remote does not shine steadily: it flashes 38,000 times per second, that is 38 kilohertz (kHz).',
      tr: 'Kumandadaki her tuşun bir numarası vardır. Kumanda bu numarayı, kızılötesi ışığını gözün göremediği bir LED (ışık yayan diyot) ile gönderir. Kızılötesi ışık her yerde vardır, güneşten de lambadan da gelir. Kumanda ondan ayrılmak için sürekli yanmaz: saniyede 38.000 kez yanıp söner, yani 38 kilohertz (kHz).'
    },
    {
      en: 'In the black case sit a photodiode, an amplifier and a filter for exactly this 38 kHz. Sunlight does not flash, so the filter holds it back. As long as the right flashing arrives, OUT is LOW; in the pauses it is HIGH.',
      tr: 'Siyah kutunun içinde bir fotodiyot, bir yükselteç ve tam bu 38 kHz’e ayarlı bir filtre vardır. Güneş ışığı yanıp sönmez, filtre onu tutar. Doğru hızda yanıp sönen ışık geldiği sürece OUT LOW, aralarda HIGH olur.'
    },
    {
      en: 'The number is hidden in the length of the pauses. In the widely used NEC code a flash packet of 0.56 milliseconds (ms) followed by a pause of 0.56 ms means 0, a pause of 1.69 ms means 1. 32 of these bits carry the address of the device and the number of the key. The library `IRremote` measures the times and gives you the finished number.',
      tr: 'Numara, araların uzunluğunda gizlidir. Yaygın NEC kodunda 0,56 milisaniyelik (ms) bir ışık paketinden sonraki ara 0,56 ms ise 0, 1,69 ms ise 1 demektir. Böyle 32 bit, cihazın adresini ve tuşun numarasını taşır. `IRremote` kütüphanesi süreleri ölçer ve sana hazır numarayı verir.'
    }
  ],
  pins: {
    'OUT': { en: 'Output: normally HIGH, LOW while infrared flashes arrive. Goes to a digital pin.', tr: 'Çıkış: normalde HIGH, kızılötesi sinyal gelirken LOW. Dijital bir pine gider.' },
    'GND': { en: 'Ground, the 0 V point. It is the middle leg.', tr: 'Toprak, yani 0 V noktası. Ortadaki bacaktır.' },
    'VCC': { en: 'Supply, 2.7 to 5.5 volts (V). The order OUT, GND, VCC applies when the round dome looks at you; some types differ.', tr: 'Besleme, 2,7–5,5 volt (V). OUT, GND, VCC sırası, yuvarlak kubbe sana bakarken geçerlidir; bazı tiplerde sıra farklıdır.' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '2.7 to 5.5 V, about 1 milliamp', tr: '2,7–5,5 V, yaklaşık 1 miliamper' } },
    { k: { en: 'Flashing rate', tr: 'Yanıp sönme hızı' }, v: { en: '38 kHz', tr: '38 kHz' } },
    { k: { en: 'Range', tr: 'Menzil' }, v: { en: 'about 10 to 15 metres with a fresh battery in the remote', tr: 'kumandanın pili doluysa yaklaşık 10–15 metre' } },
    { k: { en: 'Angle', tr: 'Görüş açısı' }, v: { en: 'about 35° to each side', tr: 'her iki yana yaklaşık 35°' } }
  ],
  connect: {
    en: 'Turn the dome towards you. Then the legs are OUT, GND and VCC from left to right. Connect VCC to 5V, GND to GND and OUT to a digital pin, for example 2. Compare with the data sheet of your type before you switch on: a receiver connected the wrong way round gets hot and breaks.',
    tr: 'Kubbeyi kendine çevir. Bacaklar soldan sağa OUT, GND ve VCC olur. VCC’yi 5V’a, GND’yi GND’ye, OUT’u da 2 gibi bir dijital pine bağla. Elektrik vermeden önce kendi tipinin veri sayfasıyla karşılaştır: ters bağlanan alıcı ısınır ve bozulur.'
  },
  mistakes: [
    {
      en: 'Nothing arrives. Check the remote first: look at its LED through a phone camera while you press a key. Many cameras show the infrared light as a pale violet spot. No spot means an empty battery.',
      tr: 'Hiçbir şey gelmiyor. Önce kumandayı dene: tuşa basarken LED’ine telefon kamerasından bak. Birçok kamera kızılötesi ışığı soluk mor bir nokta olarak gösterir. Nokta yoksa pil bitmiştir.'
    },
    {
      en: 'Only the first key is received. The library waits until you have read the result. `IrReceiver.resume()` is missing at the end.',
      tr: 'Yalnızca ilk tuş algılanıyor. Kütüphane, sonucu okuduğunu söylemeni bekler. Sonda `IrReceiver.resume()` eksiktir.'
    },
    {
      en: 'While a key is held, the light flickers on and off. The remote sends a repeat signal about every 110 ms. Skip it with the flag `IRDATA_FLAGS_IS_REPEAT`.',
      tr: 'Tuş basılı kalınca ışık yanıp sönüyor. Kumanda yaklaşık 110 ms’de bir tekrar sinyali yollar. `IRDATA_FLAGS_IS_REPEAT` işaretine bakıp tekrarları atla.'
    },
    {
      en: '`analogWrite` on pin 3 or 11 stops working. The library uses the timer of these two pins to measure the times. Dim with pins 5, 6, 9 or 10.',
      tr: '3 ve 11 numaralı pinlerde `analogWrite` çalışmıyor. Kütüphane, süreleri ölçmek için bu iki pinin zamanlayıcısını kullanır. Işığı kısmak için 5, 6, 9 ya da 10’u seç.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'ir1', type: 'irrecv', at: 'bb:d9' },
      { id: 'r1', type: 'resistor', at: 'bb:b20', attrs: { ohms: 220 } },
      { id: 'led1', type: 'led', at: 'bb:d23', attrs: { color: 'green' } }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:bp2', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-out', a: 'uno:2', b: 'bb:b9', color: 'green' },
      { id: 'w-ig', a: 'bb:a10', b: 'bb:bn10', color: 'black' },
      { id: 'w-iv', a: 'bb:a11', b: 'bb:bp11', color: 'red' },
      { id: 'w-led', a: 'uno:9', b: 'bb:e20', color: 'yellow' },
      { id: 'w-lg', a: 'bb:a24', b: 'bb:bn24', color: 'black' }
    ]),
    code: `#include <IRremote.hpp>

const int IR_PIN = 2;
const int LED_PIN = 9;

bool lightOn = false;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
  IrReceiver.begin(IR_PIN, DISABLE_LED_FEEDBACK);
}

void loop() {
  if (IrReceiver.decode()) {
    int flags = IrReceiver.decodedIRData.flags;
    if (!(flags & IRDATA_FLAGS_IS_REPEAT)) {     // skip held keys
      Serial.println(IrReceiver.decodedIRData.command, HEX);
      lightOn = !lightOn;
      digitalWrite(LED_PIN, lightOn ? HIGH : LOW);
    }
    IrReceiver.resume();             // ready for the next signal
  }
}
`,
    try: { en: 'Press any key on the remote: the green light goes on, and off again with the next key.', tr: 'Kumandada herhangi bir tuşa bas: yeşil ışık yanar, sonraki tuşta söner.' },
    check: (sim, mem) => {
      const on = sim.state('led1').b > 0.3;
      if (!on && !mem.on) mem.dark = true;
      if (on && mem.dark) mem.on = (mem.on || 0) + 1;
      if (mem.on > 20 && !on) mem.off = true;       // stayed on for a while, then off
      return !!mem.off;
    },
    script: { ms: 3000, actions: [{ at: 700, set: 'ir1', key: 'ir', value: 'OK' }, { at: 1900, set: 'ir1', key: 'ir', value: '5' }] }
  }
};
