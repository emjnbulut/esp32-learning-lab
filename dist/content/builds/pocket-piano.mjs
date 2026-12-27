import { D, UNO, BB, L, at, wires } from '../kit.mjs';

const COLS = [2, 6, 10, 14, 18], NAMES = ['C', 'D', 'E', 'F', 'G'], FREQ = [262, 294, 330, 349, 392], COLORS = ['blue', 'green', 'yellow', 'orange', 'purple'];
const near = (f, want) => Math.abs(f - want) < 4;
export default {
  id: 'pocket-piano', board: 'uno', level: 2, minutes: 35,
  title: L('Pocket piano', 'Cep piyanosu'),
  tagline: L('Five keys, five notes and enough for your first melody.', 'Beş tuş, beş nota; ilk melodin için yeterli.'),
  learn: [
    L('What makes a tone high or low', 'Bir sesi ince ya da kalın yapanın ne olduğu'),
    L('How a table and a loop replace copied code', 'Bir tablo ile döngünün tekrarlanan kodun yerini nasıl aldığı'),
    L('How buttons work with the inner resistor of the chip', 'Butonların çipin iç direnciyle nasıl çalıştığı')
  ],
  diagram: D([
    UNO, BB, ...COLS.map((c, i) => at('key-' + NAMES[i].toLowerCase(), 'button', 'f' + c)), at('buzzer', 'buzzer', 'e24', { kind: 'passive' }), at('r1', 'resistor', 'b23', { ohms: 220 })
  ], wires(
    'w-gnd uno:GND.1 bb:bn3 black', ...COLS.map((c, i) => `w-gnd-${NAMES[i].toLowerCase()} bb:a${c + 2} bb:bn${c + 2} black`),
    ...COLS.map((c, i) => `w-${NAMES[i].toLowerCase()} uno:${i + 2} bb:b${c} ${COLORS[i]}`), 'w-buzzer-gnd bb:a24 bb:bn24 black', 'w-buzzer uno:8 bb:a23 red'
  )),
  names: { 'key-c': L('do', 'do'), 'key-d': L('re', 're'), 'key-e': L('mi', 'mi'), 'key-f': L('fa', 'fa'), 'key-g': L('sol', 'sol') },   // titles of the controls
  steps: [
    { id: 'base', parts: ['uno', 'bb'], wires: [], title: L('Get the desk ready', 'Masayı hazırla'),
      why: L('The keyboard will lie across the middle of the breadboard. Turn it so that you can reach it well.', 'Klavye breadboard’un ortasına dizilecek. Breadboard’u rahatça uzanabileceğin gibi yerleştir.') },
    { id: 'ground', parts: [], wires: ['w-gnd'], title: L('Ground for all keys', 'Bütün tuşlara toprak'),
      why: L('Every key will lead to GND (ground, 0 volts) when it is pressed. The − rail brings it to all of them.', 'Basılan her tuş GND’ye (toprak, 0 volt) bağlanacak. − rayı bunu hepsine ulaştırır.') },
    { id: 'keys-1', parts: ['key-c', 'key-d', 'key-e'], wires: ['w-gnd-c', 'w-gnd-d', 'w-gnd-e'], title: L('Do, re, mi', 'Do, re, mi'),
      why: L('Inside a button, the two legs on the same long side are always joined. Pressing connects the left pair with the right pair, here with GND.', 'Butonun içinde aynı uzun kenardaki iki bacak hep birbirine bağlıdır. Basınca soldaki çift sağdaki çiftle, burada GND ile birleşir.'),
      tip: L('Press each button in until it sits flat. The legs are springy at first.', 'Her butonu düz oturana kadar bastır. Bacaklar başta biraz yaylanır.') },
    { id: 'keys-2', parts: ['key-f', 'key-g'], wires: ['w-gnd-f', 'w-gnd-g'], title: L('Fa, sol', 'Fa, sol'),
      why: L('The spacing is always four columns. With equal steps you find the keys without looking.', 'Aralık hep dört sütun. Eşit aralıklarla tuşları bakmadan bulursun.') },
    { id: 'buzzer', parts: ['buzzer', 'r1'], wires: ['w-buzzer-gnd', 'w-buzzer'], title: L('The voice', 'Ses kaynağı'),
      why: L('A passive buzzer moves its membrane with every change of the voltage. Changing 262 times a second gives a low do. The 220 ohm resistor protects the pin from too much current.', 'Pasif buzzer, gerilim her değiştiğinde zarını hareket ettirir. Saniyede 262 değişim dönemi kalın bir do verir. 220 ohm’luk direnç pini fazla akımdan korur.') },
    { id: 'signals', parts: [], wires: NAMES.map(n => 'w-' + n.toLowerCase()), title: L('Five signal wires', 'Beş sinyal kablosu'),
      why: L('One pin per key, in order from 2 to 6. Because the numbers follow each other, the program can go through them with a loop.', 'Her tuşa bir pin, 2’den 6’ya sırayla. Numaralar ardışık olduğu için program hepsini bir döngüyle gezebilir.') }
  ],
  code: `//@ names
const int KEYS = 5;
const int KEY_PINS[KEYS] = {2, 3, 4, 5, 6};
const int NOTES[KEYS] = {262, 294, 330, 349, 392};  // do re mi fa sol
const int BUZZER_PIN = 8;
const int SHIFT_PERCENT = 100;    // 200 = one octave higher

int playing = -1;                 // number of the key, -1 = silence

//@ setup
void setup() {
  for (int i = 0; i < KEYS; i++) {
    pinMode(KEY_PINS[i], INPUT_PULLUP);
  }
  pinMode(BUZZER_PIN, OUTPUT);
}

//@ find
// Which key is down? The leftmost one wins.
int findKey() {
  for (int i = 0; i < KEYS; i++) {
    if (digitalRead(KEY_PINS[i]) == LOW) return i;
  }
  return -1;
}

//@ play
void loop() {
  int key = findKey();
  if (key != playing) {           // only when something has changed
    playing = key;
    if (key == -1) {
      noTone(BUZZER_PIN);
    } else {
      long frequency = (long)NOTES[key] * SHIFT_PERCENT / 100;
      tone(BUZZER_PIN, frequency);
    }
  }
  delay(5);
}
`,
  chunks: [
    { id: 'names', focus: ['key-c', 'key-g'], title: L('Two tables', 'İki tablo'),
      explain: L('An array holds several values under one name. `KEY_PINS[0]` is pin 2, and `NOTES[0]` is the note that belongs to it: do with 262 hertz, which means 262 vibrations per second. Counting starts at 0.', 'Dizi, tek isim altında birden çok değer tutar. `KEY_PINS[0]` 2 numaralı pindir, `NOTES[0]` da ona ait notadır: 262 hertz’lik do, yani saniyede 262 titreşim. Sayma 0’dan başlar.'),
      gaps: [{ text: '2, 3, 4, 5, 6', nth: 1, hint: L('The five pins from the blue to the purple wire, with commas.', 'Mavi kablodan mora beş pin, aralarında virgülle.') }, { text: '-1', nth: 1, hint: L('A number that no key has.', 'Hiçbir tuşa ait olmayan bir sayı.') }] },
    { id: 'setup', focus: ['uno'], title: L('A loop instead of five lines', 'Beş satır yerine bir döngü'),
      explain: L('`for` counts `i` from 0 to 4 and prepares one pin each time. `INPUT_PULLUP` switches a resistor inside the chip on, which holds the pin at 5 V until the key connects it to GND.', '`for`, `i` sayısını 0’dan 4’e kadar sayar ve her seferinde bir pini hazırlar. `INPUT_PULLUP` çipin içindeki bir direnci devreye alır; tuş pini GND’ye bağlayana kadar pin 5 V’ta kalır.'),
      gaps: [{ text: 'KEYS', nth: 1, hint: L('Count as long as `i` is smaller than the number of keys.', '`i`, tuş sayısından küçük olduğu sürece say.') }] },
    { id: 'find', focus: ['key-c', 'key-d', 'key-e', 'key-f', 'key-g'], title: L('Look for the pressed key', 'Basılan tuşu ara'),
      explain: L('The function looks at one key after the other. `return i` ends it at once, so with two pressed keys the left one wins: a pin can only play one tone at a time.', 'Fonksiyon tuşlara sırayla bakar. `return i` onu hemen bitirir, bu yüzden iki tuş basılıysa soldaki kazanır: bir pin aynı anda tek ses çalabilir.'),
      gaps: [{ text: 'LOW', nth: 1, hint: L('A pressed key joins the pin with GND.', 'Basılan tuş pini GND ile birleştirir.') }, { text: 'return -1', nth: 1, hint: L('No key was found: give back the number for silence.', 'Hiç tuş bulunamadı: sessizliğin sayısını geri ver.') }] },
    { id: 'play', focus: ['buzzer'], title: L('Play it', 'Çal'),
      explain: L('`tone` is only started when the key has changed. Started again in every round, the tone would begin anew two hundred times a second and sound rough. `(long)` makes room for the multiplication: an `int` ends at 32,767.', '`tone` yalnızca tuş değişince başlatılır. Her turda yeniden başlasaydı ses saniyede iki yüz kez kesilir, hırıltılı çıkardı. `(long)` çarpma için yer açar: `int` en fazla 32.767 olabilir.'),
      gaps: [{ text: 'noTone', nth: 1, hint: L('The opposite of `tone`.', '`tone` fonksiyonunun tersi.') }, { text: 'NOTES[key]', nth: 1, hint: L('The value of the table that belongs to this key.', 'Tabloda bu tuşa ait değer.') }] }
  ],
  play: [
    { do: L('Play do, re, mi: the first three keys from left to right.', 'Do, re, mi çal: soldan ilk üç tuş.'), check: (sim, mem) => { const f = sim.state('buzzer').f, n = mem.n || 0; if (n < 3 && near(f, FREQ[n])) mem.n = n + 1; return mem.n === 3; } },
    { do: L('Play the beginning of the Ode to Joy: mi mi fa sol, sol fa mi re.', 'Neşeye Övgü’nün başını çal: mi mi fa sol, sol fa mi re.'), check: (sim, mem) => {
      const f = sim.state('buzzer').f, note = f ? FREQ.findIndex(x => near(f, x)) : -1, want = [2, 2, 3, 4, 4, 3, 2, 1]; mem.list ||= []; if (note !== mem.last) { mem.last = note; if (note >= 0) mem.list.push(note); }
      return mem.list.join('').includes(want.join('')); } }
  ],
  script: { ms: 9000, actions: [0, 1, 2, null, 2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 2, 1, 1].flatMap((k, i) => k === null ? [] : [{ at: 600 + i * 420, set: 'key-' + NAMES[k].toLowerCase(), key: 'down', value: true }, { at: 600 + i * 420 + 300, set: 'key-' + NAMES[k].toLowerCase(), key: 'down', value: false }]) },
  tune: [{ name: 'SHIFT_PERCENT', min: 50, max: 400, step: 25, unit: '%', label: L('Pitch', 'Ses yüksekliği') }],
  challenges: [
    { ...L('Add a sixth key for la.', 'La için altıncı bir tuş ekle.'), hint: L('La has 440 hertz. Pin 7 is free, and `KEYS` becomes 6.', 'La 440 hertz’dir. 7 numaralı pin boş, `KEYS` de 6 olur.') },
    { ...L('Let two keys together play a sixth note.', 'İki tuşa birlikte basınca altıncı bir nota çalsın.'), hint: L('Check that pair first, before the loop in `findKey`.', '`findKey` içindeki döngüden önce o çifti kontrol et.') },
    { ...L('Let the piano play a melody by itself when it starts.', 'Piyano açılınca kendiliğinden bir melodi çalsın.'), hint: L('A third table with key numbers, played with `tone` and `delay` in `setup()`.', 'Tuş numaralarından üçüncü bir tablo, `setup()` içinde `tone` ve `delay` ile çalınır.') }
  ],
  trouble: [
    { q: L('One key plays all the time.', 'Bir nota hiç susmuyor.'), a: L('That button is turned by 90 degrees. Its always-joined legs then connect the pin with GND. Pull it out and turn it by a quarter.', 'O buton 90 derece dönük takılmış. Hep birbirine bağlı olan bacakları pini GND ile birleştiriyor. Çıkar, çeyrek tur çevir ve yeniden tak.') },
    { q: L('The notes are there, but very quiet.', 'Notalar var ama çok kısık.'), a: L('Take a 100 ohm resistor instead of 220. Some buzzers also carry a sticker over the sound hole, pull it off.', '220 yerine 100 ohm’luk bir direnç tak. Bazı buzzer’ların ses deliğinin üstünde etiket olur, onu çıkar.') },
    { q: L('Every key plays the same tone.', 'Bütün tuşlar aynı sesi çıkarıyor.'), a: L('That is an active buzzer, which only knows one tone. You need the passive kind.', 'Bu, tek bir ses bilen aktif buzzer’dır. Pasif olanı gerekir.') }
  ]
};
