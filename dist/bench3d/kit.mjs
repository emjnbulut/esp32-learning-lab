// Modelling kit for the 3D bench: materials, primitives, printed surfaces, headers, chips.
// World units are millimetres. y is up; x and z follow the diagram's x and y (z points at the person).
// Models are built once per part and then baked: everything that never moves is merged per material.
import * as THREE from '../vendor/three.mjs';

export const MM=0.254;                 // one diagram unit in millimetres (10 units = one 2.54 mm pitch)
export const P=2.54;                   // breadboard pitch
export const BB_TOP=8.6;               // height of the breadboard surface above the mat

// ---------- materials (shared, never disposed) ----------
const mats=new Map();
// spec: {c:colour, r:roughness, m:metalness, e:emissive, ei:intensity, o:opacity, cc:clearcoat, side}
export function mat(spec){
 const key=typeof spec==='string'?spec:JSON.stringify(spec);
 if(mats.has(key))return mats.get(key);
 const s=typeof spec==='string'?PALETTE[spec]:spec;
 if(!s)throw new Error('Unknown material '+spec);
 const Cls=s.cc!==undefined?THREE.MeshPhysicalMaterial:THREE.MeshStandardMaterial;
 const m=new Cls({color:s.c,roughness:s.r??0.55,metalness:s.m??0});
 if(s.e!==undefined){m.emissive=new THREE.Color(s.e);m.emissiveIntensity=s.ei??1;}
 if(s.o!==undefined){m.transparent=true;m.opacity=s.o;m.depthWrite=s.dw??false;}
 if(s.cc!==undefined){m.clearcoat=s.cc;m.clearcoatRoughness=0.12;}
 if(s.side==='double')m.side=THREE.DoubleSide;
 m.name=key;
 mats.set(key,m);return m;
}
export const PALETTE={
 // plastics
 black:{c:'#17191d',r:0.5},blackMatte:{c:'#1d1f24',r:0.85},charcoal:{c:'#2b2f36',r:0.6},white:{c:'#eef0ee',r:0.45},ivory:{c:'#efeee6',r:0.62},gray:{c:'#8d949e',r:0.6},
 blue:{c:'#1f62c4',r:0.42},red:{c:'#cf3428',r:0.4},yellow:{c:'#f0b323',r:0.45},green:{c:'#2a9155',r:0.45},orange:{c:'#e9792a',r:0.45},teal:{c:'#19c3b4',r:0.4},brown:{c:'#7a4a2c',r:0.6},
 // metals
 gold:{c:'#d9b25a',r:0.28,m:1},steel:{c:'#c9ced6',r:0.32,m:1},tin:{c:'#aeb4bd',r:0.42,m:0.9},darkSteel:{c:'#5a616b',r:0.4,m:0.9},copper:{c:'#c67f4b',r:0.35,m:1},alu:{c:'#d7dbe0',r:0.48,m:0.75},
 // boards
 pcbBlue:{c:'#14539a',r:0.5},pcbGreen:{c:'#15623c',r:0.5},pcbBlack:{c:'#16191f',r:0.5},pcbRed:{c:'#a62a25',r:0.5},pcbTeal:{c:'#0d6b80',r:0.46},fr4:{c:'#b9a56c',r:0.8},
 smd:{c:'#23262c',r:0.65},ceramic:{c:'#c3a77d',r:0.55},hole:{c:'#07090c',r:0.95}
};
export const ledColors={red:'#ff3a26',green:'#28e06a',yellow:'#ffc61a',blue:'#2f7dff',white:'#f3f7ff',orange:'#ff8420'};

// ---------- geometry ----------
const geos=new Map();
const cached=(key,make)=>{if(!geos.has(key))geos.set(key,make());return geos.get(key);};
const n=(v)=>Math.round(v*1000)/1000;

export function mesh(geo,material,{x=0,y=0,z=0,rx=0,ry=0,rz=0,name,shadow=true,receive=true,live=false}={}){
 const o=new THREE.Mesh(geo,typeof material==='string'||(material&&!material.isMaterial)?mat(material):material);
 o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=shadow;o.receiveShadow=receive;if(name)o.name=name;
 if(live)o.userData.live=true;       // live meshes move or change colour: they are not merged
 return o;
}
// Box with its bottom at y (not centred): most parts stand on something. r = edge radius
export function box(w,h,d,material,o={}){
 const r=Math.min(o.r??0.25,w/2.01,h/2.01,d/2.01),seg=o.seg??(r>1?3:2);
 const geo=cached(`b${n(w)},${n(h)},${n(d)},${n(r)},${seg}`,()=>{const g=r<=0.02?new THREE.BoxGeometry(w,h,d):new THREE.RoundedBoxGeometry(w,h,d,seg,r);g.translate(0,h/2,0);return g;});
 return mesh(geo,material,o);
}
// Vertical cylinder standing on y. r2 = top radius, open = no caps
export function cyl(r,h,material,o={}){
 const s=o.seg??(r>4?40:r>1.4?24:12);
 const geo=cached(`c${n(r)},${n(o.r2??r)},${n(h)},${s},${o.open?1:0}`,()=>{const g=new THREE.CylinderGeometry(o.r2??r,r,h,s,1,!!o.open);g.translate(0,h/2,0);return g;});
 return mesh(geo,material,o);
}
// Lathe from [radius,height] points, turned around the y axis
export function lathe(points,material,o={}){
 const geo=cached('l'+points.flat().map(n).join(',')+(o.seg||32),()=>new THREE.LatheGeometry(points.map(([a,b])=>new THREE.Vector2(a,b)),o.seg??32));
 return mesh(geo,material,o);
}
export function sphere(r,material,o={}){
 const geo=cached(`s${n(r)},${o.half?1:0}`,()=>new THREE.SphereGeometry(r,28,18,0,Math.PI*2,0,o.half?Math.PI/2:Math.PI));return mesh(geo,material,o);
}
export function torus(r,t,material,o={}){return mesh(cached(`t${n(r)},${n(t)}`,()=>new THREE.TorusGeometry(r,t,10,36)),material,o);}
// Flat outline [x,z] pulled up by h, with optional holes [[x,z,r],...] and a small bevel
export function slab(outline,h,material,o={}){
 const s=new THREE.Shape(outline.map(([x,z])=>new THREE.Vector2(x,-z)));
 for(const [x,z,r] of o.holes||[]){const p=new THREE.Path();p.absarc(x,-z,r,0,Math.PI*2,true);s.holes.push(p);}
 const g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:!!o.bevel,bevelSize:o.bevel||0,bevelThickness:o.bevel||0,bevelSegments:2,curveSegments:16});
 g.rotateX(-Math.PI/2);return mesh(g,material,o);
}
export const roundRect=(x0,z0,x1,z1,r=2,seg=5)=>{const pts=[];const arc=(cx,cz,a0)=>{for(let i=0;i<=seg;i++){const a=a0+i/seg*Math.PI/2;pts.push([cx+Math.cos(a)*r,cz+Math.sin(a)*r]);}};
 arc(x1-r,z1-r,0);arc(x0+r,z1-r,Math.PI/2);arc(x0+r,z0+r,Math.PI);arc(x1-r,z0+r,Math.PI*1.5);return pts;};
// Tube along points [x,y,z]; smooth = Catmull-Rom, otherwise rounded corners of radius `bend`
export function tube(points,r,material,o={}){
 let curve;
 if(o.bend){curve=new THREE.CurvePath();const v=points.map(p=>new THREE.Vector3(...p));let from=v[0];
  for(let i=1;i<v.length-1;i++){const a=v[i-1],b=v[i],c=v[i+1],k=Math.min(o.bend,b.distanceTo(a)/2,b.distanceTo(c)/2);
   const p=b.clone().add(a.clone().sub(b).setLength(k)),q=b.clone().add(c.clone().sub(b).setLength(k));curve.add(new THREE.LineCurve3(from,p));curve.add(new THREE.QuadraticBezierCurve3(p,b,q));from=q;}
  curve.add(new THREE.LineCurve3(from,v[v.length-1]));}
 else curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),false,'centripetal');
 return mesh(new THREE.TubeGeometry(curve,o.steps??Math.max(12,points.length*8),r,o.seg??8,false),material,o);
}
export function group(...children){const g=new THREE.Group();for(const c of children.flat())if(c)g.add(c);return g;}
export function at(o,x=0,y=0,z=0,ry=0){o.position.set(x,y,z);if(ry)o.rotation.y=ry;return o;}

// ---------- printed surfaces ----------
// decal(w,d,draw): a thin horizontal print, w x d millimetres, drawn on a canvas in millimetres (0,0 = back left corner).
// The canvas is only as large as needed; text stays sharp through mipmaps and anisotropy.
let maxAniso=8;
export const setAnisotropy=v=>{maxAniso=v;};
// `once`: a name for a print that never changes; it is drawn one time and stays on the graphics card for every page.
const prints=new Map();
export function texture(w,h,draw,{ppm=14,transparent=true,srgb=true,once=''}={}){
 const name=once&&`${once},${w},${h}`;if(name&&prints.has(name))return prints.get(name);
 const c=document.createElement('canvas');c.width=Math.max(8,Math.min(4096,Math.round(w*ppm)));c.height=Math.max(8,Math.min(4096,Math.round(h*ppm)));
 const x=c.getContext('2d',{alpha:transparent});x.scale(c.width/w,c.height/h);draw(x,w,h);
 const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=maxAniso;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;if(name){t.userData.keep=true;prints.set(name,t);}return t;
}
export function decal(w,d,draw,o={}){
 const t=texture(w,d,draw,o);
 const m=new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:o.rough??0.6,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 if(o.glow){m.emissive=new THREE.Color('#fff');m.emissiveMap=t;m.emissiveIntensity=o.glow;}
 const p=mesh(cached(`p${n(w)},${n(d)}`,()=>new THREE.PlaneGeometry(w,d)),m,{shadow:false,...o});
 if(!o.upright)p.rotation.x=-Math.PI/2;    // upright decals face +z
 p.renderOrder=1;return p;
}
export function ink(x,text,px,py,size,color='#eef3f6',{align='center',weight=600,font='"Barlow Semi Condensed",Arial,sans-serif',rot=0,base='middle'}={}){
 x.save();x.translate(px,py);if(rot)x.rotate(rot);x.font=`${weight} ${size}px ${font}`;x.textAlign=align;x.textBaseline=base;x.fillStyle=color;x.fillText(text,0,0);x.restore();
}
// Circuit board: rounded slab with copper-coloured mounting holes and a silkscreen drawn in millimetres
export function pcb(w,d,color,draw,{t=1.6,r=1.6,holes=[],y=0,outline}={}){
 const g=new THREE.Group();const o=outline||roundRect(0,0,w,d,r);
 g.add(slab(o,t,color,{holes:holes.map(([x,z,q])=>[x,z,q??1.5]),y}));
 for(const [x,z,q=1.5] of holes)g.add(mesh(cached(`ring${n(q)}`,()=>{const s=new THREE.RingGeometry(q,q+0.75,24);s.rotateX(-Math.PI/2);return s;}),'gold',{x,y:y+t+0.02,z,shadow:false}));
 if(draw){const dc=decal(w,d,draw,{ppm:Math.min(26,2048/Math.max(w,d))});dc.position.set(w/2,y+t+0.03,d/2);g.add(dc);}
 return g;
}
// Copper traces for a silkscreen canvas: quiet lines in a slightly lighter mask colour
export function traces(x,lines,color='rgba(255,255,255,.13)',width=0.32){x.save();x.strokeStyle=color;x.lineWidth=width;x.lineJoin='round';x.lineCap='round';for(const l of lines){x.beginPath();l.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.stroke();const e=l[l.length-1];x.beginPath();x.arc(e[0],e[1],width*1.4,0,7);x.fillStyle=color;x.fill();}x.restore();}

// ---------- headers, chips, small parts ----------
// Female header (sockets). Returns a group; the first socket is at x=0, sockets run along +x, top at y=h.
export function socketHeader(count,{h=8.5,pitch=P,color='black'}={}){
 const g=new THREE.Group();g.add(box(count*pitch,h,pitch,color,{x:(count-1)*pitch/2,r:0.15}));
 const hole=cached('sockhole',()=>{const s=new THREE.PlaneGeometry(1.05,1.05);s.rotateX(-Math.PI/2);return s;}),rim=cached('sockrim',()=>{const s=new THREE.PlaneGeometry(1.75,1.75);s.rotateX(-Math.PI/2);return s;});
 for(let i=0;i<count;i++){g.add(mesh(rim,{c:'#2c3037',r:0.5},{x:i*pitch,y:h+0.015,shadow:false}),mesh(hole,'hole',{x:i*pitch,y:h+0.03,shadow:false}));}
 return g;
}
// Male header. dir 'down': pins go through a board into the breadboard; 'up': stand up; 'front': bent towards +z
export function pinHeader(count,{dir='down',pitch=P,len=6,color='black',plastic=true,y=0}={}){
 const g=new THREE.Group();const w=0.64;
 if(plastic)g.add(box(count*pitch-0.1,2.4,2.4,color,{x:(count-1)*pitch/2,y,r:0.3}));
 for(let i=0;i<count;i++){const x=i*pitch;
  if(dir==='down')g.add(box(w,len+2.4+1.6,w,'gold',{x,y:y-len,r:0}));
  else if(dir==='up')g.add(box(w,len+2.4,w,'gold',{x,y,r:0}));
  else{g.add(box(w,w,len+2.4,'gold',{x,y:y+0.9,z:len/2+0.4,r:0}));}}
 return g;
}
// DIP chip lying with pin 1 at x=0,z=rowGap (front left), `count` pins, rows 7.62 mm apart unless given
export function dip(count,label,{gap=7.62,len=null,sub='',legs=true,h=3.6}={}){
 const per=count/2,w=len??per*P-0.2,g=new THREE.Group(),cx=(per-1)*P/2,d=Math.max(6.2,gap-1.2);
 g.add(box(w,h,d,'smd',{x:cx,y:0.9,z:gap/2,r:0.35}));
 const t=decal(w,d,x=>{ink(x,label,w/2,d*0.42,Math.min(2.1,d*0.3),'#c9ced6');if(sub)ink(x,sub,w/2,d*0.74,1.2,'#8d949e');x.fillStyle='#0c0d10';x.beginPath();x.arc(0,d/2,1.1,-Math.PI/2,Math.PI/2);x.fill();x.fillStyle='#4a5058';x.beginPath();x.arc(1.5,d-1.2,0.45,0,7);x.fill();},{ppm:24});
 t.position.set(cx,0.9+h+0.02,gap/2);g.add(t);
 if(legs)for(let i=0;i<per;i++)for(const z of [0,gap]){g.add(box(1.2,0.25,Math.abs(d-gap)/2+0.9,'tin',{x:i*P,y:2.4,z:z?gap-0.35:0.35,r:0}),box(0.55,6.6,0.28,'tin',{x:i*P,y:-4,z,r:0}));}
 return g;
}
export function smd(w,d,h,color='smd',o={}){return box(w,h,d,color,{r:0.08,...o});}
// Tiny board LED (0805). Returns the live lens mesh; set its emissiveIntensity through glowSmd
export function boardLed(color,o={}){const m=new THREE.MeshStandardMaterial({color:'#e9ecef',emissive:new THREE.Color(color),emissiveIntensity:0,roughness:0.4});const g=new THREE.Group();g.add(box(1.1,0.5,2,'alu',{r:0.05}));const lens=box(1.05,0.55,1.1,m,{r:0.1,live:true,y:0.05,shadow:false});g.add(lens);g.position.set(o.x||0,o.y||0,o.z||0);g.userData.lens=lens;return g;}
export const glowSmd=(g,v)=>{const m=g.userData.lens.material;m.emissiveIntensity=v*3.2;};
// electrolytic can standing at y
export function canCap(r,h,{band='#20242b',body='#30343c',top='alu',x=0,y=0,z=0}={}){const g=new THREE.Group();g.add(cyl(r,h,{c:body,r:0.45},{seg:28}),cyl(r*0.9,0.12,top,{y:h}),cyl(r*1.03,0.8,{c:body,r:0.45},{y:0.25}));
 const s=mesh(new THREE.CylinderGeometry(r*1.012,r*1.012,h*0.86,16,1,true,-0.5,1),{c:band==='#20242b'?'#b9c0ca':band,r:0.6},{y:h*0.52,shadow:false});g.add(s);g.position.set(x,y,z);return g;}
export function tactSwitch(o={}){const g=new THREE.Group();g.add(box(6,3.4,6,'charcoal',{r:0.3}),box(5.6,0.35,5.6,'steel',{y:3.35,r:0.1}));for(const [a,b] of [[-2,-2],[2,-2],[-2,2],[2,2]])g.add(cyl(0.5,0.2,'black',{x:a,y:3.6,z:b}));
 const cap=cyl(1.75,1.6,o.cap||'black',{y:3.6,live:!!o.live});g.add(cap);g.userData.cap=cap;g.position.set(o.x||0,o.y||0,o.z||0);return g;}

// ---------- baking ----------
// Merge every mesh that is not `live` (nor inside a live group) per material: a part becomes a handful of draw calls.
export function bake(root){
 root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert();const byMat=new Map();const dead=[];
 (function walk(o){if(o.userData.live&&o!==root)return;if(o.isMesh){const key=o.material.uuid+(o.castShadow?'s':'')+(o.receiveShadow?'r':'')+o.renderOrder;if(!byMat.has(key))byMat.set(key,{m:o.material,s:o.castShadow,r:o.receiveShadow,ro:o.renderOrder,list:[]});byMat.get(key).list.push(o);}for(const c of o.children)walk(c);})(root);
 for(const {m,s,r,ro,list} of byMat.values()){if(list.length<2)continue;
  const gs=list.map(o=>{let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);
   if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld));return g;});
  const merged=THREE.mergeGeometries(gs,false);for(const g of gs)g.dispose();if(!merged)continue;
  const o=new THREE.Mesh(merged,m);o.castShadow=s;o.receiveShadow=r;o.renderOrder=ro;o.userData.baked=true;root.add(o);dead.push(...list);}
 for(const o of dead)o.parent?.remove(o);
 // drop groups that became empty
 (function clean(o){for(const c of [...o.children])clean(c);if(o!==root&&o.isGroup&&!o.children.length&&!o.userData.keep&&!o.userData.live)o.parent.remove(o);})(root);
 return root;
}
// Free what a model owns (cached geometries and shared materials stay)
export function dispose(root){const keep=new Set([...geos.values()]),shared=new Set([...mats.values()]);
 root.traverse(o=>{if(o.geometry&&!keep.has(o.geometry))o.geometry.dispose();const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];for(const m of ms)if(!shared.has(m)){if(!m.map?.userData.keep)m.map?.dispose();m.dispose();}if(o.isInstancedMesh)o.dispose();});}

export const lerp=(a,b,t)=>a+(b-a)*t;
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const ease={out:t=>1-Math.pow(1-t,3),inOut:t=>t<0.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,soft:t=>t*t*(3-2*t)};
export {THREE};
