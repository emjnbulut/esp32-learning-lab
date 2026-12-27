// Boards and breadboards. Positions follow the real UNO R3 / DevKit V1 / 400 and 830 hole breadboards.
import {THREE,P,MM,BB_TOP,mat,box,cyl,mesh,group,at,slab,decal,ink,traces,socketHeader,pinHeader,smd,boardLed,glowSmd,canCap,tactSwitch,roundRect,texture,bake,tube} from '../kit.mjs';

const UL=68.58,UW=53.34;                      // UNO board, millimetres
const uz=y=>UW-y;                             // drawings count y from the lower edge, the bench from the upper one
const FEET=2.2,PCB=1.6;

// ---------- Arduino Uno R3 ----------
export function uno(){
 const g=new THREE.Group(),top=FEET+PCB,holeSpots=[[14,2.54],[15.24,50.8],[66.04,7.62],[66.04,35.56]];
 const outline=[[0,0],[UL-5,0],[UL-2.5,3.3],[UL-2.5,13.8],[UL,16.3],[UL,47.8],[UL-2.5,50.3],[UL-2.5,UW],[0,UW]];
 g.add(slab(outline,PCB,'pcbTeal',{y:FEET,holes:holeSpots.map(([x,y])=>[x,uz(y),1.6])}));
 for(const [x,y] of holeSpots){g.add(cyl(2.2,FEET,'black',{x,z:uz(y)}));const r=new THREE.RingGeometry(1.6,2.7,28);r.rotateX(-Math.PI/2);g.add(mesh(r,'gold',{x,y:top+0.02,z:uz(y),shadow:false}));}
 // silkscreen
 const X10=18.796,X8=45.72,XP=27.94,XA=50.8;
 const print=decal(UL,UW,x=>{
  const T=[];const legs=i=>48.5-16.51+i*P;
  for(let i=0;i<14;i++){const hx=i<6?X10+(i+4)*P:X8+(i-6)*P,lane=30.5+i*0.75,lx=legs(i);T.push([[hx,uz(49)],[hx,uz(lane+1)],[hx+(lx<hx?-1:1),uz(lane)],[lx,uz(lane)],[lx,uz(22.2)]]);}
  for(let i=0;i<6;i++)T.push([[XA+i*P,uz(4)],[XA+i*P,uz(9+i*0.6)],[legs(8+i),uz(9+i*0.6)],[legs(8+i),uz(11.8)]]);
  traces(x,T,'rgba(190,235,240,.16)',0.3);
  traces(x,[[[XP+4*P,uz(4)],[XP+4*P,uz(6)],[13,uz(6)],[13,uz(12)]],[[XP+5*P,uz(4)],[XP+5*P,uz(4.6)],[30,uz(4.6)]],[[3,uz(36.9)],[17,uz(36.9)],[20,uz(36)]],[[25,uz(36)],[26.5,uz(34.5)],[26.5,uz(24)],[legs(0),uz(24)]]],'rgba(190,235,240,.16)',0.7);
  const S='#eaf6f7',lab=(s,px,py,sz=1.55,o={})=>ink(x,s,px,uz(py),sz,S,o);
  ['SCL','SDA','AREF','GND','13','12','~11','~10','~9','8'].forEach((s,i)=>lab(s,X10+i*P,48.6,1.65,{rot:-Math.PI/2,align:'right'}));
  ['7','~6','~5','4','~3','2','TX→1','RX←0'].forEach((s,i)=>lab(s,X8+i*P,48.6,1.65,{rot:-Math.PI/2,align:'right'}));
  ['IOREF','RESET','3.3V','5V','GND','GND','VIN'].forEach((s,i)=>lab(s,XP+(i+1)*P,4.8,1.65,{rot:-Math.PI/2,align:'left'}));
  ['A0','A1','A2','A3','A4','A5'].forEach((s,i)=>lab(s,XA+i*P,4.8,1.65,{rot:-Math.PI/2,align:'left'}));
  lab('DIGITAL (PWM ~)',49.5,41.2,1.9);lab('POWER',37.6,10.6,1.7);lab('ANALOG IN',57.2,10.6,1.7);
  lab('UNO',47,34.6,5.2,{weight:700});lab('R3',55.6,33.9,2.6,{weight:700});lab('RESET',6.5,43.2,1.3);lab('ICSP',64.8,22,1.3);
  for(const [s,px,py] of [['ON',63,31],['L',29.6,41.5],['TX',29.6,39.2],['RX',29.6,37]])lab(s,px,py,1.45,{align:'left'});
  x.strokeStyle='rgba(234,246,247,.75)';x.lineWidth=0.22;x.strokeRect(X10-1.6,uz(52.5),10*P+0.6,3.4);x.strokeRect(X8-1.6,uz(52.5),8*P+0.6,3.4);x.strokeRect(XP-1.6,uz(4.2),8*P+0.6,3.4);x.strokeRect(XA-1.6,uz(4.2),6*P+0.6,3.4);
 },{ppm:28,once:'uno'});
 print.position.set(UL/2,top+0.03,UW/2);g.add(print);
 // headers
 g.add(at(socketHeader(10),X10,top,uz(50.8)),at(socketHeader(8),X8,top,uz(50.8)),at(socketHeader(8),XP,top,uz(2.54)),at(socketHeader(6),XA,top,uz(2.54)));
 const icsp=(cx,cy,ry)=>{const h=group(pinHeader(3,{dir:'up',len:5}),at(pinHeader(3,{dir:'up',len:5}),0,0,P));return at(h,cx,top,uz(cy),ry);};
 g.add(icsp(64.8-P/2,27.94-P,Math.PI/2),icsp(17.9-P,44.6+P/2,0));
 // USB-B socket, power jack
 g.add(box(16,10.9,12,'steel',{x:1.65,y:top,z:uz(37.7),r:0.5}),box(0.5,7.6,8.4,'hole',{x:-6.3,y:top+1.7,z:uz(37.7),r:0.1}),box(0.7,3.2,5.4,'white',{x:-6.35,y:top+3.8,z:uz(37.7),r:0.2}));
 g.add(box(14,11,9,'black',{x:5.1,y:top,z:uz(7.6),r:0.7}));
 g.add(mesh(new THREE.CylinderGeometry(3.1,3.1,0.6,32),'hole',{x:-1.75,y:top+6.2,z:uz(7.6),rz:Math.PI/2}),mesh(new THREE.CylinderGeometry(1,1,2,16),'steel',{x:-1.4,y:top+6.2,z:uz(7.6),rz:Math.PI/2}));
 // ATmega328P in its socket
 const cx=48.5,cz=uz(17);
 g.add(box(36.4,3.2,10.2,'blackMatte',{x:cx,y:top,z:cz,r:0.3}),box(35,3.4,7.2,'smd',{x:cx,y:top+3.2,z:cz,r:0.4}));
 const mark=decal(35,7.2,x=>{ink(x,'ATMEGA328P-PU',18.4,2.8,2.4,'#aeb6c0');ink(x,'AU 2547',18.4,5.2,1.6,'#7d858f');x.fillStyle='#0b0c0f';x.beginPath();x.arc(0,3.6,1.3,-Math.PI/2,Math.PI/2);x.fill();},{ppm:26,once:'atmega'});mark.position.set(cx,top+6.63,cz);g.add(mark);
 for(let i=0;i<14;i++)for(const s of [-1,1])g.add(box(0.6,1.5,1.3,'tin',{x:cx-16.51+i*P,y:top+2.6,z:cz+s*4.05,r:0.05}));
 // 16U2, crystal, resonator, regulator, capacitors, small parts
 g.add(box(5,0.9,5,'smd',{x:22.5,y:top,z:uz(36)}),box(11,3.6,4.6,'steel',{x:12,y:top,z:uz(29),r:1.5}),box(7,3,2.2,{c:'#c98a3a',r:0.45},{x:40,y:top,z:uz(27),r:0.6}),box(6.5,1.6,3.5,'smd',{x:15,y:top,z:uz(14.6)}),box(3,0.3,1.4,'tin',{x:15,y:top,z:uz(17)}));
 g.add(canCap(3.15,5.6,{body:'#c7ccd3',band:'#22262c',x:16.2,y:top,z:uz(7.2)}),canCap(3.15,5.6,{body:'#c7ccd3',band:'#22262c',x:22.8,y:top,z:uz(7.2)}));
 for(const [x,y,r] of [[30,30,0],[32,33,1],[34,30,0],[29,22,1],[55,30,0],[58,33,1],[52,34,0],[20,20,1],[24,24,0],[10,22,0],[8,25,1],[36,38,0],[40,40,1],[44,36,0],[60,40,0],[58,26,1],[25,31.5,0],[31,44,1],[12,41,0]]){
  g.add(box(r?0.8:1.1,0.5,r?1.1:0.8,{c:'#2a2620',r:0.5},{x,y:top,z:uz(y),r:0.05}),box(r?0.82:1.7,0.46,r?1.7:0.82,'tin',{x,y:top,z:uz(y),r:0.03}));}
 const rst=tactSwitch({x:6.5,y:top,z:uz(48),cap:{c:'#c43a30',r:0.4}});g.add(rst);
 const led={on:boardLed('#4dff86',{x:61,y:top,z:uz(31)}),l:boardLed('#ffb02e',{x:27.5,y:top,z:uz(41.5)}),tx:boardLed('#ffb02e',{x:27.5,y:top,z:uz(39.2)}),rx:boardLed('#ffb02e',{x:27.5,y:top,z:uz(37)})};
 for(const l of Object.values(led)){l.rotation.y=Math.PI/2;l.userData.live=true;g.add(l);}
 bake(g);
 const pins={},yTop=top+8.5;const add=(names,x0,y)=>names.forEach((n,i)=>{if(n)pins[n]={x:x0+i*P,y:yTop,z:uz(y),kind:'socket',dir:[0,1,0]};});
 add(['SCL','SDA','AREF','GND.1','13','12','11','10','9','8'],X10,50.8);add(['7','6','5','4','3','2','1','0'],X8,50.8);add([null,'IOREF','RESET','3V3','5V','GND.2','GND.3','VIN'],XP,2.54);add(['A0','A1','A2','A3','A4','A5'],XA,2.54);
 return {object:g,pins,height:13,usb:{x:-6.4,y:top+5.4,z:uz(37.7),dir:[-1,0,0],kind:'B'},
  update(s){glowSmd(led.on,s.power?0.8:0);glowSmd(led.l,s.led13||0);glowSmd(led.tx,s.tx||0);glowSmd(led.rx,s.rx||0);}};
}

// ---------- Arduino Nano (stands in the breadboard, rows 15.24 mm apart) ----------
export function nano(){
 const g=new THREE.Group(),w=6*P,L=43.2,y=2.5,top=y+1.6,z0=-(L-14*P)/2;
 g.add(at(slab(roundRect(-1.3,z0,w+1.3,z0+L,0.6),1.6,{c:'#14539a',r:0.5}),0,y,0));
 const names=[['1','TX1'],['0','RX0'],['','RST'],['','GND'],['','D2'],['','D3'],['','D4'],['','D5'],['','D6'],['','D7'],['','D8'],['','D9'],['','D10'],['','D11'],['','D12']],right=['VIN','GND','RST','5V','A7','A6','A5','A4','A3','A2','A1','A0','REF','3V3','D13'];
 const d=decal(w+2.6,L,x=>{names.forEach(([,n],i)=>ink(x,n,3,-z0+i*P,1.25,'#eaf2fa',{align:'left'}));right.forEach((n,i)=>ink(x,n,w-0.4,-z0+i*P,1.25,'#eaf2fa',{align:'right'}));ink(x,'NANO',w/2+1.3,L-6.4,2,'#eaf2fa',{weight:700});},{ppm:34,once:'nano'});
 d.position.set(w/2,top+0.03,z0+L/2);g.add(d);
 for(const x of [0,w]){const h=at(pinHeader(15,{dir:'down'}),x,0,0,-Math.PI/2);g.add(h);for(let i=0;i<15;i++)g.add(cyl(0.85,0.12,'gold',{x,y:top,z:i*P,seg:14}));}
 g.add(at(box(7,1,7,'smd',{}),w/2,top,z0+20,Math.PI/4),box(7.6,2.7,9,'steel',{x:w/2,y:top,z:z0+3.4,r:0.6}),box(5,1.4,0.4,'hole',{x:w/2,y:top+0.7,z:z0-1.05,r:0.1}));
 g.add(at(tactSwitch({}),w/2,top-1.2,z0+31.5));
 const led={on:boardLed('#4dff86',{x:w/2-3,y:top,z:z0+27}),l:boardLed('#ffb02e',{x:w/2-1,y:top,z:z0+27}),tx:boardLed('#ffb02e',{x:w/2+1,y:top,z:z0+27}),rx:boardLed('#ffb02e',{x:w/2+3,y:top,z:z0+27})};
 for(const l of Object.values(led)){l.userData.live=true;g.add(l);}
 bake(g);
 return {object:g,pins:{},height:6,usb:{x:w/2,y:top+1.4,z:z0-1.2,dir:[0,0,-1],kind:'mini'},update(s){glowSmd(led.on,s.power?0.8:0);glowSmd(led.l,s.led13||0);glowSmd(led.tx,s.tx||0);glowSmd(led.rx,s.rx||0);}};
}

// ---------- ESP32 DevKit on a small socket base (its pins point down, the sockets beside it take the jumper wires) ----------
export function esp32(){
 const g=new THREE.Group(),w=9*P,base=2.4,sy=base+1.6,h=8.5,y=sy+h+0.3,top=y+1.6;
 const L=['EN','VP','VN','D34','D35','D32','D33','D25','D26','D27','D14','D12','D13','GND.L','VIN'],R=['D23','D22','TX0','RX0','D21','D19','D18','D5','TX2','RX2','D4','D2','D15','GND.R','3V3'];
 const x0=-13.6,x1=w+13.6,z0=-15.5,z1=14*P+9.5;
 g.add(at(slab(roundRect(x0,z0,x1,z1,2),1.6,'pcbBlack',{holes:[[x0+3,z0+3,1.5],[x1-3,z0+3,1.5],[x0+3,z1-3,1.5],[x1-3,z1-3,1.5]]}),0,base,0));
 for(const [x,z] of [[x0+3,z0+3],[x1-3,z0+3],[x0+3,z1-3],[x1-3,z1-3]])g.add(cyl(2,base,'black',{x,z}));
 const lbl=n=>n.replace(/\..$/,'');
 const bd=decal(x1-x0,z1-z0,x=>{L.forEach((n,i)=>ink(x,lbl(n),-x0-9.9,-z0+i*P,1.9,'#f2f6fa',{align:'right'}));R.forEach((n,i)=>ink(x,lbl(n),-x0+w+9.9,-z0+i*P,1.9,'#f2f6fa',{align:'left'}));},{ppm:26,once:'esp-base'+L.join()});bd.position.set((x0+x1)/2,sy+0.03,(z0+z1)/2);g.add(bd);
 for(const x of [0,w])g.add(at(socketHeader(15,{h}),x,sy,0,-Math.PI/2));
 for(const x of [-6.6,w+6.6])g.add(at(socketHeader(15,{h:6}),x,sy,0,-Math.PI/2));
 // the DevKit itself
 const bz0=-9.5,bz1=14*P+4.6;
 g.add(at(slab(roundRect(-2.4,bz0,w+2.4,bz1,1.2),1.6,'pcbBlack'),0,y,0));
 const dd=decal(w+4.8,bz1-bz0,x=>{L.forEach((n,i)=>ink(x,lbl(n),4.1,-bz0+i*P,1.35,'#dfe6ee',{align:'left'}));R.forEach((n,i)=>ink(x,lbl(n),w+0.7,-bz0+i*P,1.35,'#dfe6ee',{align:'right'}));ink(x,'EN',5,bz1-bz0-6.8,1.2,'#dfe6ee');ink(x,'BOOT',w-0.4,bz1-bz0-6.8,1.2,'#dfe6ee');},{ppm:32,once:'esp'+L.join()});dd.position.set(w/2,top+0.03,(bz0+bz1)/2);g.add(dd);
 for(const x of [0,w])for(let i=0;i<15;i++)g.add(cyl(0.9,0.14,'gold',{x,y:top,z:i*P,seg:14}),box(0.64,1.1,0.64,'gold',{x,y:top,z:i*P,r:0}));
 g.add(box(18,0.8,25.5,{c:'#20262e',r:0.45},{x:w/2,y:top,z:bz0+11.6,r:0.1}),box(15.8,2.4,17.4,'steel',{x:w/2,y:top+0.8,z:bz0+15.4,r:0.5}));
 const sh=decal(15.8,17.4,x=>{ink(x,'ESP32-WROOM-32',7.9,6,1.7,'#5b636d',{weight:700});ink(x,'WiFi + Bluetooth',7.9,9,1.25,'#6b737d');x.strokeStyle='#7d858f';x.lineWidth=0.2;x.strokeRect(1,1,13.8,15.4);},{ppm:26,once:'wroom'});sh.position.set(w/2,top+3.23,bz0+15.4);g.add(sh);
 const ant=decal(16,5.6,x=>{x.strokeStyle='#c9a24e';x.lineWidth=0.5;x.beginPath();x.moveTo(1,5.2);for(let i=0;i<6;i++){const a=1+i*2.4;x.lineTo(a,0.8);x.lineTo(a+1.2,0.8);x.lineTo(a+1.2,4.2);x.lineTo(a+2.4,4.2);}x.stroke();},{ppm:26,once:'antenna'});ant.position.set(w/2,top+0.84,bz0+3.1);g.add(ant);
 g.add(box(7.6,2.7,5.6,'steel',{x:w/2,y:top,z:bz1-2,r:0.5}),box(5.6,1.4,0.4,'hole',{x:w/2,y:top+0.7,z:bz1+0.65,r:0.1}),box(5,1,5,'smd',{x:w/2-3,y:top,z:bz1-12}),box(3.6,1.7,6.5,'smd',{x:w/2+5,y:top,z:bz1-12.5}));
 g.add(at(tactSwitch({}),2.8,top-1.6,bz1-3.6),at(tactSwitch({}),w-2.8,top-1.6,bz1-3.6));
 const pwr=boardLed('#ff3b30',{x:w/2-5.4,y:top,z:bz1-8}),io2=boardLed('#3aa0ff',{x:w/2+1.6,y:top,z:bz1-8});for(const l of [pwr,io2]){l.userData.live=true;g.add(l);}
 bake(g);
 const pins={};L.forEach((n,i)=>pins[n]={x:-6.6,y:sy+6,z:i*P,kind:'socket',dir:[0,1,0]});R.forEach((n,i)=>pins[n]={x:w+6.6,y:sy+6,z:i*P,kind:'socket',dir:[0,1,0]});
 return {object:g,pins,height:19,usb:{x:w/2,y:top+1.4,z:bz1+0.9,dir:[0,0,1],kind:'micro'},update(s){glowSmd(pwr,s.power?0.8:0);glowSmd(io2,s.led2||0);}};
}

// ---------- breadboards ----------
const ROWS={tp:0,tn:10,a:30,b:40,c:50,d:60,e:70,f:100,g:110,h:120,i:130,j:140,bp:160,bn:170};
export function breadboard(part,cols=30,holes=null){
 const W=(cols-1)*P+28*MM*1.02,D=194*MM,x0=-14*MM,z0=-12*MM,h=BB_TOP,g=new THREE.Group();
 const gap=1.5,mid=(87+12)*MM-0; // groove centre from the back edge
 // body: two halves with the long groove between them, on one base plate
 g.add(at(box(W,h-3.4,D,'ivory',{r:0.8}),x0+W/2,0,z0+D/2));
 g.add(at(box(W,4.2,mid-gap,'ivory',{r:0.7}),x0+W/2,h-4.2,z0+(mid-gap)/2),at(box(W,4.2,D-mid-gap,'ivory',{r:0.7}),x0+W/2,h-4.2,z0+mid+gap+(D-mid-gap)/2));
 const all=holes||[];
 // where each row is printed follows the holes, so both row orders are labelled correctly
 const rowY=r=>all.find(q=>q.name.startsWith(r)&&/^\d+$/.test(q.name.slice(r.length)))?.y??ROWS[r];
 const top=decal(W-0.6,D-0.6,(x,w,d)=>{const ox=-x0-0.3,oz=-z0-0.3;const X=v=>ox+v*MM,Z=v=>oz+v*MM;
  const line=(v,c)=>{x.strokeStyle=c;x.lineWidth=0.42;x.beginPath();x.moveTo(X(-3),Z(v));x.lineTo(X((cols-1)*10+3),Z(v));x.stroke();};
  line(-5.6,'#d8372f');line(15.8,'#2f6fd6');line(154.4,'#d8372f');line(175.6,'#2f6fd6');
  for(const [r,s,c] of [['tp','+','#d8372f'],['tn','−','#2f6fd6'],['bp','+','#d8372f'],['bn','−','#2f6fd6']])for(const px of [-9,(cols-1)*10+9])ink(x,s,X(px),Z(rowY(r)),2.6,c,{weight:700,font:'Arial,sans-serif'});
  for(const {x:hx,y:hy} of all){const a=X(hx),b=Z(hy);x.fillStyle='#d4d2c6';x.fillRect(a-0.82,b-0.82,1.64,1.64);x.fillStyle='#fbfaf4';x.fillRect(a-0.62,b-0.62,1.44,1.44);x.fillStyle='#34332f';x.fillRect(a-0.56,b-0.56,1.12,1.12);x.fillStyle='#6d6b63';x.fillRect(a-0.56,b+0.12,1.12,0.2);}
  for(const r of 'abcdefghij')for(const px of [-8,(cols-1)*10+8])ink(x,r,X(px),Z(rowY(r)),1.75,'#8a8779',{font:'"JetBrains Mono",monospace',weight:500});
  for(let c=1;c<=cols;c++)if(c===1||c%5===0)for(const v of [22.4,147.6])ink(x,String(c),X((c-1)*10),Z(v),1.7,'#8a8779',{font:'"JetBrains Mono",monospace',weight:500});
 },{ppm:cols>40?24:26,rough:0.7,once:'breadboard'+cols});
 top.position.set(x0+W/2,h+0.02,z0+D/2);g.add(top);
 bake(g);
 return {object:g,pins:{},height:h,surface:h,update(){}};
}
