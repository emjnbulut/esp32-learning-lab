import { D, UNO, BB, mat } from '../kit.mjs';

export default {
  type: 'matrix8',
  what: {
    en: 'A field of 64 red LEDs (light-emitting diodes) in 8 rows and 8 columns, with the driver chip MAX7219. It shows small pictures, letters and scrolling text.',
    tr: '8 satır ve 8 sütunda 64 kırmızı LED’den (ışık yayan diyot) oluşan bir alan ve onu süren MAX7219 çipi. Küçük resimler, harfler ve kayan yazılar gösterir.'
  },
  how: [
    {
      en: 'The 64 LEDs have only 16 connections: all LEDs of a row share one wire, all LEDs of a column share another. With so few wires you cannot show an arbitrary picture at once. The chip therefore lights one row after the other and starts again about 800 times per second. The eye sees all rows together.',
      tr: '64 LED’in yalnızca 16 bağlantısı vardır: bir satırdaki LED’ler bir kabloyu, bir sütundakiler başka bir kabloyu paylaşır. Bu kadar az kabloyla her resim tek seferde gösterilemez. Bu yüzden çip satırları sırayla yakar ve bunu saniyede yaklaşık 800 kez baştan yapar. Göz bütün satırları birlikte görür.'
    },
    {
      en: 'The chip keeps the picture in eight bytes, one per row. A 1 in a byte means a lit LED. Your sketch only sends a byte when the picture changes; the constant scanning is the work of the chip. Its current for each LED is set by a single resistor on the board, and the brightness by 16 levels in the sketch.',
      tr: 'Çip resmi sekiz baytta saklar, her satır bir bayttır. Bayttaki her 1, yanan bir LED demektir. Programın yalnızca resim değişince bayt gönderir; sürekli tarama işini çip yapar. LED’lerin akımını karttaki tek bir direnç belirler, parlaklığı ise programdan 16 basamakla ayarlarsın.'
    },
    {
      en: 'Three wires carry the data. DIN brings one bit after the other, CLK marks each bit, and when CS goes back to HIGH, the chip takes over the last 16 bits: 8 for the row number and 8 for its picture. DOUT on the other side passes the bits on, so several boards can hang in a chain on the same three pins.',
      tr: 'Veriyi üç kablo taşır. DIN bitleri art arda getirir, CLK her biti işaretler; CS yeniden HIGH olunca çip son 16 biti kullanır: 8’i satır numarası, 8’i o satırın resmidir. Öteki kenardaki DOUT bitleri ileri aktarır; böylece birkaç kart aynı üç pine zincir gibi bağlanabilir.'
    }
  ],
  pins: {
    'VCC': { en: 'Supply, 5 volts (V). The chip works from 4 to 5.5 V.', tr: 'Besleme, 5 volt (V). Çip 4–5,5 V arasında çalışır.' },
    'GND': { en: 'Ground, the 0 V point.', tr: 'Toprak, yani 0 V noktası.' },
    'DIN': { en: 'Data input. Use the side of the board marked IN, not DOUT.', tr: 'Veri girişi. Kartın DOUT değil, IN yazan kenarını kullan.' },
    'CS': { en: 'Chip select, also called LOAD. The rising edge makes the chip take over the data.', tr: 'Çip seçimi, LOAD da denir. LOW’dan HIGH’a geçince çip veriyi kullanmaya başlar.' },
    'CLK': { en: 'Clock: every rising edge moves one bit into the chip.', tr: 'Saat hattı: her yükselişinde çipe bir bit girer.' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '5 V; up to about 330 milliamps (mA) with everything lit at full brightness', tr: '5 V; hepsi tam parlaklıkta yanarsa yaklaşık 330 miliampere (mA) kadar' } },
    { k: { en: 'Brightness', tr: 'Parlaklık' }, v: { en: '16 levels, 0 to 15', tr: '16 basamak, 0–15' } },
    { k: { en: 'Refresh', tr: 'Yenileme' }, v: { en: 'about 800 times per second', tr: 'saniyede yaklaşık 800 kez' } },
    { k: { en: 'Boards in a chain', tr: 'Zincirdeki kart sayısı' }, v: { en: 'up to 8 with the library `LedControl`', tr: '`LedControl` kütüphanesiyle en çok 8' } }
  ],
  connect: {
    en: 'Connect VCC to 5V, GND to GND, and DIN, CS and CLK to three digital pins, for example 12, 10 and 11. One board at medium brightness runs from the 5V pin of the Uno. For a chain of four or more use a separate 5 V supply and join its ground with GND of the Uno.',
    tr: 'VCC’yi 5V’a, GND’yi GND’ye; DIN, CS ve CLK’yi üç dijital pine, örneğin 12, 10 ve 11’e bağla. Orta parlaklıktaki tek kart Uno’nun 5V pininden beslenir. Dört ya da daha fazla kartlık zincir için ayrı bir 5 V kaynağı kullan ve onun toprağını Uno’nun GND’siyle birleştir.'
  },
  mistakes: [
    {
      en: 'The matrix stays dark. After power-on the chip sleeps. The line `matrix.shutdown(0, false)` in `setup()` wakes it up, and `setIntensity` sets a brightness you can see.',
      tr: 'Matris karanlık kalıyor. Çip açılışta uyur. `setup()` içindeki `matrix.shutdown(0, false)` satırı onu uyandırır, `setIntensity` de görünür bir parlaklık ayarlar.'
    },
    {
      en: 'Nothing reacts at all. The wires are on the output side. Look for the edge that says DIN; the edge with DOUT is only for the next board.',
      tr: 'Hiçbir tepki yok. Kablolar çıkış tarafına takılmıştır. DIN yazan kenarı bul; DOUT yazan kenar yalnızca sıradaki kart içindir.'
    },
    {
      en: 'The picture is lying on its side or mirrored. Boards from different makers wire rows and columns differently. Use `setColumn` instead of `setRow`, or turn the board.',
      tr: 'Resim yan yatmış ya da aynalanmış görünüyor. Üreticiler satır ve sütunları farklı bağlar. `setRow` yerine `setColumn` kullan ya da kartı döndür.'
    },
    {
      en: 'All LEDs light up at once and the Uno restarts. Too much current for USB (the cable to the computer). Lower the brightness; for one board level 1 to 4 is bright enough indoors.',
      tr: 'Bütün LED’ler birden yanıyor ve Uno yeniden başlıyor. Çekilen akım USB (bilgisayar kablosu) için fazladır. Parlaklığı düşür; tek kart için içeride 1–4 yeterlidir.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      mat('m1', 'matrix8', 9, 'above'),
      { id: 'btn1', type: 'button', at: 'bb:f21' }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:tp2', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:tn3', color: 'black' },
      { id: 'w-mv', a: 'm1:VCC', b: 'bb:tp8', color: 'red' },
      { id: 'w-mg', a: 'm1:GND', b: 'bb:tn10', color: 'black' },
      { id: 'w-din', a: 'uno:12', b: 'm1:DIN', color: 'green' },
      { id: 'w-cs', a: 'uno:10', b: 'm1:CS', color: 'yellow' },
      { id: 'w-clk', a: 'uno:11', b: 'm1:CLK', color: 'orange' },
      { id: 'w-btn', a: 'uno:2', b: 'bb:b21', color: 'blue' },
      { id: 'w-bg', a: 'bb:j23', b: 'bb:tn23', color: 'black' }
    ]),
    code: `#include <LedControl.h>

const int DIN_PIN = 12;
const int CLK_PIN = 11;
const int CS_PIN = 10;
const int BUTTON_PIN = 2;

LedControl matrix(DIN_PIN, CLK_PIN, CS_PIN, 1);

const byte CALM[8] = {0x3C, 0x42, 0xA5, 0x81, 0xBD, 0x81, 0x42, 0x3C};
const byte GLAD[8] = {0x3C, 0x42, 0xA5, 0x81, 0xA5, 0x99, 0x42, 0x3C};

void setup() {
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  matrix.shutdown(0, false);     // the chip sleeps after power-on
  matrix.setIntensity(0, 4);     // 0 to 15
}

void loop() {
  bool pressed = digitalRead(BUTTON_PIN) == LOW;
  for (int row = 0; row < 8; row++) {
    matrix.setRow(0, row, pressed ? GLAD[row] : CALM[row]);
  }
  delay(50);
}
`,
    try: { en: 'Hold the button: the face smiles as long as you press.', tr: 'Butonu basılı tut: sen bastıkça yüz gülümser.' },
    check: (sim, mem) => {
      const { on, rows } = sim.state('m1'), down = sim.state('btn1').down;
      if (!on) return false;
      if (!down && rows[4] === 0xBD && rows[5] === 0x81) mem.calm = true;
      if (down && mem.calm && rows[4] === 0xA5 && rows[5] === 0x99) mem.glad = true;
      return !!mem.glad;
    },
    script: { ms: 2500, actions: [{ at: 800, set: 'btn1', key: 'down', value: true }, { at: 1900, set: 'btn1', key: 'down', value: false }] }
  }
};
