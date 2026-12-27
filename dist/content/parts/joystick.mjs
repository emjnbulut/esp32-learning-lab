import { D, UNO, BB, mat } from '../kit.mjs';

export default {
  type: 'joystick',
  what: {
    en: 'A small stick that tells the Uno how far it is tilted in two directions, and whether you press it down.',
    tr: 'İki yönde ne kadar eğildiğini ve üstüne basılıp basılmadığını Uno’ya bildiren küçük bir kol.'
  },
  how: [
    {
      en: 'Under the cap sit two potentiometers, one for each direction. A potentiometer is a resistor track with a sliding contact. The ends of the track are connected to 5 volts (V) and GND (ground, 0 V); the contact picks up the voltage at its position. Tilt the stick, and the contact slides.',
      tr: 'Başlığın altında, her yön için bir tane olmak üzere iki potansiyometre vardır. Potansiyometre, üzerinde kayan bir kontak bulunan direnç şerididir. Şeridin uçları 5 volta (V) ve GND’ye (toprak, 0 V) bağlıdır; kontak, durduğu yerdeki gerilimi alır. Kolu eğince kontak kayar.'
    },
    {
      en: 'Springs pull the stick back to the middle. There both contacts stand at about half of the track: 2.5 V, which `analogRead` returns as about 512. In practice the middle lies somewhere between 490 and 530, and it is a little different after every movement. That is why sketches ignore a small zone around the middle.',
      tr: 'Yaylar kolu ortaya geri çeker. Orada iki kontak da şeridin yaklaşık yarısındadır: 2,5 V, yani `analogRead` için yaklaşık 512. Gerçekte orta nokta 490 ile 530 arasında bir yerdedir ve her hareketten sonra biraz değişir. Bu yüzden programlar ortadaki küçük bir bölgeyi görmezden gelir.'
    },
    {
      en: 'The third part is a push button below the stick. It joins SW to GND while you press. There is no resistor for it on most boards, so the pin needs the pull-up resistor inside the Uno: `INPUT_PULLUP` holds SW at 5 V as long as nobody presses.',
      tr: 'Üçüncü parça kolun altındaki butondur. Bastığın sürece SW’yi GND’ye bağlar. Çoğu kartta bunun için direnç yoktur, bu yüzden pinin Uno’nun içindeki yukarı çeken dirence ihtiyacı vardır: `INPUT_PULLUP`, kimse basmazken SW’yi 5 V’ta tutar.'
    }
  ],
  pins: {
    'GND': { en: 'Ground, the 0 V end of both tracks and of the button.', tr: 'Toprak; iki şeridin ve butonun 0 V ucu.' },
    '5V': { en: 'The other end of the tracks. Printed as +5V, but 3.3 V works as well and is the right choice for an ESP32.', tr: 'Şeritlerin öteki ucu. Üstünde +5V yazar ama 3,3 V ile de çalışır; ESP32’de doğrusu 3,3 V’tur.' },
    'VRX': { en: 'Voltage for left and right. Goes to an analog pin (A0 to A5).', tr: 'Sağ-sol yönünün gerilimi. Analog bir pine (A0–A5) gider.' },
    'VRY': { en: 'Voltage for up and down. Goes to another analog pin.', tr: 'Yukarı-aşağı yönünün gerilimi. Başka bir analog pine gider.' },
    'SW': { en: 'The push button. LOW while pressed, with `INPUT_PULLUP`.', tr: 'Buton. `INPUT_PULLUP` ile basılıyken LOW olur.' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '3.3 to 5 V, about 1 milliamp (mA)', tr: '3,3–5 V, yaklaşık 1 miliamper (mA)' } },
    { k: { en: 'Tracks', tr: 'Şeritlerin direnci' }, v: { en: '2 × 10 kiloohms (kΩ)', tr: '2 × 10 kiloohm (kΩ)' } },
    { k: { en: 'Values at the Uno', tr: 'Uno’daki değerler' }, v: { en: '0 to 1023, about 512 in the middle', tr: '0–1023, ortada yaklaşık 512' } }
  ],
  connect: {
    en: 'Connect +5V to 5V, GND to GND, VRX to A0, VRY to A1 and SW to a digital pin such as 2. The two directions need analog pins, because only these measure voltages in between. SW needs no resistor if you write `pinMode(2, INPUT_PULLUP)`.',
    tr: '+5V’u 5V’a, GND’yi GND’ye, VRX’i A0’a, VRY’yi A1’e, SW’yi de 2 gibi bir dijital pine bağla. İki yön için analog pin gerekir, çünkü ara gerilimleri yalnızca onlar ölçer. `pinMode(2, INPUT_PULLUP)` yazarsan SW için direnç gerekmez.'
  },
  mistakes: [
    {
      en: 'The robot creeps although nobody touches the stick. The middle is not exactly 512. Treat everything from 480 to 560 as “middle”, or measure the resting value once in `setup()`.',
      tr: 'Kola kimse dokunmuyor ama robot yavaşça kayıyor. Orta nokta tam 512 değildir. 480–560 arasını “orta” say ya da durma değerini `setup()` içinde bir kez ölç.'
    },
    {
      en: 'The button fires by itself. SW hangs in the air. Write `INPUT_PULLUP` instead of `INPUT`.',
      tr: 'Buton kendi kendine basılıyor. SW boşta kalmıştır. `INPUT` yerine `INPUT_PULLUP` yaz.'
    },
    {
      en: 'Left and right are swapped, or up is down. That depends on how the board lies in your hand. Use `1023 - analogRead(A0)` to turn a direction around.',
      tr: 'Sağ ile sol ya da yukarı ile aşağı ters. Bu, kartı nasıl tuttuğuna bağlıdır. Bir yönü çevirmek için `1023 - analogRead(A0)` kullan.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      mat('joy1', 'joystick', 6, 'above'),
      { id: 'r1', type: 'resistor', at: 'bb:g14', attrs: { ohms: 220 } },
      { id: 'led1', type: 'led', at: 'bb:i17', attrs: { color: 'red' } },
      { id: 'r2', type: 'resistor', at: 'bb:g22', attrs: { ohms: 220 } },
      { id: 'led2', type: 'led', at: 'bb:i25', attrs: { color: 'green' } }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:tp2', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:tn3', color: 'black' },
      { id: 'w-jg', a: 'joy1:GND', b: 'bb:tn6', color: 'black' },
      { id: 'w-jv', a: 'joy1:5V', b: 'bb:tp8', color: 'red' },
      { id: 'w-x', a: 'uno:A0', b: 'joy1:VRX', color: 'yellow' },
      { id: 'w-y', a: 'uno:A1', b: 'joy1:VRY', color: 'green' },
      { id: 'w-sw', a: 'uno:2', b: 'joy1:SW', color: 'blue' },
      { id: 'w-l1', a: 'uno:9', b: 'bb:f14', color: 'orange' },
      { id: 'w-g1', a: 'bb:j18', b: 'bb:tn18', color: 'black' },
      { id: 'w-l2', a: 'uno:10', b: 'bb:f22', color: 'purple' },
      { id: 'w-g2', a: 'bb:j26', b: 'bb:tn26', color: 'black' }
    ]),
    code: `const int X_PIN = A0;
const int Y_PIN = A1;
const int BUTTON_PIN = 2;
const int RED_PIN = 9;
const int GREEN_PIN = 10;

void setup() {
  pinMode(BUTTON_PIN, INPUT_PULLUP);   // pressed = LOW
  pinMode(RED_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
}

void loop() {
  int red = analogRead(X_PIN) / 4;     // 0..1023 becomes 0..255
  int green = analogRead(Y_PIN) / 4;
  if (digitalRead(BUTTON_PIN) == LOW) {
    red = 0;                           // pressed: both lights off
    green = 0;
  }
  analogWrite(RED_PIN, red);
  analogWrite(GREEN_PIN, green);
  delay(20);
}
`,
    try: { en: 'Move the stick left and right for the red light and up and down for the green one; pressing the stick switches both off.', tr: 'Kolu sağa sola oynatınca kırmızı, yukarı aşağı oynatınca yeşil ışığın parlaklığı değişir; kola basınca ikisi de söner.' },
    check: (sim, mem) => {
      const { x, y, down } = sim.state('joy1'), red = sim.state('led1').b, green = sim.state('led2').b;
      if (!down && x > 0.9 && red > 0.8 && y > 0.4 && green > 0.1 && green < red) mem.x = true;
      if (!down && y < 0.1 && green < 0.1 && red > 0.8) mem.y = true;
      if (mem.x && mem.y && down && red < 0.05 && green < 0.05) mem.off = true;
      return !!mem.off;
    },
    script: { ms: 4000, actions: [{ at: 700, set: 'joy1', key: 'x', value: 1 }, { at: 1700, set: 'joy1', key: 'y', value: 0 }, { at: 2700, set: 'joy1', key: 'down', value: true }, { at: 3500, set: 'joy1', key: 'down', value: false }] }
  }
};
