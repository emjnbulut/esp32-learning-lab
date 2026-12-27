import { D, UNO, BB } from '../kit.mjs';

export default {
  type: 'slideswitch',
  what: {
    en: 'A slide switch stays where you push it. It joins the middle leg either with the left or with the right one, which makes it good for “on or off” and for choosing between two modes.',
    tr: 'Sürgülü anahtar, ittiğin yerde kalır. Ortadaki bacağı ya soldakiyle ya da sağdakiyle birleştirir; bu yüzden aç kapa için ve iki çalışma biçiminden birini seçmek için uygundur.'
  },
  how: [
    {
      en: 'Three metal contacts lie in a row in the housing, each with a leg below. A small metal spring sits under the slider and is long enough to touch two neighbours. In the left position it bridges the left contact and the middle, in the right position the middle and the right.',
      tr: 'Kılıfın içinde yan yana üç metal kontak vardır, her birinin altından bir bacak çıkar. Sürgünün altındaki küçük metal yay, iki komşu kontağa değecek uzunluktadır. Sürgü soldayken sol kontak ile ortadakini, sağdayken ortadaki ile sağdakini birleştirir.'
    },
    {
      en: 'The left and the right leg never touch each other. During the move the middle leg is joined to nothing for a moment. A pin of the board connected to it then needs a defined level: `INPUT_PULLUP` holds it at `HIGH` through a resistor inside the chip until the slider arrives.',
      tr: 'Sol ve sağ bacak hiçbir zaman birbirine değmez. Sürgü kayarken ortadaki bacak bir an hiçbir yere bağlı kalmaz. Ona bağlı pinin o anda da belli bir seviyesi olmalıdır: `INPUT_PULLUP`, sürgü yerine oturana kadar pini çipin içindeki bir dirençle `HIGH` seviyesinde tutar.'
    }
  ],
  pins: {
    '1': { en: 'One outer contact. Joined with the middle leg while the slider is on this side.', tr: 'Dış kontaklardan biri. Sürgü bu taraftayken ortadaki bacakla birleşir.' },
    'C': { en: 'The middle leg (C for common). It is always joined with exactly one of the outer legs.', tr: 'Ortadaki bacak (C, ortak anlamındaki common sözcüğünden). Her zaman dıştakilerden biriyle bağlıdır.' },
    '2': { en: 'The other outer contact. May stay free if you read the switch with `INPUT_PULLUP`.', tr: 'Diğer dış kontak. Anahtarı `INPUT_PULLUP` ile okuyorsan boş kalabilir.' }
  },
  facts: [
    { k: { en: 'Current it can switch', tr: 'Taşıyabileceği akım' }, v: { en: 'often 0.3 amperes (A)', tr: 'çoğunda 0,3 amper (A)' } },
    { k: { en: 'Contacts', tr: 'Kontak' }, v: { en: 'one changeover contact, three legs', tr: 'bir değiştirme kontağı, üç bacak' } },
    { k: { en: 'Direction', tr: 'Yön' }, v: { en: 'none; turned around, left and right change places', tr: 'yok; ters takılınca sol ile sağ yer değiştirir' } }
  ],
  connect: {
    en: 'To choose a mode: middle leg → a pin with `INPUT_PULLUP`, one outer leg → GND (ground, 0 volts). The pin reads `LOW` with the slider on that side and `HIGH` on the other. As a power switch it goes into the plus wire of a battery: plus → middle leg, one outer leg → circuit. A motor that needs more than 0.3 A at the start is too much for the small contact.',
    tr: 'Çalışma biçimi seçmek için: ortadaki bacak → `INPUT_PULLUP` ayarlı bir pin, dış bacaklardan biri → GND (toprak, 0 volt). Sürgü o taraftayken pin `LOW`, diğer taraftayken `HIGH` okunur. Güç anahtarı olarak pilin artı kablosuna girer: artı → ortadaki bacak, dış bacaklardan biri → devre. Kalkarken 0,3 A’den fazla çeken bir motor bu küçük kontak için fazladır.'
  },
  mistakes: [
    {
      en: '5 V (volts) sits on one outer leg and GND on the other, and the middle leg goes to a pin set to `OUTPUT`. In one of the two positions the pin is short-circuited and can break. Set the pin to `INPUT_PULLUP` and use only GND.',
      tr: 'Bir dış bacağa 5 V (volt), diğerine GND bağlanmış; ortadaki bacak ise `OUTPUT` ayarlı bir pine gidiyor. İki konumdan birinde pin kısa devre olur ve bozulabilir. Pini `INPUT_PULLUP` yap ve yalnızca GND kullan.'
    },
    {
      en: 'The slider changes nothing. The wire goes to the two outer legs, and those are never joined. One wire has to go to the middle leg.',
      tr: 'Sürgü hiçbir şeyi değiştirmiyor. Kablolar iki dış bacağa takılmıştır, onlar ise hiçbir zaman birleşmez. Kablolardan biri ortadaki bacağa gitmeli.'
    },
    {
      en: 'The switch pops out of the breadboard when you move it. Its legs are short. Hold the housing with one finger while you push the slider.',
      tr: 'Sürgüyü itince anahtar breadboard’dan çıkıyor. Bacakları kısadır. Sürgüyü iterken kılıfı bir parmağınla tut.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'sw1', type: 'slideswitch', at: 'bb:e5' },
      { id: 'r1', type: 'resistor', at: 'bb:b12', attrs: { ohms: 220 } },
      { id: 'led1', type: 'led', at: 'bb:d15', attrs: { color: 'orange' } }
    ], [
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-sw-gnd', a: 'bb:a5', b: 'bb:bn5', color: 'black' },
      { id: 'w-sw', a: 'uno:2', b: 'bb:a6', color: 'blue' },
      { id: 'w-pin', a: 'uno:9', b: 'bb:a12', color: 'yellow' },
      { id: 'w-led', a: 'bb:a16', b: 'bb:bn16', color: 'black' }
    ]),
    code: `const int SWITCH_PIN = 2;
const int LED_PIN = 9;
const int BLINK_MS = 250;

void setup() {
  pinMode(SWITCH_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  if (digitalRead(SWITCH_PIN) == LOW) {   // slider on the GND side
    digitalWrite(LED_PIN, HIGH);          // steady light
  } else {
    // this count goes up every 250 ms: odd = on, even = off
    digitalWrite(LED_PIN, millis() / BLINK_MS % 2);
  }
}
`,
    try: {
      en: 'Push the slider: on one side the light is steady, on the other it blinks. It stays that way without your finger.',
      tr: 'Sürgüyü it: bir tarafta ışık sürekli yanar, diğer tarafta yanıp söner. Parmağını çeksen de öyle kalır.'
    },
    check: (sim, mem) => {
      const on = sim.state('led1').b > 0.5;
      if (sim.state('sw1').pos !== 1) { mem.changes = 0; mem.last = on; return false; }
      if (on !== mem.last) { mem.changes = (mem.changes || 0) + 1; mem.last = on; }
      return mem.changes >= 4;
    },
    script: { ms: 3200, actions: [{ at: 900, set: 'sw1', key: 'pos', value: 1 }, { at: 2900, set: 'sw1', key: 'pos', value: 0 }] }
  }
};
