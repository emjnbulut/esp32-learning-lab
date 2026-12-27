// Display modules. Coordinates on a face run left to right, then back to front.
import {THREE,P,at,group,mesh,box,cyl,slab,roundRect,pcb,decal,ink,traces,tube,pinHeader,bake,clamp,ledColors} from '../kit.mjs';
import {CATALOG} from '../../sim/catalog.mjs';

// Bent 0.64 mm square posts. Put the legends on the insulator so they remain
// readable even on the narrow strips and when a jumper covers the end.
function posts(g,type,y,z=-2.6){
 const pins={},row=CATALOG[type].pins,n=row.length;
 g.add(at(pinHeader(n,{dir:'front',len:5.5}),0,y,z));
 row.forEach(([name],i)=>{
  const x=i*P;
  g.add(box(.64,1.55,.64,'gold',{x,y,z:z-2.1,r:0}),
   box(.64,.64,1.6,'gold',{x,y:y+.9,z:z-1.4,r:0}),
   cyl(.86,.15,'tin',{x,y,z:z-2.1}));
  pins[name]={x,y:y+1.22,z:z+2.9,kind:'post',dir:[0,0,1]};
 });
 g.add(decal(n*P,2.2,c=>row.forEach(([name],i)=>ink(c,name,(i+.5)*P,1.1,1.2)),
  {x:(n-1)*P/2,y:y+2.43,z,ppm:48}));
 return pins;
}
function passive(g,x,y,z,body='ceramic',ry=0){
 g.add(box(1.9,.52,.95,'tin',{x,y,z,ry,r:.05,seg:1}),box(1.18,.59,.99,body,{x,y,z,ry,r:.06,seg:1}));
}
function chip(g,label,n,w,d){
 const o=group(box(w,1.7,d,'smd',{y:.22,r:.27}));
 for(let i=0;i<n/2;i++)for(const side of [-1,1]){
  const x=(i-(n/2-1)/2)*1.27;
  o.add(box(.43,.94,.34,'tin',{x,z:side*(d/2+.39),r:0}),
   box(.43,.2,1,'tin',{x,y:.84,z:side*d/2,r:0}),
   box(.43,.18,.92,'tin',{x,z:side*(d/2+.72),r:0}));
 }
 o.add(decal(w,d,c=>{ink(c,label,w/2,d*.45,1.6,'#c1c3c7');c.fillStyle='#08090c';c.beginPath();c.arc(1,d-1,.42,0,7);c.fill();},{y:1.94,ppm:32}));
 g.add(o);return o;
}

// One live draw per bank, including independently dimmable segments. Save
// vertex ranges at assembly time, so an unchanged frame needs no GPU upload.
function bank(g,parts,off){
 const offsets=[0],geos=parts.map(p=>{
  p.updateMatrix();
  const geo=p.geometry.index?p.geometry.toNonIndexed():p.geometry.clone();
  offsets.push(offsets[offsets.length-1]+geo.attributes.position.count);
  return geo.applyMatrix4(p.matrix);
 });
 const geo=THREE.mergeGeometries(geos),attr=new THREE.BufferAttribute(new Float32Array(offsets.at(-1)*3),3);
 // Cylinder caps have a fan of triangles. Grade from the brighter die at
 // the centre to the shaded rim without adding separate lights or textures.
 const shade=new Float32Array(attr.count).fill(1),uv=geo.attributes.uv;
 for(let i=0;i<parts.length;i++)if(parts[i].geometry.type==='CylinderGeometry'){
  for(let j=offsets[i];j<offsets[i+1];j++)shade[j]=uv.getX(j)===.5&&uv.getY(j)===.5?1.26:.67;
 }
 geo.setAttribute('color',attr);
 g.add(mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true}),{live:true,shadow:false,receive:false}));
 const base=new THREE.Color(off);
 function set(i,r,g,b){
  for(let j=offsets[i];j<offsets[i+1];j++){
   const f=shade[j];attr.setXYZ(j,r*f,g*f,b*f);
  }
 }
 for(let i=0;i<parts.length;i++)set(i,base.r,base.g,base.b);
 return {set,attr,base};
}
function mono(g,parts,color,off){
 const {set,attr,base}=bank(g,parts,off),lit=new THREE.Color(color),last=new Float64Array(parts.length);
 let dirty=false;
 return {set(i,v){
  if(last[i]===v)return;
  last[i]=v;dirty=true;
  const f=Math.sqrt(v);
  set(i,base.r+(lit.r-base.r)*f,base.g+(lit.g-base.g)*f,base.b+(lit.b-base.b)*f);
 },flush(){if(dirty){attr.needsUpdate=true;dirty=false;}}};
}

// Sloping, mitred light pipes, in the standard ABCDEFG bit order.
function digit(parts,x,y,z,k){
 for(const [dx,dz,vertical] of [[0,-1,0],[.5,-.5,1],[.5,.5,1],[0,1,0],[-.5,.5,1],[-.5,-.5,1],[0,0,0]]){
  const shape=[[-.476,0],[-.37,-.106],[.37,-.106],[.476,0],[.37,.106],[-.37,.106]];
  const pts=shape.map(([a,b])=>{
   const u=dx+(vertical?-b:a),v=dz+(vertical?a:b);
   return [x+(u-v*.095)*k,z+v*k];
  });
  parts.push(slab(pts,.045,'white',{y}));
 }
}
function digitCase(g,x,y,z,w,h,d){
 g.add(box(w,h-.35,d,'ivory',{x,y,z,r:.32}),box(w-.08,.42,d-.08,{c:'#201f23',r:.74},{x,y:y+h-.42,z,r:.17}));
}
function seg7(part){
 const g=group(),x=2*P,z=3*P,parts=[],names=['A','B','C','D','E','F','G','DP'];
 for(let i=0;i<5;i++)for(const a of [0,6*P])g.add(box(.5,7.7,.28,'tin',{x:i*P,y:-6,z:a,r:0}));
 digitCase(g,x,1.4,z,12.6,8,19);
 const code=part.attrs?.common==='anode'?'5161BS':'5161AS';
 g.add(decal(12,5,c=>ink(c,code,6,2.5,2.15,'#55555b'),{x,y:5.2,z:z+9.53,upright:true,ppm:32}));
 digit(parts,x-.2,9.41,z,5.8);
 parts.push(cyl(.79,.045,'white',{x:x+4.36,y:9.41,z:z+5.8,seg:24}));
 const leds=mono(g,parts,ledColors[part.attrs?.color]||ledColors.red,'#564648');
 return {object:bake(g),pins:{},height:9.46,update(s){
  for(let i=0;i<8;i++)leds.set(i,clamp(s.segs?.[names[i]]||0,0,1));
  leds.flush();
 }};
}

function tm1637(){
 const g=group(),x=P*1.5,z=-13.3,parts=[],top=3.8;
 const b=pcb(30.5,21.5,'pcbBlue',c=>{
  ink(c,'TM1637',15.25,1.3,1.65);
  traces(c,[[[5,1.5],[9,1.5],[11,3.5]],[[25,1.5],[21.5,1.5],[19.5,3.5]]]);
  ink(c,'C1',4.6,17.9,1.2);ink(c,'R1',25.8,17.9,1.2);
 },{holes:[[2.3,2.2,1.25],[28.2,2.2,1.25],[2.3,19.3,1.25],[28.2,19.3,1.25]]});
 g.add(at(b,x-15.25,2.2,-24.3));
 const ic=chip(g,'TM1637',20,13,7.5);ic.rotation.x=Math.PI;ic.position.set(x,2.2,z);
 for(const u of [x-11.5,x+11.5])g.add(cyl(1,2.2,'black',{x:u,z}));
 passive(g,x-9.45,top,-5.13);passive(g,x+9.45,top,-5.13,'smd');
 digitCase(g,x,top,z,28.2,7,11.8);
 g.add(decal(23,4,c=>ink(c,'TM1637',11.5,2,2,'#595959'),{x,y:top+3.3,z:z+5.94,upright:true,ppm:30}));
 for(let i=0;i<4;i++)digit(parts,x+(i-1.5)*6.35+(i<2?-.62:.62),top+7.01,z,3.38);
 for(const dz of [-1.62,1.62])parts.push(cyl(.55,.045,'white',{x,y:top+7.01,z:z+dz,seg:20}));
 const leds=mono(g,parts,'#ff3423','#493b3e'),pins=posts(g,'tm1637',top);
 return {object:bake(g),pins,height:10.86,update(s){
  const v=s.on?(.08+.92*clamp(s.bright??7,0,7)/7):0;
  for(let i=0;i<4;i++){
   const bits=s.digits?.[i]||0;
   for(let j=0;j<7;j++)leds.set(i*7+j,(bits>>j)&1?v:0);
  }
  const colon=s.digits?.[1]&128?v:0;
  leds.set(28,colon);leds.set(29,colon);leds.flush();
 }};
}

// Top row is row zero in both display controllers. DataTexture starts at
// the lower left in UV space, so flip the image once on upload.
function screen(g,x,y,z,w,d,nx,ny){
 const bytes=new Uint8Array(nx*ny*4),map=new THREE.DataTexture(bytes,nx,ny);
 map.flipY=true;map.colorSpace=THREE.SRGBColorSpace;
 map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;
 for(let i=3;i<bytes.length;i+=4)bytes[i]=255;
 const m=new THREE.MeshBasicMaterial({map});
 g.add(mesh(new THREE.PlaneGeometry(w,d),m,{x,y,z,rx:-Math.PI/2,shadow:false,receive:false,live:true}));
 return {map,pixel(x,y,c){
  const i=(y*nx+x)*4;
  bytes[i]=c>>16;bytes[i+1]=c>>8;bytes[i+2]=c;
 }};
}

function oled(){
 // Right-angle header on the lower edge, with the glass facing +z.
 const g=group(),x=P*1.5,face=group(),top=1.2;
 const board=pcb(27,27.5,'pcbBlue',c=>{
  ['GND','VCC','SCL','SDA'].forEach((n,i)=>ink(c,n,13.5+(i-1.5)*3.48,23.8,1.45));
  ink(c,'0.96" OLED',13.5,1.22,1.55);
  for(let i=0;i<4;i++)traces(c,[[[13.5+(i-1.5)*P,26],[13.5+(i-1.5)*3.48,25]]]);
 },{t:top,r:1.2,holes:[[2,2,1.04],[25,2,1.04],[2,25.5,1.04],[25,25.5,1.04]]});
 face.add(at(board,-13.5,0,-27.5));
 face.add(box(25.8,1.18,17.4,'black',{y:top,z:-14.25,r:.34}),
  box(25.5,.52,16.8,{c:'#172137',r:.29},{y:top+1.16,z:-14.25,r:.21}),
  box(22.9,.23,12.1,'hole',{y:top+1.65,z:-14.4,r:.1}));
 // The orange flex tail and its fine copper fingers disappear behind the glass.
 face.add(box(12.6,.27,2.5,'copper',{y:top+.6,z:-23.9,r:.09}),
  box(12.6,.94,.32,'brown',{y:top,z:-25,r:.08}));
 for(let i=0;i<30;i++)face.add(box(.15,.04,1.86,'gold',{x:(i-14.5)*.39,y:top+.87,z:-23.95,r:0}));
 g.add(pinHeader(4));
 for(let i=0;i<4;i++){
  const u=i*P;
  g.add(box(.64,.64,3.1,'gold',{x:u,y:3.48,z:1.3,r:0}),cyl(.86,.39,'tin',{x:u,y:3.8,z:2.5,rx:Math.PI/2,r2:.52}));
 }
 const {pixel,map}=screen(face,0,top+1.9,-14.4,21.74,10.87,128,64);
 at(face,x,2.4,1.3);face.rotation.x=Math.PI/2;g.add(face);
 const last=new Int16Array(1024).fill(-1);
 let contrast=-1,lit;
 function update(s){
  let dirty=false;
  const level=clamp(s.contrast??127,0,255);
  if(contrast!==level){
   contrast=level;
   const f=.28+.72*Math.sqrt(level/255);
   lit=(172*f<<16)|(Math.min(255,296*f)<<8)|Math.min(255,324*f);
   // Redraw only bytes containing lit pixels on a contrast change.
   for(let i=0;i<1024;i++)if(last[i]>0)last[i]=-1;
  }
  for(let i=0;i<1024;i++){
   const bits=s.on?((s.fb?.[i]||0)^(s.invert?255:0)):0;
   if(last[i]===bits)continue;
   dirty=true;last[i]=bits;
   for(let j=0;j<8;j++)pixel(i%128,(i>>7)*8+j,(bits>>j)&1?lit:0x0b1321);
  }
  if(dirty)map.needsUpdate=true;
 }
 update({});
 return {object:bake(g),pins:{},height:29.9,update};
}

// 5x7 character ROM. Five columns per character, bit zero at the top.
// CGRAM is addressed as eight horizontal rows instead, MSB (bit 4) left.
const rom=[
 '0000000000','00005f0000','0007000700','147f147f14','242a7f2a12','2313086462','3649552250','0005030000',
 '001c224100','0041221c00','14083e0814','08083e0808','0050300000','0808080808','0060600000','2010080402',
 '3e5149453e','00427f4000','4261514946','2141454b31','1814127f10','2745454539','3c4a494930','0171090503',
 '3649494936','064949291e','0036360000','0056360000','0814224100','1414141414','0041221408','0201510906',
 '324979413e','7e1111117e','7f49494936','3e41414122','7f4141221c','7f49494941','7f09090901','3e4149497a',
 '7f0808087f','00417f4100','2040413f01','7f08142241','7f40404040','7f020c027f','7f0408107f','3e4141413e',
 '7f09090906','3e4151215e','7f09192946','4649494931','01017f0101','3f4040403f','1f2040201f','3f4038403f',
 '6314081463','0708700807','6151494543','007f414100','0204081020','0041417f00','0402010204','4040404040',
 '0001020400','2054545478','7f48444438','3844444420','384444487f','3854545418','087e090102','0c5252523e',
 '7f08040478','00447d4000','2040443d00','7f10284400','00417f4000','7c04180478','7c08040478','3844444438',
 '7c14141408','081414187c','7c08040408','4854545420','043f444020','3c4040207c','1c2040201c','3c4030403c',
 '4428102844','0c5050503c','4464544c44','0008364100','00007f0000','0041360800','08082a1c08','081c2a0808'
];
const glyphs=new Uint8Array(256*8);
for(let i=0;i<rom.length;i++)for(let col=0;col<5;col++){
 const bits=parseInt(rom[i].slice(col*2,col*2+2),16);
 for(let row=0;row<8;row++)if(bits>>row&1)glyphs[(i+32)*8+row]|=16>>col;
}
glyphs.set([6,9,9,6],223*8); // degree sign
glyphs.fill(31,255*8);

function lcdPanel(g,x,y,z){
 // A 5-pixel pitch leaves a one-pixel gutter between etched dots, including
 // the faint unlit cells. Cache decoded rows to catch in-place glyph edits.
 const {pixel,map}=screen(g,x,y,z,64,14.4,480,100),last=new Int16Array(256);
 let lit,phase=0;
 function update(s,dt=0){
  const light=!!s.backlight,cur=s.cursor;
  let dirty=light!==lit;
  if(dirty){
   lit=light;last.fill(-1);
   for(let i=0;i<100;i++)for(let j=0;j<480;j++)pixel(j,i,lit?0x154bbb:0x132340);
  }
  phase=s.on&&cur?.blink?(phase+dt)%1:0;
  for(let i=0;i<32;i++){
   const code=s.cells?.[i]??32,selected=cur?.col===i%16&&cur?.row===(i>>4);
   for(let row=0;row<8;row++){
    let bits=0;
    if(s.on){
     bits=code<16?(s.custom?.[code&7]?.[row]||0)&31:glyphs[8*code+row]||0;
     if(selected&&((cur.show&&row===7)||phase>=.5))bits=31;
    }
    if(last[i*8+row]===bits)continue;
    dirty=true;last[i*8+row]=bits;
    const y0=((i>>4)*10+row)*5+5;
    for(let col=0;col<5;col++){
     const c=bits&(16>>col)?(lit?0xf2ffff:0x63768b):(lit?0x103898:0x102038);
     const x0=(i%16*6+col)*5+3;
     for(let v=0;v<4;v++)for(let u=0;u<4;u++)pixel(x0+u,y0+v,c);
    }
   }
  }
  if(dirty)map.needsUpdate=true;
 }
 update({});
 return update;
}

function lcd1602(){
 const g=group(),x=38,z=14,y=1.6,top=y+1.6;
 const legends=['VSS','VDD','VO','RS','RW','E','D0','D1','D2','D3','D4','D5','D6','D7','A','K'];
 const b=pcb(80,36,'pcbGreen',c=>{
  legends.forEach((name,i)=>ink(c,name,8+i*P,4.2,1.24));
  ink(c,'1602A',65,2.7,2.55);
  ink(c,'1',5.6,1.9,1.55);ink(c,'16',49.2,1.9,1.55);
  ink(c,'LCD 1602',13,33.6,2);
  ink(c,'I²C',71,33.6,2);
  traces(c,[[[51,1.5],[55,1.5],[60,6.5]],[[52,3.5],[55,3.5],[59,7.5]],[[70,2],[72,2],[75,5],[75,27]]]);
 },{holes:[[2.6,2.6,1.3],[77.4,2.6,1.3],[2.6,33.4,1.3],[77.4,33.4,1.3]]});
 g.add(at(b,-2,y,-4));
 for(let i=0;i<16;i++){
  const u=6+i*P;
  g.add(cyl(.93,.49,'tin',{x:u,y:11.15,z:-2.25,r2:.6}),box(.6,9.4,.6,'gold',{x:u,y:3.2,z:-2.25,r:0}));
 }
 g.add(box(40.5,6.35,2.45,'black',{x:6+7.5*P,y:3.2,z:-2.25}));
 // Stamped steel bezel with a bevel around the recessed viewing area.
 g.add(box(71.2,5.65,23.7,'black',{x,y:top,z,r:.6}),
  box(66.5,.26,16.7,{c:'#112459',r:.34},{x,y:top+5.59,z,r:.11}));
 const contour=pts=>pts.map(([u,v])=>new THREE.Vector2(u,-v));
 const frame=new THREE.Shape(contour(roundRect(-35.45,-11.7,35.45,11.7,1)));
 frame.holes.push(new THREE.Path(contour(roundRect(-32.6,-7.7,32.6,7.7,.65))));
 const bezel=new THREE.ExtrudeGeometry(frame,{depth:1.28,bevelEnabled:true,bevelSize:.32,bevelThickness:.32,bevelSegments:3});
 bezel.rotateX(-Math.PI/2);
 g.add(mesh(bezel,'blackMatte',{x,y:top+5.62,z}));
 for(const u of [x-26,x,x+26])for(const v of [z-11.93,z+11.93])g.add(box(4,5.8,.42,'charcoal',{x:u,y:top,z:v,r:.13}));
 const update=lcdPanel(g,x,top+5.89,z);
 // Offset the backpack past the pin side so the front-facing header and
 // contrast screw are accessible. The 16-way row joins the two PCBs.
 for(const u of [1,74])g.add(cyl(2.25,y,'black',{x:u,z:23}));
 g.add(cyl(2.25,y,'black',{x:74,z:5}));
 const assembly=group(at(g,5.1)),adapter=pcb(53,13.6,'pcbBlack',c=>{
  ink(c,'I²C',6,4.5,2.3);ink(c,'A0  A1  A2',41,7.8,1.4);
  traces(c,[[[3,9],[3,7],[8,7],[12,3],[24,3]],[[5.5,9],[9,9],[14,4],[22,4]]]);
 },{y:9.55,t:1.6,r:.85});
 assembly.add(at(adapter,-1.8,0,-14));
 at(chip(assembly,'PCF8574T',16,10.3,7.5),27,11.15,-8.7);
 assembly.add(box(7,4.3,7,'blue',{x:15,y:11.15,z:-9,r:.35}),cyl(2.2,.65,'ivory',{x:15,y:15.45,z:-9}),
  box(3,.12,.6,'gray',{x:15,y:16.06,z:-9,r:0,ry:.45}));
 for(let i=0;i<3;i++)for(let j=0;j<2;j++)assembly.add(box(1.35,.16,1.2,'tin',{x:37+i*2.3,y:11.15,z:-11+2*j,r:0}));
 for(const u of [5,45])assembly.add(cyl(1.6,9.55,'black',{x:u,z:-10}));
 const pins=posts(assembly,'lcd1602',11.15);
 return {object:bake(assembly),pins,height:16.18,update};
}

function matrix8(){
 const g=group(),x=2*P,z=-22.5,top=3.8,parts=[];
 const b=pcb(33,36.5,'pcbBlue',c=>{
  ink(c,'IN',6.8,34.3,1.8);ink(c,'MAX7219',26.55,34.3,1.48);
  traces(c,[[[3,31],[3,34],[4,34]],[[31,31],[31,34],[30,34]]]);
 },{r:1,holes:[[2,34.55,.95],[31,34.55,.95]]});
 g.add(at(b,x-16.5,2.2,-39.3));
 const ic=chip(g,'MAX7219',24,15.4,7.5);ic.rotation.x=Math.PI;ic.position.set(x,2.2,z);
 for(const u of [x-11.43,x+11.43])for(const v of [z-8.89,z+8.89])g.add(cyl(.82,2.2,'tin',{x:u,z:v}));
 // Compact module with the driver below and a socketed 1088AS block.
 for(const u of [x-11.43,x+11.43]){
  g.add(box(2.54,2.5,20.4,'black',{x:u,y:top,z,r:.15}));
  for(let i=0;i<8;i++)g.add(box(.55,3.25,.4,'tin',{x:u,y:top,z:z+(i-3.5)*P,r:0}));
 }
 g.add(box(32,7.56,32,'ivory',{x,y:6.95,z,r:.44}),
  box(31.95,.68,31.95,'blackMatte',{x,y:14.4,z,r:.28}),
  decal(24,5,c=>ink(c,'1088AS',12,2.5,2.65,'#575659'),{x,y:10.75,z:z+16.03,upright:true,ppm:30}));
 for(let i=0;i<64;i++){
  const u=x+(i%8-3.5)*4,v=z+((i>>3)-3.5)*4;
  g.add(cyl(1.67,.12,'charcoal',{x:u,y:15.05,z:v,r2:1.61,seg:24}));
  parts.push(cyl(1.5,.13,'white',{x:u,y:15.15,z:v,r2:1.46,seg:24}));
 }
 const leds=mono(g,parts,'#ff291d','#917e7b'),pins=posts(g,'matrix8',top);
 return {object:bake(g),pins,height:15.28,update(s){
  const v=s.on ? .05+.95*clamp(s.bright??15,0,15)/15 : 0;
  for(let i=0;i<64;i++)leds.set(i,s.rows?.[i>>3]&(128>>(i%8))?v:0);
  leds.flush();
 },light:{x,y:18,z,color:'#ff2514',value(s){
  if(!s.on)return 0;
  let n=0;
  for(let i=0;i<8;i++){
   let r=s.rows?.[i]&255;
   while(r){n++;r&=r-1;}
  }
  return n/64*(.05+.95*clamp(s.bright??15,0,15)/15);
 }}};
}

function neopixel(part){
 const count=Number(part.attrs?.count),n=count===16||count===12?count:8;
 const ring=part.attrs?.shape==='ring',r=n===8?12.7:n===12?18.5:22.5;
 const g=group(),parts=[],w=n===16?92:89,pitch=(w-11)/n,top=ring?3:1.6;
 const x=ring?42:w/2-2.54,z=ring?-6:-7.8;
 if(ring){
  // A short three-wire pigtail keeps the header at the strip's input point.
  g.add(at(pcb(10.2,8,'pcbBlack',null,{r:.65}),-2.54,0,-10.6));
  for(let i=0;i<3;i++){
   const u=x-r+3,v=z+(i-1)*2.54;
   const start=i*P;
   g.add(cyl(.89,.33,'tin',{x:start,y:1.6,z:-8}),cyl(.87,.6,'tin',{x:u,y:.8,z:v}),
    tube([[start,1.9,-8],[start+1,2.2,-13+i*1.8],[11,1.2,-12+i*2.3],[u-5,.73,v],[u,.9,v]],.52,['black','green','red'][i],{steps:24,seg:8}));
  }
  const outline=[];
  for(let j=0;j<96;j++){
   const a=j*Math.PI/48;outline.push([Math.sin(a)*r,Math.cos(a)*r]);
  }
  g.add(slab(outline,1.6,'pcbBlack',{x,y:1.4,z,holes:[[0,0,r-7.3]]}));
  for(const a of [0,2.094,-2.094])g.add(cyl(1.26,1.4,'black',{x:x+(r-3.65)*Math.cos(a),z:z+(r-3.65)*Math.sin(a)}));
  g.add(decal(r*2,r*2,c=>{
   c.strokeStyle='#777b79';c.lineWidth=.15;
   for(const d of [r-.48,r-6.86]){c.beginPath();c.arc(r,r,d,0,Math.PI*2);c.stroke();}
   for(let i=0;i<n;i++){
    c.save();c.translate(r,r);c.rotate((i+1)*2*Math.PI/n);
    ink(c,'›',0,-r+3.1,2.5);c.restore();
   }
  },{x,y:top+.03,z,ppm:28}));
 }else{
  const b=pcb(w,10.4,'pcbBlack',c=>{
   traces(c,[[[1,1],[w-1,1]],[[1,9.4],[w-1,9.4]]],'#777b79',.18);
   ink(c,'WS2812B',5.1,2.05,1.54);
   for(let i=0;i<n;i++){
    const u=9+i*pitch;
    if(n<16||i%2===0)ink(c,'➜',u,n===8?5.1:8.85,1.85);
    if(n===8)ink(c,'+',u,2.2,1.48);
   }
  },{r:.7});
  g.add(at(b,-2.54,0,-13));
  for(let i=0;i<3;i++)g.add(box(1.7,.09,1.8,'gold',{x:w-3.64,y:top,z:z+(i-1)*2.9,r:.04}));
 }
 // WS2812B 5050 packages with metal end contacts and a diffusing lens.
 for(let i=0;i<n;i++){
  const a=ring?(i+.5)*Math.PI*2/n:0;
  const u=ring?x+Math.sin(a)*(r-3.65):6.46+(i+.5)*pitch;
  const v=ring?z-Math.cos(a)*(r-3.65):z;
  const pkg=group(box(5,1.46,5,'ivory',{r:.22,seg:1}),cyl(2.04,.12,'white',{y:1.43,seg:28}));
  for(const q of [-1,1])for(const t of [-1,1])pkg.add(box(1.15,.5,.84,'tin',{x:q*1.5,z:t*2.46,r:0}));
  pkg.add(box(.63,.06,.63,'gray',{x:2,y:1.44,z:2,r:0,ry:Math.PI/4}));
  if(!ring){
   if(n===8)passive(pkg,-pitch/2,0,-2.2,'ceramic',Math.PI/2);
   else passive(pkg,0,0,-3.73);
  }
  g.add(at(pkg,u,top,v,-a));
  parts.push(cyl(1.84,.1,'white',{x:u,y:top+1.54,z:v,r2:1.78,seg:28}));
 }
 const pins=posts(g,'neopixel',1.6),{set,attr,base}=bank(g,parts,'#c8baa0');
 const cache=new Uint32Array(n),tint=[0,0,0];
 function average(s){
  let r=0,g=0,b=0;
  for(let i=0;i<n;i++){
   const p=s.px?.[i];
   if(p){r+=p[0]||0;g+=p[1]||0;b+=p[2]||0;}
  }
  tint[0]=r/(255*n);tint[1]=g/(255*n);tint[2]=b/(255*n);
  return tint;
 }
 return {object:bake(g),pins,height:ring?4.64:4.03,update(s){
  let dirty=false;
  for(let i=0;i<n;i++){
   const p=s.px?.[i],r=p?.[0]||0,g=p?.[1]||0,b=p?.[2]||0,key=(r<<16)|(g<<8)|b;
   if(cache[i]===key)continue;
   cache[i]=key;dirty=true;
   if(key)set(i,r/255,g/255,b/255);else set(i,base.r,base.g,base.b);
  }
  if(dirty)attr.needsUpdate=true;
 },light:{x,y:7,z,color:'#ffffff',value(s){average(s);return Math.max(tint[0],tint[1],tint[2]);},tint:average}};
}

export default {seg7,tm1637,lcd1602,oled,matrix8,neopixel};
