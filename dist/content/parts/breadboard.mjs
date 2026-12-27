export default {
  type: 'breadboard',
  what: {
    en: 'A breadboard joins parts without soldering. You push legs and wires into its holes, and metal clips inside connect those that belong together.',
    tr: 'Breadboard, parçaları lehim yapmadan birbirine bağlar. Bacakları ve kabloları deliklere bastırırsın; içerideki metal klipsler aynı gruptaki delikleri birleştirir.'
  },
  how: [
    {
      en: 'Under each short column lies one springy metal clip with five pairs of fingers. A leg pushed into a hole spreads two fingers, and they grip it. All five holes above the same clip are joined: a to e of column 12 are one point, f to j of column 12 are another.',
      tr: 'Her kısa sütunun altında, beş çift dili olan yaylı bir metal klips yatar. Deliğe giren bacak iki dilin arasını açar, diller de bacağı sıkıca tutar. Aynı klipsin üstündeki beş delik birbirine bağlıdır: 12. sütunun a–e delikleri tek bir noktadır, f–j delikleri ise başka bir nokta.'
    },
    {
      en: 'The groove in the middle separates the two halves. It is 7.6 millimetres (mm) from row e to row f, exactly the distance between the two rows of legs of a chip. A chip pressed across it has every leg in its own column.',
      tr: 'Ortadaki oluk iki yarıyı ayırır. e sırasından f sırasına uzaklık 7,6 milimetredir (mm); bu, bir çipin iki bacak sırasının arasındaki uzaklıktır. Oluğun üzerine takılan çipin her bacağı kendi sütununda durur.'
    },
    {
      en: 'The long lines at the edges, marked + and −, are the rails. Here one clip runs along the whole length and joins 25 holes. They carry 5 volts (V) and GND (ground, 0 V) to every place on the board. The two + rails are not joined with each other, nor are the two − rails.',
      tr: 'Kenarlardaki + ve − işaretli uzun sıralara ray denir. Burada klips boydan boya uzanır ve 25 deliği birleştirir. Raylar 5 voltu (V) ve GND’yi (toprak, 0 V) breadboard’un her yerine taşır. Üstteki + rayı ile alttaki + rayı birbirine bağlı değildir; − rayları da öyle.'
    }
  ],
  pins: {
    'a–e': { en: 'The five holes a, b, c, d and e of one column are joined.', tr: 'Bir sütunun a, b, c, d ve e delikleri birbirine bağlıdır.' },
    'f–j': { en: 'The five holes f, g, h, i and j of one column are joined, but not with a to e.', tr: 'Bir sütunun f, g, h, i ve j delikleri birbirine bağlıdır, ama a–e ile bağlı değildir.' },
    'tp': { en: 'The + rail at the top: all 25 holes are joined.', tr: 'Üstteki + rayı: 25 deliğin hepsi birbirine bağlıdır.' },
    'tn': { en: 'The − rail at the top.', tr: 'Üstteki − rayı.' },
    'bp': { en: 'The + rail at the bottom, not joined with the one at the top.', tr: 'Alttaki + rayı; üsttekiyle bağlantısı yoktur.' },
    'bn': { en: 'The − rail at the bottom, not joined with the one at the top.', tr: 'Alttaki − rayı; üsttekiyle bağlantısı yoktur.' }
  },
  facts: [
    { k: { en: 'Holes', tr: 'Delik sayısı' }, v: { en: '400: 60 groups of 5 and 4 rails with 25', tr: '400: 60 adet 5’li grup ve 25 delikli 4 ray' } },
    { k: { en: 'Distance between holes', tr: 'Delikler arası uzaklık' }, v: { en: '2.54 mm', tr: '2,54 mm' } },
    { k: { en: 'Wire that fits', tr: 'Uygun kablo' }, v: { en: 'solid wire or pins of about 0.4 to 0.8 mm', tr: 'yaklaşık 0,4–0,8 mm çapında tek damarlı tel ya da pin' } },
    { k: { en: 'Current per contact', tr: 'Kontak başına akım' }, v: { en: 'keep it below about 1 A (ampere)', tr: 'yaklaşık 1 A’in (amper) altında kal' } }
  ],
  connect: {
    en: 'Run one wire from 5V of the Uno to a + rail and one from GND to a − rail. From then on every part takes 5 V and GND from the rail next to it, and the few power pins of the board are enough for many parts. Parts that belong together share a column. If you use the rails on both sides, join + with + and − with − by two short wires.',
    tr: 'Uno’nun 5V pininden bir + rayına, GND pininden bir − rayına birer kablo çek. Artık her parça 5 V’u ve GND’yi yanındaki raydan alır; karttaki birkaç güç pini böylece birçok parçaya yeter. Birbirine bağlanacak parçalar aynı sütunu paylaşır. İki taraftaki rayları da kullanacaksan + ile +’yı, − ile −’yi iki kısa kabloyla birleştir.'
  },
  mistakes: [
    {
      en: 'Both legs of a part are in the same column. The clip joins them, the current passes the part by and it does nothing. Turn the part so that its legs stand in two different columns.',
      tr: 'Parçanın iki bacağı da aynı sütunda. Klips bacakları birleştirir, akım parçanın içinden geçmez ve parça çalışmaz. Parçayı, bacakları iki ayrı sütuna gelecek şekilde çevir.'
    },
    {
      en: 'A leg or wire is not pushed in far enough. The circuit works only when you touch it. Push until you feel the clip grip; about 7 mm of the wire disappears.',
      tr: 'Bacak ya da kablo yeterince bastırılmamış. Devre ancak elinle dokununca çalışır. Klipsin tuttuğunu hissedene kadar bastır; telin yaklaşık 7 mm’si içeri girer.'
    },
    {
      en: 'The parts sit on the top rails, but the wires from the Uno go to the bottom ones. Nothing has power. Join the rails or move the two wires.',
      tr: 'Parçalar üstteki raylara takılı, Uno’dan gelen kablolar ise alttakilerde. Hiçbir parça güç almaz. Rayları birleştir ya da iki kabloyu taşı.'
    }
  ],
  demo: null
};
