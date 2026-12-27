// The parts catalogue: one entry per part type. Geometry, pins, defaults and the live controls of every part
// live here; the simulator (sim/), the 3D bench (bench3d/) and the guides (content/) all read this file.
//
// Units: 10 = one breadboard pitch (2.54 mm). x to the right, y towards the person at the bench.
//   pins      [name, x, y] relative to the part anchor. Pins of parts with seat:'bb' fall on breadboard holes.
//   box       [x0, y0, x1, y1] footprint seen from above (hit test, layout, camera framing)
//   seat      'bb'  stands in the breadboard by its pins (or in the air above the mat if it is not on one)
//             'mat' lies on the work mat; wires go to its pins
//   attrs     defaults of the user-editable properties
//   edit      which attrs the bench lets people change: {key:{kind:'choice'|'number', options|min,max,step, label}}
//   controls  what a person can do to the part while the sketch runs (Simulator.setInput(id,key,value))
//   links     pins that are always joined inside the part
//   group     board | base | passive | light | input | sensor | display | motion | sound | power | chip | wireless
//   state     what Simulator.state(id) returns for this part (documentation for the 3D models)
const T=(en,tr)=>({en,tr});
const row=(names,x=0,y=0,step=10)=>names.map((n,i)=>[n,x+i*step,y]);

// ---------- boards ----------
const UNO_PINS=[
 ...row(['SCL','SDA','AREF','GND.1','13','12','11','10','9','8'],74,10),...row(['7','6','5','4','3','2','1','0'],180,10),
 ...row(['IOREF','RESET','3V3','5V','GND.2','GND.3','VIN'],120,200),...row(['A0','A1','A2','A3','A4','A5'],200,200)];
const NANO_L=['1','0','RESET.1','GND.1','2','3','4','5','6','7','8','9','10','11','12'],NANO_R=['VIN','GND.2','RESET.2','5V','A7','A6','A5','A4','A3','A2','A1','A0','AREF','3V3','13'];
export const RESISTOR_SPAN=3;
const span=(a,b,def)=>({pins:[[a,0,0],[b,def*10,0]],pinsFor:at=>[[a,0,0],[b,Math.max(1,Math.min(12,Math.round(Number(at?.span)||def)))*10,0]]});
const spanEdit=(min,max)=>({kind:'number',min,max,step:1,label:T('Length (holes)','Uzunluk (delik)')});

export const CATALOG={
 uno:{label:T('Arduino Uno R3','Arduino Uno R3'),group:'board',seat:'mat',pins:UNO_PINS,box:[-26,-2,272,212],
  links:[['SDA','A4'],['SCL','A5'],['GND.1','GND.2'],['GND.2','GND.3'],['IOREF','5V']],
  state:'{power:bool, led13:0..1, tx:0..1, rx:0..1}'},
 nano:{label:T('Arduino Nano','Arduino Nano'),group:'board',seat:'bb',pins:[...NANO_L.map((n,i)=>[n,0,i*10]),...NANO_R.map((n,i)=>[n,60,i*10])],box:[-6,-20,66,152],
  links:[['GND.1','GND.2'],['RESET.1','RESET.2']],state:'{power, led13, tx, rx}'},
 'breadboard-full':{label:T('Breadboard, 830 holes','Breadboard, 830 delik'),group:'base',seat:'mat',cols:63,box:[-14,-12,634,182]},

 // ---------- passives and basic parts ----------
 photores:{label:T('Photoresistor (LDR)','Foto direnç (LDR)'),group:'sensor',seat:'bb',pins:[['1',0,0],['2',10,0]],box:[-5,-22,15,4],attrs:{light:0.5},
  controls:{light:{kind:'range',min:0,max:1,step:0.01,unit:'%',scale:100,label:T('Light','Işık')}},state:'{light}'},
 thermistor:{label:T('Thermistor (NTC 10k)','Termistör (NTC 10k)'),group:'sensor',seat:'bb',pins:[['1',0,0],['2',10,0]],box:[-5,-22,15,4],attrs:{temp:24},
  controls:{temp:{kind:'range',min:-10,max:80,step:0.5,unit:'°C',label:T('Temperature','Sıcaklık')}},state:'{temp}'},
 tmp36:{label:T('TMP36 temperature sensor','TMP36 sıcaklık sensörü'),group:'sensor',seat:'bb',pins:row(['VCC','OUT','GND']),box:[-5,-22,25,6],attrs:{temp:24},
  controls:{temp:{kind:'range',min:-10,max:80,step:0.5,unit:'°C',label:T('Temperature','Sıcaklık')}},state:'{temp}'},
 diode:{label:T('Diode 1N4007','Diyot 1N4007'),group:'passive',seat:'bb',...span('A','K',3),box:[-3,-6,33,6],attrs:{span:3},edit:{span:spanEdit(3,8)},state:'{on:bool}'},
 capacitor:{label:T('Electrolytic capacitor','Elektrolitik kondansatör'),group:'passive',seat:'bb',pins:[['+',0,0],['-',10,0]],box:[-6,-32,16,6],attrs:{uf:100},
  edit:{uf:{kind:'choice',options:[1,10,47,100,220,470],label:T('Capacitance (µF)','Sığa (µF)')}},state:'{}'},
 npn:{label:T('NPN transistor','NPN transistör'),group:'passive',seat:'bb',pins:row(['E','B','C']),box:[-5,-24,25,6],state:'{on:0..1}'},
 slideswitch:{label:T('Slide switch','Sürgülü anahtar'),group:'input',seat:'bb',pins:row(['1','C','2']),box:[-8,-12,28,10],attrs:{pos:0},
  controls:{pos:{kind:'toggle',label:T('Position','Konum')}},state:'{pos:0|1}  (0: C joined to 1, 1: C joined to 2)'},
 tilt:{label:T('Tilt switch','Eğim anahtarı'),group:'input',seat:'bb',pins:[['1',0,0],['2',10,0]],box:[-6,-38,16,4],attrs:{tilted:false},
  controls:{tilted:{kind:'toggle',label:T('Tilted','Eğik')}},state:'{tilted:bool}  (closed while upright)'},

 // ---------- displays and light ----------
 seg7:{label:T('7-segment digit','7 parçalı gösterge'),group:'display',seat:'bb',pins:[...row(['G','F','COM.1','A','B']),...row(['E','D','COM.2','C','DP'],0,60)],box:[-5,-8,45,68],
  links:[['COM.1','COM.2']],attrs:{common:'cathode',color:'red'},edit:{common:{kind:'choice',options:['cathode','anode'],label:T('Common pin','Ortak bacak')}},state:'{segs:{A,B,C,D,E,F,G,DP: 0..1}}'},
 tm1637:{label:T('4-digit display (TM1637)','4 haneli gösterge (TM1637)'),group:'display',seat:'mat',pins:row(['CLK','DIO','VCC','GND']),box:[-45,-96,75,6],state:'{digits:[4 bytes gfedcba, bit 7 = colon on digit 1], bright:0..7, on:bool}'},
 lcd1602:{label:T('LCD 16×2 (I²C)','LCD 16×2 (I²C)'),group:'display',seat:'mat',pins:row(['GND','VCC','SDA','SCL']),box:[-8,-16,308,126],attrs:{},
  state:'{on:bool, backlight:bool, cells:Uint8Array(32) character codes (row 0 then row 1), custom:[8 glyphs of 8 row bytes], cursor:{show,blink,col,row}}'},
 matrix8:{label:T('8×8 LED matrix (MAX7219)','8×8 LED matris (MAX7219)'),group:'display',seat:'mat',pins:row(['VCC','GND','DIN','CS','CLK']),box:[-45,-138,85,6],
  state:'{rows:[8 bytes, bit 7 = left column], bright:0..15, on:bool}'},
 neopixel:{label:T('Addressable LED strip (WS2812B)','Adreslenebilir LED şerit (WS2812B)'),group:'light',seat:'mat',pins:row(['GND','DIN','5V']),box:[-10,-46,340,6],attrs:{count:8,shape:'strip'},
  edit:{count:{kind:'choice',options:[8,12,16],label:T('LEDs','LED sayısı')},shape:{kind:'choice',options:['strip','ring'],label:T('Shape','Biçim')}},state:'{px:[[r,g,b] 0..255, ...]}'},

 // ---------- sensors and inputs ----------
 hcsr04:{label:T('Ultrasonic sensor HC-SR04','Ultrasonik sensör HC-SR04'),group:'sensor',seat:'bb',pins:row(['VCC','TRIG','ECHO','GND']),box:[-75,-14,105,12],attrs:{cm:60},
  controls:{cm:{kind:'range',min:2,max:300,step:1,unit:'cm',label:T('Distance','Mesafe')}},state:'{cm, pings:number of measurements so far}'},
 joystick:{label:T('Joystick module','Joystick modülü'),group:'input',seat:'mat',pins:row(['GND','5V','VRX','VRY','SW']),box:[-30,-138,70,6],attrs:{x:0.5,y:0.5,down:false},
  controls:{x:{kind:'range',min:0,max:1,step:0.01,label:T('Left / right','Sol / sağ'),center:true},y:{kind:'range',min:0,max:1,step:0.01,label:T('Up / down','Yukarı / aşağı'),center:true},down:{kind:'press',label:T('Press the stick','Kola bas')}},state:'{x:0..1, y:0..1, down}'},
 keypad:{label:T('4×4 keypad','4×4 tuş takımı'),group:'input',seat:'mat',pins:row(['R1','R2','R3','R4','C1','C2','C3','C4']),box:[-100,-350,170,6],
  controls:{key:{kind:'keys',keys:['1','2','3','A','4','5','6','B','7','8','9','C','*','0','#','D'],label:T('Keys','Tuşlar')}},state:'{key: pressed key or null}'},
 encoder:{label:T('Rotary encoder','Döner enkoder'),group:'input',seat:'mat',pins:row(['GND','+','SW','DT','CLK']),box:[-20,-106,60,6],attrs:{steps:0,down:false},
  controls:{steps:{kind:'turn',label:T('Turn','Çevir')},down:{kind:'press',label:T('Press','Bas')}},state:'{steps, down}'},
 touch:{label:T('Touch sensor (TTP223)','Dokunma sensörü (TTP223)'),group:'input',seat:'bb',pins:row(['SIG','VCC','GND']),box:[-20,-46,40,4],attrs:{down:false},
  controls:{down:{kind:'press',label:T('Touch','Dokun')}},state:'{down}'},
 irobst:{label:T('Infrared obstacle sensor','Kızılötesi engel sensörü'),group:'sensor',seat:'mat',pins:row(['VCC','GND','OUT']),box:[-20,-124,40,6],attrs:{near:false},
  controls:{near:{kind:'toggle',label:T('Something in front','Önünde bir şey var')}},state:'{near}  (OUT is LOW while near)'},
 sound:{label:T('Sound sensor','Ses sensörü'),group:'sensor',seat:'mat',pins:row(['AO','GND','VCC','DO']),box:[-14,-130,44,6],attrs:{level:0.1},
  controls:{level:{kind:'range',min:0,max:1,step:0.01,unit:'%',scale:100,label:T('Loudness','Ses şiddeti')},clap:{kind:'press',label:T('Clap','El çırp')}},state:'{level}'},
 water:{label:T('Water level sensor','Su seviye sensörü'),group:'sensor',seat:'mat',pins:row(['S','+','-']),box:[-30,-244,50,6],attrs:{level:0},
  controls:{level:{kind:'range',min:0,max:1,step:0.01,unit:'%',scale:100,label:T('Water level','Su seviyesi')}},state:'{level}'},
 soil:{label:T('Soil moisture sensor','Toprak nem sensörü'),group:'sensor',seat:'mat',pins:row(['AO','DO','GND','VCC']),box:[-20,-240,50,6],attrs:{moist:0.6},
  controls:{moist:{kind:'range',min:0,max:1,step:0.01,unit:'%',scale:100,label:T('Moisture','Nem')}},state:'{moist}  (AO is high when dry)'},
 flame:{label:T('Flame sensor','Alev sensörü'),group:'sensor',seat:'mat',pins:row(['AO','GND','VCC','DO']),box:[-14,-130,44,6],attrs:{flame:0},
  controls:{flame:{kind:'range',min:0,max:1,step:0.01,unit:'%',scale:100,label:T('Flame','Alev')}},state:'{flame}  (AO drops and DO goes LOW near a flame)'},
 gas:{label:T('Gas sensor MQ-2','Gaz sensörü MQ-2'),group:'sensor',seat:'mat',pins:row(['VCC','GND','DO','AO']),box:[-44,-124,74,6],attrs:{ppm:0.1},
  controls:{ppm:{kind:'range',min:0,max:1,step:0.01,unit:'%',scale:100,label:T('Gas','Gaz')}},state:'{ppm}'},
 mpu6050:{label:T('Motion sensor MPU-6050','Hareket sensörü MPU-6050'),group:'sensor',seat:'bb',pins:row(['VCC','GND','SCL','SDA','XDA','XCL','AD0','INT']),box:[-6,-60,76,6],attrs:{roll:0,pitch:0},
  controls:{roll:{kind:'range',min:-90,max:90,step:1,unit:'°',label:T('Tilt left / right','Sola / sağa eğim'),center:true},pitch:{kind:'range',min:-90,max:90,step:1,unit:'°',label:T('Tilt forward / back','Öne / arkaya eğim'),center:true}},state:'{roll, pitch}'},
 irrecv:{label:T('Infrared receiver','Kızılötesi alıcı'),group:'wireless',seat:'bb',pins:row(['OUT','GND','VCC']),box:[-6,-32,26,6],
  controls:{ir:{kind:'remote',label:T('Remote control','Uzaktan kumanda')}},state:'{last:{name,code}|null, blink:bool}'},
 rfid:{label:T('RFID reader RC522','RFID okuyucu RC522'),group:'wireless',seat:'mat',pins:row(['SDA','SCK','MOSI','MISO','IRQ','GND','RST','3V3']),box:[-45,-232,115,6],attrs:{},
  controls:{card:{kind:'cards',cards:[{id:'blue',uid:'DE AD BE EF',label:T('Blue tag','Mavi anahtarlık')},{id:'white',uid:'12 34 56 78',label:T('White card','Beyaz kart')}],label:T('Hold a card','Kart okut')}},state:'{card:id|null}'},
 rtc:{label:T('Clock module DS3231','Saat modülü DS3231'),group:'chip',seat:'mat',pins:row(['32K','SQW','SCL','SDA','VCC','GND']),box:[-25,-150,75,6],state:'{h,m,s}'},

 // ---------- motion, sound, power ----------
 servo:{label:T('Servo motor SG90','Servo motor SG90'),group:'motion',seat:'mat',pins:row(['GND','V+','SIG']),box:[-40,-140,60,6],attrs:{horn:'single'},state:'{angle:0..180 (the real, slowly moving angle)}'},
 motor:{label:T('DC motor with fan','Pervaneli DC motor'),group:'motion',seat:'mat',pins:[['-',0,0],['+',10,0]],box:[-57,-156,67,16],state:'{speed:-1..1}'},
 stepper:{label:T('Stepper motor + ULN2003','Step motor + ULN2003'),group:'motion',seat:'mat',pins:row(['IN1','IN2','IN3','IN4','GND','VCC']),box:[-58,-330,108,6],state:'{angle: degrees of the shaft, coils:[4 bool]}'},
 l293d:{label:T('Motor driver chip L293D','Motor sürücü çipi L293D'),group:'chip',seat:'bb',pins:[...row(['VCC1','4A','4Y','GND.3','GND.4','3Y','3A','EN34']),...row(['EN12','1A','1Y','GND.1','GND.2','2Y','2A','VCC2'],0,30)],box:[-6,-4,76,34],
  links:[['GND.1','GND.2'],['GND.2','GND.3'],['GND.3','GND.4']],state:'{}'},
 shift595:{label:T('Shift register 74HC595','Kaydırmalı yazmaç 74HC595'),group:'chip',seat:'bb',pins:[...row(['VCC','Q0','DS','OE','STCP','SHCP','MR','Q7S']),...row(['Q1','Q2','Q3','Q4','Q5','Q6','Q7','GND'],0,30)],box:[-6,-4,76,34],state:'{out: byte}'},
 battery9v:{label:T('9 V battery with clip','9 V pil ve başlığı'),group:'power',seat:'mat',pins:[['-',0,0],['+',10,0]],box:[-55,-210,65,6],state:'{}'}
};

// Extra data for the parts the first version of the lab already had (their pins live in sim/circuit.mjs).
export const CLASSIC={
 esp32:{label:T('ESP32 DevKit','ESP32 DevKit'),group:'board',seat:'mat',state:'{power, led2:0..1}'},
 // attrs.front:'a' = row a near the person, as on a real board. Without it the board has the mirrored order of v1.
 breadboard:{label:T('Breadboard, 400 holes','Breadboard, 400 delik'),group:'base',seat:'mat',cols:30},
 led:{label:T('LED','LED'),group:'light',seat:'bb',edit:{color:{kind:'choice',options:['red','green','yellow','blue','white','orange'],label:T('Colour','Renk')}},state:'{b:0..1}'},
 rgb:{label:T('RGB LED','RGB LED'),group:'light',seat:'bb',edit:{common:{kind:'choice',options:['cathode','anode'],label:T('Common pin','Ortak bacak')}},state:'{r:0..1,g,b}'},
 resistor:{label:T('Resistor','Direnç'),group:'passive',seat:'bb',edit:{ohms:{kind:'choice',options:[100,220,330,470,1000,2200,4700,10000,47000,100000],label:T('Resistance (Ω)','Direnç (Ω)')},span:spanEdit(3,10)},state:'{}'},
 button:{label:T('Push button','Buton'),group:'input',seat:'bb',controls:{down:{kind:'press',label:T('Press','Bas')}},state:'{down}'},
 pot:{label:T('Potentiometer','Potansiyometre'),group:'input',seat:'bb',controls:{pos:{kind:'range',min:0,max:1,step:0.01,unit:'%',scale:100,label:T('Turn','Çevir')}},state:'{pos:0..1}'},
 buzzer:{label:T('Buzzer','Buzzer'),group:'sound',seat:'bb',edit:{kind:{kind:'choice',options:['passive','active'],label:T('Kind','Tür')}},state:'{f: Hz, 0 = silent}'},
 ldr:{label:T('Light sensor module','Işık sensörü modülü'),group:'sensor',seat:'bb',controls:{light:{kind:'range',min:0,max:1,step:0.01,unit:'%',scale:100,label:T('Light','Işık')}},state:'{light}'},
 dht11:{label:T('Temperature and humidity sensor DHT11','Sıcaklık ve nem sensörü DHT11'),group:'sensor',seat:'bb',controls:{temp:{kind:'range',min:0,max:50,step:1,unit:'°C',label:T('Temperature','Sıcaklık')},hum:{kind:'range',min:20,max:90,step:1,unit:'%',label:T('Humidity','Nem')}},state:'{temp,hum}'},
 oled:{label:T('OLED display 128×64','OLED ekran 128×64'),group:'display',seat:'bb',state:'{on:bool, fb:Uint8Array(1024) page layout like SSD1306, invert:bool}'},
 pir:{label:T('Motion sensor PIR','Hareket sensörü PIR'),group:'sensor',seat:'bb',controls:{motion:{kind:'toggle',label:T('Movement','Hareket')}},state:'{motion}'},
 relay:{label:T('Relay module','Röle modülü'),group:'power',seat:'bb',state:'{on}'}
};
export const GROUPS={board:T('Boards','Kartlar'),base:T('Building base','Kurulum zemini'),passive:T('Basics','Temel parçalar'),light:T('Lights','Işıklar'),input:T('Buttons and knobs','Butonlar ve düğmeler'),sensor:T('Sensors','Sensörler'),display:T('Displays','Ekranlar'),motion:T('Motors','Motorlar'),sound:T('Sound','Ses'),chip:T('Chips','Çipler'),wireless:T('Wireless','Kablosuz'),power:T('Power','Güç')};
export const WIRE_COLORS={red:'#d8372f',black:'#22252b',yellow:'#f2c230',green:'#2f9e57',blue:'#2f6fd6',orange:'#ee7f2b',white:'#e9edf2',purple:'#8a55c9',brown:'#80502e',gray:'#8c96a3'};
