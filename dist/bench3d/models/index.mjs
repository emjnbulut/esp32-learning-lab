// Part type -> 3D model factory. A factory gets the diagram part and returns
//   {object, pins:{name:{x,y,z,dir,kind}}, height, update(state,dt), animated?(state)->bool, handles?, light?, usb?}
// in millimetres, with the first pin at x=0, z=0 and y=0 on the surface the part stands on.
import {THREE,P,MM,box,mesh,pcb,ink,pinHeader,bake,at} from '../kit.mjs';
import * as boards from './boards.mjs';
import * as basics from './basics.mjs';
import displays from './displays.mjs';
import sensors from './sensors.mjs';
import motion from './motion.mjs';
import {CATALOG} from '../../sim/catalog.mjs';

const MODELS={uno:boards.uno,nano:boards.nano,esp32:boards.esp32,led:basics.led,rgb:basics.rgb,resistor:basics.resistor,button:basics.button,pot:basics.pot,buzzer:basics.buzzer,
 photores:basics.photores,thermistor:basics.thermistor,capacitor:basics.capacitor,diode:basics.diode,tmp36:basics.tmp36,npn:basics.npn,slideswitch:basics.slideswitch,tilt:basics.tilt,...displays,...sensors,...motion};
export const register=(more)=>Object.assign(MODELS,more);
export const hasModel=type=>!!MODELS[type];

// Placeholder for a part without its own model yet: a labelled board with pins
function generic(part){
 const c=CATALOG[part.type]||{box:[-10,-40,30,6],pins:[['1',0,0]],label:{en:part.type}},[x0,z0,x1]=c.box.map(v=>v*MM),g=new THREE.Group();
 const mat=c.seat==='mat',w=x1-x0,d=-z0-2;
 const names=c.pins.map(p=>p[0]);
 const b=pcb(w,d,'pcbBlue',(x)=>{ink(x,c.label.en,w/2,d/2,Math.min(3.4,w/9),'#eaf2fa');names.forEach((n,i)=>ink(x,n,-x0+c.pins[i][1]*MM,d-2,1.3,'#eaf2fa'));});
 if(mat){g.add(at(b,x0,2,z0));const h=pinHeader(names.length,{dir:'front',y:3.6});h.position.z=-2.6;g.add(h);}
 else{const s=new THREE.Group();s.add(at(b,x0,0,-d));s.rotation.x=Math.PI/2;s.position.set(0,2.6,0);g.add(s,pinHeader(names.length));}
 bake(g);const pins={};if(mat)c.pins.forEach(([n,x])=>pins[n]={x:x*MM,y:4.8,z:3.4,kind:'post',dir:[0,0,1]});
 return {object:g,pins,height:mat?6:d+3,update(){}};
}
export function buildModel(part,extra={}){
 if(part.type==='breadboard'||part.type==='breadboard-full')return boards.breadboard(part,part.type==='breadboard'?30:63,extra.holes||[]);
 const make=MODELS[part.type]||generic;return make(part);
}
