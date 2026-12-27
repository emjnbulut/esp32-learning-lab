// The ESP32 course: lessons, texts in the chosen language, progress and saved work.
// Lessons and storage are the ones of the first version, so nothing a learner did is lost.
import { lessons as ALL, units, RELEASED_UNITS, isReleased, STORAGE_KEY, sanitizeProgress, releasedProgress, nextLesson, canOpen, complete, checkpointOf, unitPassed, grade } from '../../model.mjs';
import { TR, TR_LESSONS, TR_UNITS, TR_MISSIONS } from '../../i18n.mjs';
import { MISSIONS, checkGoals } from '../../missions.mjs';
import { clean, stored } from '../bench/project.mjs';
import { getLang, load, save } from '../ui.mjs';

export { grade, checkpointOf, checkGoals, MISSIONS, STORAGE_KEY };
export const WORK = 'pin-by-pin-work-v1', lessons = ALL.filter(isReleased), open = units.filter(u => RELEASED_UNITS.includes(u.id)), coming = units.filter(u => !RELEASED_UNITS.includes(u.id));
const tr = () => getLang() === 'tr';
export const t = s => (tr() && TR[s]) || s;
export const unitText = u => (tr() && TR_UNITS[u.id] ? { ...u, ...TR_UNITS[u.id] } : u);
export const lessonText = l => { const x = tr() && TR_LESSONS[l.id]; return x ? { ...l, ...x, questions: l.questions?.map((q, i) => ({ ...q, ...x.questions?.[i] })) } : l; };
export const missionText = id => { const m = MISSIONS[id], x = tr() && TR_MISSIONS[id]; return { title: x?.title || m.title, intro: x?.intro || m.intro, steps: x?.steps || m.steps, hints: x?.hints || m.hints, goals: m.goals.map((g, i) => x?.goals?.[i] || g.text) }; };
export const titleOf = l => (l.type === 'mission' ? missionText(l.id).title : lessonText(l).title);
// comments of a sketch are translated, the code itself is the same in every language
export const sketch = code => (tr() ? code.replace(/\/\/ (.*)$/gm, (_, c) => '// ' + t(c)) : code);
export const codeOf = c => (c ? sketch(c) : '');

// ---------- progress ----------
export const progress = () => sanitizeProgress(load(STORAGE_KEY, {}));
export const saveProgress = p => save(STORAGE_KEY, p);
export const share = p => releasedProgress(p);
export const next = p => nextLesson(p);
export const isOpen = (id, p) => lessons.some(l => l.id === id) && canOpen(id, p);
export const passed = (u, p) => unitPassed(u, p);
const day = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export function finish(id) { const p = complete(progress(), id, day()); saveProgress(p); return p; }

// ---------- saved work of the missions ----------
const project = (id, w) => clean({ name: missionText(id).title, code: w.code, diagram: w.diagram });
export const starterOf = id => project(id, { code: sketch(MISSIONS[id].starter.code), diagram: MISSIONS[id].starter.diagram });
export const solutionOf = id => project(id, { code: sketch(MISSIONS[id].solution.code), diagram: MISSIONS[id].solution.diagram });
// a "your turn" task starts from the learner's own work on the task before it
export function workOf(id) { const all = load(WORK, {}), parent = MISSIONS[id].parent; for (const k of [id, parent]) if (k && typeof all[k]?.code === 'string') { const p = project(id, all[k]); if (p) return p; } return starterOf(id); }
export function saveWork(id, data) { const all = load(WORK, {}), s = stored(data); all[id] = { code: s.code, diagram: s.diagram }; return save(WORK, all); }
export function forgetWork(id) { const all = load(WORK, {}); delete all[id]; save(WORK, all); }
const wiring = d => d.parts.map(p => p.type + p.x + ',' + p.y + JSON.stringify(p.attrs)).sort().join() + d.wires.map(w => [w.a, w.b].sort().join()).sort().join();
export const needsWiring = id => wiring(starterOf(id).diagram) !== wiring(solutionOf(id).diagram);
// tasks with a web page of the board need the browser window of the 2D workshop
export const needs2D = id => /#include\s*<(WebServer|WiFi)/.test(MISSIONS[id].solution.code);
// The test scripts of the tasks say what a person does: turn a knob, press a button, change the light
export const script = id => { const s = MISSIONS[id].script; return s && { ms: s.ms, actions: (s.actions || []).flatMap(a => { const part = a.pot || a.ldr || a.dht || a.pir; return part ? Object.entries(a).filter(([k]) => !['at', 'pot', 'ldr', 'dht', 'pir'].includes(k)).map(([key, value]) => ({ at: a.at, set: part, key, value })) : [a]; }) }; };
export const picture = id => new URL(`../../thumbs/course/${id}.webp`, import.meta.url).href;
