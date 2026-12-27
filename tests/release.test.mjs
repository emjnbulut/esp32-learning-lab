import test from 'node:test';import assert from 'node:assert/strict';import {spawnSync} from 'node:child_process';
import {PUBLIC_RELEASED} from '../dist/releases.mjs';
// Since 27 December 2026 the whole course is public, also the units whose videos are still to come.
const ALL=Array.from({length:18},(_,i)=>i+1);
const run=code=>{const env={...process.env};delete env.RELEASE_ALL;const r=spawnSync(process.execPath,['--input-type=module','-e',code],{env,encoding:'utf8'});assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout);};
test('public release list',()=>assert.deepEqual(PUBLIC_RELEASED,ALL));
test('on the public site every task of every unit can be opened and finished',()=>{
 const o=run("import * as m from './dist/model.mjs';let p={completed:[],dates:[]};const shut=m.lessons.filter(l=>!m.canOpen(l.id)).map(l=>l.id);for(const l of m.lessons)p=m.complete(p,l.id,'2026-10-19');"+
  "console.log(JSON.stringify({released:m.RELEASED_UNITS,units:m.units.map(u=>u.id),shut,next:m.nextLesson(p)??null,done:p.completed.length,total:m.lessons.length,unknown:m.unitOpen(19)}));");
 assert.deepEqual(o.released,ALL);assert.deepEqual(o.units,ALL);assert.deepEqual(o.shut,[]);assert.equal(o.next,null);assert.equal(o.done,o.total);assert.equal(o.unknown,false);
});
test('progress counts each known task once',()=>{
 const o=run("import {lessons,sanitizeProgress,releasedProgress} from './dist/model.mjs';const all=sanitizeProgress({completed:lessons.flatMap(l=>[l.id,l.id]).concat('unknown'),dates:['2026-10-19']});"+
  "console.log(JSON.stringify({summary:releasedProgress(all),empty:releasedProgress({completed:[],dates:[]}),total:lessons.length}));");
 assert.deepEqual(o.summary,{count:o.total,total:o.total,percent:100});assert.deepEqual(o.empty,{count:0,total:o.total,percent:0});
});
