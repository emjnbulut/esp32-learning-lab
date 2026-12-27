// Things that move, switch or are turned by hand: servo, motor with fan, stepper, relay, joystick, keypad, encoder,
// the two DIP-16 chips and the 9 V battery. Sizes were taken from the real kit parts (SG90, 28BYJ-48, KY-023, KY-040 ...).
import {THREE,P,MM,box,cyl,mesh,group,at,lathe,tube,slab,roundRect,decal,ink,traces,texture,pinHeader,dip,bake,clamp} from '../kit.mjs';
import {haloTexture} from './basics.mjs';
import {CATALOG} from '../../sim/catalog.mjs';

const RAD=Math.PI/180;
const PCB0=2,TOP=3.6;                             // modules rest on their solder joints: underside and upper side of the board
const POST_Z=1.3;                                 // a female jumper is pushed on until it nearly touches the header
const names=type=>CATALOG[type].pins.map(p=>p[0]); // names and order always come from the catalogue
const pinX=type=>CATALOG[type].pins.map(p=>p[1]*MM);

// ---------- shared pieces ----------
const hole1=new THREE.PlaneGeometry(1.15,1.15),rim1=new THREE.PlaneGeometry(1.75,1.75);
// Right-angle pin header on the front edge of a module; fills `pins` with the points for the jumper wires
function bentHeader(type,pins,y=TOP){
 const g=new THREE.Group(),n=names(type),xs=pinX(type),w=0.64;
 g.add(box(n.length*P-0.1,2.5,2.5,'black',{x:(xs[0]+xs[xs.length-1])/2,y,z:-1.7,r:0.2}));
 xs.forEach((x,i)=>{g.add(box(w,w,10.2,'gold',{x,y:y+0.93,z:1,r:0.1}),box(w,2.9,w,'gold',{x,y:y-1.7,z:-4,r:0.1}),cyl(0.9,0.16,'tin',{x,y,z:-4,seg:12}));
  pins[n[i]]={x,y:y+1.25,z:POST_Z,dir:[0,0,1],kind:'post'};});
 return g;
}
// Names printed behind a bent header (canvas units: millimetres from the back left corner of the board)
const pinNames=(x,type,x0,zEdge,size=1.45,color='#f2f6fa')=>names(type).forEach((n,i)=>ink(x,n,pinX(type)[i]-x0,zEdge,size,color));
// Module board: these cheap boards have bare drill holes, some with a printed ring (ring:true)
function board(w,d,color,draw,holes,{ring=false,r=0.6}={}){
 const g=group(slab(roundRect(0,0,w,d,r),1.6,color,{holes}));
 const print=decal(w,d,x=>{draw(x);if(ring){x.strokeStyle='rgba(242,246,250,.9)';x.lineWidth=0.4;for(const [a,b,q] of holes){x.beginPath();x.arc(a,b,q+0.45,0,7);x.stroke();}}},{ppm:30});print.position.set(w/2,1.63,d/2);g.add(print);return g;
}
// Board light that is easy to see: the lens takes the colour and a soft glow lies around it. set(0..1)
function moduleLed(color,{x,y,z,rx=0,ry=0,s=1.5,glow=11}){
 const g=new THREE.Group(),on=new THREE.Color(color),off=new THREE.Color('#dfe3dc'),lit=on.clone().multiplyScalar(0.3),m=new THREE.MeshStandardMaterial({color:off,emissive:on,emissiveIntensity:0,roughness:0.35});
 const body=group(box(1.1,0.45,2,'alu',{r:0.05}),box(1.05,0.75,1.15,m,{r:0.15,shadow:false}));body.rotation.set(rx,ry,0,'YXZ');body.scale.setScalar(s);g.add(body);
 const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTexture(),color:on,transparent:true,opacity:0,depthWrite:false}));halo.scale.setScalar(glow);halo.position.set(0,rx?0:1.6,rx?1.6:0);halo.visible=false;halo.raycast=()=>{};g.add(halo);
 g.position.set(x,y,z);g.userData.live=true;
 return {g,set(v){m.color.copy(off).lerp(lit,Math.min(1,v*3));m.emissiveIntensity=v;halo.visible=v>0.01;halo.material.opacity=v*0.6;}};
}
// Motor can: a round can with two flat sides (at +z and -z), softly rounded at both ends
function flatCan(r,flat,h,material,o={}){
 const e=0.7,geo=new THREE.LatheGeometry([[0,0],[r-e-0.5,0],[r-e,0.02],[r-0.2,0.25],[r,e],[r,e+0.4],[r,h-e-0.4],[r,h-e],[r-0.2,h-0.25],[r-e,h-0.02],[r-e-0.5,h],[0,h]].map(([a,b])=>new THREE.Vector2(a,b)),72),q=geo.attributes.position;
 for(let i=0;i<q.count;i++)q.setZ(i,clamp(q.getZ(i),-flat,flat));geo.computeVertexNormals();return mesh(geo,material,o);
}
// bake() skips everything inside a live group, also when that group is its root: bake the moving pieces with the mark taken off
const bakeLive=k=>{k.userData.live=false;bake(k);k.userData.live=true;};
// Smooth shading across the small facets of an extruded outline
const smooth=m=>{const g=m.geometry;m.geometry=THREE.toCreasedNormals(g,0.55);g.dispose();return m;};
// Female plug lying on the mat, openings towards +z. The first contact is at x=0, the front face at z=0
function femalePlug(count,len=14,{print=null,h=2.55}={}){
 const g=new THREE.Group(),w=count*P,cx=(count-1)*P/2;
 g.add(box(w,h,len,'black',{x:cx,y:0.08,z:-len/2,r:0.18}));
 for(let i=0;i<count;i++)g.add(mesh(rim1,{c:'#33373e',r:0.5},{x:i*P,y:0.08+h/2,z:0.012,shadow:false}),mesh(hole1,'hole',{x:i*P,y:0.08+h/2,z:0.024,shadow:false}),
  box(1.05,0.05,len>10?3.4:1.8,'hole',{x:i*P,y:0.08+h-0.03,z:-len*0.68,r:0,shadow:false}),box(0.6,0.05,len>10?2.4:1.1,'tin',{x:i*P,y:0.08+h-0.015,z:-len*0.68,r:0,shadow:false}));
 if(print){const d=decal(w,2.2,x=>print.forEach((s,i)=>ink(x,s,(i+0.5)*P,1.1,s.length>1?1.35:2.3,'#eef3f6',{weight:700})),{ppm:40});d.position.set(cx,h+0.1,-1.75);g.add(d);}
 return g;
}
const plugPins=(type)=>{const o={};names(type).forEach((n,i)=>o[n]={x:pinX(type)[i],y:1.36,z:0,dir:[0,0,1],kind:'socket'});return o;};
// Flat cable: wires side by side along a path on the mat. `ends`: spacing at the last point (fans out into the plug)
function flatCable(pts,colors,{r=0.62,pitch=1.22,ends=P,n=26}={}){
 const g=new THREE.Group(),c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)),false,'centripetal'),m=(colors.length-1)/2;
 colors.forEach((col,i)=>{const line=[];for(let k=0;k<=n;k++){const t=k/n,p=c.getPointAt(t),d=c.getTangentAt(t),l=Math.hypot(d.x,d.z)||1,s=(m-i)*(pitch+(ends-pitch)*clamp((t-0.86)/0.12,0,1));line.push([p.x-d.z/l*s,p.y,p.z+d.x/l*s]);}
  g.add(tube(line,r,{c:col,r:0.5},{steps:60,seg:8}));});
 return g;
}
// The two loose leads of a motor or battery clip end in male pins; a 2-way coupler on the mat takes them from behind.
// Returns the coupler; the leads have to arrive at x = 0 and 2.54, y = 1.36, z = LEAD_Z.
const LEAD_Z=-17.4;
function coupler(){const g=group(femalePlug(2,8.5,{print:['−','+']}));for(const x of [0,P])g.add(box(2.4,2.4,7.6,'black',{x,y:0.14,z:-13.3,r:0.2}),box(0.6,0.6,1.4,'gold',{x,y:1.05,z:-9,r:0}));return g;}

// ---------- SG90 servo: 22.5 x 12.1 mm body, 32.2 mm over the ears, 29 mm to the top of the shaft ----------
// The cable leaves at the shaft end, low down, exactly like the real one. 0° points right, 90° away from the person, 180° left.
export function servo(part){
 const g=new THREE.Group(),W=22.5,D=12.1,cx=P,cz=-29.9,sx=cx+W/2-6.1;
 const shell={c:'#0428a8',r:0.34,o:0.82,e:'#0a34e0',ei:0.16};
 // what shows through the plastic: motor can, gears, control board, potentiometer
 g.add(box(8.6,13.6,9.6,{c:'#aeb9cc',r:0.35,m:0.5},{x:cx-5.9,y:1.6,z:cz,r:2.4}),box(8.4,1,9.4,'pcbGreen',{x:cx+5.4,y:1.4,z:cz,r:0.1}),box(3.6,1.3,3.6,'smd',{x:cx+3.8,y:2.4,z:cz}),cyl(4,5.4,{c:'#20242b',r:0.6},{x:sx,y:6.4,z:cz}));
 const gear={c:'#8db7f5',r:0.5};g.add(cyl(5,1.7,gear,{x:sx,y:19.2,z:cz}),cyl(4.6,1.3,gear,{x:sx-6.4,y:20.3,z:cz}),cyl(2.6,2.8,gear,{x:sx-6.4,y:16.8,z:cz}));
 for(let i=0;i<18;i++){const a=i/18*Math.PI*2;g.add(box(0.8,1.7,0.8,gear,{x:sx+Math.cos(a)*5.1,y:19.2,z:cz+Math.sin(a)*5.1,ry:-a,r:0}));}
 // the three case parts with their seams
 g.add(box(W,7.5,D,shell,{x:cx,z:cz,r:0.9}),box(W-0.16,10.4,D-0.16,shell,{x:cx,y:7.56,z:cz,r:0.35}),box(W,4.5,D,shell,{x:cx,y:18.02,z:cz,r:0.45}));
 const ear=[[0,-D/2+0.2],[4.9,-D/2+0.2],[4.9,-0.55]];for(let i=0;i<=12;i++){const a=(-32-i/12*296)*RAD;ear.push([2.4+Math.cos(a)*1.05,Math.sin(a)*1.05]);}ear.push([4.9,0.55],[4.9,D/2-0.2],[0,D/2-0.2]);
 for(const s of [1,-1])g.add(slab(s>0?ear:ear.map(([x,z])=>[-x,z]).reverse(),2.5,shell,{x:cx+s*(W/2-0.06),y:15.4,z:cz}));
 // gear housing: the round tower of the shaft joined with the small one beside it
 const tower=[];for(let i=0;i<=30;i++){const a=(-154.6+i/30*309.2)*RAD;tower.push([Math.cos(a)*5.9,Math.sin(a)*5.9]);}for(let i=0;i<=12;i++){const a=(69+i/12*222)*RAD;tower.push([-6.3+Math.cos(a)*2.7,Math.sin(a)*2.7]);}
 g.add(slab(tower,3.9,shell,{x:sx,y:22.54,z:cz}),cyl(0.55,0.35,'steel',{x:sx-6.3,y:26.42,z:cz}),cyl(2.5,1.5,'white',{x:sx,y:26.3,z:cz}));
 // sticker
 const label=(w,h)=>x=>{x.fillStyle='#15140f';x.fillRect(0,0,w,h);x.strokeStyle='#c9ad6a';x.lineWidth=0.18;x.strokeRect(0.7,0.7,w-1.4,h-1.4);x.fillStyle='#d9c48f';x.fillRect(1.1,4.7,w-2.2,3.6);
  ink(x,'Micro Servo',w/2,5.75,1.75,'#1c1a14',{weight:600});ink(x,'9 g',w/2,7.4,1.35,'#1c1a14');ink(x,'SG90',w/2,9.95,1.75,'#e2cd96',{weight:700});};
 g.add(decal(15.6,11.8,label(15.6,11.8),{ppm:34,upright:true,x:cx-0.9,y:11.6,z:cz+D/2+0.05}));
 // cable and plug: brown GND, red V+, orange signal
 g.add(cyl(0.95,1.4,'black',{x:cx+W/2-0.3,y:1.7,z:cz+3.6,rz:-Math.PI/2,seg:12}));
 g.add(flatCable([[cx+W/2-0.4,1.7,cz+3.6],[cx+W/2+3.4,1.5,cz+4],[cx+W/2+6.2,0.85,cz+7.4],[cx+W/2+3.8,0.85,cz+11.4],[cx+6.2,0.95,cz+11.2],[P+1.1,1.15,cz+12.6],[P,1.36,-13.6]],['#6b412a','#d23327','#f0951f'],{n:34}));
 g.add(femalePlug(3,14));
 // horn
 const k=new THREE.Group();k.userData.live=true;const nylon={c:'#f4f5f2',r:0.42},arms={double:2,cross:4}[part?.attrs?.horn]||1;
 k.add(lathe([[0,0],[3.4,0],[3.55,0.2],[3.55,3.3],[3.2,3.7],[2.3,3.7],[2.2,2.9],[0,2.9]],nylon,{seg:28}),cyl(1.5,0.7,'steel',{y:2.85,seg:16}),box(2.2,0.12,0.42,'darkSteel',{y:3.5,r:0}),box(0.42,0.12,2.2,'darkSteel',{y:3.5,r:0}));
 for(let j=0;j<arms;j++){const L=arms>1&&j%2?11:16.2,o=[[0,-2.9]];for(let i=0;i<=10;i++){const a=(-90+i*18)*RAD;o.push([L-1.9+Math.cos(a)*1.9,Math.sin(a)*1.9]);}o.push([0,2.9]);
  const holes=[];for(let q=5;q<L-1.2;q+=1.95)holes.push([q,0,0.5]);const arm=slab(o,1.5,nylon,{y:1.7,holes});arm.rotation.y=j*2*Math.PI/arms;k.add(arm);}
 k.position.set(sx,26.2,cz);g.add(k);bake(g);bakeLive(k);
 let last=null;
 return {object:g,pins:plugPins('servo'),height:30,moves:true,handles:{},update(s){const a=clamp(s.angle??90,-5,185);if(a===last)return;last=a;k.rotation.y=a*RAD;}};
}

// ---------- small DC motor (130 size: 20 mm can, 25 mm long, 2 mm shaft) in a stand, with a fan ----------
// One thin, twisted blade with a round tip as a closed shell. u runs outwards, v from the leading to the trailing edge.
function bladeGeometry(r0,r1,{sweep=0.3,width=1.3,rise=5.2,thick=0.8,nu=16,nv=8}={}){
 const pos=[],idx=[],P3=(i,v,s)=>{const u=1-Math.pow(1-i,1.7),r=r0+(r1-r0)*u,q=Math.max(0,(u-0.5)/0.5),chord=width*(0.72+0.28*Math.min(1,u/0.45))*Math.max(0.05,Math.sqrt(1-q*q)*0.95+0.05*(1-q));
  const a=-sweep*u*u-(v-0.5)*chord,h=(v-0.5)*rise*(1-0.4*u)*Math.min(1,chord/width+0.1)+Math.sin(v*Math.PI)*0.7*(1-q*q);return [Math.cos(a)*r,h+s*thick/2,-Math.sin(a)*r];};
 for(const s of [1,-1]){const base=pos.length/3;for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++)pos.push(...P3(i/nu,j/nv,s));
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=base+i*(nv+1)+j,b=a+1,c=a+nv+1,d=c+1;if(s>0)idx.push(a,b,c,b,d,c);else idx.push(a,c,b,b,c,d);}}
 const edge=[];for(let j=0;j<=nv;j++)edge.push([0,j/nv]);for(let i=1;i<=nu;i++)edge.push([i/nu,1]);for(let j=nv-1;j>=0;j--)edge.push([1,j/nv]);for(let i=nu-1;i>=0;i--)edge.push([i/nu,0]);
 for(let i=0;i<edge.length-1;i++){const b=pos.length/3,[u,v]=edge[i],[u2,v2]=edge[i+1];pos.push(...P3(u,v,1),...P3(u2,v2,1),...P3(u,v,-1),...P3(u2,v2,-1));idx.push(b,b+2,b+1,b+1,b+2,b+3);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
export function motor(){
 const g=new THREE.Group(),tilt=25*RAD,cx=P/2,hub=[cx,25.4,-5],U=new THREE.Group();   // U: the motor with its shaft along +y
 const can=(r,flat)=>{const o=[];for(let i=0;i<48;i++){const a=i/48*Math.PI*2;o.push([Math.cos(a)*r,clamp(Math.sin(a)*r,-flat,flat)]);}return o;};
 U.add(flatCan(10,7.55,20.4,{c:'#c3c8ce',r:0.36,m:0.85},{y:-29.4}),cyl(3.1,1.7,'steel',{y:-9.2}),cyl(1,12,'steel',{y:-9}));
 U.add(flatCan(9.8,7.4,5.4,{c:'#f3f1e8',r:0.5},{y:-34.4}),cyl(2.6,1.4,{c:'#f3f1e8',r:0.5},{y:-35.8}));
 for(const s of [-1,1])U.add(box(2.6,0.5,3.4,'gold',{x:s*8.2,y:-32.6,z:0,r:0.1}),box(0.4,2.4,2.6,'gold',{x:s*10,y:-33.6,z:0,r:0.1}));
 for(const s of [-1,1])U.add(box(1.6,6,0.12,'hole',{x:s*4.6,y:-21,z:-7.62,r:0}));
 // fan on a yellow sleeve
 const fan=new THREE.Group();fan.userData.live=true;const plastic={c:'#ef7a22',r:0.38,cc:0.35};
 fan.add(lathe([[0,-3],[3.5,-3],[3.7,-2.7],[3.7,2],[3.2,3.1],[2,3.8],[0,4]],plastic,{seg:32}),cyl(2,3.4,'yellow',{y:-6.2}),cyl(0.75,0.12,'white',{x:2,y:3.72,rz:-0.45,seg:14}));
 const blade=bladeGeometry(3.2,16);for(let i=0;i<4;i++)fan.add(mesh(blade,plastic,{ry:i*Math.PI/2}));
 const blurMat=new THREE.MeshBasicMaterial({color:'#f08a3c',transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide});
 const blur=new THREE.Mesh(new THREE.RingGeometry(4,15.6,48),blurMat);blur.rotation.x=-Math.PI/2;blur.position.y=0.4;blur.userData.live=true;blur.raycast=()=>{};blur.visible=false;
 U.add(fan,blur);U.position.set(...hub);U.rotation.x=Math.PI/2-tilt;g.add(U);
 // stand: foot, wedge and a strap around the can
 const st={c:'#2f8f86',r:0.55};g.add(at(slab(roundRect(-8.6,-17.6,8.6,0,3),2.4,st,{bevel:0.3}),cx,0.3,-19.8));
 const local=(y,z)=>{const c=Math.cos(U.rotation.x),s=Math.sin(U.rotation.x);return [hub[2]+y*s+z*c,hub[1]+y*c-z*s];};   // point of U seen from the side: [world z, world y]
 const [z1,y1]=local(-27.6,7.7),[z2,y2]=local(-13,7.7),wedge=new THREE.Shape([[z1,y1],[z1+1.2,2],[z2-3.4,2],[z2,y2]].map(q=>new THREE.Vector2(-q[0],q[1])));
 const wg=new THREE.ExtrudeGeometry(wedge,{depth:9,bevelEnabled:true,bevelSize:0.3,bevelThickness:0.3,bevelSegments:2});wg.translate(0,0,-4.5);wg.rotateY(Math.PI/2);g.add(mesh(wg,st,{x:cx}));
 const strap=slab(can(11.4,9),5.2,st,{y:-23}),ring=new THREE.Shape(can(11.4,9).map(([x,z])=>new THREE.Vector2(x,-z)));ring.holes.push(new THREE.Path(can(10.02,7.62).map(([x,z])=>new THREE.Vector2(x,-z)).reverse()));
 strap.geometry.dispose();strap.geometry=new THREE.ExtrudeGeometry(ring,{depth:5.2,bevelEnabled:true,bevelSize:0.25,bevelThickness:0.25,bevelSegments:2}).rotateX(-Math.PI/2);U.add(smooth(strap));
 // leads: from the two brass tabs down to the coupler
 g.updateMatrixWorld(true);const tab=s=>new THREE.Vector3(s*10.2,-33.2,0).applyMatrix4(U.matrixWorld).toArray();
 for(const [s,x,c] of [[-1,0,'#22252b'],[1,P,'#d8372f']]){const t=tab(s);g.add(tube([t,[cx+s*11.6,t[1]+0.8,t[2]+0.6],[cx+s*12.8,3.4,-33],[cx+s*12.6,0.95,-26],[cx+s*10.6,0.85,-19.2],[cx+s*5,0.95,-17.4],[x+s*0.4,1.3,-16.6],[x,1.36,LEAD_Z+2.4]],0.7,{c,r:0.45},{steps:56,seg:8}),mesh(new THREE.SphereGeometry(1,12,8),'tin',{x:t[0],y:t[1],z:t[2]}));}
 g.add(coupler());bake(g);bakeLive(fan);
 let w=0;
 // speed > 0 turns clockwise seen from the front and blows towards the person
 return {object:g,pins:plugPins('motor'),height:42,moves:true,animated:s=>Math.abs(s.speed||0)>0.01||Math.abs(w)>0.05,update(s,dt=0){
  const goal=clamp(s.speed||0,-1,1);w=dt?w+(goal-w)*Math.min(1,dt*6):goal;if(Math.abs(w)<0.004&&!goal)w=0;
  if(w&&dt)fan.rotation.y=(fan.rotation.y-w*16*dt)%(Math.PI*2);
  const o=Math.max(0,Math.abs(w)-0.25)*0.22;blur.visible=o>0.01;if(blur.visible)blurMat.opacity=o;}};
}

// ---------- 28BYJ-48 stepper (28 mm can, 19 mm high, shaft 8 mm off centre) and its ULN2003 driver board ----------
export function stepper(){
 const g=new THREE.Group(),pins={},x0=-11.2,bw=35,bd=32.6,z0=-33.2,X=x=>x-x0,Z=z=>z-z0;
 const spots=[[-8.2,-30.2],[20.8,-30.2],[-8.2,-3.6],[20.8,-3.6]];
 const b=board(bw,bd,'pcbGreen',x=>{
  traces(x,[...[0,1,2,3].map(i=>[[X(i*P),Z(-5)],[X(i*P),Z(-8-i*0.3)],[X(-2.5+i*P),Z(-10)]]),...[0,1,2,3].map(i=>[[X(-2.5+i*P+P),Z(-19.6)],[X(-2.5+i*P+P),Z(-22+i*0.5)],[X(1.3+i*2.5),Z(-25)]]),[[X(12.7),Z(-5)],[X(12.7),Z(-7.5)],[X(18),Z(-9)],[X(18),Z(-24)],[X(12),Z(-26)]]],'rgba(200,255,220,.2)',0.5);
  pinNames(x,'stepper',x0,Z(-6.7),1.42);ink(x,'5–12 V',X(18.6),Z(-7.2),1.6);
  ['A','B','C','D'].forEach((s,i)=>ink(x,s,X(-9.9),Z(-25.2+i*4),1.8,'#f2f6fa',{weight:700}));
  ink(x,'ULN2003',X(18.6),Z(-14.4),2,'#f2f6fa',{weight:700,rot:-Math.PI/2});
  x.strokeStyle='rgba(242,246,250,.8)';x.lineWidth=0.22;x.strokeRect(X(-1.7),Z(-30.8),16,6.4);
 },spots.map(([x,z])=>[X(x),Z(z),1.55]));
 g.add(at(b,x0,PCB0,z0),bentHeader('stepper',pins));
 // power jumper beside the supply pins
 for(const x of [15.24,17.78])g.add(box(0.64,6,0.64,'gold',{x,y:TOP,z:-3.4,r:0}));g.add(box(5,2.4,2.4,'black',{x:16.51,y:TOP,z:-3.4,r:0.2}),box(4.9,5.6,2.5,'black',{x:16.51,y:TOP+2.5,z:-3.4,r:0.25}));
 // driver chip in its socket, white 5-way connector, coil lights with their resistors, capacitor
 g.add(box(20.6,2.9,10,'blackMatte',{x:6.35,y:TOP,z:-14.8,r:0.2}));const chip=dip(16,'ULN2003A',{sub:'2540'});g.add(at(chip,6.35-3.5*P,TOP+1.9,-14.8-3.81));
 g.add(box(15,3.2,5.8,'white',{x:6.35,y:TOP,z:-27.6,r:0.2}),box(15,7,0.8,'white',{x:6.35,y:TOP,z:-30.1,r:0.15}),box(0.9,7,5.8,'white',{x:-0.7,y:TOP,z:-27.6,r:0.15}),box(0.9,7,5.8,'white',{x:13.4,y:TOP,z:-27.6,r:0.15}),box(12.6,8.6,4,'white',{x:6.35,y:TOP+1.6,z:-27.4,r:0.3}));
 const leds=[0,1,2,3].map(i=>{const l=moduleLed('#ff2a18',{x:-7,y:TOP,z:-25.2+i*4,ry:Math.PI/2});g.add(l.g);
  g.add(box(1.9,0.5,1.1,'smd',{x:-3.4,y:TOP,z:-25.2+i*4,r:0.05}),box(2.6,0.44,1,'tin',{x:-3.4,y:TOP,z:-25.2+i*4,r:0.03}));return l;});
 g.add(mesh(new THREE.SphereGeometry(1.9,16,12),{c:'#d99a2b',r:0.4},{x:20.4,y:TOP+2.6,z:-22}),box(0.4,1.4,0.4,'tin',{x:19.4,y:TOP,z:-22,r:0}),box(0.4,1.4,0.4,'tin',{x:21.4,y:TOP,z:-22,r:0}));
 // motor can standing on its flat side
 const mx=6.35,mz=-60.4,zinc={c:'#bcc2c7',r:0.42,m:0.62};
 g.add(lathe([[0,0],[13.3,0],[14,0.7],[14,18.2],[13.6,18.75],[0,18.75]],zinc,{x:mx,z:mz,seg:56}));
 const plate=[];
 for(const s of [1,-1]){for(let i=0;i<=14;i++){const a=(-90+i/14*180)*RAD;plate.push([s*(17.5+Math.cos(a)*3.5),s*Math.sin(a)*3.5]);}for(let i=1;i<20;i++){const a=(16+i/20*148)*RAD;plate.push([s*Math.cos(a)*13.4,s*Math.sin(a)*13.4]);}}
 g.add(smooth(slab(plate,0.9,zinc,{x:mx,y:18.4,z:mz,holes:[[17.5,0,2.1],[-17.5,0,2.1]]})));
 for(const a of [25,62,118,155,205,242,298,335])g.add(box(2.6,0.6,0.5,'darkSteel',{x:mx+Math.cos(a*RAD)*13.35,y:18.78,z:mz+Math.sin(a*RAD)*13.35,ry:-a*RAD+Math.PI/2,r:0}));
 for(const [a,r] of [[45,4],[135,4],[225,3.4],[315,3.4]])g.add(cyl(0.5,0.14,'darkSteel',{x:mx+Math.cos(a*RAD)*r,y:19.28,z:mz+2.5+Math.sin(a*RAD)*r}));
 // blue wire cover, on the side opposite the shaft
 const cover={c:'#1d74cc',r:0.42};g.add(box(14.6,16.6,7.2,cover,{x:mx,y:1,z:mz+13.4,r:0.5}),box(17.4,14,3,cover,{x:mx,y:1,z:mz+11.4,r:0.4}),box(8.6,2.6,0.4,'hole',{x:mx,y:3,z:mz+16.95,r:0.1}));
 g.add(decal(11,3.4,x=>{ink(x,'28BYJ-48',5.5,1.1,1.7,'#eaf2fa',{weight:700});ink(x,'5 V DC',5.5,2.7,1.2,'#eaf2fa');},{ppm:40,upright:true,x:mx,y:11,z:mz+17.03}));
 // five wires: up in an arch and down into the connector
 ['#2b4fb8','#e58ab5','#f0c02c','#ec7a27','#d23327'].forEach((c,i)=>{const o=(i-2)*1.5,q=(i-2)*2.4;g.add(tube([[mx+o,4.3,mz+16.4],[mx+o*1.05,4.6,mz+18.6],[mx+o*1.3,11+i%2*0.8,mz+20.8],[mx+q*0.9,22.4+i%2*1.2,mz+26.5],[mx+q,20.4,mz+31.6],[mx+q,14.6,-27.4],[mx+q,12.6,-27.4]],0.68,{c,r:0.45},{steps:46,seg:8}));});
 // shaft (brass, two flats) and pointer
 const sz=mz-8;g.add(lathe([[0,0],[4.6,0],[4.6,1.2],[4.2,1.6],[0,1.6]],zinc,{x:mx,y:19.2,z:sz}));
 const k=new THREE.Group();k.userData.live=true;const sh=[];for(let i=0;i<32;i++){const a=i/32*Math.PI*2;sh.push([clamp(Math.cos(a)*2.5,-1.5,1.5),Math.sin(a)*2.5]);}
 k.add(cyl(2.5,3.4,'gold',{seg:28}),slab(sh,6.4,'gold',{y:3.4}));const hand={c:'#f2f3ef',r:0.45};
 const arm=[];for(let i=0;i<=22;i++){const a=(-20+i/22*220)*RAD;arm.push([Math.cos(a)*4.4,Math.sin(a)*4.4]);}arm.push([-1.3,-13.4],[0,-15.4],[1.3,-13.4]);
 k.add(slab(arm,2,hand,{y:5.6,bevel:0.15}),slab([[-1.05,-9],[-1.0,-13.1],[0,-14.7],[1.0,-13.1],[1.05,-9]],0.12,{c:'#e2492f',r:0.5},{y:7.76}));
 k.position.set(mx,20,sz);g.add(k);bake(g);bakeLive(k);
 let last=null,sig=-1;
 // positive angles turn clockwise seen from above, as Stepper.step(+n) does with this motor
 return {object:g,pins,height:30,moves:true,update(s){const a=s.angle||0;if(a!==last){last=a;k.rotation.y=-(a%360)*RAD;}
  const c=s.coils;let q=0;if(c)for(let i=0;i<4;i++)if(c[i])q|=1<<i;if(q!==sig){sig=q;for(let i=0;i<4;i++)leds[i].set(q>>i&1);}}};
}

// ---------- one-channel relay module (20 x 43 mm). Its bent header makes it stand upright in a breadboard, parts to the front ----------
export function relay(){
 const g=new THREE.Group(),cx=P,L=cx-8.6,w=20,h=43.4,f=-1.25,y0=0.3,plate=new THREE.Group(),S='#f2f6fa',n=['VCC','GND','IN'],X=x=>x-L,Y=y=>h-(y-y0);   // f: front face of the board
 plate.add(slab(roundRect(0,-h,w,0,0.7),1.6,'pcbBlue',{holes:[[17.9,-h+2.4,1.25],[2.3,-7.6,1.25]]}));plate.rotation.x=Math.PI/2;plate.position.set(L,y0,f-1.6);g.add(plate);
 g.add(decal(w,h,x=>{n.forEach((s,i)=>ink(x,s,X(i*P),Y(y0+4),1.45,S));x.strokeStyle='rgba(242,246,250,.8)';x.lineWidth=0.2;x.strokeRect(X(-1.4),h-2.7,7.9,2.6);
   ink(x,'ON',X(12.2),Y(21.4),1.7,S,{weight:700});ink(x,'D1',X(12.2),Y(13.6),1.2,S);
   traces(x,[[[X(2*P),h-4.9],[X(2*P),h-6.6],[X(3.2),h-8.4]],[[X(0),h-4.9],[X(0),h-7],[X(-1.6),h-8.6],[X(-1.6),h-11]],[[X(9),h-8],[X(12.2),h-9.4],[X(12.2),h-30],[X(11.4),h-31]]],'rgba(200,225,255,.22)',0.4);},{ppm:30,upright:true,x:L+w/2,y:y0+h/2,z:f+0.03}));
 const back=decal(w,h,x=>{const B=v=>w-X(v);ink(x,'RELAY 5 V',B(cx),h/2,2.2,S,{weight:700});['NO','COM','NC'].forEach((s,i)=>ink(x,s,B(cx+(i-1)*5.08),9.6,1.7,S,{weight:700}));n.forEach((s,i)=>ink(x,s,B(i*P),h-4.4,1.4,S));
   x.fillStyle='#c9ced6';for(let i=-1;i<2;i++)for(const [a,b,q] of [[cx+i*5.08,5.6,1.15],[cx+i*P,h-1.7,0.85]]){x.beginPath();x.arc(B(a),b,q,0,7);x.fill();}for(const [a,b] of [[-6,14],[6,14],[0,14.5],[-6,28],[6,28]]){x.beginPath();x.arc(B(cx+a),b,1,0,7);x.fill();}},{ppm:26,upright:true,x:L+w/2,y:y0+h/2,z:f-1.63});back.rotation.y=Math.PI;g.add(back);
 g.add(pinHeader(3,{dir:'down'}));
 // small parts: transistor and base resistor above the header, diode and light in the free strip beside the relay
 const y=y0+8.6,part2=(x,y,w,h,z=0.5)=>g.add(box(w*0.7,h,z,'smd',{x,y:y-h/2,z:f+z/2,r:0.05}),box(w,h*0.9,z*0.85,'tin',{x,y:y-h*0.45,z:f+z*0.42,r:0.03}));
 g.add(box(2.9,1.4,1.1,'smd',{x:cx-0.4,y:y-0.7,z:f+0.55,r:0.1}));for(const [a,b] of [[-0.95,-1.1],[0.95,-1.1],[0,1.1]])g.add(box(0.45,0.8,0.3,'tin',{x:cx-0.4+a,y:y+b-0.4,z:f+0.15,r:0}));
 part2(cx+5.4,y,2.4,1.1);part2(12.2,16.6,2.2,4.2,1.7);g.add(box(1.6,0.5,0.05,'white',{x:12.2,y:17.6,z:f+1.72,r:0}));part2(12.2,28.4,2.2,1.1);
 const led=moduleLed('#1fe06a',{x:12.2,y:24.2,z:f,rx:Math.PI/2,s:1.6,glow:13});g.add(led.g);
 // the relay: 19 x 15.4 x 15.3 mm
 const blue={c:'#1b64c4',r:0.4},ry=y0+12;g.add(box(15.4,19.2,15.2,blue,{x:cx,y:ry,z:f+7.7,r:0.55}),box(15,18.8,0.6,{c:'#17529b',r:0.5},{x:cx,y:ry+0.2,z:f+0.3,r:0.1}),cyl(0.9,0.12,{c:'#1a5fb4',r:0.5},{x:cx+5.2,y:ry+16.6,z:f+15.28,rx:Math.PI/2}));
 g.add(decal(14.6,18.4,x=>{x.save();x.translate(14.6,0);x.rotate(Math.PI/2);const T='rgba(233,243,252,.92)';ink(x,'SRD-05VDC-SL-C',9.2,11.9,2.15,T,{weight:700});ink(x,'10A 250VAC   10A 125VAC',9.2,6.6,1.32,T);ink(x,'10A 30VDC    10A 28VDC',9.2,8.6,1.32,T);ink(x,'RELAY',5,3.4,1.9,T,{weight:700});x.strokeStyle=T;x.lineWidth=0.25;x.strokeRect(9.4,2.3,3.4,2);x.beginPath();x.moveTo(9.4,4.3);x.lineTo(12.8,2.3);x.stroke();x.restore();},{ppm:34,upright:true,x:cx,y:ry+9.6,z:f+15.34}));
 // screw terminal NO - COM - NC: screws to the front, wire openings on top
 const ty=ry+20,term={c:'#2873d2',r:0.42};g.add(box(15.4,10.2,8.4,term,{x:cx,y:ty,z:f+4.2,r:0.35}),box(15.4,7.2,10.2,term,{x:cx,y:ty,z:f+5.1,r:0.35}));
 for(let i=-1;i<2;i++){const x=cx+i*5.08;g.add(cyl(2,0.5,{c:'#1b5cab',r:0.6},{x,y:ty+3.6,z:f+9.78,rx:Math.PI/2}),cyl(1.75,0.5,'steel',{x,y:ty+3.6,z:f+9.85,rx:Math.PI/2,seg:22}),box(3.1,0.55,0.1,'darkSteel',{x,y:ty+3.33,z:f+10.35,rz:0.5*i+0.3,r:0}),box(3.3,0.1,3.6,'hole',{x,y:ty+10.14,z:f+4.6,r:0}),box(2.6,0.12,1.2,'tin',{x,y:ty+10.16,z:f+5.6,r:0}));}
 g.add(decal(15.4,2.4,x=>['NO','COM','NC'].forEach((s,i)=>ink(x,s,7.7+(i-1)*5.08,1.2,1.7,'#eef5fc',{weight:700})),{ppm:34,upright:true,x:cx,y:ty+8.6,z:f+8.43}));
 bake(g);let last=null;
 return {object:g,pins:{},height:45,update(s){const on=!!s.on;if(on===last)return;last=on;led.set(on?1:0);}};
}

// ---------- KY-023 joystick (board 26 x 34 mm, 32 mm high) ----------
export function joystick(){
 const g=new THREE.Group(),pins={},w=26,d=34,cx=2*P,x0=cx-w/2,z0=-d-0.4,jz=-19.8,X=x=>x-x0,Z=z=>z-z0;
 const spots=[[x0+3,z0+3],[x0+w-3,z0+3],[x0+3,-6.6],[x0+w-3,-6.6]];
 g.add(at(board(w,d,'pcbBlack',x=>{pinNames(x,'joystick',x0,Z(-6.8),1.36);ink(x,'KY-023',X(x0+w-1.7),Z(-19),1.6,'#f2f6fa',{rot:-Math.PI/2});
  x.strokeStyle='rgba(242,246,250,.75)';x.lineWidth=0.25;x.strokeRect(X(cx-9.4),Z(jz-9.6),18.8,19.2);x.strokeRect(X(-1.4),Z(-3.1),13,2.7);},spots.map(([a,b])=>[X(a),Z(b),1.6])),x0,PCB0,z0),bentHeader('joystick',pins));
 // mechanism: metal frame, two potentiometers (left and back) and the push switch (right)
 const wafer={c:'#6b3a22',r:0.6},ny={c:'#e6ebee',r:0.5};
 g.add(box(13.6,10.6,13.6,'black',{x:cx,y:TOP,z:jz,r:0.4}),box(14.4,7.4,10,'steel',{x:cx,y:TOP+1,z:jz,r:0.3}),box(10,7.4,14.4,'steel',{x:cx,y:TOP+1,z:jz,r:0.3}));
 for(const [a,b] of [[-7,-7],[7,-7],[-7,7],[7,7]])g.add(box(1.4,7,1.4,'steel',{x:cx+a,y:TOP,z:jz+b,r:0.2}),cyl(1.2,0.3,'tin',{x:cx+a,y:TOP,z:jz+b}));
 const potBody=(ry)=>{const q=new THREE.Group();q.add(box(10.8,9.6,3.4,'black',{z:9.2,r:0.35}));const face=decal(11,10,x=>{x.fillStyle='#6b3a22';x.beginPath();x.arc(5.5,5.2,3.7,0,7);x.fill();x.strokeStyle='#17191d';x.lineWidth=0.9;for(const a of [0.4,1.57,2.74,3.9,5.5]){x.beginPath();x.moveTo(5.5,5.2);x.lineTo(5.5+Math.cos(a)*3.8,5.2+Math.sin(a)*3.8);x.stroke();}x.fillStyle='#17191d';x.beginPath();x.arc(5.5,5.2,2.3,0,7);x.fill();ink(x,'B103',5.5,1.05,1,'#d5dbe2');},{ppm:36,upright:true,y:5.3,z:10.93});
  q.add(face,cyl(1.7,0.7,ny,{y:5.1,z:10.7,rx:Math.PI/2}),box(1.9,0.7,0.16,'hole',{y:4.75,z:11.36,r:0}));for(const a of [-2.5,0,2.5])q.add(box(0.6,1.4,0.5,'tin',{x:a,z:11.2,r:0}));q.position.set(cx,TOP,jz);q.rotation.y=ry;return q;};
 g.add(potBody(-Math.PI/2),potBody(Math.PI));
 g.add(box(4.6,4.2,6.2,'black',{x:cx+9.4,y:TOP,z:jz,r:0.25}),box(4.2,0.35,5.8,'steel',{x:cx+9.4,y:TOP+4.1,z:jz,r:0.05}),box(2.2,1.2,2.6,ny,{x:cx+8.6,y:TOP+4.4,z:jz,r:0.3}));
 g.add(box(1.7,0.5,1,'smd',{x:cx+9.4,y:TOP,z:jz-7,r:0.05}),box(2.4,0.44,0.95,'tin',{x:cx+9.4,y:TOP,z:jz-7,r:0.03}));
 // the cap: a bell that slides around the ball of the stick, a neck and the mushroom
 const pivot=TOP+7.2,R=12.7,k=new THREE.Group();k.userData.live=true;
 const arc=(r,a0,a1,n)=>Array.from({length:n+1},(_,i)=>{const a=(a0+(a1-a0)*i/n)*RAD;return [Math.cos(a)*r,Math.sin(a)*r];});
 const top=new THREE.CatmullRomCurve3([[5.9,11.3],[5,12.5],[4.8,13.8],[5.7,15],[8.4,15.7],[9.9,17],[10.2,18.4],[9.5,19.9],[7.6,21],[4.6,21.6],[0,21.8]].map(([a,b])=>new THREE.Vector3(a,b,0)),false,'centripetal').getSpacedPoints(34).map(p=>[Math.max(0,p.x),p.y]);
 k.add(lathe([...arc(R-1.1,60,12,8),...arc(R,12,60,14),...top],{c:'#1b1d21',r:0.62},{seg:52}),cyl(2.4,10,'black',{y:1}));
 k.position.set(cx,pivot,jz);g.add(k);bake(g);bakeLive(k);
 let lx=null,ly=null,ld=null;const lean=21*RAD;
 return {object:g,pins,height:33,moves:true,handles:{x:k,y:k,down:k},update(s){const x=clamp(s.x??0.5,0,1),y=clamp(s.y??0.5,0,1),dn=!!s.down;if(x===lx&&y===ly&&dn===ld)return;lx=x;ly=y;ld=dn;
  k.rotation.set((y-0.5)*2*lean,0,-(x-0.5)*2*lean);k.position.y=pivot-(dn?1.1:0);}};
}

// ---------- 4x4 membrane keypad (69 x 77 mm). Its flat tail ends in an 8-way female plug: male jumpers go in ----------
export function keypad(){
 const g=new THREE.Group(),w=69,d=76.5,cx=3.5*P,front=-12.4,x0=cx-w/2,z0=front-d,KW=15.1,KD=15.6,K=12,keys='123A456B789C*0#D';
 g.add(at(slab(roundRect(0,0,w,d,4.5),0.9,{c:'#191b1f',r:0.5}),x0,0.12,z0));
 const line=decal(w,d,x=>{x.strokeStyle='#eceff1';x.lineWidth=0.95;x.beginPath();x.roundRect(3.1,3.1,w-6.2,d-6.2,3.6);x.stroke();},{ppm:14});line.position.set(cx,1.05,z0+d/2);g.add(line);
 // tail with its eight silver conductors
 const tail=new THREE.Group();tail.add(box(20.6,0.22,6.4,{c:'#a9aeb4',r:0.5},{r:0.02}));const cond=decal(20.6,6.4,x=>{for(let i=0;i<8;i++){x.fillStyle='#bfc4c9';x.fillRect(0.55+i*P,0,1.7,6.4);x.fillStyle='rgba(70,76,84,.55)';x.fillRect(0.3+i*P,0,0.18,6.4);}},{ppm:24});cond.position.y=0.25;tail.add(cond);tail.position.set(cx,0.62,-10.6);tail.rotation.x=-0.16;g.add(tail);
 g.add(femalePlug(8,8.5,{print:names('keypad')}));
 // keys: one texture for all sixteen, one mesh each
 const tex=texture(48,48,x=>{for(let i=0;i<16;i++){const c=keys[i],a=i%4*12,b=(i>>2)*12,red=/[A-D*#]/.test(c);x.fillStyle='#f1f4f6';x.fillRect(a,b,12,12);x.fillStyle=red?'#cf281d':'#2f74cf';x.beginPath();x.roundRect(a+0.8,b+0.8,10.4,10.4,1);x.fill();ink(x,c,a+6,b+(c==='*'?7.4:6.3),c==='*'?9.4:7,'#ffffff',{weight:600});}},{ppm:20,transparent:false});
 const up=new THREE.MeshStandardMaterial({map:tex,roughness:0.42}),dark=new THREE.MeshStandardMaterial({map:tex,roughness:0.42,color:'#9fb0c4'});
 const outline=roundRect(-K/2,-K/2,K/2,K/2,1.5),map={};
 [...keys].forEach((c,i)=>{const col=i%4,row=i>>2,m=slab(outline,0.55,up,{x:cx+(col-1.5)*KW,y:1,z:z0+d/2+(row-1.5)*KD,live:true});const q=m.geometry.attributes.position,uv=m.geometry.attributes.uv;
  for(let j=0;j<q.count;j++)uv.setXY(j,(col*12+6+clamp(q.getX(j),-5.95,5.95))/48,1-(row*12+6+clamp(q.getZ(j),-5.95,5.95))/48);m.name='key '+c;g.add(m);map[c]=m;});
 bake(g);let last=null;
 return {object:g,pins:plugPins('keypad'),height:3,handles:{key:map},update(s){const c=s.key??null;if(c===last)return;const a=map[last],b=map[c];if(a){a.position.y=1;a.material=up;}if(b){b.position.y=0.6;b.material=dark;}last=c;}};
}

// ---------- KY-040 rotary encoder (board 19 x 26 mm) with a knob; 20 clicks per turn ----------
export function encoder(){
 const g=new THREE.Group(),pins={},w=19,d=26,cx=2*P,x0=cx-w/2,z0=-d-0.4,ez=-17.2,X=x=>x-x0,Z=z=>z-z0;
 g.add(at(board(w,d,'pcbBlack',x=>{pinNames(x,'encoder',x0,Z(-6),1.45);x.strokeStyle='rgba(242,246,250,.85)';x.lineWidth=0.35;x.strokeRect(X(cx-7.1),Z(ez-7.4),14.2,14);x.lineWidth=0.22;x.strokeRect(X(-1.4),Z(-3.1),13,2.7);
   ink(x,'KY-040',X(cx),Z(z0+0.95),1.25);},[[X(x0+2),Z(-8.7),1.2],[X(x0+w-2),Z(-8.7),1.2]],{ring:true}),x0,PCB0,z0),bentHeader('encoder',pins));
 // encoder body: green base, bent sheet-metal cover, threaded bushing
 g.add(box(12,3,12.4,{c:'#1f9a78',r:0.5},{x:cx,y:TOP+0.3,z:ez,r:0.3}),box(12.3,3.6,12,'steel',{x:cx,y:TOP+3.1,z:ez,r:0.45}),box(12.8,5.4,2.6,'steel',{x:cx,y:TOP+0.4,z:ez,r:0.2}),cyl(4.6,0.6,'steel',{x:cx,y:TOP+6.6,z:ez}));
 for(let i=0;i<3;i++)g.add(cyl(3.45,0.62,'tin',{x:cx,y:TOP+7.1+i*0.95,z:ez,seg:28}),cyl(3.1,0.4,'darkSteel',{x:cx,y:TOP+7.7+i*0.95,z:ez,seg:28}));
 for(const x of [-2.5,2.5])g.add(box(1,3.4,0.4,'gold',{x:cx+x,y:TOP,z:ez+6.5,r:0.1}),cyl(0.85,0.3,'tin',{x:cx+x,y:TOP,z:ez+6.9}));for(const x of [-2.5,0,2.5])g.add(box(1,3.4,0.4,'gold',{x:cx+x,y:TOP,z:ez-6.4,r:0.1}));
 for(const z of [-10.4,-13])g.add(box(1,0.5,1.7,'smd',{x:x0+1.2,y:TOP,z,r:0.05}),box(0.95,0.44,2.4,'tin',{x:x0+1.2,y:TOP,z,r:0.03}));
 // knob
 const k=new THREE.Group();k.userData.live=true;const kb={c:'#1d2025',r:0.55};
 k.add(lathe([[3.2,0.3],[7.4,0.3],[7.7,0.7],[7.5,2.2],[7,2.6],[6.75,12.6],[6.2,13.4],[0,13.4]],kb,{seg:44}),cyl(5.4,0.35,'alu',{y:13.3,seg:40}),cyl(2.9,6,'steel',{y:2}));
 for(let i=0;i<30;i++){const a=i/30*Math.PI*2;k.add(box(0.55,9.6,0.62,kb,{x:Math.cos(a)*6.95,y:2.8,z:Math.sin(a)*6.95,ry:-a,r:0.12}));}
 k.add(box(0.95,0.14,4,{c:'#e2492f',r:0.5},{y:13.62,z:-3,r:0.02}),box(0.9,8.4,0.3,'white',{y:3,z:-7.2,r:0.05}));
 const base=TOP+9.5;k.position.set(cx,base,ez);g.add(k);bake(g);bakeLive(k);
 let cur=null,ld=false;
 // clockwise (seen from above) for positive steps; the knob glides to the next click
 return {object:g,pins,height:27,handles:{steps:k,down:k},update(s,dt=0){const goal=s.steps||0;if(cur===null||!dt)cur=goal;else if(cur!==goal){cur+=(goal-cur)*Math.min(1,dt*22);if(Math.abs(goal-cur)<0.01)cur=goal;}
  const r=-(cur%20)*18*RAD;if(r!==k.rotation.y)k.rotation.y=r;const dn=!!s.down;if(dn!==ld){ld=dn;k.position.y=base-(dn?1:0);}}};
}

// ---------- DIP-16 chips: notch to the left, pin 1 at the front left ----------
const chip=(label,sub)=>()=>{const g=dip(16,label,{sub});bake(g);return {object:g,pins:{},height:5,update(){}};};
export const l293d=chip('L293D','E4 2538');
export const shift595=chip('74HC595N','2541 D');

// ---------- 9 V block (26.5 x 17.5 x 48.5 mm), standing, with snap clip and two leads ----------
export function battery9v(){
 const g=new THREE.Group(),w=26.5,d=17.5,cx=P/2,cz=-42,shape=(q)=>roundRect(-w/2+q,-d/2+q,w/2-q,d/2-q,2.6-q);
 const body={c:'#d5dae0',r:0.36,m:0.35},dark={c:'#27303d',r:0.42};
 g.add(slab(shape(0.12),0.9,'steel',{x:cx,y:0,z:cz}),smooth(slab(shape(0),31,dark,{x:cx,y:0.8,z:cz})),slab(shape(0),1,'teal',{x:cx,y:31.8,z:cz}),smooth(slab(shape(0),12.4,body,{x:cx,y:32.8,z:cz})),slab(shape(0.12),0.8,'steel',{x:cx,y:45.2,z:cz}),slab(shape(1),0.3,'black',{x:cx,y:45.9,z:cz}));
 const face=x=>{ink(x,'9 V',11,23.4,11,'#f2f5f8',{weight:700});ink(x,'ALKALINE BATTERY',11,31.2,2.1,'#c6ced8');ink(x,'6LR61',11,34.2,2.1,'#c6ced8');ink(x,'DO NOT SHORT-CIRCUIT',11,40.4,1.35,'#97a2b0');ink(x,'−',5.2,6,8,'#27303d',{weight:700});ink(x,'+',16.8,6.2,8,'#c8362c',{weight:700});};
 const fr=decal(22,44,face,{ppm:22,upright:true,x:cx,y:23.4,z:cz+d/2+0.04});g.add(fr);const bk=decal(22,44,x=>{x.save();ink(x,'9 V',11,23.4,11,'#f2f5f8',{weight:700});ink(x,'6LR61',11,31.2,2.1,'#c6ced8');ink(x,'+',5.2,6.2,8,'#c8362c',{weight:700});ink(x,'−',16.8,6,8,'#27303d',{weight:700});x.restore();},{ppm:22,upright:true,x:cx,y:23.4,z:cz-d/2-0.04});bk.rotation.y=Math.PI;g.add(bk);
 // terminals (12.7 mm apart) and the clip that is snapped on
 g.add(cyl(2.9,2.6,'steel',{x:cx+6.35,y:46.1,z:cz}),mesh(new THREE.CylinderGeometry(4.6,4.2,2.4,6),'steel',{x:cx-6.35,y:47.3,z:cz}));
 const pvc={c:'#15171b',r:0.6},stad=[];for(const s of [1,-1])for(let i=0;i<=14;i++){const a=(-90+i/14*180)*RAD;stad.push([s*(6.6+Math.cos(a)*6.3),s*Math.sin(a)*6.3]);}
 g.add(smooth(slab(stad,3.6,pvc,{x:cx,y:48.2,z:cz,bevel:0.45})),box(5.6,2.6,2.4,pvc,{x:cx,y:48.6,z:cz+7,r:0.5}));for(const s of [-1,1])g.add(cyl(4.3,0.3,pvc,{x:cx+s*6.35,y:52.2,z:cz,r2:4}));
 // both leads leave the clip at the front, swing around the right edge and come back to the coupler
 for(const [x,o,c] of [[0,-1,'#22252b'],[P,1,'#d8372f']])g.add(tube([[cx+o*1.1,49.9,cz+7.6],[cx+0.6+o,50.1,cz+10.4],[cx+7.5+o*0.5,48.6,cz+13.6-o],[cx+14.4+o*0.6,41,cz+14.2-o],[cx+16.8+o*0.9,26,cz+13.4],[cx+16.2+o*0.9,9,cz+14],[cx+13.6+o*0.8,1.6,cz+17.4+o*0.6],[cx+7+o*0.3,0.95,cz+20.4+o*0.9],[x+o*0.3+0.6,1.25,cz+22.4+o*0.6],[x,1.36,LEAD_Z+1.8]],0.75,{c,r:0.42},{steps:80,seg:8}));
 g.add(coupler());bake(g);
 return {object:g,pins:plugPins('battery9v'),height:53,update(){}};
}

export default {servo,motor,stepper,relay,joystick,keypad,encoder,l293d,shift595,battery9v};
