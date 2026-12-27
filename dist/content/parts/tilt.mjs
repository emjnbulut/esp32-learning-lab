import { D, UNO, BB } from '../kit.mjs';

export default {
  type: 'tilt',
  what: {
    en: 'A tilt switch notices whether it stands upright or lies on its side. Upright its two legs are joined, tilted they are not.',
    tr: 'Eğim anahtarı, dik mi durduğunu yoksa yana mı yattığını algılar. Dik dururken iki bacağı birbirine bağlıdır, eğilince bağlantı kopar.'
  },
  how: [
    {
      en: 'Two small metal balls lie in the closed tube. In the upright position their weight presses them down onto the contacts of the two legs, and the current flows from one leg through the metal to the other. When the tube tilts far enough, the balls roll away and the contact opens.',
      tr: 'Kapalı silindirin içinde iki küçük metal bilye vardır. Silindir dik dururken bilyeler ağırlıklarıyla iki bacağın kontaklarına oturur ve akım bir bacaktan metalin içinden geçerek diğerine ulaşır. Silindir yeterince eğilince bilyeler yuvarlanır ve kontak açılır.'
    },
    {
      en: 'The angle is not sharp. Depending on the direction and the copy, the contact opens somewhere between about 10 and 45 degrees. For a measured angle you need an acceleration sensor.',
      tr: 'Açının kesin bir sınırı yoktur. Yöne ve elindeki parçaya göre kontak yaklaşık 10 ile 45 derece arasında bir yerde açılır. Açıyı ölçmek istersen ivme sensörü gerekir.'
    },
    {
      en: 'While they roll, the balls touch the contacts many times. A sketch sees a short flicker of `HIGH` and `LOW`. Wait about 50 milliseconds (ms) after a change before you trust the new value.',
      tr: 'Bilyeler yuvarlanırken kontaklara defalarca değer. Program kısa süre `HIGH` ile `LOW` arasında gidip gelen bir değer görür. Bir değişimden sonra yeni değere güvenmeden önce yaklaşık 50 milisaniye (ms) bekle.'
    }
  ],
  pins: {
    '1': { en: 'One contact. The switch has no direction.', tr: 'Bir kontağı. Anahtarın yönü yoktur.' },
    '2': { en: 'The other contact. One goes to a pin, the other to GND (ground, 0 volts).', tr: 'Diğer kontağı. Biri pine, öbürü GND’ye (toprak, 0 volt) gider.' }
  },
  facts: [
    { k: { en: 'Closed', tr: 'Kapalı' }, v: { en: 'upright, legs pointing down; below 10 ohms (Ω)', tr: 'dik, bacaklar aşağıda; 10 ohm’dan (Ω) az' } },
    { k: { en: 'Opens at', tr: 'Açıldığı açı' }, v: { en: 'about 10 to 45 degrees', tr: 'yaklaşık 10–45 derece' } },
    { k: { en: 'Voltage and current', tr: 'Gerilim ve akım' }, v: { en: 'up to 12 volts (V), only a few milliamps (mA)', tr: 'en fazla 12 volt (V), yalnızca birkaç miliamper (mA)' } },
    { k: { en: 'Contents', tr: 'İçindeki' }, v: { en: 'metal balls; older tilt switches made of glass contain poisonous mercury', tr: 'metal bilyeler; camdan yapılmış eski eğim anahtarlarında zehirli cıva bulunur' } }
  ],
  connect: {
    en: 'One leg → a pin with `INPUT_PULLUP`, the other → GND. The pull-up resistor inside the chip lets only 0.1 to 0.25 mA flow, which suits the small contacts. Upright the pin reads `LOW`, tilted `HIGH`. Do not let a motor or a lamp run through the switch.',
    tr: 'Bir bacak → `INPUT_PULLUP` ayarlı bir pin, diğeri → GND. Çipin içindeki pull-up direnci yalnızca 0,1–0,25 mA akıtır; bu, küçük kontaklar için uygundur. Dik dururken pin `LOW`, eğikken `HIGH` okunur. Motorun ya da lambanın akımını bu anahtardan geçirme.'
  },
  mistakes: [
    {
      en: 'The alarm sounds at the slightest shake. The balls jump. React only when the pin has been `HIGH` for at least 50 ms without a break.',
      tr: 'En küçük sarsıntıda alarm çalıyor. Bilyeler zıplıyordur. Ancak pin en az 50 ms boyunca kesintisiz `HIGH` kalırsa tepki ver.'
    },
    {
      en: 'The sketch works the wrong way round. With `INPUT_PULLUP` upright means `LOW`. Exchange `HIGH` and `LOW` in the condition.',
      tr: 'Program tersine çalışıyor. `INPUT_PULLUP` ile dik durmak `LOW` demektir. Koşuldaki `HIGH` ile `LOW`’u değiştir.'
    },
    {
      en: 'The switch never opens although you tilt the breadboard. Its legs are bent, so it does not stand straight, or you tilt too little. Turn the whole board by at least 60 degrees.',
      tr: 'Breadboard’u eğdiğin hâlde anahtar açılmıyor. Bacakları büküktür ve anahtar dik durmuyordur ya da az eğiyorsundur. Bütün devreyi en az 60 derece yatır.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'tilt1', type: 'tilt', at: 'bb:e5' },
      { id: 'r1', type: 'resistor', at: 'bb:b13', attrs: { ohms: 220 } },
      { id: 'buz1', type: 'buzzer', at: 'bb:e14', attrs: { kind: 'passive' } }
    ], [
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-tilt-gnd', a: 'bb:a5', b: 'bb:bn5', color: 'black' },
      { id: 'w-tilt', a: 'uno:2', b: 'bb:a6', color: 'blue' },
      { id: 'w-pin', a: 'uno:8', b: 'bb:a13', color: 'yellow' },
      { id: 'w-buz', a: 'bb:a14', b: 'bb:bn14', color: 'black' }
    ]),
    code: `const int TILT_PIN = 2;
const int BUZZER_PIN = 8;
const int HIGH_HZ = 1500;
const int LOW_HZ = 1000;
const int NOTE_MS = 150;

void setup() {
  pinMode(TILT_PIN, INPUT_PULLUP);   // upright reads LOW
  pinMode(BUZZER_PIN, OUTPUT);
}

void loop() {
  if (digitalRead(TILT_PIN) == HIGH) {   // the balls rolled away
    tone(BUZZER_PIN, HIGH_HZ);
    delay(NOTE_MS);
    tone(BUZZER_PIN, LOW_HZ);
    delay(NOTE_MS);
  } else {
    noTone(BUZZER_PIN);
  }
}
`,
    try: {
      en: 'Tilt the switch: an alarm of two notes sounds until it stands upright again. Switch on the sound of your device.',
      tr: 'Anahtarı eğ: yeniden dik durana kadar iki notalı bir alarm çalar. Cihazının sesini aç.'
    },
    check: (sim, mem) => {
      const { f } = sim.state('buz1'), { tilted } = sim.state('tilt1');
      if (tilted && Math.abs(f - 1500) < 15) mem.high = true;
      if (tilted && Math.abs(f - 1000) < 15) mem.low = true;
      return !!(mem.high && mem.low) && !tilted && f === 0;
    },
    script: { ms: 3000, actions: [{ at: 700, set: 'tilt1', key: 'tilted', value: true }, { at: 2000, set: 'tilt1', key: 'tilted', value: false }] }
  }
};
