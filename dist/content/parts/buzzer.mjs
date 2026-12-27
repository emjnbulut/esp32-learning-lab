import { D, UNO, BB } from '../kit.mjs';

export default {
  type: 'buzzer',
  what: {
    en: 'A buzzer turns electric pulses into sound. There are two kinds that look almost the same: the passive one plays any note you send, the active one only makes its own beep.',
    tr: 'Buzzer, elektrik darbelerini sese çevirir. Birbirine çok benzeyen iki türü vardır: pasif olan gönderdiğin her notayı çalar, aktif olan yalnızca kendi bip sesini çıkarır.'
  },
  how: [
    {
      en: 'In the black housing a small coil of copper wire sits below a thin steel disc. Current in the coil makes a magnetic field that pulls the disc; without current it springs back. Every pulse moves the disc once and pushes the air in front of it. If this happens 440 times per second, you hear a tone of 440 hertz (Hz).',
      tr: 'Siyah kılıfın içinde, ince bir çelik diskin altında küçük bir bakır bobin durur. Bobinden akım geçince oluşan manyetik alan diski çeker, akım kesilince disk geri döner. Her darbe diski bir kez oynatır ve önündeki havayı iter. Bu saniyede 440 kez olursa 440 hertzlik (Hz) bir ses duyarsın.'
    },
    {
      en: 'The passive kind contains nothing but this. It needs the pulses from the board: `tone(8, 440)` switches pin 8 between 5 volts (V) and 0 V 440 times per second. A steady voltage gives only one click.',
      tr: 'Pasif türün içinde bundan başka bir şey yoktur. Darbeleri karttan bekler: `tone(8, 440)`, 8 numaralı pini saniyede 440 kez 5 volt (V) ile 0 V arasında değiştirir. Sabit gerilimde yalnızca tek bir tık sesi çıkar.'
    },
    {
      en: 'The active kind also contains a small circuit that makes the pulses itself. With a steady 5 V it beeps at about 2300 Hz. `digitalWrite` is enough, but the note cannot be changed.',
      tr: 'Aktif türün içinde darbeleri kendisi üreten küçük bir devre de vardır. Sabit 5 V verince yaklaşık 2300 Hz’lik bir bip çalar. `digitalWrite` yeterlidir ama nota değiştirilemez.'
    }
  ],
  pins: {
    '-': { en: 'Goes to GND (ground, 0 V).', tr: 'GND’ye (toprak, 0 V) bağlanır.' },
    '+': { en: 'Goes to the pin, for the passive kind through a resistor. On the lid it is marked +, and its leg is often longer. The active kind stays silent when it is turned around; the passive one works both ways.', tr: 'Pine bağlanır, pasif türde araya direnç konur. Kapağında + işareti vardır, bacağı çoğu zaman daha uzundur. Aktif tür ters takılınca susar, pasif tür iki yönde de çalışır.' }
  },
  facts: [
    { k: { en: 'Kinds', tr: 'Türler' }, v: { en: 'passive: often a green board visible underneath; active: closed underneath, often with a sticker on top', tr: 'pasif: altında çoğu zaman yeşil bir kart görünür; aktif: altı kapalıdır, üstünde çoğu zaman etiket olur' } },
    { k: { en: 'Current of the active kind', tr: 'Aktif türün akımı' }, v: { en: 'about 30 milliamps (mA) at 5 V', tr: '5 V’ta yaklaşık 30 miliamper (mA)' } },
    { k: { en: 'Coil of the passive kind', tr: 'Pasif türün bobini' }, v: { en: 'often only 16 to 42 ohms (Ω)', tr: 'çoğu zaman yalnızca 16–42 ohm (Ω)' } },
    { k: { en: 'Loudest at', tr: 'En yüksek ses' }, v: { en: 'about 2000 to 2700 Hz; low notes are quiet', tr: 'yaklaşık 2000–2700 Hz’de; pes notalar kısık çıkar' } }
  ],
  connect: {
    en: 'Passive: pin → 220 Ω → +, and − to GND. The coil has so little resistance that without the resistor far more than the 20 mA of an Uno pin would flow. Any pin from 2 to 13 will do. While `tone` plays, `analogWrite` does not work on pins 3 and 11, because both use the same timer in the chip. Active: its 30 mA are more than a pin should give, so switch it with a transistor.',
    tr: 'Pasif: pin → 220 Ω → +, − ise GND’ye. Bobinin direnci o kadar küçüktür ki direnç koymazsan Uno pininin 20 mA sınırı fazlasıyla aşılır. 2–13 arasındaki her pin olur. `tone` çalarken 3 ve 11 numaralı pinlerde `analogWrite` çalışmaz, çünkü ikisi de çipteki aynı zamanlayıcıyı kullanır. Aktif: 30 mA bir pinin vermesi gerekenden fazladır, bu yüzden onu transistörle aç kapat.'
  },
  mistakes: [
    {
      en: 'Only a faint click instead of a tone. You have a passive buzzer and use `digitalWrite`. Use `tone(pin, frequency)`.',
      tr: 'Ses yerine yalnızca hafif bir tık geliyor. Elindeki pasif buzzer’dır ve `digitalWrite` kullanıyorsun. `tone(pin, frekans)` kullan.'
    },
    {
      en: 'Every note sounds the same and scratchy. You have an active buzzer: its own beep mixes with the pulses of `tone`. For melodies you need the passive kind.',
      tr: 'Bütün notalar aynı ve cızırtılı çıkıyor. Elindeki aktif buzzer’dır: kendi bip sesi `tone` darbelerine karışır. Melodi için pasif tür gerekir.'
    },
    {
      en: 'The sound is very quiet. A sticker still covers the hole on top, or the note is far below 1000 Hz. Remove the sticker and try notes around 2000 Hz.',
      tr: 'Ses çok kısık. Üstteki delik hâlâ etiketle kapalıdır ya da nota 1000 Hz’in çok altındadır. Etiketi çıkar, 2000 Hz civarında notalar dene.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'btn1', type: 'button', at: 'bb:f4' },
      { id: 'r1', type: 'resistor', at: 'bb:b13', attrs: { ohms: 220 } },
      { id: 'buz1', type: 'buzzer', at: 'bb:e14', attrs: { kind: 'passive' } }
    ], [
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-btn', a: 'uno:2', b: 'bb:a4', color: 'blue' },
      { id: 'w-btn-gnd', a: 'bb:a6', b: 'bb:bn6', color: 'black' },
      { id: 'w-pin', a: 'uno:8', b: 'bb:a13', color: 'yellow' },
      { id: 'w-buz', a: 'bb:a14', b: 'bb:bn14', color: 'black' }
    ]),
    code: `const int BUTTON_PIN = 2;
const int BUZZER_PIN = 8;
const int DING_HZ = 1319;   // the note E6
const int DONG_HZ = 1047;   // the note C6
const int NOTE_MS = 400;

void setup() {
  pinMode(BUTTON_PIN, INPUT_PULLUP);   // pressed reads LOW
  pinMode(BUZZER_PIN, OUTPUT);
}

void loop() {
  if (digitalRead(BUTTON_PIN) == LOW) {
    tone(BUZZER_PIN, DING_HZ);
    delay(NOTE_MS);
    tone(BUZZER_PIN, DONG_HZ);
    delay(NOTE_MS);
    noTone(BUZZER_PIN);
  }
}
`,
    try: {
      en: 'Press the button: the doorbell plays a high note and then a lower one. Switch on the sound of your device.',
      tr: 'Butona bas: kapı zili önce ince, sonra daha kalın bir nota çalar. Cihazının sesini aç.'
    },
    check: (sim, mem) => {
      const { f } = sim.state('buz1');
      if (Math.abs(f - 1319) < 15) mem.high = true;
      if (mem.high && Math.abs(f - 1047) < 15) mem.low = true;
      return !!mem.low && f === 0;
    },
    script: { ms: 2500, actions: [{ at: 600, set: 'btn1', key: 'down', value: true }, { at: 800, set: 'btn1', key: 'down', value: false }] }
  }
};
