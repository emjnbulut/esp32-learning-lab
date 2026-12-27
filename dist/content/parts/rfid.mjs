import { D, UNO, BB, mat } from '../kit.mjs';

export default {
  type: 'rfid',
  what: {
    en: 'The RC522 reads the number of a card or key fob without touching it. RFID stands for radio-frequency identification. The card needs no battery.',
    tr: 'RC522, bir kartın ya da anahtarlığın numarasını dokunmadan okur. RFID, radyo frekansıyla tanıma demektir. Kartın pili yoktur.'
  },
  how: [
    {
      en: 'The wide copper track around the edge of the board is a coil. The chip sends a current through it that swings back and forth 13.56 million times per second (13.56 megahertz, MHz). Around the coil a magnetic field arises that changes in the same rhythm.',
      tr: 'Kartın kenarını dolaşan geniş bakır yol bir bobindir. Çip bu bobinden saniyede 13,56 milyon kez gidip gelen bir akım geçirir (13,56 megahertz, MHz). Bobinin çevresinde aynı ritimle değişen bir manyetik alan oluşur.'
    },
    {
      en: 'In the card there is a coil as well, connected to a chip smaller than a grain of rice. A changing magnetic field produces a voltage in a coil. A few centimetres from the reader it is enough to run the chip in the card.',
      tr: 'Kartın içinde de, pirinç tanesinden küçük bir çipe bağlı bir bobin vardır. Değişen manyetik alan bobinde gerilim oluşturur. Okuyucuya birkaç santimetre kala bu gerilim, karttaki çipi çalıştırmaya yeter.'
    },
    {
      en: 'The card answers by loading its coil in the rhythm of its data. That weakens the field of the reader a little, and the reader notices it. This is how the number of the card, its UID (unique identifier), travels to the RC522. Usually it has 4 bytes, for example DE AD BE EF.',
      tr: 'Kart, verisinin ritmiyle kendi bobinini yükleyerek cevap verir. Bu, okuyucunun alanını azıcık zayıflatır, okuyucu da bunu fark eder. Kartın numarası, yani UID (benzersiz kimlik), RC522’ye böyle ulaşır. Genelde 4 bayttır, örneğin DE AD BE EF.'
    },
    {
      en: 'The number is sent openly and can be copied with cheap tools. So this is good for games, a time clock or a cupboard lock at home, but not for a front door.',
      tr: 'Bu numara açık olarak gönderilir ve ucuz araçlarla kopyalanabilir. Bu yüzden oyunlar, giriş-çıkış kaydı ya da evdeki bir dolap kilidi için uygundur; dış kapı için uygun değildir.'
    }
  ],
  pins: {
    'SDA': { en: 'Chip select of the SPI bus, also called SS. LOW means: the Uno is talking to this board. Goes to pin 10.', tr: 'SPI veri yolunun çip seçme hattı, SS de denir. LOW, “Uno bu kartla konuşuyor” demektir. 10 numaralı pine gider.' },
    'SCK': { en: 'Clock of SPI. On the Uno always pin 13.', tr: 'SPI’nın saat hattı. Uno’da her zaman 13 numaralı pindir.' },
    'MOSI': { en: 'Data from the Uno to the reader. Always pin 11.', tr: 'Uno’dan okuyucuya giden veri. Her zaman 11 numaralı pindir.' },
    'MISO': { en: 'Data from the reader to the Uno. Always pin 12.', tr: 'Okuyucudan Uno’ya gelen veri. Her zaman 12 numaralı pindir.' },
    'IRQ': { en: 'Can report a card by itself. Stays free.', tr: 'Kart geldiğini kendiliğinden bildirebilir. Boş kalır.' },
    'GND': { en: 'Ground, the 0 V point.', tr: 'Toprak, yani 0 V noktası.' },
    'RST': { en: 'Reset: HIGH while working. Goes to pin 9 here.', tr: 'Sıfırlama: çalışırken HIGH. Burada 9 numaralı pine gider.' },
    '3V3': { en: 'Supply, 3.3 volts (V). Never 5 V: that destroys the chip.', tr: 'Besleme, 3,3 volt (V). Asla 5 V verme: çip bozulur.' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '3.3 V only, about 13 to 26 milliamps (mA)', tr: 'yalnızca 3,3 V, yaklaşık 13–26 miliamper (mA)' } },
    { k: { en: 'Frequency', tr: 'Frekans' }, v: { en: '13.56 MHz (cards marked MIFARE or NFC)', tr: '13,56 MHz (üzerinde MIFARE ya da NFC yazan kartlar)' } },
    { k: { en: 'Reading distance', tr: 'Okuma mesafesi' }, v: { en: 'about 2 to 5 cm', tr: 'yaklaşık 2–5 cm' } },
    { k: { en: 'Bus', tr: 'Veri yolu' }, v: { en: 'SPI, 4 signal wires plus reset', tr: 'SPI; 4 sinyal kablosu ve sıfırlama' } }
  ],
  connect: {
    en: 'SPI (serial peripheral interface) is a fast bus with fixed pins on the Uno: SCK 13, MISO 12, MOSI 11. SDA goes to 10 and RST to 9. Connect 3V3 to the pin 3V3 of the Uno. The Uno sends its signals with 5 V, which is above the limits in the data sheet of the chip. It usually works for experiments, but for a project that runs for years put a level shifter in between.',
    tr: 'SPI (seri çevre birimi arayüzü), Uno’da pinleri değişmeyen hızlı bir veri yoludur: SCK 13, MISO 12, MOSI 11. SDA 10’a, RST 9’a gider. 3V3’ü Uno’nun 3V3 pinine bağla. Uno sinyallerini 5 V ile gönderir; bu, çipin veri sayfasındaki sınırın üstündedir. Deneylerde genelde çalışır, ama yıllarca çalışacak bir projede araya seviye dönüştürücü koy.'
  },
  mistakes: [
    {
      en: 'No card is ever found. One of the seven wires is wrong most of the time, often SDA and SCK swapped. `PCD_DumpVersionToSerial()` prints the version of the chip; 0x00 or 0xFF means that the connection is broken.',
      tr: 'Hiçbir kart bulunmuyor. Çoğu zaman yedi kablodan biri yanlıştır, en sık SDA ile SCK karışır. `PCD_DumpVersionToSerial()` çipin sürümünü yazar; 0x00 ya da 0xFF çıkarsa bağlantı kopuktur.'
    },
    {
      en: 'The reader worked once with 5 V and is dead now. VCC of this board takes 3.3 V only. Replace it and use the pin 3V3.',
      tr: 'Okuyucu 5 V ile bir kez çalıştı, sonra öldü. Bu kartın beslemesi yalnızca 3,3 V’tur. Yenisini al ve 3V3 pinini kullan.'
    },
    {
      en: 'Your bank card or door card is not recognised. Some door cards use 125 kilohertz (kHz), which this coil cannot receive. Bank cards and phones often show a new random number each time.',
      tr: 'Banka kartın ya da kapı kartın tanınmıyor. Bazı kapı kartları 125 kilohertz (kHz) kullanır, bu bobin onu alamaz. Banka kartları ve telefonlar ise çoğu zaman her seferinde yeni, rastgele bir numara gösterir.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      mat('card1', 'rfid', 8, 'below'),
      { id: 'r1', type: 'resistor', at: 'bb:g12', attrs: { ohms: 220 } },
      { id: 'led1', type: 'led', at: 'bb:i15', attrs: { color: 'green' } },
      { id: 'r2', type: 'resistor', at: 'bb:g22', attrs: { ohms: 220 } },
      { id: 'led2', type: 'led', at: 'bb:i25', attrs: { color: 'red' } }
    ], [
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:tn3', color: 'black' },
      { id: 'w-cg', a: 'uno:GND.2', b: 'card1:GND', color: 'black' },
      { id: 'w-cv', a: 'uno:3V3', b: 'card1:3V3', color: 'red' },
      { id: 'w-sda', a: 'uno:10', b: 'card1:SDA', color: 'orange' },
      { id: 'w-sck', a: 'uno:13', b: 'card1:SCK', color: 'yellow' },
      { id: 'w-mosi', a: 'uno:11', b: 'card1:MOSI', color: 'green' },
      { id: 'w-miso', a: 'uno:12', b: 'card1:MISO', color: 'blue' },
      { id: 'w-rst', a: 'uno:9', b: 'card1:RST', color: 'white' },
      { id: 'w-l1', a: 'uno:6', b: 'bb:f12', color: 'green' },
      { id: 'w-g1', a: 'bb:j16', b: 'bb:tn16', color: 'black' },
      { id: 'w-l2', a: 'uno:5', b: 'bb:f22', color: 'orange' },
      { id: 'w-g2', a: 'bb:j26', b: 'bb:tn26', color: 'black' }
    ]),
    code: `#include <SPI.h>
#include <MFRC522.h>

const int SS_PIN = 10;
const int RST_PIN = 9;
const int GREEN_PIN = 6;
const int RED_PIN = 5;
const byte KNOWN[2] = {0xDE, 0xAD};    // start of the right number

MFRC522 reader(SS_PIN, RST_PIN);

void setup() {
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(RED_PIN, OUTPUT);
  SPI.begin();
  reader.PCD_Init();
}

void loop() {
  if (!reader.PICC_IsNewCardPresent()) return;
  if (!reader.PICC_ReadCardSerial()) return;
  byte first = reader.uid.uidByte[0];
  byte second = reader.uid.uidByte[1];
  bool known = first == KNOWN[0] && second == KNOWN[1];
  int pin = known ? GREEN_PIN : RED_PIN;
  digitalWrite(pin, HIGH);
  delay(1000);
  digitalWrite(pin, LOW);
  reader.PICC_HaltA();                 // read this card only once
}
`,
    try: { en: 'Hold the blue tag to the reader: green light. The white card gets the red one.', tr: 'Mavi anahtarlığı okuyucuya tut: yeşil ışık yanar. Beyaz kartta kırmızı ışık yanar.' },
    check: (sim, mem) => {
      const { card } = sim.state('card1'), green = sim.state('led1').b > 0.3, red = sim.state('led2').b > 0.3;
      if (card === 'blue' && green && !red) mem.blue = true;
      if (mem.blue && card === 'white' && red && !green) mem.white = true;
      return !!mem.white;
    },
    script: { ms: 4500, actions: [{ at: 700, set: 'card1', key: 'card', value: 'blue' }, { at: 1500, set: 'card1', key: 'card', value: null }, { at: 2600, set: 'card1', key: 'card', value: 'white' }, { at: 3400, set: 'card1', key: 'card', value: null }] }
  }
};
