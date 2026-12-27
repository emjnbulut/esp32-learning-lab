export default {
  type: 'breadboard-full',
  what: {
    en: 'The long breadboard with 830 holes works like the small one, with 63 columns instead of 30. It gives circuits with chips, displays and many wires enough room.',
    tr: '830 delikli uzun breadboard küçüğüyle aynı şekilde çalışır; 30 yerine 63 sütunu vardır. Çipli, ekranlı ve bol kablolu devreler buna rahatça sığar.'
  },
  how: [
    {
      en: 'Every column has two springy metal clips under the plastic: one joins the holes a to e, the other f to j. Two legs in the same group of five are connected as if they were soldered together. The groove in the middle separates the groups, and a chip pressed across it has each leg in its own column.',
      tr: 'Her sütunun altında iki yaylı metal klips vardır: biri a–e deliklerini, diğeri f–j deliklerini birleştirir. Aynı beşli gruptaki iki bacak, lehimlenmiş gibi birbirine bağlıdır. Ortadaki oluk grupları ayırır; üzerine takılan çipin her bacağı kendi sütununda kalır.'
    },
    {
      en: 'The rails marked + and − run along both edges and carry 5 volts (V) and GND (ground, 0 V). Each has 50 holes in ten groups of five. The gaps between the groups are only missing holes; the metal underneath goes on.',
      tr: '+ ve − işaretli raylar iki kenar boyunca uzanır; 5 voltu (V) ve GND’yi (toprak, 0 V) taşır. Her rayda beşerli on grup hâlinde 50 delik vardır. Grupların arasındaki boşluklar yalnızca eksik deliktir, alttaki metal devam eder.'
    },
    {
      en: 'On some boards of this size the rails are cut once in the middle, near column 31. You recognise it by the printed red and blue lines, which then have a gap there too. In that case the right half has no power until you bridge the gap with a short wire.',
      tr: 'Bu boydaki bazı breadboard’larda raylar ortada, 31. sütun civarında bir kez kesilir. Bunu kırmızı ve mavi çizgilerden anlarsın: çizgi de orada kesiktir. O durumda aralığı kısa bir kabloyla birleştirmezsen sağ yarıya güç gitmez.'
    }
  ],
  pins: {
    'a–e': { en: 'The five holes a to e of one column are joined.', tr: 'Bir sütunun a–e arasındaki beş deliği birbirine bağlıdır.' },
    'f–j': { en: 'The five holes f to j of one column are joined, but not with a to e.', tr: 'Bir sütunun f–j arasındaki beş deliği birbirine bağlıdır, ama a–e ile bağlı değildir.' },
    'tp': { en: 'The + rail at the top, 50 holes.', tr: 'Üstteki + rayı, 50 delik.' },
    'tn': { en: 'The − rail at the top, 50 holes.', tr: 'Üstteki − rayı, 50 delik.' },
    'bp': { en: 'The + rail at the bottom, not joined with the one at the top.', tr: 'Alttaki + rayı; üsttekiyle bağlantısı yoktur.' },
    'bn': { en: 'The − rail at the bottom, not joined with the one at the top.', tr: 'Alttaki − rayı; üsttekiyle bağlantısı yoktur.' }
  },
  facts: [
    { k: { en: 'Holes', tr: 'Delik sayısı' }, v: { en: '830: 126 groups of 5 and 4 rails with 50', tr: '830: 126 adet 5’li grup ve 50 delikli 4 ray' } },
    { k: { en: 'Size', tr: 'Boyut' }, v: { en: 'about 165 × 55 millimetres (mm)', tr: 'yaklaşık 165 × 55 milimetre (mm)' } },
    { k: { en: 'Distance between holes', tr: 'Delikler arası uzaklık' }, v: { en: '2.54 mm', tr: '2,54 mm' } },
    { k: { en: 'Current per contact', tr: 'Kontak başına akım' }, v: { en: 'keep it below about 1 A (ampere)', tr: 'yaklaşık 1 A’in (amper) altında kal' } }
  ],
  connect: {
    en: 'Bring 5V and GND of the Uno to the rails of one side, then join the rails of both sides: + with + and − with −. Now 5 V and GND are close to every column. If you are not sure that a rail runs through, measure from its first to its last hole with the continuity test of a multimeter.',
    tr: 'Uno’nun 5V ve GND pinlerini bir kenardaki raylara bağla, sonra iki kenardaki rayları birleştir: + ile +, − ile −. Artık her sütunun yakınında 5 V ve GND vardır. Rayın kesintisiz olduğundan emin değilsen multimetrenin süreklilik ölçümüyle ilk delikten son deliğe bak.'
  },
  mistakes: [
    {
      en: 'Everything on the right half is dead, the left half works. The rails of this board are cut in the middle. Bridge both the + and the − rail there with a short wire.',
      tr: 'Sağ yarıdaki hiçbir şey çalışmıyor, sol yarı çalışıyor. Bu breadboard’un rayları ortada kesik. Orada hem + rayını hem − rayını birer kısa kabloyla birleştir.'
    },
    {
      en: 'A wire is one column off. With 63 columns that happens often, and the part stays without a signal. Count from the nearest printed number and compare both ends.',
      tr: 'Kablo bir sütun yana kaymış. 63 sütunda bu sık olur ve parçaya sinyal gitmez. Basılı en yakın sayıdan başlayarak say, kablonun iki ucunu da karşılaştır.'
    }
  ],
  demo: null
};
