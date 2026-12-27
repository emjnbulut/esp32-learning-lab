// Breakouts are laid out in board coordinates. The component face is y=0,
// the pin row is at the near edge, and upright boards turn that face towards +z.
import {THREE,P,MM,box,cyl,lathe,mesh,group,at,pcb,slab,roundRect,decal,ink,traces,
 pinHeader,boardLed,tube,torus,bake,clamp} from '../kit.mjs';
import {PARTS} from '../../sim/circuit.mjs';

const Q=Math.PI/2, SILK='#f3f6ef', ICE='#a1b7c4', T=1.6;
const unit=v=>clamp(v??0,0,1);
function carrier(type,w,d,color,print,{holes=[],r=0.85,upright=false,labels=true,base=2.6,overhang=0}={}){
 const row=PARTS[type].pins,c=w/2,mid=(row.length-1)*P/2,x0=c-mid;
 const g=group(),face=group(),pins={},header=pinHeader(row.length,{dir:upright?'down':'front'});
 const board=pcb(w,d,color,ctx=>{
  traces(ctx,row.map(([,dx],i)=>{
   const x=x0+dx*MM,z=d-5-(i%3)*0.7;
   return [[x,d-1.6],[x,z],[x+(x<c?-1:1)*1.3,z-1.3],[x+(x<c?-1:1)*1.3,d-8.4]];
  }),'rgba(222,242,255,.13)',0.23);
  print?.(ctx,c);
  ctx.strokeStyle=SILK;ctx.lineWidth=0.14;
  ctx.strokeRect(x0-1.21,d-2.62,mid*2+2.42,2.42);
  if(labels)for(const [name,dx] of row)ink(ctx,name,x0+dx*MM,d-2.93,1.38,SILK,{rot:-Q,align:'left'});
 },{t:T,y:-T,r,holes});
 face.add(board);
 // A right-angle header runs up the back of the upright board. For the
 // flat modules the same bend comes up through the board and out to the front.
 if(upright){
  face.rotation.x=Q;face.position.set(-x0,d+2.4,2.8);
 }else{
  face.position.set(-x0,base,-d-1.6);
  header.position.set(0,base,-1.6);
 }
 for(const [name,dx] of row){
  const x=x0+dx*MM,z=d-1.4;
  face.add(cyl(0.92,0.09,'gold',{x,z}),cyl(0.78,0.43,'tin',{x,y:0.08,z,r2:0.45}));
  if(upright)face.add(box(0.64,3.58,0.64,'gold',{x,y:-3,z,r:0}));
  else{
   face.add(box(0.64,3.25,0.64,'gold',{x,y:-1.75,z,r:0}),
    box(0.64,0.64,1.7,'gold',{x,y:0.9,z:d-0.78,r:0}),
    cyl(0.49,base-T,'tin',{x,y:-base,z,r2:0.87}));
   pins[name]={x:dx*MM,y:base+1.22,z:1.3,dir:[0,0,1],kind:'post'};
  }
 }
 g.add(header,face);
 return {g,face,pins,header,finish(update,extra){
  return {object:bake(g),pins,height:upright?d+2.4+overhang:base+Math.max(2.4,extra),update};
 }};
}

function passive(g,x,z,vertical=false,ceramic=false){
 const ry=vertical?Q:0;
 g.add(box(2,0.48,1.03,'tin',{x,z,ry,r:0.06,seg:1}),box(1.28,0.56,1,ceramic?'ceramic':'smd',{x,z,ry,r:0.07,seg:1}));
}
function chip(g,x,z,name,{count=8,w=4.9,d=3.9,h=1.45,ry=0}={}){
 const body=group(box(w,h,d,'smd',{y:0.14,r:0.18}));
 for(let i=0;i<count/2;i++)for(const side of [-1,1]){
  const px=(i-(count/2-1)/2)*1.27;
  body.add(box(0.44,0.18,0.82,'tin',{x:px,z:side*(d/2+0.81),r:0}),
   box(0.44,h/2+0.18,0.23,'tin',{x:px,z:side*(d/2+0.54),r:0}),
   box(0.44,0.2,0.71,'tin',{x:px,y:h/2,z:side*(d/2+0.24),r:0}));
 }
 body.add(decal(w,d,ctx=>{
  ink(ctx,name,w/2,d*0.45,Math.min(w*1.5/name.length,1.7),ICE);
  ctx.fillStyle='#585e66';ctx.beginPath();ctx.arc(0.62,d-0.62,0.25,0,7);ctx.fill();
 },{ppm:42,y:h+0.16}));
 g.add(at(body,x,0,z,ry));
}
function back(face,d){
 const b=group();b.rotation.x=Math.PI;face.add(at(b,0,-T,d));return b;
}
function indicator(g,x,z,color='#ff3016'){
 const led=boardLed(color,{x,z}),m=led.userData.lens.material;
 g.add(led);
 let last;
 return v=>{
  if(last===v)return;
  last=v;m.color.setScalar(0.55-0.53*v);m.emissiveIntensity=v*1.45;
 };
}
function trimmer(g,x,z,sideways=false){
 const t=group(box(9.5,9.5,4.8,{c:'#095abe',r:0.42},{r:0.35}),
  box(8.9,0.5,4.3,'blue',{y:9.12,r:0.18}),
  cyl(1.32,0.34,'black',{x:-2.76,y:9.52}),
  cyl(1.12,1.23,'gold',{x:-2.76,y:9.65}),
  box(2.23,0.035,0.32,'brown',{x:-2.76,y:10.87,ry:-0.42,r:0}),
  decal(8,4,ctx=>ink(ctx,'103',4,2,2.1,'#c6dffa'),{upright:true,ppm:30,y:6,z:2.42}));
 g.add(at(t,x,0,z,sideways?Q:0));
}

// A fine metal screen drawn at two scales so it reads at bench distance too.
function grille(r,step,y,base,thread){
 return decal(2*r,2*r,ctx=>{
  ctx.beginPath();ctx.arc(r,r,r,0,7);ctx.clip();ctx.fillStyle=base;ctx.fillRect(0,0,2*r,2*r);
  ctx.translate(r,r);ctx.rotate(Math.PI/4);
  ctx.fillStyle=thread;
  for(let i=-r;i<=r;i+=step){
   ctx.fillRect(i,-r,step*0.27,2*r);ctx.fillRect(-r,i,2*r,step*0.27);
  }
 },{y,ppm:36,rough:0.46});
}

// HC-SR04, 25 mm between acoustic centres. The cans face the viewer.
function hcsr04(){
 const m=carrier('hcsr04',45,20,'pcbBlue',(ctx,c)=>{
  ink(ctx,'HC-SR04',c,9.2,1.96);
  for(const [a,b] of [['T',2.8],['R',42.2]])ink(ctx,a,b,16.55,1.65);
  for(const [name,dx] of PARTS.hcsr04.pins)ink(ctx,name,18.69+dx*MM,17.02,1.2,SILK,{rot:-Q,align:'left'});
 },{upright:true,labels:false,holes:[[2,2,0.86],[43,2,0.86],[2,18,0.86],[43,18,0.86]]});
 const f=m.face,b=back(f,20);
 for(const x of [10,35]){
  const can=group(cyl(7.86,0.92,'black'),lathe([[7.6,0.8],[7.96,1.05],[8,1.35],[8,11.6],
   [7.87,11.94],[7.58,12.11],[7.04,12.11],[6.76,11.88],[6.74,11.18],[6.92,11]],'alu',{seg:56}),
   cyl(6.94,0.56,'darkSteel',{y:10.62}),grille(6.77,0.48,11.21,'#10151b','#59616a'),
   torus(7.52,0.14,'steel',{y:12.08,rx:Q}));
  f.add(at(can,x,0,9.85));
  for(const dx of [-4.7,4.7])b.add(cyl(1,0.63,'tin',{x:x+dx,z:10.15,r2:0.48}));
 }
 f.add(box(8.8,0.55,4,'darkSteel',{x:22.5,z:4.1,r:0.24}),
  box(8.2,3.35,3.6,'steel',{x:22.5,y:0.48,z:4.1,r:1.55}));
 // Metal crystal package between the two cans.
 f.add(decal(7.6,2.8,ctx=>ink(ctx,'4.000',3.8,1.4,1.35,'#273444'),{ppm:40,x:22.5,y:3.86,z:4.1}));
 chip(b,10,4.85,'MAX232',{count:16,w:10.1});chip(b,24,5,'LM324',{count:14,w:8.7});
 chip(b,35,4.8,'STC',{count:8});
 for(let i=0;i<10;i++)passive(b,5+i*3.8,14.8,true,i%3===1);
 const ring=mesh(new THREE.TorusGeometry(1,0.024,6,56),new THREE.MeshBasicMaterial({
  color:'#7ae9f4',transparent:true,depthWrite:false}),{x:10-22.5+1.5*P,y:12.55,live:true,shadow:false,receive:false});
 ring.raycast=()=>{};ring.renderOrder=2;ring.visible=false;m.g.add(ring);
 let count=0,phase=1,pending=false;
 const model=m.finish((s,dt=0)=>{
  const n=s.pings??0;
  if(n!==count){
   pending=n>count;count=n;
   if(!n){phase=1;ring.visible=false;}
  }
  if(phase===1){
   if(!pending)return;
   phase=0;pending=false;
  }
  phase=Math.min(1,phase+dt*2.25);
  ring.visible=phase<1;ring.scale.setScalar(4.7+phase*6.7);
  ring.position.z=15.35+phase*(6+unit((s.cm??60)/300)*14);
  ring.material.opacity=0.44*(1-phase);
 });
 model.animated=()=>phase<1||pending;
 return model;
}

// KY-018 divider. The light control changes the illumination falling on the CdS face.
function ldr(){
 const m=carrier('ldr',10.5,18,'pcbBlack',(ctx,c)=>{
  ink(ctx,'KY-018',c,9.94,1.6);ink(ctx,'R1',2.3,8.05,1.12);
  ctx.strokeStyle=SILK;ctx.lineWidth=0.19;ctx.beginPath();ctx.arc(c,4,3.1,0,7);ctx.stroke();
 },{upright:true});
 const f=m.face,c=5.25,z=4;
 passive(f,c,8.1);
 for(const x of [c-P/2,c+P/2])f.add(cyl(0.26,2.4,'tin',{x,z}));
 const disk=decal(5,5,ctx=>{
  ctx.beginPath();ctx.arc(2.5,2.5,2.47,0,7);ctx.fillStyle='#edc990';ctx.fill();
  ctx.strokeStyle='#96351a';ctx.lineWidth=0.35;ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(0.82,2.5);
  for(let i=0;i<6;i++){
   const x=0.88+i*0.65,a=i===0||i===5?1.16:1.76;
   ctx.lineTo(x,2.5+(i%2?a:-a));ctx.lineTo(x+(i===5?0:0.65),2.5+(i%2?a:-a));
  }
  ctx.lineTo(4.13,2.5);ctx.stroke();
  for(const x of [0.75,4.25]){ctx.beginPath();ctx.arc(x,2.5,0.36,0,7);ctx.fillStyle='#cfdae2';ctx.fill();}
 },{x:c,y:3.96,z,ppm:60,live:true,glow:0.1});
 f.add(cyl(2.54,1.91,{c:'#d98d48',r:0.36},{x:c,y:2,z}),disk);
 let prev;
 return m.finish(s=>{
  const v=unit(s.light??0.5);if(prev===v)return;
  prev=v;disk.material.color.setScalar(0.25+v*0.75);disk.material.emissiveIntensity=v*0.42;
 });
}

function dht11(){
 const m=carrier('dht11',14,26,'pcbBlack',(ctx,c)=>{
  ink(ctx,'DHT11',c,18.48,1.75);
  ink(ctx,'R1',1.5,19.6,1.05);ink(ctx,'C1',12.45,19.6,1.05);
 },{upright:true});
 const f=m.face,c=7,blue={c:'#118ee1',r:0.44};
 passive(f,1.5,17.7,true);passive(f,12.45,17.7,true,true);
 for(let i=0;i<4;i++)f.add(box(0.54,0.36,2.7,'tin',{x:c+(i-1.5)*P,y:0.1,z:14.2,r:0}));
 // Recessed sensing chamber, perforated front, heavy end bands and side rails.
 const body=group(box(12,1.05,15.4,blue,{r:0.36}),box(11.4,4.45,14.8,{c:'#073655',r:0.8},{y:0.84}));
 for(const x of [-5.6,5.6])body.add(box(0.8,5.35,15.2,blue,{x,y:0.72,r:0.23}));
 for(const z of [-7.05,7.05])body.add(box(11.78,5.36,1.3,blue,{y:0.74,z,r:0.25}));
 for(let i=-2;i<=2;i++)body.add(box(0.68,0.96,13,blue,{x:i*2.08,y:5.13,r:0.12,seg:1}));
 for(let i=-3;i<=3;i++)body.add(box(11.2,0.84,0.59,blue,{y:5.29,z:i*1.62,r:0.11,seg:1}));
 f.add(at(body,c,0,7.72));
 // Subtle temperature and humidity cues behind the grille, no readout on the case.
 const warm=new THREE.MeshStandardMaterial(),wet=new THREE.MeshStandardMaterial();
 for(const [x,mat] of [[-2.58,warm],[2.58,wet]])body.add(box(4.9,0.09,12.8,mat,{x,y:5.27,live:true,r:0}));
 let t,h;
 return m.finish(s=>{
  const a=s.temp??24,b=s.hum??50;
  if(a!==t){t=a;warm.color.setRGB(0.026+0.31*unit((a-24)/26),0.07,0.14+0.31*unit((24-a)/24));}
  if(b!==h){h=b;wet.color.setRGB(0.015,0.034+0.19*unit((b-20)/70),0.07+0.4*unit((b-20)/70));}
 });
}

// HC-SR501. Its component side (timer, jumper and two adjusters) is behind the lens.
function pir(){
 const m=carrier('pir',24,32,'pcbGreen',(ctx,c)=>{
  ink(ctx,'HC-SR501',c,1.58,1.72);
  ink(ctx,'VCC',c-P,28.51,1.16,SILK,{align:'right'});ink(ctx,'OUT',c,28.51,1.16);
  ink(ctx,'GND',c+P,28.51,1.16,SILK,{align:'left'});
 },{upright:true,labels:false,holes:[[2.55,28.95,1.26],[21.45,28.95,1.26]]});
 const b=back(m.face,32);
 chip(b,12,14,'BISS0001',{count:16,w:10,d:3.95});
 for(const x of [7.6,16.4]){
  b.add(box(7,4.8,6,'orange',{x,z:27.6,r:0.5}),cyl(3.17,1.6,'ivory',{x,y:4.7,z:27.6}),
   box(5,0.09,0.77,'brown',{x,y:6.27,z:27.6,r:0,ry:0.4}));
  for(let i=0;i<4;i++)passive(b,x-2.65+i*1.76,20,true,i===3);
 }
 b.add(at(pinHeader(3,{dir:'up',len:4}),9.46,0,6),box(4.98,5.3,2.6,'yellow',{x:10.73,y:2.4,z:6}));
 for(const x of [3.2,20.8])b.add(cyl(2.37,5.9,'black',{x,z:10}),cyl(2.13,0.14,'alu',{x,y:5.85,z:10}));
 // Stagger the bands of lenslets around the spherical cap.
 const points=[],idx=[];
 for(const [n,a0,a1] of [[24,0,0.36],[20,0.36,0.72],[16,0.72,1.06],[10,1.06,1.38],[6,1.38,Q]]){
  for(let i=0;i<n;i++){
   const k=points.length/3;
   for(const a of [a0+0.006,a1-0.006])for(const u of [i+0.014,i+0.986]){
    const angle=u*2*Math.PI/n+a0;
    points.push(11.48*Math.cos(a)*Math.sin(angle),11.48*Math.sin(a),11.48*Math.cos(a)*Math.cos(angle));
   }
   idx.push(k,k+1,k+2,k+2,k+1,k+3);
  }
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));geo.setIndex(idx);geo.computeVertexNormals();
 const lens=new THREE.MeshStandardMaterial({color:'#f5f6ed',roughness:0.51,emissive:'#59dfff',emissiveIntensity:0});
 const base=group(cyl(11.77,4.2,'ivory',{seg:48}),torus(11.38,0.36,'white',{rx:Q,y:4}),
  mesh(new THREE.SphereGeometry(11.17,36,14,0,Math.PI*2,0,Q),{c:'#b9c4cd',r:0.6},{y:4}),
  mesh(geo,lens,{y:4,live:true}));
 m.face.add(at(base,12,0,13.95));
 // Repeat the pin key on the spacer below the overhanging dome.
 m.g.add(decal(7.45,2.2,ctx=>{
  for(const [name,dx] of PARTS.pir.pins)ink(ctx,name,1.185+dx*MM,1.1,1.03);
 },{ppm:42,upright:true,x:P,y:1.2,z:1.23}));
 let last;
 return m.finish(s=>{
  const v=!!s.motion;if(last===v)return;
  last=v;lens.emissiveIntensity=v?0.42:0;lens.color.setHex(v?0x9ddfde:0xf5f6ed);
 });
}

function touch(){
 const m=carrier('touch',15,22,'pcbRed',(ctx,c)=>{
  ink(ctx,'TTP223',c,14.45,1.65);
  ink(ctx,'A',1.4,16.4,1.2);ink(ctx,'B',13.6,16.4,1.2);
 },{upright:true});
 const f=m.face,b=back(f,22);
 for(const x of [1.4,13.6])for(const z of [17.85,19.12])f.add(box(1.4,0.1,0.87,'tin',{x,z,r:0.04}));
 const pad=decal(12,12,ctx=>{
  ctx.strokeStyle=SILK;ctx.lineWidth=0.52;
  for(const r of [5.7,4.93]){ctx.beginPath();ctx.arc(6,6,r,0,7);ctx.stroke();}
  ink(ctx,'TOUCH',6,6,2.4);
 },{x:7.5,y:0.075,z:7.1,ppm:36,live:true,glow:0.05});
 f.add(pad);passive(b,4,12,true);passive(b,11,12,true,true);
 const ic=group(box(3,1.1,1.7,'smd'));
 for(const x of [-0.95,0,0.95])for(const z of [-1,1])ic.add(box(0.44,0.28,1,'tin',{x,z,r:0}));
 b.add(at(ic,7.5,0,12));
 const set=indicator(f,13.5,13.7);
 let last;
 const model=m.finish(s=>{
  const v=!!s.down;if(last===v)return;
  last=v;set(+v);pad.material.emissiveIntensity=v?0.65:0;
 });
 model.handles={down:pad};return model;
}

function irrecv(){
 const m=carrier('irrecv',8.1,15,'pcbBlack',ctx=>ink(ctx,'1838',4.53,8.3,1.24),{upright:true,overhang:0.7});
 const f=m.face;
 for(let i=-1;i<=1;i++)f.add(box(0.47,0.45,2.64,'tin',{x:4.05+i*P,y:0.23,z:4.9,r:0}));
 f.add(box(6.84,3.32,6.52,'black',{x:4.05,z:2.57,r:0.32}),
  box(6.96,0.24,6.29,'darkSteel',{x:4.05,y:3.23,z:2.57,r:0.11}),
  cyl(2.36,0.42,'black',{x:4.05,y:3.45,z:2.57}),
  mesh(new THREE.SphereGeometry(2.18,32,16,0,Math.PI*2,0,Q),{c:'#160f22',r:0.16,cc:1},{x:4.05,y:3.82,z:2.57}));
 const dot=new THREE.MeshStandardMaterial({color:'#921e16',emissive:'#ff1d06',emissiveIntensity:0});
 f.add(cyl(0.83,0.4,'tin',{x:1.12,z:8.2}),
  cyl(0.68,0.31,dot,{x:1.12,y:0.38,z:8.2,live:true}));
 passive(back(f,15),4.05,8);
 let last;
 return m.finish(s=>{const on=!!s.blink;if(last!==on){last=on;dot.emissiveIntensity=on?1.65:0;}});
}

// FC-51, KY-026, KY-038 and the YL-69 interface share a comparator and a 3296 trim pot.
// Match the trip points in sim/devices/modules.mjs. The continuous cues are separate.
function comparator(type,label,color,d,{holes=[],base=2.6}={}){
 const m=carrier(type,15,d,color,(ctx,c)=>{
  ink(ctx,label,c,d-7.03,1.55);
  ink(ctx,'PWR',1.25,d-10.55,1.17,SILK,{rot:-Q});
  ink(ctx,type==='irobst'?'OUT':'DO',13.75,d-10.55,1.17,SILK,{rot:-Q});
  ctx.lineWidth=0.18;ctx.strokeStyle=SILK;ctx.strokeRect(2.43,d-13.62,10.14,5.47);
  ctx.strokeRect(4.66,d-20.16,5.68,4.57);
  traces(ctx,[[[3.6,d-8],[3.6,d-16],[6,d-18]],[[11.2,d-8],[11.2,d-18],[9,d-20],[9,d-23]]]);
 },{holes,base});
 const f=m.face;
 trimmer(f,7.5,d-10.9);chip(f,7.5,d-17.84,'LM393');
 for(const x of [1.53,13.47]){
  passive(f,x,d-15,true);passive(f,x,d-18.1,true,true);
 }
 const power=indicator(f,1.26,d-6.76),out=indicator(f,13.74,d-6.76);
 m.read=(s,v)=>{power(s.power?1:0);out(v);};
 return m;
}
function photodiode(g,x,clear=false,material=null){
 const resin=material||(clear?{c:'#a5ddff',r:0.14,cc:1,o:0.59}:{c:'#150e20',r:0.17,cc:1});
 const bulb=group(lathe([[0,0],[2.91,0],[2.91,0.94],[2.5,1],[2.5,5.75],[2.41,6.46],[2.12,7.08],
  [1.69,7.59],[1.04,8.02],[0.55,8.17],[0,8.25]],resin,{live:!!material}));
 for(const side of [-1,1]){
  const a=x+side*1.27;
  g.add(tube([[a,0,2.77],[a,3.1,2.77],[a,3.1,-0.7]],0.26,'tin',{bend:0.64,steps:9,seg:6}));
  if(clear)bulb.add(box(0.5,3.93,0.48,'steel',{x:side*1.27,r:0}));
 }
 if(clear)bulb.add(cyl(0.93,1.1,'steel',{x:0.83,y:3.43,r2:1.17}));
 bulb.rotation.x=-Q;g.add(at(bulb,x,3.1,-0.52));
}
function irobst(){
 const m=comparator('irobst','FC-51','pcbGreen',30,{holes:[[7.5,5.1,1.45]]});
 photodiode(m.face,3.3);photodiode(m.face,11.7,true);
 return m.finish(s=>m.read(s,s.near?1:0),10.91);
}
function flame(){
 const m=comparator('flame','KY-026','pcbBlack',30,{holes:[[3,5.1,1.4]]});
 const resin=new THREE.MeshPhysicalMaterial({color:'#150e20',roughness:0.17,clearcoat:1});
 photodiode(m.face,10.25,false,resin);passive(m.face,13.64,5,true);
 let last;
 return m.finish(s=>{
  const v=unit(s.flame);m.read(s,v>0.3?1:0);
  if(last!==v){last=v;resin.color.setRGB(0.008+0.32*v,0.004+0.055*v,0.015);}
 },10.91);
}
function sound(){
 const m=comparator('sound','KY-038','pcbRed',33);
 const mic=group(cyl(4.96,0.74,'black'),lathe([[4.93,0.59],[4.98,0.86],[4.98,6],
  [4.75,6.27],[4.32,6.27],[4.14,6.07],[4.14,5.91],[0,5.91]],'alu',{seg:40}),
  grille(4.15,0.18,5.95,'#111116','#313139'));
 m.face.add(at(mic,7.5,0,5.08));
 for(const x of [1.34,13.66])passive(m.face,x,7.3,true);
 const ripple=torus(1,0.045,{c:'#8ceaf4',o:0.58},{y:6.4,rx:Q,live:true,shadow:false});
 ripple.renderOrder=2;mic.add(ripple);
 let last;
 return m.finish(s=>{
  const v=unit(s.level);m.read(s,v>=0.4?1:0);
  if(last!==v){last=v;ripple.visible=v>0.02;ripple.scale.setScalar(4*v);}
 },10.91);
}

function water(){
 const m=carrier('water',20,61,'pcbRed',(ctx,c)=>{
  ink(ctx,'Water Sensor',c,43.24,2.22);
  ink(ctx,'S',c-P,57.14,1.75);ink(ctx,'+',c,57.14,2.04);ink(ctx,'-',c+P,57.14,2.04);
  ink(ctx,'R1',5.28,51.96,1.23);ink(ctx,'R2',14.72,51.96,1.23);ink(ctx,'LED',c,54,1.19);
  ctx.lineWidth=0.32;ctx.strokeStyle=SILK;ctx.strokeRect(0.7,0.84,18.6,40.23);
  traces(ctx,[[[5.3,50],[5.3,46],[7,44.3],[7,41]],[[14.7,50],[14.7,46],[13,44.3],[13,41]]]);
 },{holes:[[2.74,46.23,1.34],[17.26,46.23,1.34]],labels:false});
 const f=m.face;
 for(let i=0;i<10;i++)f.add(box(1.12,0.083,36.8,'gold',{x:2.08+i*1.76,z:21+(i%2?0.77:-0.77),r:0.04,seg:1}));
 for(const [x,z] of [[9.12,1.93],[10.88,40.07]])f.add(box(15.22,0.08,0.84,'gold',{x,z,r:0.03}));
 for(const x of [5.28,14.72])passive(f,x,49.85,true);
 f.add(box(3.12,1.12,1.7,'smd',{x:10,z:47.54}));
 for(const x of [-1,0,1])f.add(box(0.52,0.37,1.07,'tin',{x:10+x,z:x?48.6:46.48,r:0}));
 const power=indicator(f,10,51.55);
 // Water rises from the immersed end, with a narrow meniscus at its edge.
 const film=box(19.8,0.45,40,{c:'#1089de',o:0.54,cc:0.6},{x:10,y:0.12,z:21,r:0.22,live:true,shadow:false});
 const line=box(19.66,0.17,0.43,{c:'#abeaff',o:0.75},{x:10,y:0.5,live:true,shadow:false});
 f.add(film,line);
 let last;
 return m.finish(s=>{
  power(s.power?1:0);
  const v=unit(s.level);if(last===v)return;
  last=v;film.visible=line.visible=v>0;film.scale.z=v;film.position.z=1+20*v;line.position.z=1+40*v;
 },1.3);
}

function soil(){
 // Stack the comparator across the shoulder of the probe to fit the 61 mm footprint.
 const m=comparator('soil','YL-69','pcbBlue',29,{base:5.6,holes:[[7.5,5.8,1.43]]});
 const f=m.face;
 const outline=[[-9.4,0],[-9.4,-52],[-6.3,-60],[-3.2,-52],[-3.2,-15],[-2.35,-14.15],
  [2.35,-14.15],[3.2,-15],[3.2,-52],[6.3,-60],[9.4,-52],[9.4,0]];
 const fork=group(slab(outline,T,'pcbBlack',{bevel:0.08,y:0.12,holes:[[0,-9.6,1.35]]}));
 const plating=new THREE.MeshStandardMaterial({metalness:0.76,roughness:0.45});
 for(const side of [-1,1]){
  const x=side*6.3,track=slab([[x-2.56,-16],[x-2.56,-52],[x,-58.39],[x+2.56,-52],[x+2.56,-16]],0.08,plating,{y:1.82,live:true});
  fork.add(track,box(5.43,0.085,0.45,'white',{x,y:1.87,z:-27.4,r:0}));
  for(let i=0;i<7;i++)fork.add(box(4.3,0.065,0.36,'pcbBlack',{x,y:1.87,z:-31-i*3.35,r:0}));
  fork.add(cyl(1.35,2.2,'black',{x,y:1.76,z:-6}),cyl(0.92,0.25,'tin',{x:side*8.28,y:1.75,z:-11.5}));
  const post=7.5+side*3.7;
  f.add(box(2.54,3.6,2.54,'black',{x:post,z:2.23}),box(2.48,4.7,2.48,'charcoal',{x:post,y:3.58,z:2.23}),
   tube([[post,8,2.23],[post,9.54,5.4],[7.5+side*9,6,9.2],[7.5+side*9,0.5,14],[7.5+side*8.28,-3.6,17.5]],
    0.57,side>0?'orange':'black',{steps:28}));
 }
 m.g.add(at(fork,1.5*P,0,-1.6));
 let last;
 return m.finish(s=>{
  const v=unit(s.moist);m.read(s,v>0.5?1:0);
  if(last!==v){last=v;plating.color.setRGB(0.59-0.48*v,0.61-0.24*v,0.68+0.12*v);}
 },10.91);
}

function gas(){
 const m=carrier('gas',30,31,'pcbBlue',(ctx,c)=>{
  ink(ctx,'MQ-2',6.45,27.1,2.4);
  ink(ctx,'DO',24,23.34,1.22);ink(ctx,'PWR',23.2,27.5,1.27);
  ctx.strokeStyle=SILK;ctx.lineWidth=0.24;ctx.beginPath();ctx.arc(11.4,11.27,10.36,0,7);ctx.stroke();
 },{holes:[[2.8,2.8,1.25],[27.2,2.8,1.25],[2.8,22.3,1.25]]});
 const f=m.face;
 trimmer(f,25.6,10.8,true);chip(f,25.2,18.87,'LM393',{ry:Q});
 for(const x of [7.24,10.5,13.74,17.01])passive(f,x,22.05,false,x===13.74);
 const screen=grille(8.17,0.39,13.36,'#424953','#c1c3bf');
 screen.userData.live=true;
 const can=group(cyl(9.64,2.53,'red',{seg:48}),cyl(9.88,1.46,'steel',{y:2.45,seg:48}),
  lathe([[9.15,3.78],[9.3,4.1],[9.3,13.04],[9.14,13.42],[8.72,13.72],[8.32,13.72],[8.14,13.54],
   [8.14,13.32],[0,13.32]],'alu',{seg:56}),screen,
  torus(9.42,0.48,'alu',{y:3.96,rx:Q}),torus(8.59,0.19,'steel',{y:13.67,rx:Q}));
 for(let i=0;i<6;i++){
  const a=i*2*Math.PI/6;
  can.add(cyl(0.57,3.1,'tin',{x:6.4*Math.cos(a),y:-3,z:6.4*Math.sin(a)}));
 }
 can.add(decal(8,3,ctx=>ink(ctx,'MQ-2',4,1.5,2.61,'#374153'),{upright:true,ppm:32,z:9.35,y:8.83}));
 f.add(at(can,11.4,3,11.27));
 const pwr=indicator(f,26.3,27.45),out=indicator(f,26.3,23.34);
 let last;
 return m.finish(s=>{
  const v=unit(s.ppm);pwr(s.power?1:0);out(v>0.5?1:0);
  if(last!==v){last=v;screen.material.color.setRGB(1,1-0.38*v,1-0.73*v);}
 },16.86);
}

// GY-521. Pivot just above the plastic strip so the legs stay seated.
function mpu6050(){
 const m=carrier('mpu6050',21,16,'pcbBlue',ctx=>{
  ink(ctx,'GY-521',10.5,1.58,1.76);
  traces(ctx,[[[8.8,6],[7.1,6],[5.5,7.6],[5.5,9.1]],[[12,5.3],[14,5.3],[16,7.3],[16,9.5]],
   [[9,7.5],[7.5,9],[7.5,10.6]],[[11.9,7.5],[13.6,9.2],[13.6,10.6]]]);
  ctx.lineWidth=0.18;ctx.strokeStyle=SILK;ctx.strokeRect(8.14,3.51,4.72,4.72);
  ctx.beginPath();ctx.moveTo(1.37,6.28);ctx.lineTo(1.37,9.36);ctx.lineTo(4.45,9.36);ctx.stroke();
  ink(ctx,'Y',2.4,6.52,1.22);ink(ctx,'X',4.42,8.26,1.22);
 },{upright:true,holes:[[2.9,2.9,1.45],[18.1,2.9,1.45]]});
 const f=m.face;
 f.add(box(4,0.95,4,'smd',{x:10.5,z:5.85,r:0.16}),
  decal(4,4,ctx=>{
   ink(ctx,'MPU',2,1.42,1.05,ICE);ink(ctx,'6050',2,2.54,1.05,ICE);
   ctx.fillStyle=ICE;ctx.fillRect(0.41,3.21,0.31,0.31);
  },{x:10.5,y:0.98,z:5.85,ppm:48}),
  box(2.9,1,1.5,'smd',{x:17.99,z:6.74,r:0.14}));
 for(const [x,z] of [[17,5.74],[19,5.74],[18,7.76]])f.add(box(0.48,0.34,0.83,'tin',{x,z,r:0}));
 for(const [x,z] of [[5.57,5.5],[7.1,5.5],[6.25,8.18],[14.19,4.5],[14.19,7.28],[15.8,7.28]])passive(f,x,z,true,x!==7.1);
 const power=indicator(f,19.86,8.46);
 m.g.remove(m.header);
 const pivot=at(group(),3.5*P,3.8,0);
 pivot.userData.live=true;
 let roll,pitch;
 const model=m.finish(s=>{
  power(s.power?1:0);
  const r=s.roll??0,p=s.pitch??0;
  if(roll===r&&pitch===p)return;
  roll=r;pitch=p;
  pivot.rotation.set(clamp(p,-90,90)*0.0022,0,-clamp(r,-90,90)*0.00135);
 });
 pivot.add(at(model.object,-3.5*P,-3.8,0));
 model.object=group(m.header,pivot);model.moves=true;model.height=19.7;
 return model;
}

// RC522, antenna on the component side, single eight-way SPI header.
function rfid(){
 const m=carrier('rfid',40,59,'pcbBlue',(ctx,c)=>{
  // Follow a continuous winding around the antenna window.
  ctx.lineWidth=0.83;ctx.lineJoin='round';ctx.strokeStyle='#63a6dc';ctx.beginPath();ctx.moveTo(16,36);
  for(let i=0;i<4;i++){
   const a=1.5+i*1.52,b=40-a,z=34-a,cut=9-i*0.9;
   ctx.lineTo(16,z);ctx.lineTo(a+4,z);ctx.lineTo(a,z-4);ctx.lineTo(a,a+cut);
   ctx.lineTo(a+cut,a);ctx.lineTo(b-cut,a);ctx.lineTo(b,a+cut);ctx.lineTo(b,z-4);ctx.lineTo(b-4,z);ctx.lineTo(24,z);
   if(i!==3)ctx.lineTo(19,z-1.52);
  }
  // Return via and the trace on the opposite face.
  ctx.lineTo(22,26.45);ctx.stroke();
  ctx.fillStyle='#d0a74f';
  for(const z of [26.45,35.9]){ctx.beginPath();ctx.arc(22,z,0.68,0,7);ctx.fill();}
  ink(ctx,'RFID-RC522',c,16.1,3.38);ink(ctx,'13.56 MHz',c,20.23,1.88);
  ink(ctx,'3.3V',5.4,54.64,2.12);ink(ctx,'D1',35,54.74,1.38);
  ctx.strokeStyle='rgba(236,245,255,.8)';ctx.lineWidth=0.21;
  ctx.strokeRect(14.78,38,10.44,10.44);
  for(const x of [8.05,31.25])for(const z of [40.9,47.86])ctx.strokeRect(x-1.34,z-0.76,2.68,1.52);
  traces(ctx,Array.from({length:8},(_,i)=>[[11.11+P*i,52],[11.11+P*i,51-i%3*0.55],[18+i*0.6,47.6]]));
 },{holes:[[3.4,35.96,1.45],[36.6,35.96,1.45],[3.4,4.1,1.24],[36.6,4.1,1.24]],r:1.25});
 const f=m.face;
 f.add(box(7,1,7,'smd',{x:20,z:43.2,r:0.18}),
  decal(7,7,ctx=>{
   ink(ctx,'MFRC522',3.5,2.97,1.41,ICE);ink(ctx,'01',3.5,4.84,1.16,ICE);
   ctx.fillStyle=ICE;ctx.beginPath();ctx.arc(0.87,5.99,0.25,0,7);ctx.fill();
  },{x:20,y:1.04,z:43.2,ppm:42}),
  box(4.2,0.56,10.9,'darkSteel',{x:11.94,z:44.45}),
  box(3.62,3.06,10.31,'steel',{x:11.94,y:0.51,z:44.45,r:1.5}),
  decal(2,8,ctx=>ink(ctx,'27.120',1,4,1.45,'#38444e',{rot:-Q}),{x:11.94,y:3.6,z:44.45,ppm:34}));
 for(let i=0;i<8;i++){
  const v=(i-3.5)*0.74;
  for(const s of [-1,1])f.add(box(0.37,0.18,1.03,'tin',{x:20+v,z:43.2+s*3.72,r:0}),
   box(1.03,0.18,0.37,'tin',{x:20+s*3.72,z:43.2+v,r:0}));
 }
 for(const x of [12.2,15.4,18.6,21.8,25,28.2]){
  passive(f,x,35.25,true,true);passive(f,x,37.25);
 }
 for(const x of [4.43,8.05,27.36,31.25,35.26]){
  for(let i=0;i<4;i++)passive(f,x,40.9+i*2.32,false,i%2===0);
 }
 const power=indicator(f,35,51.85);
 const tag=group(slab(roundRect(-13.5,-17.4,13.5,17.4,10.8,9),3.68,'blue',{bevel:0.41,holes:[[0,-12.55,2.14]]}),
  cyl(11.88,0.44,'blue',{y:3.64,z:3.43,seg:48}),
  torus(10.77,0.22,{c:'#164a98',r:0.46},{rx:Q,y:4.05,z:3.43}),
  torus(8.72,0.16,{c:'#468bec',r:0.46},{rx:Q,y:4.05,z:3.43}),
  torus(6.58,0.73,'steel',{ry:Q,y:1.84,z:-19.13}));
 const card=group(slab(roundRect(-42.8,-27,42.8,27,3.18),0.64,'white',{bevel:0.06}));
 for(const o of [tag,card]){
  o.userData.live=true;o.visible=false;
  // Hidden credentials must not intercept clicks on the board.
  o.traverse(child=>{child.raycast=()=>{};});f.add(o);
 }
 at(tag,21,6.5,15.5,-0.37);at(card,29,9,10,0.18);
 let last;
 const model=m.finish(s=>{
  power(s.power?1:0);
  if(last===s.card)return;
  last=s.card;tag.visible=last==='blue';card.visible=last==='white';
 },15.7);
 model.moves=true;return model;
}

// ZS-042, cell side up. The SOIC clock and EEPROM are on the underside.
function rtc(){
 const m=carrier('rtc',25,38,'pcbBlue',(ctx,c)=>{
  ink(ctx,'DS3231',c,29.83,2.32);ink(ctx,'ZS-042',c,1.62,1.66);
  ink(ctx,'PWR',22.49,29.15,1.1);
 },{holes:[[2.7,2.7,1.39],[22.3,2.7,1.39],[2.7,27.25,1.39]],base:4.6});
 const b=back(m.face,38);
 chip(b,12.5,16.92,'DS3231',{count:16,w:10.3,d:7.5,h:2.34});
 chip(b,16,27.65,'24C32');passive(b,4,19,true,true);passive(b,4,22,true);
 for(let i=0;i<4;i++)passive(b,8.1+i*3.01,9.95);
 const cell=group(cyl(11.55,2.12,'blackMatte',{seg:56}),cyl(10.84,1.46,'black',{y:2.1,seg:56}),
  lathe([[9.18,2.7],[9.54,2.97],[9.54,3.45],[9.97,3.68],[9.97,5.73],[9.65,6],[0,6]],'steel',{seg:64}),
  torus(9.13,0.14,'alu',{y:5.99,rx:Q}));
 for(const s of [-1,1])cell.add(box(2,4.2,5,'black',{x:10.59*s,y:1.91,r:0.29}),
  box(2.38,0.42,4.76,'tin',{x:10.24*s,y:5.94,r:0.18}));
 cell.add(decal(16,16,ctx=>{
  const color='#374451';
  ink(ctx,'+',8,3.44,3.35,color);ink(ctx,'2032',8,11.71,2.15,color);ink(ctx,'3V',8,13.59,1.6,color);
 },{y:6.06,ppm:36}));
 m.face.add(at(cell,12.5,0,16.67));
 const power=indicator(m.face,22.49,31.1);
 // A simulation overlay appears only when the clock reports a time.
 const dial=group(decal(17,17,ctx=>{
  ctx.translate(8.5,8.5);ctx.fillStyle='#33455a';
  for(let i=0;i<12;i++){ctx.fillRect(-0.14,-8.26,0.28,i%3?0.69:1.34);ctx.rotate(Math.PI/6);}
 },{y:6.12,ppm:34}),cyl(0.56,0.48,'darkSteel',{y:6.11}));
 const hand=(len,w,y,color)=>{
  const h=group(box(w,0.07,len,color,{y,z:-len/2,r:0.034,shadow:false}));
  dial.add(h);return h;
 };
 const hour=hand(4.14,0.56,6.15,'charcoal'),min=hand(6.23,0.4,6.26,'charcoal'),sec=hand(7.41,0.23,6.38,'red');
 dial.userData.live=true;dial.visible=false;cell.add(dial);
 let time;
 return m.finish(s=>{
  power(s.power?1:0);
  const v=s.h==null||s.m==null||s.s==null?null:s.h*3600+s.m*60+s.s;
  if(time===v)return;
  time=v;dial.visible=v!==null;
  if(v===null)return;
  hour.rotation.y=-v*Math.PI/21600;min.rotation.y=-v*Math.PI/1800;sec.rotation.y=-v*Math.PI/30;
 },6.6);
}

export default {hcsr04,ldr,dht11,pir,irobst,sound,water,soil,flame,gas,mpu6050,irrecv,rfid,rtc,touch};
