// The 3D workbench: shows a circuit diagram, animates parts and wires into place, lets people pick pins and holes.
// It renders on demand. World units are millimetres, see kit.mjs.
import {THREE,MM,P,BB_TOP,mat,box,cyl,mesh,bake,dispose,texture,ink,lerp,clamp,ease,setAnisotropy} from './kit.mjs';
import {buildModel} from './models/index.mjs';
import {partPins,pinsOf,boxOf,PARTS} from '../sim/circuit.mjs';
import {CATALOG,CLASSIC,WIRE_COLORS} from '../sim/catalog.mjs';

const TEAL='#2fe0cf',AMBER='#ffb547';
const info=type=>CATALOG[type]||CLASSIC[type]||{};
const isBoard=t=>t==='breadboard'||t==='breadboard-full';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const css=c=>WIRE_COLORS[c]||c||WIRE_COLORS.green;
let canDraw=null;
export const webglOK=()=>{if(canDraw===null)try{const c=document.createElement('canvas').getContext('webgl2');canDraw=!!c;c?.getExtension('WEBGL_lose_context')?.loseContext();}catch{canDraw=false;}return canDraw;};

// ---------- one renderer for every page ----------
// Starting WebGL and compiling its shaders blocks a page for up to half a second. The renderer of the last
// page is kept, together with its compiled shaders and the light of the room, and the next page takes it over.
let spare=null,quality=1;   // quality: 1 sharp; lower after the graphics card could not keep up
function takeRenderer(){
 const old=spare;spare=null;if(old&&!old.getContext().isContextLost())return old;
 const r=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
 r.toneMapping=THREE.NeutralToneMapping;r.toneMappingExposure=1.02;r.shadowMap.type=THREE.PCFShadowMap;r.shadowMap.autoUpdate=false;
 r.debug.checkShaderErrors=false;   // asking for errors waits for the compiler
 setAnisotropy(Math.min(8,r.capabilities.getMaxAnisotropy()));return r;
}
function giveRenderer(r){r.domElement.remove();if(spare||r.getContext().isContextLost()){r.dispose();r.forceContextLoss?.();}else spare=r;}
// The light of the room is baked into a file (tools/content/room.mjs): computing it blocks a first visit for up to 1.5 s.
const baked=await (async()=>{try{const a=await fetch(new URL('./room.bin',import.meta.url));if(!a.ok)return null;return new Uint16Array(await new Response(a.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());}catch{return null;}})();
const rooms=new WeakMap();
function room(r,fresh=false){if(!fresh&&rooms.has(r))return rooms.get(r);const pm=new THREE.PMREMGenerator(r);let t=null;try{t=fromFile(r,pm);}catch{}
 if(!t){const sc=new THREE.RoomEnvironment();t=pm.fromScene(sc,0.04).texture;sc.dispose?.();}rooms.set(r,t);return t;}
function fromFile(r,pm){if(!baked)return null;const [size,levels]=baked;pm._setSize(size);const t=pm._allocateTarget();if(t.width!==size||t.texture.mipmaps.length!==levels)return null;
 r.initRenderTarget(t);const gl=r.getContext(),tex=r.properties.get(t.texture).__webglTexture;if(!tex)return null;r.state.bindTexture(gl.TEXTURE_CUBE_MAP,tex);let at=2;
 const put=(k,f,m,d)=>gl.texSubImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+f,k,0,0,m,m,gl.RGBA,gl.HALF_FLOAT,d);
 for(let k=1;k<levels;k++)for(let f=0;f<6;f++){const m=size>>k,n=m*m,d=new Uint16Array(n*4);for(let c=0;c<3;c++)for(let i=0,v=0;i<n;i++){v=v+baked[at++]&65535;d[i*4+c]=v<<3;}for(let i=3;i<d.length;i+=4)d[i]=15360;put(k,f,m,d);
  if(k===1){const src=new Uint32Array(d.buffer),out=new Uint32Array(n*8);for(let y=0;y<m*2;y++)for(let x=0;x<m*2;x++){const q=(y*m*2+x)*2,o=((y>>1)*m+(x>>1))*2;out[q]=src[o];out[q+1]=src[o+1];}put(0,f,m*2,new Uint16Array(out.buffer));}}
 r.state.unbindTexture();return t.texture;}
// A compiled shader is thrown away with its last material. Ghosts and markers come and go, so keep every shader.
function keepShaders(r){for(const p of r.info.programs)if(!p.kept){p.kept=true;p.usedTimes++;}}

export class Bench{
 constructor(root,{mat:showMat=true,controls=true,background=null,shadows=true,maxRatio=2,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches}={}){
  this.root=root;this.reduced=reduced;root.classList.add('b3');
  const r=this.renderer=takeRenderer();r.shadowMap.enabled=shadows;
  this.maxRatio=maxRatio;r.domElement.style.visibility='hidden';
  // events go to a layer of this bench, not to the shared canvas
  this.canvas=document.createElement('div');this.canvas.className='b3-surface';this.canvas.tabIndex=0;this.canvas.append(r.domElement);root.append(this.canvas);
  this.overlay=document.createElement('div');this.overlay.className='b3-overlay';root.append(this.overlay);
  this.scene=new THREE.Scene();if(background)this.scene.background=new THREE.Color(background);
  this.scene.environment=room(r);this.scene.environmentIntensity=0.55;
  this.camera=new THREE.PerspectiveCamera(30,1,5,4000);
  this.world=new THREE.Group();this.scene.add(this.world);const add=this.world.add;this.world.add=(...o)=>{this.fresh=true;return add.apply(this.world,o);};
  this.setupLights();
  this.parts=new Map();this.wires=new Map();this.anims=new Set();this.labels=new Set();this.markers=[];this.state=()=>({});this.live=false;
  this.showMat=showMat;this.dirty=true;this.shadowDirty=true;this.handlers={};
  if(controls){const c=this.controls=new THREE.OrbitControls(this.camera,this.canvas);c.enableDamping=true;c.dampingFactor=0.12;c.minPolarAngle=0.02;c.maxPolarAngle=1.42;c.minDistance=45;c.maxDistance=1100;c.zoomToCursor=true;c.zoomSpeed=0.9;c.rotateSpeed=0.75;c.panSpeed=0.9;c.addEventListener('change',()=>this.invalidate());c.addEventListener('start',()=>{this.stopCamera();this.emit('camera');});}
  else{this.controls={target:V(0,0,0),update(){return false;},dispose(){},enabled:false};}
  this.ro=new ResizeObserver(()=>this.resize());this.ro.observe(root);this.resize();
  this.last=this.beat=performance.now();this.gap=16;this.skip=false;this.slow=0;this.seenOnPage=true;this.fresh=true;this.pending=null;this.loop=this.loop.bind(this);this.raf=requestAnimationFrame(this.loop);
  this.io=new IntersectionObserver(l=>{this.seenOnPage=l[l.length-1].isIntersecting;if(this.seenOnPage)this.invalidate(true);});this.io.observe(root);
  // the graphics card can be taken away (driver restart, another heavy program): draw everything again when it is back
  this.onLost=e=>{e.preventDefault();this.lost=true;this.emit('lost');};
  this.onBack=()=>{this.lost=false;this.pending=null;this.scene.environment=room(r,true);this.fresh=true;this.invalidate(true);this.emit('back');};
  r.domElement.addEventListener('webglcontextlost',this.onLost);r.domElement.addEventListener('webglcontextrestored',this.onBack);
 }
 on(k,f){(this.handlers[k]||(this.handlers[k]=new Set())).add(f);return ()=>this.handlers[k].delete(f);}
 emit(k,v){for(const f of this.handlers[k]||[])f(v);}
 invalidate(shadow=false){this.dirty=true;if(shadow)this.shadowDirty=true;}
 // ---------- light, mat ----------
 setupLights(){
  const key=this.key=new THREE.DirectionalLight('#fff4e4',2.5);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-0.0006;key.shadow.normalBias=0.35;key.shadow.radius=5;key.shadow.intensity=0.72;
  const rim=new THREE.DirectionalLight('#8fb6ff',0.9),fill=new THREE.HemisphereLight('#dfe9ff','#1a2233',0.55);rim.position.set(180,120,-260);
  this.scene.add(key,key.target,rim,fill);
  // a small pool of lamps shared by the brightest LEDs, so the shaders never have to be rebuilt
  this.lamps=Array.from({length:4},()=>{const l=new THREE.PointLight('#fff',0,95,1.7);this.scene.add(l);return l;});
 }
 buildMat(b){
  if(this.matObj){this.world.remove(this.matObj);dispose(this.matObj);this.matObj=null;}
  if(!this.showMat)return;
  const step=50,x0=Math.floor((b.min.x-110)/step)*step,x1=Math.ceil((b.max.x+110)/step)*step,z0=Math.floor((b.min.z-210)/step)*step,z1=Math.ceil((b.max.z+52)/step)*step;
  const w=x1-x0,d=z1-z0,g=new THREE.Group();
  const slabMat=new THREE.MeshStandardMaterial({color:'#1b2740',roughness:0.86});g.add(box(w,2.2,d,slabMat,{x:x0+w/2,y:-2.2,z:z0+d/2,r:1.1}));
  // the grid is one 5 cm tile that repeats; numbers and name are a narrow strip along the front edge
  const line=(x,i,a)=>{x.fillStyle=i%5?'rgba(125,155,205,.17)':'rgba(150,180,225,.4)';const q=i%5?0.22:0.36;a?x.fillRect(i*10-q/2,0,q,50):x.fillRect(0,i*10-q/2,50,q);};
  const t=texture(50,50,x=>{x.fillStyle='#1d2a45';x.fillRect(0,0,50,50);for(let i=0;i<=5;i++)line(x,i,true);for(let i=0;i<=5;i++)line(x,i,false);},{ppm:20.48,transparent:false,once:'mat'});
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  const plane=new THREE.PlaneGeometry(w-1.4,d-1.4),uv=plane.attributes.uv,pos=plane.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,(pos.getX(i)+w/2)/50,(pos.getY(i)+d/2)/50);
  const top=new THREE.Mesh(plane,new THREE.MeshStandardMaterial({map:t,roughness:0.82,metalness:0}));top.rotation.x=-Math.PI/2;top.position.set(x0+w/2,0.02,z0+d/2);top.receiveShadow=true;g.add(top);
  const sw=w-1.4,edge=texture(sw,10,x=>{x.translate(-0.7,0.7);
   for(let i=1;i<w;i++){x.fillStyle='rgba(170,196,236,.55)';x.fillRect(i,10-(i%10?i%5?1.4:2.2:3.2),0.16,4);}
   for(let i=0;i<w/50;i++)ink(x,String(i*5),i*50+1.6,5,2.6,'rgba(190,212,245,.7)',{align:'left',weight:500});
   ink(x,'PIN BY PIN LAB',w-5,2.8,4.4,'rgba(200,220,250,.6)',{align:'right',weight:700});
  },{ppm:Math.min(12,4096/w),once:'edge'});
  const strip=new THREE.Mesh(new THREE.PlaneGeometry(sw,10),new THREE.MeshStandardMaterial({map:edge,roughness:0.82,metalness:0,transparent:true,depthWrite:false}));strip.rotation.x=-Math.PI/2;strip.position.set(x0+w/2,0.05,z1-0.7-5);strip.receiveShadow=true;g.add(strip);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(w*3,d*4),new THREE.ShadowMaterial({opacity:0.4}));floor.rotation.x=-Math.PI/2;floor.position.set(x0+w/2,-2.25,z0+d/2);floor.receiveShadow=true;g.add(floor);
  this.matBox=new THREE.Box3(V(x0,-2,z0),V(x1,0,z1));this.matObj=g;this.world.add(g);
 }
 aimLights(b){const c=b.getCenter(V(0,0,0)),s=Math.max(70,b.getSize(V(0,0,0)).length()*0.62);const k=this.key;k.target.position.copy(c);k.position.set(c.x-s*0.75,c.y+s*1.9,c.z+s*0.35);const q=k.shadow.camera;q.left=-s;q.right=s;q.top=s;q.bottom=-s;q.near=1;q.far=s*4.4;q.updateProjectionMatrix();k.target.updateMatrixWorld();this.shadowDirty=true;}
 // ---------- diagram ----------
 // parts/wires: optional sets of ids that are visible from the start (others can be placed later)
 setDiagram(diagram,{parts=null,wires=null}={}){
  for(const id of [...this.parts.keys()])this.removePart(id);for(const id of [...this.wires.keys()])this.removeWire(id);
  this.diagram=diagram;this.index();
  for(const p of diagram.parts)if(!parts||parts.has(p.id))this.addPart(p);
  diagram.wires.forEach((w,i)=>{const id=w.id||'w'+i;if(!wires||wires.has(id))this.addWire({...w,id});});
  const b=this.fullBounds();this.buildMat(b);this.aimLights(b);this.pinCache=null;this.invalidate(true);
 }
 // the finished circuit, also when only some of it is on the bench: the mat and the light stay where they are
 fullBounds(){const b=new THREE.Box3();for(const p of this.diagram.parts)b.union(this.partBox(p));return b;}
 index(){this.holeMap=new Map();for(const p of this.diagram.parts)if(isBoard(p.type))for(const q of partPins(p))this.holeMap.set(Math.round(q.x)+','+Math.round(q.y),{bb:p,name:q.name});}
 onBoard(p){return partPins(p).some(q=>this.holeMap.has(Math.round(q.x)+','+Math.round(q.y)));}
 surface(p){if(isBoard(p.type))return 0;if(this.onBoard(p))return BB_TOP;return info(p.type).seat==='bb'?6.1:0;}
 makeModel(p){const m=buildModel(p,isBoard(p.type)?{holes:pinsOf(p).map(([n,x,y])=>({name:n,x,y}))}:{});m.object.userData.partId=p.id;return m;}
 pose(m,p,lift=0){m.object.position.set(p.x*MM,this.surface(p)+lift,p.y*MM);m.object.rotation.y=-(p.rot||0)*Math.PI/180;m.object.updateMatrixWorld(true);}
 addPart(p){this.removePart(p.id);const m=this.makeModel(p);this.pose(m,p);this.world.add(m.object);this.parts.set(p.id,{part:p,model:m});try{m.update(this.state(p.id)||{},0);}catch{}this.invalidate(true);return m;}
 removePart(id){const e=this.parts.get(id);if(!e)return;this.world.remove(e.model.object);dispose(e.model.object);this.parts.delete(id);this.invalidate(true);}
 movePart(id){const e=this.parts.get(id);if(!e)return;this.pose(e.model,e.part);for(const w of this.wires.values())if(w.wire.a.startsWith(id+':')||w.wire.b.startsWith(id+':'))this.addWire(w.wire);this.invalidate(true);}
 // after edits by hand: new hole positions, wires that follow, a mat that is large enough
 rewire(){this.index();this.pinCache=null;for(const w of [...this.wires.values()])this.addWire(w.wire);this.fitMat();}
 fitMat(){const b=this.fullBounds();if(this.matBox&&(b.min.x<this.matBox.min.x+12||b.max.x>this.matBox.max.x-12||b.min.z<this.matBox.min.z+12||b.max.z>this.matBox.max.z-12)){this.buildMat(b);}this.aimLights(b);this.invalidate(true);}
 bounds(ids=null,wires=false){const b=new THREE.Box3();const list=ids?ids.map(i=>this.parts.get(i)).filter(Boolean):[...this.parts.values()];
  if(list.length)for(const e of list)b.union(this.partBox(e.part));
  else for(const p of this.diagram.parts)b.union(this.partBox(p));
  if(wires)for(const w of this.wires.values())b.expandByObject(w.object);return b;}
 partBox(p){const [x0,y0,x1,y1]=boxOf(p);const a=-(p.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),b=new THREE.Box3(),y=this.surface(p),h=this.parts.get(p.id)?.model.height??(info(p.type).seat==='bb'?14:10);
  for(const [x,z] of [[x0,y0],[x1,y0],[x0,y1],[x1,y1]])for(const yy of [y,y+h])b.expandByPoint(V((p.x+x*c+z*s)*MM,yy,(p.y-x*s+z*c)*MM));return b;}
 // where a wire ends: {pos,dir,kind}. kind: hole | socket (takes a male pin), post (takes a female end), leg
 anchor(key){const i=key.lastIndexOf(':'),id=key.slice(0,i),name=key.slice(i+1),p=this.diagram.parts.find(q=>q.id===id);if(!p)return null;
  const pin=partPins(p).find(q=>q.name===name);if(!pin)return null;
  if(isBoard(p.type))return {pos:V(pin.x*MM,BB_TOP,pin.y*MM),dir:V(0,1,0),kind:'hole'};
  const e=this.parts.get(id);let mp=e?.model.pins?.[name],obj=e?.model.object;
  if(!e){const m=this.makeModel(p);this.pose(m,p);mp=m.pins?.[name];obj=m.object;if(mp){const r={pos:V(mp.x,mp.y,mp.z).applyMatrix4(obj.matrixWorld),dir:V(...mp.dir).applyAxisAngle(V(0,1,0),obj.rotation.y),kind:mp.kind};dispose(m.object);return r;}dispose(m.object);}
  if(mp)return {pos:V(mp.x,mp.y,mp.z).applyMatrix4(obj.matrixWorld),dir:V(...mp.dir).applyAxisAngle(V(0,1,0),obj.rotation.y).normalize(),kind:mp.kind};
  return {pos:V(pin.x*MM,this.surface(p)+0.6,pin.y*MM),dir:V(0,1,0),kind:'leg'};}
 // ---------- wires ----------
 wireCurve(A,B,seed=0,sag=1){
  const flat=A.kind==='hole'&&B.kind==='hole'&&A.pos.distanceTo(B.pos)<34;
  if(flat){const y=BB_TOP+1.15;return {flat:true,pts:[[A.pos.x,BB_TOP-4,A.pos.z],[A.pos.x,y,A.pos.z],[B.pos.x,y,B.pos.z],[B.pos.x,BB_TOP-4,B.pos.z]]};}
  const up=k=>k.kind==='post'?13:9.5;const a=A.pos.clone().addScaledVector(A.dir,up(A)),b=B.pos.clone().addScaledVector(B.dir,up(B)),D=a.distanceTo(b);
  const h=clamp(7+D*0.25,11,38)*sag,side=V(b.z-a.z,0,a.x-b.x).normalize().multiplyScalar(((seed*7)%5-2)*1.5);
  const bend=(k,q)=>{const v=q.clone().addScaledVector(k.dir,h);if(k.dir.y<0.5)v.y+=h*0.35;return v.add(side);};
  return {flat:false,a,b,curve:new THREE.CubicBezierCurve3(a,bend(A,a),bend(B,b),b)};}
 plug(k,color){const g=new THREE.Group();
  if(k.kind==='post'){g.add(box(2.45,13.6,2.45,'black',{y:-0.8,r:0.25}),box(1.1,4,0.12,'steel',{y:6,z:1.2,r:0}));}
  else if(k.kind==='leg'){g.add(cyl(0.9,3,'steel',{y:0}),cyl(1.2,6.5,'black',{y:3}));}
  else g.add(cyl(0.34,7,'gold',{y:-5.2,seg:8}),box(2.2,8.6,2.2,'black',{y:1.4,r:0.25}));
  void color;return g;}
 buildWire(A,B,color,{seed=0,sag=1}={}){
  const g=new THREE.Group(),c=css(color),m=mat({c,r:0.42}),w=this.wireCurve(A,B,seed,sag);
  if(w.flat){const p=w.pts,path=new THREE.CurvePath(),v=p.map(q=>V(...q)),k=1;const l=v[2].clone().sub(v[1]).normalize();
   path.add(new THREE.LineCurve3(v[0],v[1].clone().add(V(0,-k,0))));path.add(new THREE.QuadraticBezierCurve3(v[1].clone().add(V(0,-k,0)),v[1],v[1].clone().addScaledVector(l,k)));path.add(new THREE.LineCurve3(v[1].clone().addScaledVector(l,k),v[2].clone().addScaledVector(l,-k)));path.add(new THREE.QuadraticBezierCurve3(v[2].clone().addScaledVector(l,-k),v[2],v[2].clone().add(V(0,-k,0))));path.add(new THREE.LineCurve3(v[2].clone().add(V(0,-k,0)),v[3]));
   g.add(mesh(new THREE.TubeGeometry(path,40,0.34,6),'tin',{}));
   const a=v[1].clone().addScaledVector(l,0.7),b=v[2].clone().addScaledVector(l,-0.7);const cover=mesh(new THREE.TubeGeometry(new THREE.LineCurve3(a,b),1,0.82,10),m,{});g.add(cover);
   g.userData.path=new THREE.LineCurve3(v[1],v[2]);g.userData.r=0.82;}
  else{g.add(mesh(new THREE.TubeGeometry(w.curve,44,0.78,8),m,{}));
   for(const [k,q] of [[A,w.a],[B,w.b]]){void q;const pl=this.plug(k,c);pl.position.copy(k.pos);pl.quaternion.setFromUnitVectors(V(0,1,0),k.dir);g.add(pl);}
   g.userData.path=w.curve;g.userData.r=0.78;}
  bake(g);return g;}
 seed(id){let h=0;for(const c of String(id))h=(h*31+c.charCodeAt(0))>>>0;return h%97;}
 addWire(w){this.removeWire(w.id);const A=this.anchor(w.a),B=this.anchor(w.b);if(!A||!B)return null;const o=this.buildWire(A,B,w.color,{seed:this.seed(w.id)});o.userData.wireId=w.id;this.world.add(o);this.wires.set(w.id,{wire:w,object:o});this.invalidate(true);return o;}
 removeWire(id){const e=this.wires.get(id);if(!e)return;this.world.remove(e.object);dispose(e.object);this.wires.delete(id);this.invalidate(true);}
 // ---------- USB cable ----------
 usb(on,{animate=false}={}){
  const e=[...this.parts.values()].find(q=>q.model.usb);if(this.usbObj){this.world.remove(this.usbObj);dispose(this.usbObj);this.usbObj=null;}
  if(!on||!e){this.invalidate(true);return Promise.resolve();}
  const u=e.model.usb,o=e.model.object,p=V(u.x,u.y,u.z).applyMatrix4(o.matrixWorld),d=V(...u.dir).applyAxisAngle(V(0,1,0),o.rotation.y).normalize();
  const g=new THREE.Group(),sz=u.kind==='B'?[11,10,17]:[10.5,7,15];
  const plug=new THREE.Group();plug.add(box(sz[0],sz[1],sz[2],'charcoal',{y:-sz[1]/2,z:sz[2]/2+1.2,r:1.6}),box(sz[0]*0.72,sz[1]*0.62,6,'steel',{y:-sz[1]*0.31,z:-1.2,r:0.4}),mesh(new THREE.CylinderGeometry(1.8,2.6,8,16),'charcoal',{z:sz[2]+5,rx:Math.PI/2}));
  const q=new THREE.Quaternion().setFromUnitVectors(V(0,0,1),d);plug.quaternion.copy(q);plug.position.copy(p);g.add(plug);
  const s=p.clone().addScaledVector(d,sz[2]+8),end=this.matBox||new THREE.Box3(p,p),side=V(-d.z,0,d.x);
  const far=s.clone().addScaledVector(d,190).addScaledVector(side,34);far.y=2.2;const pts=[s,s.clone().addScaledVector(d,14),s.clone().addScaledVector(d,46).addScaledVector(side,5).setY(2.2),s.clone().addScaledVector(d,104).addScaledVector(side,-9).setY(2.2),far];void end;
  g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),60,2,10),'charcoal',{}));bake(g);this.usbObj=g;this.world.add(g);this.invalidate(true);
  if(!animate||this.reduced)return Promise.resolve();
  const off=d.clone().multiplyScalar(34);return this.tween(900,t=>{g.position.copy(off).multiplyScalar(1-ease.inOut(t));this.shadowDirty=true;}).then(()=>this.emit('plug'));
 }
 // ---------- animation ----------
 tween(ms,f){return new Promise(done=>{const a={t:0,ms:Math.max(1,ms),f,done};this.anims.add(a);f(0);this.invalidate();a.cancel=()=>{this.anims.delete(a);done(false);};});}
 // Bring a part from above the bench into its holes
 async placePart(p,{ms=1500,from=null}={}){
  const m=this.addPart(p);if(this.reduced)return;const o=m.object,end=o.position.clone(),bb=isBoard(p.type)||info(p.type).seat==='mat';
  const start=from||end.clone().add(V(bb?0:-26,bb?60:52,bb?34:30)),hover=end.clone().add(V(0,bb?16:13,0));
  await this.tween(ms*0.62,t=>{const k=ease.inOut(t);o.position.lerpVectors(start,hover,k);o.scale.setScalar(lerp(0.6,1,Math.min(1,k*1.8)));this.shadowDirty=true;});
  await this.tween(ms*0.38,t=>{o.position.lerpVectors(hover,end,ease.out(t));this.shadowDirty=true;});o.position.copy(end);this.emit('click',{kind:'part',id:p.id});}
 async drawWire(w,{ms=1500}={}){
  if(this.reduced){this.addWire(w);return;}
  const A=this.anchor(w.a),B=this.anchor(w.b);if(!A||!B)return;const seed=this.seed(w.id);let cur=null;const show=o=>{if(cur){this.world.remove(cur);dispose(cur);}cur=o;if(o)this.world.add(o);this.shadowDirty=true;};
  const lift=(k,h)=>({...k,kind:k.kind==='hole'?'hole*':k.kind,pos:k.pos.clone().addScaledVector(k.dir,h)});
  const near=(k,h)=>lift({...B,pos:k.pos.clone().add(V(12,0,9)),dir:V(0,1,0)},h);
  await this.tween(ms*0.24,t=>show(this.buildWire(lift(A,16*(1-ease.out(t))),near(A,24),w.color,{seed})));this.emit('click',{kind:'wire',id:w.id,end:'a'});
  const from=near(A,24);await this.tween(ms*0.5,t=>{const k=ease.inOut(t),e=lift(B,16);e.pos.lerpVectors(from.pos,e.pos,k);e.pos.y+=Math.sin(k*Math.PI)*14;e.dir=from.dir.clone().lerp(B.dir,k).normalize();show(this.buildWire(lift(A,0),e,w.color,{seed}));});
  await this.tween(ms*0.26,t=>show(this.buildWire(lift(A,0),lift(B,16*(1-ease.out(t))),w.color,{seed})));
  show(null);this.addWire(w);this.emit('click',{kind:'wire',id:w.id,end:'b'});}
 // ---------- ghosts, markers, glow, labels ----------
 ghostMaterial(color=TEAL,o=0.3){return new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:0.45,transparent:true,opacity:o,depthWrite:false,roughness:0.6});}
 ghost(p,on=true){this.ghosts=this.ghosts||new Map();const old=this.ghosts.get(p.id);if(old){this.world.remove(old);dispose(old);this.ghosts.delete(p.id);}
  if(on){const m=this.makeModel(p),gm=this.ghostMaterial();m.object.traverse(c=>{if(c.isSprite){c.visible=false;return;}if(c.isMesh){c.material=gm;c.castShadow=false;c.receiveShadow=false;c.renderOrder=3;}});this.pose(m,p);m.object.raycast=()=>{};this.world.add(m.object);this.ghosts.set(p.id,m.object);}this.invalidate();}
 ghostWire(w,on=true){this.ghosts=this.ghosts||new Map();const key='wire:'+w.id,old=this.ghosts.get(key);if(old){this.world.remove(old);dispose(old);this.ghosts.delete(key);}
  if(on){const A=this.anchor(w.a),B=this.anchor(w.b);if(A&&B){const o=this.buildWire(A,B,w.color,{seed:this.seed(w.id)}),gm=this.ghostMaterial(css(w.color),0.32);o.traverse(c=>{if(c.isMesh){c.material=gm;c.castShadow=false;c.renderOrder=3;}});this.world.add(o);this.ghosts.set(key,o);}}this.invalidate();}
 clearGhosts(){for(const o of this.ghosts?.values()||[]){this.world.remove(o);dispose(o);}this.ghosts?.clear();this.invalidate();}
 // ring and light column on a pin or hole, with a text chip
 mark(key,text='',{color=TEAL,strong=true}={}){const a=this.anchor(key);if(!a)return null;const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color,transparent:true,opacity:0.95,depthTest:false});
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.55,0.24,8,28),m);ring.rotation.x=Math.PI/2;ring.renderOrder=6;g.add(ring);
  if(strong){const cm=new THREE.MeshBasicMaterial({color,transparent:true,opacity:0.5,side:THREE.DoubleSide,depthWrite:false,map:columnTexture()});const col=new THREE.Mesh(new THREE.CylinderGeometry(1.15,1.15,18,20,1,true),cm);col.position.y=9;col.renderOrder=5;g.add(col);}
  g.position.copy(a.pos).addScaledVector(a.dir,0.25);g.quaternion.setFromUnitVectors(V(0,1,0),a.dir);g.traverse(o=>o.raycast=()=>{});this.world.add(g);
  const lab=text?this.label(a.pos.clone().addScaledVector(a.dir,strong?19:7),text,{cls:'mark',color}):null;const it={g,lab,ring,key};this.markers.push(it);this.invalidate();return it;}
 clearMarks(){for(const m of this.markers){this.world.remove(m.g);dispose(m.g);m.lab?.remove();}this.markers=[];this.invalidate();}
 // show the holes that are joined inside the breadboard
 strip(keys,color=TEAL){this.clearStrip();if(!keys?.length)return;const g=new THREE.Group(),pts=keys.map(k=>this.anchor(k)?.pos).filter(Boolean);if(!pts.length)return;const b=new THREE.Box3().setFromPoints(pts),s=b.getSize(V(0,0,0)),c=b.getCenter(V(0,0,0));
  const m=new THREE.MeshBasicMaterial({color,transparent:true,opacity:0.4,depthWrite:false});const o=new THREE.Mesh(new THREE.BoxGeometry(s.x+2.1,0.3,s.z+2.1),m);o.position.set(c.x,BB_TOP+0.25,c.z);o.raycast=()=>{};g.add(o);this.stripObj=g;this.world.add(g);this.invalidate();}
 clearStrip(){if(this.stripObj){this.world.remove(this.stripObj);dispose(this.stripObj);this.stripObj=null;this.invalidate();}}
 // soft light patch under parts that a text is about
 focusGlow(ids=[],color=AMBER){this.glows=this.glows||[];for(const o of this.glows){this.world.remove(o);o.geometry.dispose();o.material.dispose();}this.glows=[];
  for(const id of ids){const e=this.parts.get(id);if(e){const b=this.partBox(e.part),s=b.getSize(V(0,0,0)),c=b.getCenter(V(0,0,0)),m=new THREE.Mesh(new THREE.PlaneGeometry(s.x+16,s.z+16),new THREE.MeshBasicMaterial({map:glowTexture(),color,transparent:true,opacity:0.85,depthWrite:false,blending:THREE.AdditiveBlending}));m.rotation.x=-Math.PI/2;m.position.set(c.x,this.surface(e.part)+0.15,c.z);m.raycast=()=>{};m.renderOrder=2;this.world.add(m);this.glows.push(m);}
   const w=this.wires.get(id);if(w){const o=new THREE.Mesh(new THREE.TubeGeometry(w.object.userData.path,40,w.object.userData.r+0.55,8),new THREE.MeshBasicMaterial({color,transparent:true,opacity:0.55,depthWrite:false}));o.raycast=()=>{};this.world.add(o);this.glows.push(o);}}
  this.invalidate();}
 label(pos,text,{cls='',color='',html=false}={}){const el=document.createElement('div');el.className='b3-label '+cls;if(color)el.style.setProperty('--c',color);if(html)el.innerHTML=text;else el.textContent=text;this.overlay.append(el);const it={el,pos:pos.clone?pos.clone():V(...pos),remove:()=>{el.remove();this.labels.delete(it);},move:p=>{it.pos.copy(p);this.invalidate();}};this.labels.add(it);this.invalidate();return it;}
 partLabel(id,text,o={}){const e=this.parts.get(id);if(!e)return null;const b=this.partBox(e.part),c=b.getCenter(V(0,0,0));return this.label(V(c.x,b.max.y+3,c.z),text,o);}
 // ---------- camera ----------
 stopCamera(){this.cam?.cancel();this.cam=null;}
 // look at a set of parts (or everything). az: degrees around, el: degrees above the bench
 fitView(box3,{az=0,el=52,pad=1.08}={}){const c=box3.getCenter(V(0,0,0)),dir=V(Math.sin(az*Math.PI/180)*Math.cos(el*Math.PI/180),Math.sin(el*Math.PI/180),Math.cos(az*Math.PI/180)*Math.cos(el*Math.PI/180));
  const cam=this.camera,right=V(0,1,0).cross(dir).normalize(),up=dir.clone().cross(right).normalize(),tv=Math.tan(cam.fov*Math.PI/360),th=tv*cam.aspect;let d=0;
  for(const x of [box3.min.x,box3.max.x])for(const y of [box3.min.y,box3.max.y])for(const z of [box3.min.z,box3.max.z]){const q=V(x,y,z).sub(c),depth=q.dot(dir);d=Math.max(d,Math.abs(q.dot(right))/th+depth,Math.abs(q.dot(up))/tv+depth);}
  return {target:c,pos:c.clone().addScaledVector(dir,Math.max(48,d*pad))};}
 look(box3,o={}){const v=this.fitView(box3,o);return this.flyTo(v.pos,v.target,o.ms??900);}
 frame(ids=null,o={}){const b=ids?.length?this.bounds(ids):this.fullBounds();if(o.min){const c=b.getCenter(V(0,0,0)),s=b.getSize(V(0,0,0));b.setFromCenterAndSize(c,V(Math.max(s.x,o.min),s.y,Math.max(s.z,o.min*0.62)));}return this.look(b,o);}
 // close-up of some pins and parts, never closer than min millimetres
 closeUp({parts=[],pins=[]},{min=62,...o}={}){const b=new THREE.Box3();for(const id of parts){const p=this.diagram.parts.find(q=>q.id===id);if(p)b.union(this.partBox(p));}for(const k of pins){const a=this.anchor(k);if(a)b.expandByPoint(a.pos).expandByPoint(a.pos.clone().addScaledVector(a.dir,12));}if(b.isEmpty())return this.frame(null,o);
  const c=b.getCenter(V(0,0,0)),s=b.getSize(V(0,0,0));b.setFromCenterAndSize(c,V(Math.max(s.x*1.12,min),s.y,Math.max(s.z*1.12,min*0.6)));return this.look(b,o);}
 flyTo(pos,target,ms=900){this.stopCamera();const c=this.camera,p0=c.position.clone(),t0=this.controls.target.clone();if(ms<=0||this.reduced){c.position.copy(pos);this.controls.target.copy(target);c.lookAt(target);this.controls.update();this.invalidate();return Promise.resolve();}
  const s0=new THREE.Spherical().setFromVector3(p0.clone().sub(t0)),s1=new THREE.Spherical().setFromVector3(pos.clone().sub(target));let dt=s1.theta-s0.theta;if(dt>Math.PI)dt-=Math.PI*2;if(dt<-Math.PI)dt+=Math.PI*2;const q=new THREE.Spherical();
  const p=this.tween(ms,t=>{const k=ease.inOut(t);this.controls.target.lerpVectors(t0,target,k);q.set(Math.exp(lerp(Math.log(s0.radius),Math.log(s1.radius),k)),lerp(s0.phi,s1.phi,k),s0.theta+dt*k);c.position.setFromSpherical(q).add(this.controls.target);c.lookAt(this.controls.target);});this.cam=[...this.anims].pop();return p;}
 orbit(speed=0){this.spin=speed;this.invalidate();}
 // ---------- picking ----------
 ray(e){const r=this.canvas.getBoundingClientRect();this._rc=this._rc||new THREE.Raycaster();this._rc.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:-(e.clientY-r.top)/r.height*2+1},this.camera);return this._rc;}
 pickPart(e){const hit=this.ray(e).intersectObjects([...this.parts.values()].map(q=>q.model.object),true).find(h=>h.object.visible&&!h.object.isSprite);if(!hit)return null;let o=hit.object;while(o&&!o.userData.partId)o=o.parent;return o?{id:o.userData.partId,point:hit.point,object:hit.object}:null;}
 pickWire(e){const h=this.ray(e).intersectObjects([...this.wires.values()].map(q=>q.object),true)[0];if(!h)return null;let o=h.object;while(o&&!o.userData.wireId)o=o.parent;return o?{id:o.userData.wireId,distance:h.distance}:null;}
 pointOn(e,y=BB_TOP){const p=V(0,0,0);return this.ray(e).ray.intersectPlane(new THREE.Plane(V(0,1,0),-y),p)?p:null;}
 screen(pos){const p=pos.clone().project(this.camera),r=this.canvas.getBoundingClientRect();return {x:r.left+(p.x+1)/2*r.width,y:r.top+(1-p.y)/2*r.height,behind:p.z>1};}
 allPins(){const out=[];for(const p of this.diagram.parts){if(!isBoard(p.type)&&!this.parts.has(p.id))continue;for(const q of partPins(p)){const key=p.id+':'+q.name;const a=this.anchor(key);if(a)out.push({key,part:p,name:q.name,a,dx:q.x,dy:q.y});}}return out;}
 pinAt(e,max=16){if(!this.pinCache||this.pinCacheN!==this.parts.size+'/'+this.diagram.parts.length){this.pinCache=this.allPins();this.pinCacheN=this.parts.size+'/'+this.diagram.parts.length;}
  let best=null,bd=max;for(const q of this.pinCache){const s=this.screen(q.a.pos);if(s.behind)continue;let d=Math.hypot(s.x-e.clientX,s.y-e.clientY);if(isBoard(q.part.type))d+=0.5;if(d<bd){bd=d;best=q;}}return best;}
 pinScreen(key){const a=this.anchor(key);return a?this.screen(a.pos):null;}
 forgetPins(){this.pinCache=null;}
 // ---------- frame ----------
 resize(){const w=this.root.clientWidth,h=this.root.clientHeight;if(!w||!h)return;this.fit(w,h);this.camera.aspect=w/h;if(this.shift)this.camera.setViewOffset(w,h,-this.shift[0]*w,-this.shift[1]*h,w,h);else this.camera.clearViewOffset();this.camera.updateProjectionMatrix();this.w=w;this.h=h;this.invalidate();this.emit('resize');}
 // sharpness: the screen's own, but never more than about 3.7 million points
 fit(w,h){this.ratio=Math.max(0.6,Math.min(devicePixelRatio||1,this.maxRatio,Math.sqrt(3.7e6/(w*h)))*quality);const r=this.renderer,v=r.getSize(new THREE.Vector2());if(v.x!==w||v.y!==h||r.getPixelRatio()!==this.ratio)r.setDrawingBufferSize(w,h,this.ratio);}
 // move the picture away from the middle, for pages with text over the bench (parts of the width and height)
 setShift(x,y=0){this.shift=x||y?[x,y]:null;this.resize();}
 loop(now){this.raf=requestAnimationFrame(this.loop);
  // fast screens (120 Hz and more): every second picture is enough and halves the work
  this.gap+=(Math.min(40,now-this.beat)-this.gap)*0.1;this.beat=now;this.skip=this.gap<9.5&&!this.skip;if(this.skip)return;
  // movements keep their real length on a slow computer; the simulation takes at most 0.1 s at a time
  const real=Math.min(0.4,(now-this.last)/1000),dt=Math.min(0.1,real);this.last=now;if(!this.w)return;
  this.emit('tick',dt);
  for(const a of [...this.anims]){a.t+=real*1000;const k=Math.min(1,a.t/a.ms);a.f(k);this.dirty=true;if(k>=1){this.anims.delete(a);a.done(true);}}
  if(this.spin){const o=this.camera.position.clone().sub(this.controls.target).applyAxisAngle(V(0,1,0),this.spin*dt);this.camera.position.copy(this.controls.target).add(o);this.camera.lookAt(this.controls.target);this.dirty=true;}
  if(!this.cam||!this.anims.has(this.cam)){if(this.controls.update())this.dirty=true;}
  if(this.live){for(const e of this.parts.values()){const s=this.state(e.part.id);if(s){e.model.update(s,dt);}}this.updateLamps();this.flow?.(dt);this.dirty=true;}
  if(this.markers.length&&!this.reduced){const k=1+Math.sin(now/420)*0.09;for(const m of this.markers)m.ring.scale.setScalar(k);this.dirty=true;}
  if(!this.dirty||this.lost||!this.seenOnPage||!this.ready(now))return;this.dirty=false;this.renderer.shadowMap.needsUpdate=this.shadowDirty||(this.live&&this.movingShadow);this.shadowDirty=false;
  this.renderer.render(this.scene,this.camera);keepShaders(this.renderer);this.placeLabels();if(!this.shown){this.shown=true;this.renderer.domElement.style.visibility='';}
  // slow graphics: draw fewer points instead of dropping pictures
  if(dt>0.03&&(this.live||this.anims.size))this.slow++;else this.slow=Math.max(0,this.slow-0.5);
  if(this.slow>24&&quality>0.55){quality*=0.8;this.slow=0;this.resize();}}
 // New materials are compiled beside the page; until they are ready the last picture stays, so nothing freezes
 ready(now){
  if(this.fresh){this.fresh=false;this.pending={list:this.renderer.compile(this.scene,this.camera),until:now+4000};}
  if(!this.pending)return true;
  if(now<this.pending.until)for(const m of this.pending.list){const p=this.renderer.properties.get(m).currentProgram;if(p&&!p.isReady())return false;this.pending.list.delete(m);}
  this.pending=null;return true;}
 placeLabels(){const done=[];const list=[...this.labels].map(l=>{const p=l.pos.clone().project(this.camera);return {l,x:(p.x+1)/2*this.w,y:(1-p.y)/2*this.h,vis:p.z<1&&Math.abs(p.x)<1.1&&Math.abs(p.y)<1.1};}).sort((a,b)=>b.y-a.y||a.x-b.x);
  for(const q of list){const {l}=q;l.el.style.display=q.vis?'':'none';if(!q.vis)continue;if(l.wide===undefined||l.text!==l.el.textContent){l.text=l.el.textContent;l.wide=l.el.offsetWidth;l.high=l.el.offsetHeight;}
   const w=l.wide/2+3,h=l.high+3;q.x=clamp(q.x,w,this.w-w);if(!l.el.classList.contains('tip'))for(let k=0;k<6;k++){const hit=done.find(o=>Math.abs(o.x-q.x)<o.w+w&&q.y>o.y-o.h&&q.y-h<o.y);if(!hit)break;q.y=hit.y-hit.h-1;}
   done.push({x:q.x,y:q.y,w,h});l.el.style.transform=`translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,-100%)`;}}
 updateLamps(){const list=[];for(const e of this.parts.values()){const l=e.model.light;if(!l)continue;const s=this.state(e.part.id)||{},v=l.value(s);if(v>0.02){const t=l.tint?.(s);list.push({v,c:t?new THREE.Color(...t):new THREE.Color(l.color),p:V(l.x,l.y,l.z).applyMatrix4(e.model.object.matrixWorld)});}}
  list.sort((a,b)=>b.v-a.v);this.lamps.forEach((q,i)=>{const s=list[i];if(!s){q.intensity=0;return;}q.color.copy(s.c);q.position.copy(s.p);q.intensity=Math.sqrt(s.v)*300;});}
 // connect a running simulation: read(id) gives the state of a part
 run(read){this.state=read;this.live=true;this.movingShadow=[...this.parts.values()].some(e=>e.model.moves);this.invalidate();}
 pause(){this.live=false;for(const e of this.parts.values())try{e.model.update(this.state(e.part.id)||{},0);}catch{}this.updateLamps();this.invalidate();}
 stop(){this.state=()=>({});this.live=false;for(const e of this.parts.values())try{e.model.update({...(e.part.attrs||{})},0);}catch{}for(const l of this.lamps)l.intensity=0;this.setFlow(null);this.invalidate();}
 // moving dots along the wires: amps(wireId) signed a->b, volts(wireId)
 setFlow(read){if(this.flowObj){this.world.remove(this.flowObj);this.flowObj.geometry.dispose();this.flowObj.material.dispose();this.flowObj=null;}this.flow=null;if(!read){this.invalidate();return;}
  const max=700,im=new THREE.InstancedMesh(new THREE.SphereGeometry(1.15,10,8),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:0.95}),max);im.frustumCulled=false;im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);im.setColorAt(0,new THREE.Color('#fff'));im.raycast=()=>{};this.flowObj=im;this.world.add(im);
  const m=new THREE.Matrix4(),hot=new THREE.Color('#ffb547'),cold=new THREE.Color('#58a6ff'),c=new THREE.Color(),phase=new Map(),q=V(0,0,0);
  this.flow=dt=>{let n=0;for(const [id,e] of this.wires){const i=read.amps(id);if(!i||Math.abs(i)<2e-5)continue;const path=e.object.userData.path,len=path.getLength(),speed=clamp(6+Math.log10(Math.abs(i)/2e-5)*9,6,46)*Math.sign(i);const ph=((phase.get(id)||0)+speed*dt/9)%1;phase.set(id,ph);
    const count=Math.floor(len/9);for(let k=0;k<count&&n<max;k++){const t=((k+ph+1)%count)/count;path.getPointAt(clamp(t,0,1),q);m.makeTranslation(q.x,q.y,q.z);im.setMatrixAt(n,m);im.setColorAt(n,c.lerpColors(cold,hot,clamp((read.volts(id)||0)/5,0,1)));n++;}}
   im.count=n;im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;};this.invalidate();}
 snapshot(w=900,h=600){this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.renderer.shadowMap.needsUpdate=true;this.renderer.render(this.scene,this.camera);const u=this.renderer.domElement.toDataURL('image/png');this.resize();return u;}
 destroy(){cancelAnimationFrame(this.raf);this.ro.disconnect();this.controls.dispose();for(const id of [...this.parts.keys()])this.removePart(id);for(const id of [...this.wires.keys()])this.removeWire(id);dispose(this.scene);this.key.dispose();this.io.disconnect();const c=this.renderer.domElement;c.removeEventListener('webglcontextlost',this.onLost);c.removeEventListener('webglcontextrestored',this.onBack);giveRenderer(this.renderer);this.root.replaceChildren();this.root.classList.remove('b3');}
}
let colTex=null,glTex=null;
function columnTexture(){if(colTex)return colTex;const c=document.createElement('canvas');c.width=4;c.height=64;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,64);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(255,255,255,1)');x.fillStyle=g;x.fillRect(0,0,4,64);colTex=new THREE.CanvasTexture(c);colTex.userData.keep=true;return colTex;}
function glowTexture(){if(glTex)return glTex;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.filter='blur(9px)';x.strokeStyle='#fff';x.lineWidth=7;x.beginPath();x.roundRect(20,20,88,88,14);x.stroke();x.globalAlpha=0.25;x.fillStyle='#fff';x.fill();glTex=new THREE.CanvasTexture(c);glTex.userData.keep=true;return glTex;}
void P;
