import { D, UNO, BB } from '../kit.mjs';

export default {
  type: 'dht11',
  what: {
    en: 'The DHT11 measures the temperature and the humidity of the air. It sends both as finished numbers through a single wire.',
    tr: 'DHT11 havanın sıcaklığını ve nemini ölçer. İkisini de hazır sayı olarak tek bir kablodan gönderir.'
  },
  how: [
    {
      en: 'Behind the grid sit two sensors. The humidity sensor is a thin layer between two electrodes that takes up water from the air. The more water it holds, the better it conducts. The temperature sensor is an NTC, a resistor whose resistance falls when it gets warmer.',
      tr: 'Izgaranın arkasında iki algılayıcı vardır. Nem algılayıcısı, iki elektrot arasında duran ve havadaki suyu emen ince bir katmandır. İçindeki su arttıkça elektriği daha iyi iletir. Sıcaklık algılayıcısı ise bir NTC’dir, yani ısındıkça direnci düşen bir dirençtir.'
    },
    {
      en: 'A small chip in the blue case measures both, corrects the values with calibration data from the factory and sends 40 bits: two bytes of humidity, two bytes of temperature and one byte for checking. If the check byte does not match the sum of the others, the library throws the message away.',
      tr: 'Mavi kutunun içindeki küçük çip ikisini de ölçer, fabrikada kaydedilmiş ayar verileriyle düzeltir ve 40 bit gönderir: iki bayt nem, iki bayt sıcaklık ve bir bayt kontrol. Kontrol baytı ötekilerin toplamını tutmuyorsa kütüphane mesajı çöpe atar.'
    },
    {
      en: 'The Uno starts the talk: it holds the DATA line at 0 volts (V) for at least 18 milliseconds (ms). Then the sensor answers. Each bit is a pulse, and its length is the message: about 25 microseconds (µs) mean 0, about 70 µs mean 1. The library `DHT` counts these times for you.',
      tr: 'Konuşmayı Uno başlatır: DATA hattını en az 18 milisaniye (ms) boyunca 0 voltta (V) tutar. Ardından sensör cevap verir. Her bit bir darbedir ve bilgi darbenin süresindedir: yaklaşık 25 mikrosaniye (µs) 0, yaklaşık 70 µs 1 demektir. Bu süreleri senin yerine `DHT` kütüphanesi sayar.'
    },
    {
      en: 'The sensor needs time. It has a new value only every 1 to 2 seconds, and the case follows a change of the air temperature over minutes. Between two measurements the library repeats the last value.',
      tr: 'Sensör zaman ister. Yeni bir değer ancak 1–2 saniyede bir hazır olur, kutusu da hava sıcaklığındaki değişimi dakikalar içinde izler. Kütüphane iki ölçüm arasında son değeri tekrarlar.'
    }
  ],
  pins: {
    'VCC': { en: 'Supply, 3.3 to 5 V. Some boards print + here.', tr: 'Besleme, 3,3–5 V. Bazı kartlarda burada + yazar.' },
    'DATA': { en: 'The single signal wire, used in both directions. Any digital pin will do. Often marked S or OUT.', tr: 'Tek sinyal hattı; iki yönde de kullanılır. Herhangi bir dijital pine bağlanabilir. Çoğu kartta S ya da OUT yazar.' },
    'GND': { en: 'Ground, the 0 V point. Marked − on some boards. The pin order differs between boards, so follow the print.', tr: 'Toprak, yani 0 V noktası. Bazı kartlarda − ile işaretlidir. Bacak sırası karttan karta değişir, karttaki yazıya uy.' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '3.3 to 5.5 V, about 1 milliamp (mA) while it measures', tr: '3,3–5,5 V, ölçerken yaklaşık 1 miliamper (mA)' } },
    { k: { en: 'Temperature', tr: 'Sıcaklık' }, v: { en: '0 to 50 °C, ± 2 °C (newer versions: −20 to 60 °C)', tr: '0–50 °C, ± 2 °C (yeni sürümlerde −20 ile 60 °C arası)' } },
    { k: { en: 'Relative humidity', tr: 'Bağıl nem' }, v: { en: '20 to 90 %, ± 5 % (newer versions: 5 to 95 %)', tr: '%20–90, ± %5 (yeni sürümlerde %5–95)' } },
    { k: { en: 'New value', tr: 'Yeni değer' }, v: { en: 'every 1 to 2 seconds', tr: '1–2 saniyede bir' } }
  ],
  connect: {
    en: 'Connect VCC to 5V, GND to GND and DATA to a digital pin, for example 2. The DATA line needs a resistor that pulls it up to the supply while nobody speaks. On the board with three pins it is already soldered in. With the bare blue sensor (four legs) add 10 kiloohms (kΩ) between DATA and VCC.',
    tr: 'VCC’yi 5V’a, GND’yi GND’ye, DATA’yı da bir dijital pine, örneğin 2’ye bağla. Kimse konuşmazken DATA hattını beslemeye çeken bir direnç gerekir. Üç bacaklı kartta bu direnç zaten lehimlidir. Dört bacaklı çıplak mavi sensörde DATA ile VCC arasına 10 kiloohm (kΩ) ekle.'
  },
  mistakes: [
    {
      en: 'The sketch prints `nan` (“not a number”). The sensor did not answer: the DATA wire is on another pin than the sketch says, the supply is missing, or the pull-up resistor of a bare sensor is missing.',
      tr: 'Program `nan` (“sayı değil”) yazıyor. Sensör cevap vermemiştir: DATA kablosu koddaki pinde değildir, besleme yoktur ya da çıplak sensörde yukarı çeken direnç eksiktir.'
    },
    {
      en: 'The numbers are far off, for example 600 °C. The sketch says `DHT22`, but the blue sensor is a `DHT11`. The two pack their numbers differently.',
      tr: 'Sayılar çok saçma, örneğin 600 °C çıkıyor. Kodda `DHT22` yazıyor, ama mavi sensör bir `DHT11`. İkisi sayıları farklı biçimde paketler.'
    },
    {
      en: 'It always shows a few degrees too much. The sensor sits close to the board or a warm part. Move it away with longer wires; the tolerance of ± 2 °C remains.',
      tr: 'Hep birkaç derece fazla gösteriyor. Sensör karta ya da ısınan bir parçaya çok yakındır. Daha uzun kablolarla uzaklaştır; ± 2 °C’lik sapma yine de kalır.'
    },
    {
      en: 'The sensor becomes hot in seconds. VCC and GND are swapped. Unplug at once and check the print, because three-pin boards come with different pin orders.',
      tr: 'Sensör birkaç saniyede kızıyor. VCC ile GND ters bağlanmıştır. Hemen USB’yi çıkar ve karttaki yazıya bak, çünkü üç bacaklı kartların bacak sırası birbirinden farklıdır.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'dht1', type: 'dht11', at: 'bb:d8' },
      { id: 'r1', type: 'resistor', at: 'bb:b20', attrs: { ohms: 220 } },
      { id: 'led1', type: 'led', at: 'bb:d23', attrs: { color: 'red' } }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:bp2', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-sv', a: 'bb:a8', b: 'bb:bp8', color: 'red' },
      { id: 'w-sg', a: 'bb:a10', b: 'bb:bn10', color: 'black' },
      { id: 'w-data', a: 'uno:2', b: 'bb:b9', color: 'green' },
      { id: 'w-led', a: 'uno:9', b: 'bb:e20', color: 'yellow' },
      { id: 'w-lg', a: 'bb:a24', b: 'bb:bn24', color: 'black' }
    ]),
    code: `#include <DHT.h>

const int DHT_PIN = 2;
const int LED_PIN = 9;
const float WARM = 28.0;     // degrees Celsius

DHT dht(DHT_PIN, DHT11);

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
  dht.begin();
}

void loop() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  Serial.print(t);
  Serial.print(" C  ");
  Serial.print(h);
  Serial.println(" %");
  digitalWrite(LED_PIN, t >= WARM ? HIGH : LOW);
  delay(2000);               // the sensor needs this pause
}
`,
    try: { en: 'Raise the temperature above 28 °C and wait up to two seconds: the red light goes on with the next measurement.', tr: 'Sıcaklığı 28 °C’nin üstüne çıkar ve en çok iki saniye bekle: sonraki ölçümde kırmızı ışık yanar.' },
    check: (sim, mem) => {
      const warm = sim.state('dht1').temp >= 28, on = sim.state('led1').b > 0.3;
      if (!warm && !on) mem.cool = true;
      if (warm && on && mem.cool) mem.warm = true;
      return !!mem.warm && sim.out.includes('31.00 C  60.00 %');
    },
    script: { ms: 5500, actions: [{ at: 700, set: 'dht1', key: 'temp', value: 31 }, { at: 750, set: 'dht1', key: 'hum', value: 60 }] }
  }
};
