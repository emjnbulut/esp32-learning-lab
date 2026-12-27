// The build phase: every part and wire of the circuit, one after the other.
//   watch  the bench builds the circuit by itself, like a film that can be paused
//   place  the person puts each part and wire in place on the screen
//   desk   the person builds with real parts; the bench shows each move and waits
import { T, pick, esc, md, icon, announce, setting, setSetting, toast } from '../ui.mjs';
import { play } from '../sound.mjs';
import { pinName, legName, splitKey, isBoard, partName } from '../names.mjs';
import { partPins, buildNets } from '../../sim/circuit.mjs';
import { placeText, wireText, holeInfo, partName as shortName } from '../../content/wording.mjs';
import { partOk } from '../../sim/doctor.mjs';
import { WIRE_COLORS } from '../../sim/catalog.mjs';
import { thumb } from '../thumbs.mjs';
import { Voice } from './voice.mjs';

const clone = o => JSON.parse(JSON.stringify(o));
const wait = ms => new Promise(r => setTimeout(r, ms));
const NEAR = 24, NEAR_TOUCH = 30;       // how close (pixels) a tap has to be to a hole

export class Assemble {
  constructor(player) {
    this.p = player; this.build = player.build; this.bench = player.bench; this.work = clone(this.build.diagram); this.turn = 0; this.playing = true;
    this.tasks = this.build.steps.map(s => [...(s.parts || []).map(id => ({ kind: 'part', id })), ...(s.wires || []).map(id => ({ kind: 'wire', id }))]);
  }
  get st() { return this.p.st; }
  get step() { return Math.min(this.st.step || 0, this.build.steps.length - 1); }
  get mode() { return this.st.mode || 'place'; }
  part(id) { return this.work.parts.find(p => p.id === id); }
  wire(id) { return this.work.wires.find(w => w.id === id); }

  enter() {
    this.off = [this.listen('pointermove', e => this.move(e)), this.listen('pointerdown', e => { this.down = { x: e.clientX, y: e.clientY, t: performance.now() }; }), this.listen('pointerup', e => this.tap(e)), this.listen('pointerleave', () => this.hover(null))];
    this.keys = e => { if (e.target.closest('input,textarea,select,button,a,dialog') && !(e.key === 'ArrowRight' || e.key === 'ArrowLeft')) return; if (e.target.closest('input,textarea,select')) return; if (e.key === 'ArrowRight') { e.preventDefault(); this.next(); } else if (e.key === 'ArrowLeft') { e.preventDefault(); this.back(); } else if (e.key === ' ' && this.mode !== 'place') { e.preventDefault(); this.again(); } };
    addEventListener('keydown', this.keys); this.show(this.step, true);
  }
  leave() { this.turn++; this.voice?.stop(); this.clearTask(); removeEventListener('keydown', this.keys); for (const f of this.off) f(); this.bench.canvas.style.cursor = ''; }
  listen(type, fn) { this.bench.canvas.addEventListener(type, fn); return () => this.bench.canvas.removeEventListener(type, fn); }

  // ---------- one step ----------
  async show(index, rebuild = false) {
    const turn = ++this.turn; this.clearTask(); this.st.step = index; this.taskAt = 0; this.finished = false; this.p.save();
    const parts = new Set(), wires = new Set(); this.tasks.slice(0, index).flat().forEach(t => (t.kind === 'part' ? parts : wires).add(t.id));
    const same = !rebuild && this.bench.diagram === this.work && this.bench.parts.size === parts.size && this.bench.wires.size === wires.size;
    if (!same) this.bench.setDiagram(this.work, { parts, wires });
    this.render(); announce(`${T('Step', 'Adım')} ${index + 1}. ${pick(this.build.steps[index].title)}. ${this.sentences(index).map(pick).join(' ')}`);
    if (rebuild && index === 0) this.bench.frame(null, { ms: 0, el: 50 });
    if (this.mode === 'place') this.arm(turn); else this.perform(turn);
    if (this.mode === 'desk') this.speak();
  }
  sentences(index) { return this.tasks[index].map(t => t.kind === 'part' ? placeText(this.part(t.id), this.work) : wireText(this.wire(t.id), this.work)); }
  // where the camera looks for a task
  view(task, o = {}) {
    const narrow = this.bench.w < 620;
    if (task.kind === 'wire') { const w = this.wire(task.id); return this.bench.closeUp({ pins: o.end ? [w[o.end]] : [w.a, w.b] }, { el: 50, min: narrow ? 58 : 84, ...o }); }
    const part = this.part(task.id); if (isBoard(part.type) || part.type === 'uno' || part.type === 'esp32') return this.bench.frame(null, { el: 50, ...o });
    return this.bench.closeUp({ parts: [task.id] }, { el: 44, min: narrow ? 58 : 78, ...o });
  }
  legs(part) { const holes = this.bench.holeMap; return partPins(part).map(q => { const h = holes.get(Math.round(q.x) + ',' + Math.round(q.y)); return h && !isBoard(part.type) ? { pin: q.name, key: h.bb.id + ':' + h.name, hole: h.name } : null; }).filter(Boolean); }
  markTask(task, strong = true) {
    if (task.kind === 'wire') { const w = this.wire(task.id); for (const k of [w.a, w.b]) this.bench.mark(k, pinName(k, this.work), { strong }); return; }
    const part = this.part(task.id), legs = this.legs(part), few = legs.length <= 4;
    legs.forEach((l, i) => { const name = legName(part.type, l.pin); this.bench.mark(l.key, few || i === 0 || i === legs.length - 1 ? l.hole + (name ? ' · ' + name : '') : '', { strong: strong && few }); });
  }
  clearTask() { this.bench.clearMarks(); this.bench.clearStrip(); this.bench.clearGhosts(); this.bench.focusGlow([]); this.hover(null); this.dropGhost(); if (this.rubber) { this.bench.world.remove(this.rubber); this.rubber = null; } this.first = null; this.armed = null; }

  // watch and desk: the bench does the step
  async perform(turn) {
    const alive = () => turn === this.turn, tasks = this.tasks[this.step];
    for (let i = 0; i < tasks.length; i++) {
      const task = tasks[i]; this.taskAt = i; this.renderTasks(); this.bench.clearMarks();
      await this.view(task, { ms: this.bench.reduced ? 0 : 750 }); if (!alive()) return;
      this.markTask(task); await wait(this.bench.reduced ? 0 : 420); if (!alive()) return;
      if (task.kind === 'part') { await this.bench.placePart(this.part(task.id), { ms: 1500 }); if (!alive()) return; play.part(); }
      else { const off = this.bench.on('click', () => play.wire()); await this.bench.drawWire(this.wire(task.id), { ms: 1700 }); off(); if (!alive()) return; }
      await wait(this.mode === 'watch' ? 900 : 500); if (!alive()) return;
    }
    this.taskAt = tasks.length; this.finished = true; this.renderTasks();
    if (this.mode === 'desk') { if (tasks.length > 1) this.bench.closeUp({ parts: tasks.filter(t => t.kind === 'part').map(t => t.id), pins: tasks.filter(t => t.kind === 'wire').flatMap(t => [this.wire(t.id).a, this.wire(t.id).b]) }, { el: 50, min: 90 }); this.bench.clearMarks(); for (const t of tasks) this.markTask(t, false); return; }
    // the film goes on by itself; longer texts stay longer
    const words = pick(this.build.steps[this.step].why).split(/\s+/).length; await wait(Math.max(1200, words * 210)); if (!alive() || !this.playing) return;
    if (this.step < this.build.steps.length - 1) this.show(this.step + 1); else this.complete();
  }
  // Put everything of this step in place at once
  settle() { for (const t of this.tasks[this.step]) if (t.kind === 'part') { if (!this.bench.parts.has(t.id)) this.bench.addPart(this.part(t.id)); } else if (!this.bench.wires.has(t.id)) this.bench.addWire(this.wire(t.id)); this.bench.forgetPins(); }

  // ---------- place: the person does it ----------
  arm(turn = this.turn) {
    const tasks = this.tasks[this.step]; this.clearTask(); this.renderTasks();
    if (this.taskAt >= tasks.length) { this.finished = true; this.render(); play.good(); this.bench.closeUp({ parts: tasks.filter(t => t.kind === 'part').map(t => t.id), pins: tasks.filter(t => t.kind === 'wire').flatMap(t => [this.wire(t.id).a, this.wire(t.id).b]) }, { el: 50, min: 100 }); this.p.panel.querySelector('[data-do=next]')?.focus({ preventScroll: true }); return; }
    const task = this.armed = tasks[this.taskAt];
    if (task.kind === 'part') {
      const part = this.part(task.id);
      this.view(task); this.markTask(task, false); this.loose = !isBoard(part.type) && this.legs(part).length > 0;
      this.say(this.loose ? T(`Tap hole **${this.legs(part)[0].hole}**: the ${this.short(part)} goes in from there.`, `**${this.legs(part)[0].hole}** deliğine dokun: ${this.short(part)} oradan başlayarak takılır.`) : T(`Tap the outline to put down the ${this.short(part)}.`, `Parlak çizime dokun: ${this.short(part)} oraya konur.`));
      if (!this.loose) this.bench.ghost(part, true); else this.lift(part, null);
    } else { const w = this.wire(task.id); this.first = null; const narrow = this.bench.w < 620; this.view(task, narrow ? { end: 'a' } : {}); this.bench.mark(w.a, pinName(w.a, this.work)); if (!narrow) this.bench.mark(w.b, pinName(w.b, this.work), { strong: false }); this.say(T(`Start the wire: tap **${pinName(w.a, this.work, true)}**.`, `Kabloyu başlat: **${pinName(w.a, this.work, true)}** noktasına dokun.`)); }
    void turn;
  }
  short(part) { return esc(pick(shortName(part, this.work))); }
  say(text, kind = '') { const el = this.p.hint; el.innerHTML = text ? md(text).replace(/&amp;(\w+);/g, '&$1;') : ''; el.className = 'pl-hint ' + kind; if (kind) { void el.offsetWidth; el.classList.add('pulse'); } if (text) announce(el.textContent); }
  // the part follows the pointer from hole to hole
  lift(part, anchorHole) {
    this.dropGhost(); const bench = this.bench, m = bench.makeModel(part); bench.pose(m, part, 0); this.air = { part, model: m, dx: 0 };
    if (anchorHole) { const a = bench.anchor(anchorHole); m.object.position.set(a.pos.x, m.object.position.y + 9, a.pos.z); } else m.object.position.add({ x: 0, y: 15, z: 0 });
    m.object.traverse(o => { if (o.isMesh) o.castShadow = true; }); m.object.raycast = () => {}; bench.world.add(m.object); bench.invalidate(true);
  }
  dropGhost() { if (this.air) { this.bench.world.remove(this.air.model.object); this.air = null; this.bench.invalidate(true); } }
  hover(q, e) {
    if (!q) { this.tip?.remove(); this.tip = null; return; }
    const text = pinName(q.key, this.work); if (!this.tip) this.tip = this.bench.label(q.a.pos, text, { cls: 'tip' }); this.tip.el.textContent = text; this.tip.move(q.a.pos.clone().addScaledVector(q.a.dir, 5)); void e;
  }
  move(e) {
    if (this.mode !== 'place' || !this.armed || e.buttons || e.pointerType === 'touch') return;
    const q = this.bench.pinAt(e, NEAR); this.bench.canvas.style.cursor = q ? 'pointer' : ''; this.hover(q, e);
    if (this.armed.kind === 'part' && this.air && q && isBoard(q.part.type)) { const o = this.air.model.object; o.position.x = q.a.pos.x; o.position.z = q.a.pos.z; this.bench.invalidate(true); }
    if (this.armed.kind === 'wire' && this.first) this.stretch(q ? q.a : null, e);
  }
  stretch(target, e) {
    const A = this.bench.anchor(this.first), p = target || (() => { const v = this.bench.pointOn(e, 16); return v ? { pos: v, dir: A.dir.clone().set(0, 1, 0), kind: 'air' } : null; })(); if (!p) return;
    if (this.rubber) this.bench.world.remove(this.rubber); this.rubber = this.bench.buildWire(A, p.kind === 'air' ? { ...p, kind: 'hole*' } : { ...p, pos: p.pos.clone().addScaledVector(p.dir, 9), kind: p.kind === 'hole' ? 'hole*' : p.kind }, this.wire(this.armed.id).color, { seed: 3 }); this.rubber.traverse(o => { o.raycast = () => {}; }); this.bench.world.add(this.rubber); this.bench.invalidate(true);
  }
  tap(e) {
    const d = this.down; this.down = null; if (!d || this.mode !== 'place' || !this.armed || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 9 || performance.now() - d.t > 900) return;
    const task = this.armed, reach = e.pointerType === 'touch' ? NEAR_TOUCH : NEAR;
    // fingers are wide: when the wanted hole is under the finger, take it
    const close = key => { const s = this.bench.pinScreen(key); return s && Math.hypot(s.x - e.clientX, s.y - e.clientY) < (e.pointerType === 'touch' ? 20 : 7); };
    if (task.kind === 'part') {
      const part = this.part(task.id);
      if (!this.loose) { const at = this.bench.pointOn(e, this.bench.surface(part)), box = this.bench.partBox(part); if (at && at.x > box.min.x - 12 && at.x < box.max.x + 12 && at.z > box.min.z - 12 && at.z < box.max.z + 12) this.put(task); else this.say(T('Tap the glowing outline on the mat.', 'Mat üzerindeki parlak çizime dokun.'), 'no'); return; }
      const want = this.legs(part)[0].key, q = close(want) ? { key: want, part: { type: 'breadboard' } } : this.bench.pinAt(e, reach); if (!q) return;
      if (!isBoard(q.part.type)) { this.say(T('That is a pin of the board. This part goes into the breadboard.', 'Orası kartın pini. Bu parça breadboard üzerine takılır.'), 'no'); play.wrong(); return; }
      this.tryPart(task, q.key); return;
    }
    const w = this.wire(task.id); let key = [w.a, w.b].find(close); if (!key) key = this.bench.pinAt(e, reach)?.key; if (!key) return; this.tryWire(task, key);
  }
  // Is `key` electrically the same place as `want`, and still free?
  equal(key, want) { if (key === want) return true; const nets = this.nets || (this.nets = buildNets(this.work, { wires: false })); return nets.find(key) === nets.find(want); }
  taken(key, except = []) { for (const p of this.build.diagram.parts) { if (except.includes(p.id) || isBoard(p.type)) continue; const q = this.part(p.id); if (this.legs(q).some(l => l.key === key)) return partName(q); } for (const w of this.work.wires) if (!except.includes(w.id) && (w.a === key || w.b === key)) return T('a wire', 'bir kablo'); return null; }
  tryPart(task, key) {
    const part = this.part(task.id), legs = this.legs(part), [bb, hole] = splitKey(key); if (key === legs[0].key) { this.put(task); return; }
    const a = this.bench.anchor(legs[0].key), b = this.bench.anchor(key), dx = Math.round((b.pos.x - a.pos.x) / 2.54) * 10, dy = Math.round((b.pos.z - a.pos.z) / 2.54) * 10, moved = { ...part, x: part.x + dx, y: part.y + dy }, now = this.legs(moved);
    const ok = now.length === legs.length && now.every((l, i) => this.equal(l.key, legs[i].key)), busy = ok && now.map(l => this.taken(l.key, [part.id])).find(Boolean); void bb;
    if (ok && !busy) { Object.assign(part, { x: moved.x, y: moved.y }); this.nets = null; this.put(task); this.say(T(`Row ${hole[0]} works too: ${now.length > 1 ? 'the same columns are' : 'the same column is'} joined inside the breadboard.`, `${hole[0]} sırası da olur: breadboard içinde aynı sütunlar zaten birbirine bağlı.`), 'yes'); return; }
    if (busy) this.say(T(`Electrically right, but ${busy} needs that hole later. Use **${legs[0].hole}**.`, `Elektriksel olarak doğru ama o delik ileride gerekecek (${busy}). **${legs[0].hole}** deliğini kullan.`), 'no');
    else {
      let reason = ''; try { const trial = clone(this.work); Object.assign(trial.parts.find(p => p.id === part.id), { x: moved.x, y: moved.y }); reason = pick(partOk(trial, this.build.diagram, part.id)?.reason); } catch { /* the doctor has no words for it */ }
      this.say(reason || T(`That is ${hole}. The first leg belongs in **${legs[0].hole}**.`, `Orası ${hole}. İlk bacağın yeri **${legs[0].hole}**.`), 'no');
    }
    play.wrong();
  }
  put(task) {
    const turn = this.turn, part = this.part(task.id); this.dropGhost(); this.bench.clearMarks(); this.bench.ghost(part, false); this.armed = null;
    const from = this.bench.makeModel(part); this.bench.pose(from, part, 14);
    this.bench.placePart(part, { ms: 560, from: from.object.position.clone() }).then(() => { play.part(); this.bench.forgetPins(); if (turn !== this.turn) return; this.taskAt++; setTimeout(() => turn === this.turn && this.arm(turn), 320); });
  }
  tryWire(task, key) {
    const w = this.wire(task.id), ends = ['a', 'b'];
    if (!this.first) {
      const end = ends.find(k => this.equal(key, w[k])); if (!end) { this.wrongPin(key, w.a); return; }
      if (key !== w[end]) { const busy = this.taken(key, [w.id]); if (busy) { this.say(T(`That hole is needed for ${busy}. Use **${pinName(w[end], this.work, true)}**.`, `O delik ${busy} için gerekli. **${pinName(w[end], this.work, true)}** noktasını kullan.`), 'no'); play.wrong(); return; } w[end] = key; }
      this.first = key; this.end = end === 'a' ? 'b' : 'a'; play.wire(); this.bench.clearMarks(); this.bench.mark(w[this.end], pinName(w[this.end], this.work));
      if (this.bench.w < 620) this.view(task, { end: this.end });
      this.say(T(`Now the other end: tap **${pinName(w[this.end], this.work, true)}**.`, `Şimdi diğer uç: **${pinName(w[this.end], this.work, true)}** noktasına dokun.`), 'yes'); return;
    }
    if (!this.equal(key, w[this.end])) { this.wrongPin(key, w[this.end]); return; }
    let note = '';
    if (key !== w[this.end]) { const busy = this.taken(key, [w.id]); if (busy) { this.say(T(`That hole is needed for ${busy}. Use **${pinName(w[this.end], this.work, true)}**.`, `O delik ${busy} için gerekli. **${pinName(w[this.end], this.work, true)}** noktasını kullan.`), 'no'); play.wrong(); return; } note = T(`${pinName(key, this.work)} is joined with ${pinName(w[this.end], this.work)} inside the breadboard, so this is right too.`, `${pinName(key, this.work)} ile ${pinName(w[this.end], this.work)} breadboard içinde bağlı, bu da doğru.`); w[this.end] = key; }
    if (this.rubber) { this.bench.world.remove(this.rubber); this.rubber = null; } this.bench.clearMarks(); this.bench.addWire(w); this.armed = null; this.first = null; play.wire(); const turn = this.turn; this.taskAt++; this.hover(null);
    if (note) this.say(note, 'yes'); setTimeout(() => turn === this.turn && this.arm(turn), note ? 1500 : 380);
  }
  wrongPin(key, want) {
    const name = pinName(key, this.work, true); let info = ''; const part = this.work.parts.find(p => p.id === splitKey(key)[0]);
    if (isBoard(part?.type)) { try { info = pick(holeInfo(key, this.work)); } catch { /* no extra words */ } }
    this.say(T(`That is **${name}**. This end goes to **${pinName(want, this.work, true)}**.`, `Orası **${name}**. Bu ucun yeri **${pinName(want, this.work, true)}**.`) + (info ? ' ' + info : ''), 'no'); play.wrong();
  }
  // ---------- buttons ----------
  next() { this.settle(); if (this.step < this.build.steps.length - 1) this.show(this.step + 1); else this.complete(); }
  back() { if (this.step > 0) this.show(this.step - 1, true); }
  again() { this.show(this.step, true); }
  help() { const task = this.armed; if (!task) return; const turn = ++this.turn; this.clearTask(); this.armed = null; (async () => { this.markTask(task); if (task.kind === 'part') { await this.bench.placePart(this.part(task.id)); play.part(); } else { await this.bench.drawWire(this.wire(task.id)); play.wire(); } this.bench.forgetPins(); if (turn !== this.turn) return; this.taskAt++; this.arm(turn); })(); }
  setMode(mode) { this.st.mode = mode; this.playing = true; this.say(''); if (mode !== 'desk') this.voice?.stop(); this.show(this.step, true); }
  complete() { this.turn++; this.clearTask(); this.settle(); this.say(''); this.st.built = true; this.p.save(); play.done(); this.bench.frame(null, { el: 48 }); this.p.go('code'); }

  // ---------- panel ----------
  render() {
    const i = this.step, s = this.build.steps[i], n = this.build.steps.length, m = this.mode, sentences = this.sentences(i), last = i === n - 1;
    const modes = [['place', 'hand', T('On screen', 'Ekranda')], ['desk', 'desk', T('At my desk', 'Masamda')], ['watch', 'eye', T('Watch', 'İzle')]];
    this.p.panel.innerHTML = `<div class="seg" role="group" aria-label="${T('How do you want to build?', 'Nasıl kurmak istersin?')}">${modes.map(([k, ic, l]) => `<button data-do="mode" data-arg="${k}" aria-pressed="${m === k}">${icon(ic, 18)}${l}</button>`).join('')}</div>
     <div class="page"><div class="bignum"><b>${i + 1}</b><span>/ ${n}</span></div>
      <h2>${esc(pick(s.title))}</h2>
      <ol class="tasks">${this.tasks[i].map((t, k) => `<li data-task="${k}">${this.callout(t)}<div><p>${md(pick(sentences[k]))}</p></div></li>`).join('')}</ol>
      <p class="why">${md(pick(s.why))}</p>${s.tip ? `<p class="tipbox">${icon('lamp', 20)}<span>${md(pick(s.tip))}</span></p>` : ''}
      ${m === 'desk' ? this.deskTools() : ''}</div>
     <div class="bar"><button class="btn" data-do="back" ${i ? '' : 'disabled'} aria-label="${T('Previous step', 'Önceki adım')}">${icon('back')}</button>
      ${m === 'place' ? `<button class="btn" data-do="help">${icon('hand', 18)}${T('Do it for me', 'Benim yerime tak')}</button>` : m === 'watch' ? `<button class="btn" data-do="pause">${icon(this.playing ? 'pause' : 'play', 18)}${this.playing ? T('Pause', 'Duraklat') : T('Play', 'Oynat')}</button>` : `<button class="btn" data-do="again">${icon('again', 18)}${T('Show again', 'Tekrar göster')}</button>`}
      <button class="btn ${m === 'place' && !this.finished ? '' : 'main'}" data-do="next">${last && (m !== 'place' || this.finished) ? T('On to the code', 'Koda geç') : m === 'desk' ? T('Done, next', 'Taktım, sıradaki') : m === 'place' && !this.finished ? T('Skip', 'Geç') : T('Next', 'İleri')}${icon('arrow')}</button></div>`;
    this.p.progress('build', (i + (this.finished ? 1 : 0)) / n); this.renderTasks();
  }
  callout(t) {
    if (t.kind === 'part') { const part = this.part(t.id); return `<span class="call">${thumb(part)}<b>1×</b></span>`; }
    const w = this.wire(t.id); return `<span class="call wire" style="--w:${WIRE_COLORS[w.color] || w.color}"><svg viewBox="0 0 56 40" aria-hidden="true"><path d="M10 30V20C10 4 46 4 46 20v10" fill="none" stroke="var(--w)" stroke-width="4.500"/><path d="M10 27v9M46 27v9" stroke="#17191d" stroke-width="5.500"/></svg><b>1×</b></span>`;
  }
  renderTasks() { for (const li of this.p.panel.querySelectorAll('[data-task]')) { const k = Number(li.dataset.task); li.className = k < this.taskAt || this.finished ? 'did' : k === this.taskAt ? 'now' : ''; } if (this.mode === 'place') { const b = this.p.panel.querySelector('[data-do=next]'), h = this.p.panel.querySelector('[data-do=help]'); if (h) h.disabled = this.finished; if (b && this.finished) b.classList.add('main', 'ready'); } else this.say(''); }
  deskTools() {
    const on = this.voice?.listening, read = setting('read', false);
    return `<div class="desk-tools"><button class="btn small toggle" role="switch" aria-checked="${read}" data-do="read"><i></i>${icon('voice', 18)}${T('Read steps aloud', 'Adımları sesli oku')}</button>${Voice.canListen() ? `<button class="btn small toggle" role="switch" aria-checked="${!!on}" data-do="listen"><i></i>${icon('mic', 18)}${T('Listen to me', 'Beni dinle')}</button>` : ''}<p>${on ? T('Say “next”, “back” or “again”.', '“İleri”, “geri” ya da “tekrar” de.') : T('Unplug the USB cable while you change wires.', 'Kabloları değiştirirken USB kablosunu çıkar.')}</p></div>`;
  }
  speak() { if (!setting('read', false)) return; this.voice = this.voice || new Voice(); const s = this.build.steps[this.step]; this.voice.say([pick(s.title) + '.', ...this.sentences(this.step).map(pick)].join(' ')); }
  acts() {
    return {
      next: () => this.next(), back: () => this.back(), again: () => this.again(), help: () => this.help(), mode: m => this.setMode(m),
      pause: () => { this.playing = !this.playing; if (this.playing) this.show(this.step, true); else { this.turn++; this.settle(); this.taskAt = 99; this.finished = true; } this.render(); },
      read: () => { const on = !setting('read', false); setSetting('read', on); if (on) this.speak(); else this.voice?.quiet(); this.render(); },
      listen: () => { this.voice = this.voice || new Voice(); if (this.voice.listening) { this.voice.stop(); this.render(); return; } this.voice.listen({ next: () => this.next(), back: () => this.back(), again: () => this.again() }, ok => { if (!ok) toast(T('The microphone is not available.', 'Mikrofon kullanılamıyor.')); this.render(); }); }
    };
  }
}
