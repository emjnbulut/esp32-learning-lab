import { D, UNO, BB } from '../kit.mjs';

export default {
  type: 'mpu6050',
  what: {
    en: 'A chip that measures acceleration and rotation in three directions each. With it a project notices tilting, shaking and turning.',
    tr: 'İvmeyi ve dönüşü üçer yönde ölçen bir çip. Projen onunla eğilmeyi, sarsılmayı ve dönmeyi fark eder.'
  },
  how: [
    {
      en: 'In the silicon hang tiny weights on tiny springs, far thinner than a hair. When the chip is accelerated, the weight lags behind and moves closer to fixed plates beside it. This changes their capacitance, the amount of charge they store, and the chip turns the change into a number.',
      tr: 'Silisyumun içinde, saç telinden çok daha ince yaylara asılı minicik ağırlıklar vardır. Çip ivmelenince ağırlık geride kalır ve yanındaki sabit plakalara yaklaşır. Böylece plakaların sığası, yani depoladıkları yük miktarı değişir; çip bu değişimi sayıya çevirir.'
    },
    {
      en: 'The pull of the earth acts on the weight all the time. That is why a chip lying flat reports about 9.8 metres per second squared (m/s²), called 1 g, on its Z axis and about 0 on X and Y. If you tilt it, this 1 g is spread over the axes, and from the shares you calculate the angle.',
      tr: 'Yerçekimi ağırlığı sürekli çeker. Bu yüzden düz duran çip Z ekseninde yaklaşık 9,8 m/s² (metre bölü saniye kare), yani 1 g, X ve Y’de ise yaklaşık 0 bildirir. Çipi eğince bu 1 g eksenlere dağılır; payların oranından açıyı hesaplarsın.'
    },
    {
      en: 'The second half of the chip measures the speed of rotation in degrees per second. A weight in it vibrates all the time, and a rotation pushes it sideways. To get an angle you have to add up these speeds, and small errors add up too: after a minute the result can be several degrees off. The acceleration does not drift, but shaking disturbs it. Many projects combine both.',
      tr: 'Çipin ikinci yarısı dönüş hızını derece/saniye olarak ölçer. İçindeki bir ağırlık sürekli titreşir, dönüş onu yana iter. Açıyı bulmak için bu hızları toplaman gerekir, ama küçük hatalar da toplanır: bir dakika sonra sonuç birkaç derece kayabilir. İvme kaymaz, buna karşılık sarsıntıdan etkilenir. Bu yüzden birçok proje ikisini birleştirir.'
    }
  ],
  pins: {
    'VCC': { en: 'Supply, 3.3 to 5 volts (V). A regulator on the board makes the 3.3 V for the chip.', tr: 'Besleme, 3,3–5 volt (V). Çipin istediği 3,3 V’u karttaki regülatör üretir.' },
    'GND': { en: 'Ground, the 0 V point.', tr: 'Toprak, yani 0 V noktası.' },
    'SCL': { en: 'Clock line of I²C. On the Uno: A5 or the pin marked SCL.', tr: 'I²C’nin saat hattı. Uno’da A5’e ya da SCL yazan pine gider.' },
    'SDA': { en: 'Data line of I²C. On the Uno: A4 or the pin marked SDA.', tr: 'I²C’nin veri hattı. Uno’da A4’e ya da SDA yazan pine gider.' },
    'XDA': { en: 'Data line for a second sensor (a compass) behind this one. Usually stays free.', tr: 'Bu çipin arkasına takılan ikinci bir sensörün (pusulanın) veri hattı. Genelde boş kalır.' },
    'XCL': { en: 'Clock line for the second sensor. Usually stays free.', tr: 'İkinci sensörün saat hattı. Genelde boş kalır.' },
    'AD0': { en: 'Chooses the address: open or GND gives 0x68, 3.3 V gives 0x69.', tr: 'Adresi seçer: boşta ya da GND’deyken 0x68, 3,3 V’tayken 0x69.' },
    'INT': { en: 'Output that can report “new data” to the Uno. Not needed for simple sketches.', tr: 'Uno’ya “yeni veri var” diyebilen çıkış. Basit programlarda gerekmez.' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '3.3 to 5 V at the board, about 4 milliamps (mA) for the chip', tr: 'kartta 3,3–5 V, çip için yaklaşık 4 miliamper (mA)' } },
    { k: { en: 'I²C address', tr: 'I²C adresi' }, v: { en: '0x68, or 0x69 with AD0 at 3.3 V', tr: '0x68; AD0 3,3 V’a bağlıysa 0x69' } },
    { k: { en: 'Acceleration', tr: 'İvme' }, v: { en: 'up to ± 2, 4, 8 or 16 g, you choose', tr: 'en fazla ± 2, 4, 8 ya da 16 g; sen seçersin' } },
    { k: { en: 'Rotation', tr: 'Dönüş' }, v: { en: 'up to ± 250, 500, 1000 or 2000 degrees per second', tr: 'saniyede en fazla ± 250, 500, 1000 ya da 2000 derece' } }
  ],
  connect: {
    en: 'I²C is a bus with two wires that several parts can share. Connect VCC to 5V, GND to GND, SDA to A4 and SCL to A5; the other four pins stay free. Solder the pin row first: pins that are only pushed through the holes make bad contact. Install the library “Adafruit MPU6050”.',
    tr: 'I²C, birkaç parçanın paylaşabildiği iki kablolu bir veri yoludur. VCC’yi 5V’a, GND’yi GND’ye, SDA’yı A4’e, SCL’yi A5’e bağla; öteki dört bacak boş kalır. Önce bacak sırasını lehimle: deliklere yalnızca sokulmuş bacaklar kötü temas eder. Kütüphane yöneticisinden “Adafruit MPU6050” kütüphanesini kur.'
  },
  mistakes: [
    {
      en: '`begin()` returns `false`, no sensor is found. Often the pin row is not soldered, or SDA and SCL are swapped. An “I²C scanner” sketch has to show 0x68.',
      tr: '`begin()` `false` döndürüyor, sensör bulunamıyor. Çoğu zaman bacak sırası lehimlenmemiştir ya da SDA ile SCL yer değiştirmiştir. “I²C scanner” programı 0x68 göstermelidir.'
    },
    {
      en: 'The clock module and this sensor do not work together. The DS3231 has the address 0x68 as well. Join AD0 with 3.3 V and call `begin(0x69)`.',
      tr: 'Saat modülü ile bu sensör birlikte çalışmıyor. DS3231’in adresi de 0x68’dir. AD0’ı 3,3 V’a bağla ve `begin(0x69)` yaz.'
    },
    {
      en: 'The chip lies flat but shows 2 or 3 degrees. Every chip has a small offset. Measure 100 values at rest in `setup()` and subtract their average later.',
      tr: 'Çip düz duruyor ama 2–3 derece gösteriyor. Her çipin küçük bir sapması vardır. `setup()` içinde hareketsizken 100 değer ölç ve ortalamasını sonraki değerlerden çıkar.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'mpu1', type: 'mpu6050', at: 'bb:d9' },
      { id: 'r1', type: 'resistor', at: 'bb:b21', attrs: { ohms: 220 } },
      { id: 'led1', type: 'led', at: 'bb:d24', attrs: { color: 'red' } }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:bp2', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-mv', a: 'bb:a9', b: 'bb:bp9', color: 'red' },
      { id: 'w-mg', a: 'bb:a10', b: 'bb:bn10', color: 'black' },
      { id: 'w-scl', a: 'uno:SCL', b: 'bb:b11', color: 'yellow' },
      { id: 'w-sda', a: 'uno:SDA', b: 'bb:b12', color: 'green' },
      { id: 'w-led', a: 'uno:9', b: 'bb:e21', color: 'orange' },
      { id: 'w-lg', a: 'bb:a25', b: 'bb:bn26', color: 'black' }
    ]),
    code: `#include <Wire.h>
#include <Adafruit_MPU6050.h>
#include <Adafruit_Sensor.h>

const int LED_PIN = 9;
const float LIMIT = 30.0;      // degrees

Adafruit_MPU6050 mpu;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  mpu.begin();                 // address 0x68
}

void loop() {
  sensors_event_t accel, gyro, temp;
  mpu.getEvent(&accel, &gyro, &temp);
  float x = accel.acceleration.x;
  float y = accel.acceleration.y;
  float z = accel.acceleration.z;
  // angle between the Z axis of the chip and straight up
  float tilt = atan2(sqrt(x * x + y * y), z) * 180.0 / PI;
  digitalWrite(LED_PIN, tilt > LIMIT ? HIGH : LOW);
  delay(50);
}
`,
    try: { en: 'Tilt the sensor in any direction: beyond 30° the red light comes on.', tr: 'Sensörü istediğin yöne eğ: 30° aşılınca kırmızı ışık yanar.' },
    check: (sim, mem) => {
      const { roll, pitch } = sim.state('mpu1'), on = sim.state('led1').b > 0.3;
      if (Math.abs(roll) < 25 && Math.abs(pitch) < 25 && !on && !mem.roll) mem.flat = true;
      if (mem.flat && roll > 40 && on) mem.roll = true;
      if (mem.roll && Math.abs(roll) < 5 && Math.abs(pitch) < 25 && !on) mem.back = true;
      if (mem.back && pitch < -40 && Math.abs(roll) < 5 && on) mem.pitch = true;
      return !!mem.pitch;
    },
    script: { ms: 4200, actions: [{ at: 700, set: 'mpu1', key: 'roll', value: 45 }, { at: 1800, set: 'mpu1', key: 'roll', value: 0 }, { at: 2900, set: 'mpu1', key: 'pitch', value: -50 }] }
  }
};
