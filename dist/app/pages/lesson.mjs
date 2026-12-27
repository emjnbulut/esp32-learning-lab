// One step of the ESP32 course: a question, a checkpoint, or a task on the 3D bench (with a guided build on demand).
import { T, esc, md, icon, actions, announce, dialog, toast } from '../ui.mjs';
import * as C from '../course/data.mjs';
import { highlight } from '../editor.mjs';
import { play } from '../sound.mjs';
import { kind, videos } from './course.mjs';

const byId = id => C.lessons.find(l => l.id === id), isTask = id => byId(id)?.type === 'mission' && C.isOpen(id, C.progress()) && !C.needs2D(id);
export const fullScreen = ([id]) => isTask(id), ownHeader = true;
export default async function page(main, { params: [id, guided], navigate, loadBench }) {
  const l = byId(id);
  if (!l || !C.isOpen(id, C.progress())) { navigate.replace('#/course'); if (l) toast(T('This task opens when the ones before it are done.', 'Bu görev, önceki görevler bitince açılır.')); navigate.render(); return null; }
  if (l.type === 'quiz') return question(main, l, navigate); if (l.type === 'checkpoint') return checkpoint(main, l, navigate);
  if (C.needs2D(id)) { location.replace('./course.html#/lesson/' + id); return null; }
  main.innerHTML = `<div class="loading" role="status">${T('Setting up the bench…', 'Masa hazırlanıyor…')}</div>`;
  const Bench = await loadBench(); return guided ? guide(main, l, { Bench, navigate }) : mission(main, l, { Bench, navigate });
}
const after = id => { const p = C.progress(), i = C.lessons.findIndex(l => l.id === id); return C.lessons.slice(i + 1).find(l => l.type !== 'checkpoint' && !p.completed.includes(l.id) && C.isOpen(l.id, p)) || C.next(p); };
const nextLink = id => { const n = after(id); return n ? `<a class="btn main big" href="#/lesson/${n.id}">${T('Next', 'Sıradaki')}: ${esc(C.titleOf(n))}${icon('arrow')}</a>` : `<a class="btn main big" href="#/course">${T('Back to the course', 'Kursa dön')}</a>`; };
const head = l => { const u = C.open.find(u => u.id === l.unit); return `<p class="crumbs"><a class="link" href="#/course">${icon('back', 18)}${T('ESP32 course', 'ESP32 kursu')}</a><span>${T(`Unit ${u.id}`, `Ünite ${u.id}`)}: ${esc(C.unitText(u).title)}</span></p>`; };
const codeBox = c => (c ? `<pre class="ask-code" tabindex="0"><code>${highlight(C.codeOf(c))}</code></pre>` : '');

// ---------- a question ----------
function question(main, l, navigate) {
  const c = C.lessonText(l), shift = C.lessons.indexOf(l) % 3, order = c.choices.map((_, i) => (i + shift) % c.choices.length); let chosen = null, right = false;
  main.innerHTML = `<div class="wrap ask">${head(l)}<h1 tabindex="-1">${esc(c.title)}</h1><p class="lead">${md(c.intro)}</p>${codeBox(c.code)}<h2>${md(c.question)}</h2>
    <div class="choices" role="group" aria-label="${T('Answers', 'Cevaplar')}">${order.map((n, i) => `<button data-do="choose" data-arg="${n}" aria-pressed="false"><i>${'ABC'[i] || i + 1}</i><span>${md(c.choices[n])}</span></button>`).join('')}</div>
    <div class="say" role="status"></div><div class="row wrap-row"><button class="btn main big" data-do="check" disabled>${T('Check', 'Kontrol et')}</button><button class="btn" data-do="hint">${icon('lamp', 18)}${T('Hint', 'İpucu')}</button>${videos(C.open.find(u => u.id === l.unit))}</div></div>`;
  const say = (text, cls) => { const s = main.querySelector('.say'); s.className = 'say ' + cls; s.innerHTML = md(text); announce(text); }, buttons = [...main.querySelectorAll('.choices button')];
  return actions(main, {
    choose: n => { if (right) return; chosen = +n; for (const b of buttons) { b.setAttribute('aria-pressed', b.dataset.arg === n); b.classList.remove('no'); } main.querySelector('[data-do=check]').disabled = false; },
    hint: () => say(c.hint, 'tip'),
    check: () => {
      const b = buttons.find(b => +b.dataset.arg === chosen); if (chosen !== l.answer) { b.classList.add('no'); play.wrong(); say(T('Not this one. ', 'Bu değil. ') + c.hint, 'no'); return; }
      right = true; b.classList.add('yes'); play.good(); say(c.explanation, 'yes'); buttons.forEach(b => { b.disabled = true; }); C.finish(l.id); main.querySelector('.row').innerHTML = nextLink(l.id); main.querySelector('.row a').focus({ preventScroll: true });
    }
  });
}

// ---------- the checkpoint of a unit ----------
function checkpoint(main, l) {
  const c = C.lessonText(l), qs = c.questions; let answers = {}, result = null; const shift = i => i + C.lessons.indexOf(l);
  const fmt = n => (T('.', ',') === ',' ? String(n).replace('.', ',') : String(n));
  const draw = () => {
    const score = result?.filter(Boolean).length, won = result && score >= l.pass;
    main.innerHTML = `<div class="wrap ask">${head(l)}<h1 tabindex="-1">${esc(c.title)}</h1><p class="lead">${md(c.intro)}</p><p class="quiet">${T(`${l.pass} of ${qs.length} right answers pass.`, `Geçmek için ${qs.length} sorudan ${l.pass} doğru gerekir.`)}</p>
     <ol class="questions">${qs.map((q, i) => { const k = q.choices?.length, order = q.choices && q.choices.map((_, n) => (n + shift(i)) % k); return `<li class="${result ? (result[i] ? 'yes' : 'no') : ''}"><h3>${md(q.q)}</h3>${codeBox(q.code)}${q.choices ? `<div class="choices" role="group" aria-label="${T('Answers', 'Cevaplar')}">${order.map((n, at) => `<button data-do="pick" data-arg="${i}-${n}" aria-pressed="${answers[i] === n}" class="${result && n === q.answer ? 'yes' : result && answers[i] === n ? 'no' : ''}" ${result ? 'disabled' : ''}><i>${'ABCDE'[at]}</i><span>${md(q.choices[n])}</span></button>`).join('')}</div>` : `<label class="type-in"><input inputmode="decimal" autocomplete="off" data-in="${i}" value="${esc(answers[i] ?? '')}" ${result ? 'disabled' : ''} aria-label="${T('Your answer', 'Cevabın')}" placeholder="${T('Your answer', 'Cevabın')}">${q.unit ? `<span>${esc(C.t(q.unit))}</span>` : ''}</label>`}
       ${result ? `<p class="why-line">${result[i] ? '' : `<b>${T('Answer', 'Cevap')}: ${q.choices ? md(q.choices[q.answer]) : esc(fmt(q.answer) + (q.unit ? ' ' + C.t(q.unit) : ''))}</b> `}${md(q.explain)}</p>` : ''}</li>`; }).join('')}</ol>
     <div class="say ${result ? (won ? 'yes' : 'no') : ''}" role="status">${result ? (won ? T(`${score} of ${qs.length} right. The unit is passed and the next one is open.`, `${qs.length} sorudan ${score} doğru. Ünite geçildi, sıradaki açıldı.`) : T(`${score} of ${qs.length} right, ${l.pass} are needed. Read the explanations, then answer the open ones again.`, `${qs.length} sorudan ${score} doğru, ${l.pass} gerekiyor. Açıklamaları oku, sonra kalanları yeniden yanıtla.`)) : ''}</div>
     <div class="row wrap-row">${won ? nextLink(l.id) : `<button class="btn main big" data-do="${result ? 'again' : 'grade'}">${result ? T('Try the rest again', 'Kalanları yeniden dene') : T('Check my answers', 'Cevaplarımı kontrol et')}</button>`}</div></div>`; ready();
  };
  const ready = () => { const b = main.querySelector('[data-do=grade]'); if (b) b.disabled = qs.some((_, i) => String(answers[i] ?? '').trim() === ''); };
  const typed = e => { const i = e.target.dataset.in; if (i !== undefined) { answers[i] = e.target.value; ready(); } }; main.addEventListener('input', typed); draw();
  const off = actions(main, {
    pick: a => { const [i, n] = a.split('-').map(Number); answers[i] = n; for (const b of main.querySelectorAll(`[data-arg^="${i}-"]`)) b.setAttribute('aria-pressed', b.dataset.arg === a); ready(); },
    grade: () => { result = C.grade(l.questions, answers); const won = result.filter(Boolean).length >= l.pass; if (won) { C.finish(l.id); play.done(); } else play.wrong(); draw(); const s = main.querySelector('.say'); s.scrollIntoView({ block: 'center' }); announce(s.textContent); },
    again: () => { answers = Object.fromEntries(Object.entries(answers).filter(([i]) => result[i])); result = null; draw(); window.scrollTo(0, 0); }
  });
  return () => { off(); main.removeEventListener('input', typed); };
}

// ---------- a task on the bench ----------
async function mission(main, l, { Bench, navigate }) {
  const { FreeBench } = await import('../bench/free.mjs'), task = new Task(l, navigate), free = window.__free = new FreeBench(main, { Bench, navigate, id: l.id, project: C.workOf(l.id), task }); return () => free.destroy();
}
class Task {
  constructor(l, navigate) { this.l = l; this.m = C.MISSIONS[l.id]; this.text = C.missionText(l.id); this.navigate = navigate; this.hints = 0; this.goals = this.text.goals.map(() => false); this.stale = true; this.unit = C.open.find(u => u.id === l.unit); this.wiring = C.needsWiring(l.id); }
  get types() { return [...new Set(this.m.solution.diagram.parts.map(p => p.type))].filter(t => t !== 'esp32' && !t.startsWith('breadboard')); }
  get label() { return `${T('Unit', 'Ünite')} ${this.l.unit} · ${kind(this.l)}`; }
  get done() { return C.progress().completed.includes(this.l.id); }
  mount(free, el) { this.free = free; this.el = el; this.draw(); }
  draw() {
    const x = this.text; this.el.innerHTML = `<p class="meta"><span>${kind(this.l)}</span><span>${this.l.minutes} ${T('min', 'dk')}</span>${videos(this.unit)}</p><h2>${esc(x.title)}</h2><p>${md(x.intro)}</p>
      <h3>${T('Goals', 'Hedefler')}</h3><ul class="goals">${x.goals.map((g, i) => `<li data-goal="${i}"><i>${icon('check', 16)}</i><span>${md(g)}</span></li>`).join('')}</ul><div class="won" role="status"></div>
      ${this.wiring ? `<a class="btn guide-me" data-do="wire-guide" href="#/lesson/${this.l.id}/build">${icon('hand')}<span><b>${T('Show me the wiring step by step', 'Devreyi adım adım göster')}</b><small>${T('The bench shows each part and wire, you plug it in', 'Masa her parçayı ve kabloyu gösterir, sen takarsın')}</small></span></a>` : ''}
      <h3>${T('What to do', 'Yapılacaklar')}</h3><ol class="todo">${x.steps.map(s => `<li>${md(s)}</li>`).join('')}</ol>
      <div class="hint-list"></div><div class="row wrap-row"><button class="btn small" data-do="task-hint">${icon('lamp', 18)}<span></span></button><button class="btn small" data-do="task-solution">${icon('eye', 18)}${T('Solution', 'Çözüm')}</button><button class="btn small" data-do="task-reset">${icon('again', 18)}${T('Start over', 'Baştan başla')}</button></div>`;
    this.drawHints(); this.mark();
  }
  drawHints() { const n = this.text.hints.length, b = this.el.querySelector('[data-do=task-hint]'); this.el.querySelector('.hint-list').innerHTML = this.text.hints.slice(0, this.hints).map(h => `<p class="tipbox">${icon('lamp', 18)}<span>${md(h)}</span></p>`).join(''); b.disabled = this.hints >= n; b.querySelector('span').textContent = T(`Hint ${Math.min(this.hints + 1, n)} of ${n}`, `İpucu ${Math.min(this.hints + 1, n)} / ${n}`); }
  mark() { this.el.querySelectorAll('.goals li').forEach((el, i) => el.classList.toggle('ok', !!this.goals[i])); const won = this.goals.every(Boolean) || this.done, box = this.el.querySelector('.won'); if (won && !box.innerHTML) box.innerHTML = `<p>${icon('check')}<b>${this.goals.every(Boolean) ? T('It works. The task is done.', 'Çalışıyor. Görev tamam.') : T('You finished this task before.', 'Bu görevi daha önce bitirdin.')}</b></p>${nextLink(this.l.id)}`; }
  // called by the bench
  start() { this.stale = false; this.goals = this.goals.map(() => false); this.last = 0; this.mark(); }
  changed() { this.stale = true; }
  tick(sim) {
    if (this.stale || sim.now - this.last < 1e5 && sim.now > this.last) return; this.last = sim.now; const now = C.checkGoals(this.m, sim); if (now.every((v, i) => v === this.goals[i])) return;
    const news = now.findIndex((v, i) => v && !this.goals[i]); this.goals = now; const all = now.every(Boolean); if (news >= 0) { play[all ? 'done' : 'good'](); announce(T('Goal reached: ', 'Hedef tamam: ') + this.text.goals[news]); }
    if (all) { this.el.querySelector('.won').innerHTML = ''; C.finish(this.l.id); this.free.setTab('task'); } this.mark(); if (all) this.el.querySelector('.won').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  store(data) { return C.saveWork(this.l.id, data); }
  acts() {
    const f = this.free, put = (d, code) => { f.live.stop(); f.replace({ ...f.data, ...(d && { diagram: d }), ...(code && { code }) }); };
    return {
      'task-hint': () => { this.hints++; this.drawHints(); announce(this.text.hints[this.hints - 1]); },
      'task-solution': async () => { const s = C.solutionOf(this.l.id), { value } = await dialog({ title: T('Show the solution?', 'Çözüm gösterilsin mi?'), body: `<p>${T('It takes the place of what is on the bench now. Undo brings your circuit back.', 'Masadakinin yerini alır. Geri al düğmesi devreni geri getirir.')}</p>`, buttons: [{ value: 'no', label: T('Not yet', 'Henüz değil') }, ...(this.wiring ? [{ value: 'wires', label: T('Only the circuit', 'Yalnızca devre') }] : []), { value: 'all', label: this.wiring ? T('Circuit and code', 'Devre ve kod') : T('Show the code', 'Kodu göster'), main: true }] }); if (value === 'wires' || value === 'all') { put(s.diagram, value === 'all' ? s.code : null); toast(T('Loaded. Press Run to see it work.', 'Yüklendi. Çalıştır’a basıp dene.')); } },
      'task-reset': async () => { const { value } = await dialog({ title: T('Start this task over?', 'Bu göreve baştan başlansın mı?'), body: `<p>${T('Your circuit and code for this task are replaced by the first version.', 'Bu görevdeki devren ve kodun ilk haline döner.')}</p>`, buttons: [{ value: 'no', label: T('Keep mine', 'Benimki kalsın') }, { value: 'yes', label: T('Start over', 'Baştan başla'), main: true }] }); if (value === 'yes') { const s = C.starterOf(this.l.id); C.forgetWork(this.l.id); put(s.diagram, s.code); } }
    };
  }
}

// ---------- the circuit of a task, step by step ----------
async function guide(main, l, { Bench, navigate }) {
  const [{ Player }, { guideFrom }] = await Promise.all([import('../player/player.mjs'), import('../bench/guide.mjs')]), s = C.solutionOf(l.id), x = C.missionText(l.id), back = `#/lesson/${l.id}`;
  const build = { ...guideFrom(s), title: { en: x.title, tr: x.title }, tagline: { en: x.intro.replace(/`/g, ''), tr: x.intro.replace(/`/g, '') }, script: C.script(l.id) || null, minutes: l.minutes, level: 1 };
  const player = window.__player = new Player(main, build, 'meet', { Bench, navigate, home: back, address: () => back + '/build', keep: false, only: ['meet', 'build'], finished: () => { C.saveWork(l.id, { ...C.workOf(l.id), diagram: s.diagram }); toast(T('The circuit is ready. Now the code.', 'Devre hazır. Şimdi sıra kodda.')); navigate.to(back); } });
  return () => player.destroy();
}
