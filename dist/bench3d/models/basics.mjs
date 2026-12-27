// The small parts of every kit: LEDs, resistors, buttons, knobs, buzzers, simple semiconductors.
import {THREE,P,mat,box,cyl,mesh,group,at,lathe,sphere,tube,torus,decal,ink,ledColors,bake,clamp,canCap,slab,roundRect} from '../kit.mjs';
import {bandColors} from './bands.mjs';

const LEG=6;                                     // legs reach this far below the surface (inside the breadboard)
const legMat='tin';
const leg=(x,top,z=0,r=0.27)=>cyl(r,top+LEG,legMat,{x,y:-LEG,z,seg:8});

// ---------- 5 mm LED: long leg = anode at x=0, flat side of the rim at the cathode ----------
function ledBody(color,{cx,r=2.5,h=5.2,y,diffuse=true}){
 const g=new THREE.Group(),c=new THREE.Color(color);
 const m=new THREE.MeshPhysicalMaterial({color:c,roughness:0.22,metalness:0,clearcoat:0.8,clearcoatRoughness:0.15,transparent:true,opacity:0.86,emissive:c,emissiveIntensity:0});
 const pts=[[0,0],[r+0.45,0],[r+0.45,1],[r,1.05],[r,h]];for(let i=1;i<=10;i++){const a=i/10*Math.PI/2;pts.push([Math.cos(a)*r,h+Math.sin(a)*r]);}
 const dome=lathe(pts,m,{x:cx,y,live:true});g.add(dome);
 // the two metal posts inside
 g.add(box(0.5,h*0.62,0.5,legMat,{x:cx-0.8,y:y+0.6,r:0}),box(1.5,h*0.55,0.5,legMat,{x:cx+0.6,y:y+0.6,r:0}));
 const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTexture(),color:c,transparent:true,opacity:0,depthWrite:false}));halo.scale.setScalar(24);halo.position.set(cx,y+h*0.8,0);halo.userData.live=true;halo.raycast=()=>{};g.add(halo);
 return {g,m,dome,halo,set(b,col){const v=Math.sqrt(clamp(b,0,1));if(col){m.emissive.copy(col);halo.material.color.copy(col);}m.emissiveIntensity=v*0.95;m.opacity=0.86+v*0.14;halo.material.opacity=v*0.62;halo.visible=v>0.01;}};
}
let haloTex=null;
export function haloTexture(){if(haloTex)return haloTex;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(0.18,'rgba(255,255,255,.42)');g.addColorStop(0.5,'rgba(255,255,255,.1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);haloTex=new THREE.CanvasTexture(c);haloTex.userData.keep=true;return haloTex;}
export function led(part){
 const color=ledColors[part.attrs?.color]||ledColors.red,g=new THREE.Group(),y=5.4;
 g.add(leg(0,y+0.4),leg(P,y+0.4));
 const b=ledBody(color,{cx:P/2,y});g.add(b.g);bake(g);
 return {object:g,pins:{},height:14,legs:{A:P*0+0,C:P},long:'A',update(s){b.set(s.b||0);},light:{color,x:P/2,y:y+6,z:0,value:s=>s.b||0}};
}
export function rgb(){
 const g=new THREE.Group(),y=5.4;for(let i=0;i<4;i++){const cx=1.5*P,x=i*P,inner=cx+(x-cx)*0.42;g.add(leg(x,2.2),tube([[x,2,0],[x,2.8,0],[inner,4.4,0],[inner,y+0.6,0]],0.27,legMat,{steps:10,seg:6}));}
 const b=ledBody('#e8eef4',{cx:1.5*P,y});g.add(b.g);bake(g);const col=new THREE.Color();
 return {object:g,pins:{},height:14,update(s){const r=s.r||0,gg=s.g||0,bl=s.b||0,m=Math.max(r,gg,bl);col.setRGB(Math.sqrt(r),Math.sqrt(gg)*0.92,Math.sqrt(bl));if(m>0)col.multiplyScalar(1/Math.max(col.r,col.g,col.b));b.set(m,m>0?col:undefined);},light:{x:1.5*P,y:y+6,z:0,color:'#ffffff',value:s=>Math.max(s.r||0,s.g||0,s.b||0),tint:s=>[s.r||0,s.g||0,s.b||0]}};
}
// ---------- resistor lying between two holes ----------
export function resistor(part){
 const L=(Math.max(1,Math.round(part.attrs?.span||3)))*P,g=new THREE.Group(),y=2.1,r=0.3,body=Math.min(6.3,L-1.2);
 if(L<5){ // standing resistor for neighbouring holes
  const b=resistorBody(6.2,part.attrs?.ohms);b.rotation.z=Math.PI/2;b.position.set(0,5.2,0);g.add(b,leg(0,2.4),tube([[0,8,0],[0,9.6,0],[L*0.5,10.4,0],[L,9.2,0],[L,-LEG,0]],r,legMat,{steps:20,seg:6}));bake(g);return {object:g,pins:{},height:11,update(){}};}
 const b=resistorBody(body,part.attrs?.ohms);b.position.set(L/2,y,0);g.add(b);
 g.add(tube([[0,-LEG,0],[0,y,0],[L/2-body/2+0.4,y,0]],r,legMat,{bend:0.9,steps:14,seg:6}),tube([[L,-LEG,0],[L,y,0],[L/2+body/2-0.4,y,0]],r,legMat,{bend:0.9,steps:14,seg:6}));
 bake(g);return {object:g,pins:{},height:4,update(){}};
}
function resistorBody(L,ohms=220){
 const g=new THREE.Group(),R=1.18,r=0.95,prof=[[0,-L/2],[0.7,-L/2],[R,-L/2+0.35],[R,-L/2+1.3],[r,-L/2+1.75],[r,L/2-1.75],[R,L/2-1.3],[R,L/2-0.35],[0.7,L/2],[0,L/2]];
 const body=lathe(prof,{c:'#d9bf8c',r:0.5},{seg:20});body.rotation.z=Math.PI/2;body.rotation.order='ZXY';g.add(body);
 const cols=bandColors(ohms),xs=[-L/2+0.82,-L*0.13,L*0.08,L/2-0.82];cols.forEach((c,i)=>{const rr=(i===0||i===3?R:r)+0.03;const band=mesh(new THREE.CylinderGeometry(rr,rr,0.62,20,1,true),{c,r:0.45,m:c==='#c9a227'?0.6:0},{x:xs[i],rz:Math.PI/2,shadow:false});g.add(band);});
 return g;
}
// ---------- push button across the gap (legs 5.08 x 7.62) ----------
export function button(part){
 const g=new THREE.Group(),cx=P,cz=1.5*P,cap={c:part.attrs?.cap||'#f0b323',r:0.35,cc:0.4};
 g.add(box(6.2,3.6,6.2,'charcoal',{x:cx,y:0.4,z:cz,r:0.35}),box(6,0.35,6,'steel',{x:cx,y:3.95,z:cz,r:0.08}));
 for(const [a,b] of [[-2.3,-2.3],[2.3,-2.3],[-2.3,2.3],[2.3,2.3]])g.add(cyl(0.5,0.25,'black',{x:cx+a,y:4.25,z:cz+b}));
 for(const x of [0,2*P])for(const z of [0,3*P])g.add(box(0.7,LEG+1.6,0.3,legMat,{x,y:-LEG,z,r:0}),box(0.7,0.3,Math.abs(z-cz)-2.4,legMat,{x,y:1.4,z:(z+cz+(z?3.1:-3.1))/2,r:0}));
 const k=new THREE.Group();k.userData.live=true;k.add(cyl(1.75,1.4,'black',{y:0}),cyl(3.4,2.9,cap,{y:1.2,r2:3.2}));k.position.set(cx,4.3,cz);g.add(k);bake(g);bake(k);
 return {object:g,pins:{},height:9,handles:{down:k},update(s){k.position.y=4.3-(s.down?0.9:0);}};
}
// ---------- potentiometer standing on its three legs ----------
export function pot(){
 const g=new THREE.Group(),cx=P,y=2.6;
 g.add(box(9.6,5,10.4,{c:'#1f56a8',r:0.45},{x:cx,y,z:-3.4,r:0.4}),cyl(4.3,0.7,'steel',{x:cx,y:y+5,z:-3.4,seg:36}));
 for(let i=0;i<3;i++)g.add(box(0.75,LEG+y+0.4,0.3,legMat,{x:i*P,y:-LEG,z:0,r:0}),box(0.75,0.3,2,legMat,{x:i*P,y:y+0.1,z:-0.8,r:0}));
 const k=new THREE.Group();k.userData.live=true;const knob=lathe([[0,0],[4.9,0],[5.1,0.6],[4.7,8.4],[4.2,9],[0,9]],{c:'#20242b',r:0.5},{seg:36});k.add(knob);
 for(let i=0;i<24;i++){const a=i/24*Math.PI*2;k.add(box(0.5,7,0.5,{c:'#2b3038',r:0.55},{x:Math.cos(a)*4.85,y:0.8,z:Math.sin(a)*4.85,ry:-a,r:0.1}));}
 k.add(box(0.9,0.3,4,'white',{y:8.95,z:-2.2,r:0.1}));k.position.set(cx,y+5.6,-3.4);g.add(k);bake(g);bake(k);
 return {object:g,pins:{},height:18,handles:{pos:k},update(s){k.rotation.y=(135-270*(s.pos??0.5))*Math.PI/180;}};
}
// ---------- buzzer ----------
export function buzzer(part){
 const g=new THREE.Group(),cx=P,active=part.attrs?.kind==='active';
 g.add(lathe([[0,0],[5.9,0],[6,0.3],[6,8],[5.6,8.6],[1.6,8.6],[1.4,8],[0,8]],'black',{x:cx,y:0.6,seg:44}),cyl(1.25,0.1,'hole',{x:cx,y:8.7}));
 g.add(leg(0,1),leg(2*P,1));
 const d=decal(11,11,x=>{ink(x,'+',9.1,3.4,2.6,'#d7dce2',{weight:700});if(active){x.fillStyle='#e9e6da';x.beginPath();x.arc(5.5,5.5,3.6,0,7);x.fill();ink(x,'REMOVE SEAL',5.5,5.5,0.85,'#50545b');}},{ppm:30});d.position.set(cx,9.25,0);g.add(d);
 bake(g);
 const rings=new THREE.Group();rings.userData.live=true;const rm=[];for(let i=0;i<3;i++){const m=new THREE.MeshBasicMaterial({color:'#7fe8de',transparent:true,opacity:0,depthWrite:false});const t=new THREE.Mesh(new THREE.TorusGeometry(1,0.045,6,40),m);t.rotation.x=Math.PI/2;t.position.set(cx,10,0);t.raycast=()=>{};rings.add(t);rm.push(t);}g.add(rings);let ph=0;
 return {object:g,pins:{},height:10,animated:s=>!!s.f,update(s,dt=0){const on=!!s.f;rings.visible=on;if(!on)return;ph=(ph+dt*1.1)%1;rm.forEach((t,i)=>{const q=(ph+i/3)%1;t.scale.setScalar(4+q*10);t.position.y=10+q*5;t.material.opacity=(1-q)*0.55;});}};
}
// ---------- photoresistor, thermistor, capacitor, diode, transistor, TMP36, slide switch, tilt ----------
export function photores(){
 const g=new THREE.Group(),cx=P/2,y=6;g.add(leg(0,y),leg(P,y));
 const face=decal(5,5,x=>{x.fillStyle='#e7c79a';x.beginPath();x.arc(2.5,2.5,2.45,0,7);x.fill();x.strokeStyle='#a04a2a';x.lineWidth=0.34;x.lineJoin='round';x.beginPath();for(let i=0;i<6;i++){const a=0.75+i*0.6,l=i%2?0.95:4.05;if(!i)x.moveTo(0.95,a);x.lineTo(l,a);if(i<5)x.lineTo(l,a+0.6);}x.stroke();x.fillStyle='#b9bfc7';x.beginPath();x.arc(1.25,2.5,0.34,0,7);x.arc(3.75,2.5,0.34,0,7);x.fill();},{ppm:60});
 g.add(cyl(2.55,1.9,{c:'#e2c08e',r:0.5},{x:cx,y,seg:32}));face.position.set(cx,y+1.95,0);g.add(face);const lens=cyl(2.6,0.5,{c:'#ffffff',r:0.08,o:0.22,cc:1},{x:cx,y:y+1.9,seg:32,shadow:false});g.add(lens);bake(g);
 return {object:g,pins:{},height:9,update(){},lightSpot:{x:cx,y:y+2,z:0,key:'light'}};
}
export function thermistor(){const g=new THREE.Group(),cx=P/2;g.add(leg(0,5),leg(P,5),tube([[0,4.6,0],[0.3,6,0],[cx-0.5,7.2,0]],0.27,legMat,{seg:6}),tube([[P,4.6,0],[P-0.3,6,0],[cx+0.5,7.2,0]],0.27,legMat,{seg:6}));const b=sphere(1.75,{c:'#22252b',r:0.35},{x:cx,y:8.2});b.scale.set(1,1.15,0.72);g.add(b);bake(g);return {object:g,pins:{},height:10,update(){}};}
export function capacitor(part){const g=new THREE.Group(),big=(part.attrs?.uf||100)>=220,r=big?4:2.6,h=big?11.5:7.5;g.add(leg(0,1.4),leg(P,1.4),canCap(r,h,{body:'#1d2c52',band:'#d6dbe2',x:P/2,y:1}));
 const t=decal(5,3,x=>ink(x,`${part.attrs?.uf||100}µF`,2.5,1.5,1.5,'#dfe5ec'),{ppm:40,upright:true,z:r+0.06,x:P/2,y:1+h*0.62});g.add(t);bake(g);return {object:g,pins:{},height:h+1,update(){}};}
export function diode(part){const L=Math.max(3,Math.round(part.attrs?.span||3))*P,g=new THREE.Group(),y=1.9;g.add(mesh(new THREE.CylinderGeometry(1.35,1.35,5.2,24),'smd',{x:L/2,y,rz:Math.PI/2}),mesh(new THREE.CylinderGeometry(1.38,1.38,0.8,24,1,true),{c:'#cdd3da',r:0.4},{x:L/2+1.7,y,rz:Math.PI/2}));
 g.add(tube([[0,-LEG,0],[0,y,0],[L/2-2.4,y,0]],0.36,legMat,{bend:0.9,seg:6}),tube([[L,-LEG,0],[L,y,0],[L/2+2.4,y,0]],0.36,legMat,{bend:0.9,seg:6}));bake(g);return {object:g,pins:{},height:4,update(){}};}
function to92(label,sub){const g=new THREE.Group(),y=5.6,s=new THREE.Shape();s.absarc(0,0,2.35,Math.PI*1.2,Math.PI*1.8,true);s.closePath();
 const geo=new THREE.ExtrudeGeometry(s,{depth:4.7,bevelEnabled:true,bevelSize:0.12,bevelThickness:0.12,bevelSegments:2,curveSegments:24});geo.rotateX(-Math.PI/2);g.add(mesh(geo,'smd',{x:P,y,z:0}));
 for(let i=0;i<3;i++)g.add(leg(i*P,1.6),tube([[i*P,1.4,0],[i*P,2.2,0],[P+(i-1)*1.27,4,0],[P+(i-1)*1.27,y+0.3,0]],0.27,legMat,{steps:10,seg:6}));
 g.add(decal(3.6,4,x=>{ink(x,label,1.8,1.5,1.1,'#b7bec8');ink(x,sub,1.8,2.8,0.85,'#8d949e');},{ppm:60,upright:true,x:P,y:y+2.4,z:1.56}));bake(g);return {object:g,pins:{},height:11,update(){}};}
export const tmp36=()=>to92('TMP36','GZ');
export const npn=()=>to92('PN2222','A331');
export function slideswitch(){const g=new THREE.Group();g.add(box(8.6,3.6,3.7,'steel',{x:P,y:0.6,r:0.25}),box(5.2,0.2,1.8,'black',{x:P,y:4.15,r:0.05}));for(let i=0;i<3;i++)g.add(leg(i*P,1));const k=box(1.7,3.2,1.5,'black',{y:4.1,live:true,r:0.15});g.add(k);bake(g);return {object:g,pins:{},height:8,handles:{pos:k},update(s){k.position.x=P+(s.pos?1.3:-1.3);}};}
export function tilt(){const g=new THREE.Group(),k=new THREE.Group();k.userData.live=true;k.add(cyl(2.6,11,{c:'#d3d7dc',r:0.35,m:0.8},{y:0.8}),cyl(2.62,0.8,'black',{y:0.6}),cyl(2.3,0.2,'darkSteel',{y:11.8}));k.position.set(P/2,2,0);g.add(leg(0,3),leg(P,3),k);bake(k);let a=0;return {object:g,pins:{},height:15,handles:{tilted:k},update(s){a=s.tilted?1.05:0;k.rotation.z=-a;}};}
