import test from 'node:test';import assert from 'node:assert/strict';
import {lessons,units,sanitizeProgress,nextLesson,canOpen,complete,unitOpen,grade} from '../dist/model.mjs';
import {MISSIONS} from '../dist/missions.mjs';
const all=(p,ids)=>ids.reduce((q,id)=>complete(q,id,'2026-10-19'),p);
test('every available unit is hands-on first: it starts with a project and has more projects than quizzes',()=>{for(const u of units.filter(x=>x.available)){const ls=lessons.filter(l=>l.unit===u.id);assert.equal(ls[0].type,'mission',`unit ${u.id}`);const m=ls.filter(l=>l.type==='mission').length,q=ls.filter(l=>l.type==='quiz').length;assert.ok(m>=q,`unit ${u.id}: ${m} projects, ${q} quizzes`);assert.equal(ls[ls.length-1].type,'checkpoint');}});
test('every mission lesson has mission content and unique ids',()=>{assert.equal(new Set(lessons.map(l=>l.id)).size,lessons.length);for(const l of lessons.filter(x=>x.type==='mission'))assert.ok(MISSIONS[l.id],l.id);for(const id of Object.keys(MISSIONS))assert.ok(lessons.some(l=>l.id===id),id);});
test('progress validates ids and deduplicates completions',()=>{const p=sanitizeProgress({completed:['hello','hello','nope'],dates:['2026-10-19','bad']});assert.deepEqual(p.completed,['hello']);assert.deepEqual(p.dates,['2026-10-19']);});
test('nothing is locked: every task of a published unit can be opened and finished in any order',()=>{const p=sanitizeProgress({});for(const l of lessons)assert.equal(canOpen(l.id),true,l.id);assert.equal(canOpen('nope'),false);assert.equal(unitOpen(5),true);assert.deepEqual(complete(p,'speed','2026-10-19').completed,['speed']);});
test('the suggested next step follows the task finished last, then what was left out',()=>{let p=sanitizeProgress({});assert.equal(nextLesson(p).id,'hello');p=all(p,['hello','hello2','serial','counter','counter2']);assert.equal(nextLesson(p).id,'check1');
 const at=lessons.findIndex(l=>l.id==='speed');p=complete(p,'speed','2026-10-19');assert.equal(nextLesson(p).id,lessons[at+1].id);
 p=all(p,lessons.slice(at+1).map(l=>l.id));assert.equal(nextLesson(p).id,'check1');});
test('a passed checkpoint skips its unit in the suggestions, without marking the skipped lessons as done',()=>{const p=complete(sanitizeProgress({}),'check1','2026-10-19');assert.equal(nextLesson(p).id,'circuit');assert.deepEqual(p.completed,['check1']);});
test('completing everything in order is possible and counts each task once',()=>{let p=sanitizeProgress({});for(const l of lessons){assert.equal(canOpen(l.id,p),true,l.id);p=complete(p,l.id,'2026-10-19');}
 assert.equal(p.completed.length,lessons.length);assert.equal(nextLesson(p),undefined);assert.equal(complete(p,'hello','2026-10-20').completed.length,lessons.length);});
test('checkpoint grading accepts tolerance and decimal commas',()=>{const ans=id=>Object.fromEntries(lessons.find(l=>l.id===id).questions.map((q,i)=>[i,q.choices?q.answer:String(q.answer)]));
 for(const l of lessons.filter(x=>x.type==='checkpoint'))assert.ok(grade(l.questions,ans(l.id)).every(Boolean),l.id);const q=lessons.find(l=>l.id==='check5').questions;assert.equal(grade(q,{4:'25,5'})[4],true);assert.equal(grade(q,{4:'27'})[4],false);assert.equal(grade(q,{0:''})[0],false);});
// A quiz or checkpoint may only ask about functions and ideas that an earlier project (or the quiz's own intro) has taught.
const WORDS=['millis','delay','pinMode','digitalWrite','digitalRead','analogWrite','analogRead','map(','INPUT_PULLUP','OUTPUT','GPIO','printf','tone','constrain','for (','debounce','RGB','analogRead','LOW','HIGH'];
test('quizzes and checkpoints only ask what has been taught before',()=>{let taught='';const bad=[];
 for(const l of lessons){if(l.type==='mission'){const m=MISSIONS[l.id];taught+=' '+[m.title,m.intro,...m.steps,...m.hints,m.solution.code].join(' ');continue;}
  const asked=[l.question,l.code,...(l.choices||[]),...(l.questions||[]).flatMap(q=>[q.q,q.code,...(q.choices||[])])].filter(Boolean).join(' ');const known=taught+' '+(l.intro||'');
  for(const w of WORDS)if(asked.includes(w)&&!known.includes(w))bad.push(`${l.id}: ${w}`);
  taught+=' '+[l.intro,l.explanation].filter(Boolean).join(' ');}
 assert.deepEqual(bad,[]);});
