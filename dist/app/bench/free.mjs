// The free bench: any parts, any wiring, any sketch. Everything on it can also be done with the keyboard.
import { T, pick, esc, md, num, icon, load, save, KEYS, actions, toast, dialog, download, copy, announce, getLang } from '../ui.mjs';
import { PARTS, partPins } from '../../sim/circuit.mjs';
import { GROUPS, WIRE_COLORS } from '../../sim/catalog.mjs';
import { diagnose } from '../../sim/doctor.mjs';
import { colorName, holesInStrip } from '../../content/wording.mjs';
import { explainLine } from '../../content/explain.mjs';
import { Live, partInfo } from '../live.mjs';
import { mountControls, handsOn, controlled } from '../controls.mjs';
import { Editor, highlight } from '../editor.mjs';
import { pinName, legName, isBoard } from '../names.mjs';
import { thumb } from '../thumbs.mjs';
import { TYPES, kitOf } from '../kit.mjs';
import { play, unlock, toggleSound, soundOn } from '../sound.mjs';
import { errorText, warningText } from '../player/run.mjs';
import { clean, projects, saveProject, removeProject, newId, uniqueId, wireId, pack } from './project.mjs';
import { freeSpot, snap, freeHole, riders, seatOf, holes, split } from './layout.mjs';
import { starter } from './starter.mjs';

const EMPTY = 'void setup() {\n\n}\n\nvoid loop() {\n\n}\n';
const clone = o => JSON.parse(JSON.stringify(o));
const blankCode = c => !c.replace(/void\s+(setup|loop)\s*\(\s*\)\s*\{|\}|\s/g, '');
const fresh = () => { const parts = []; for (const [type, id] of [['uno', 'uno'], ['breadboard', 'bb']]) { const p = freeSpot(type, type === 'breadboard' ? { front: 'a' } : {}, { parts, wires: [] }); parts.push({ ...p, id, type }); } return { name: T('My circuit', 'Devrem'), code: EMPTY, diagram: { parts, wires: [] } }; };

export class FreeBench {
  constructor(root, { Bench, navigate, project, id, task = null }) {
    this.task = task; this.root = root; this.navigate = navigate; this.id = id; this.name = project.name; this.d = project.diagram; this.undoList = []; this.redoList = []; this.color = 0; this.kit = kitOf(); this.tab = 'code';
    root.innerHTML = `<div class="player free" data-phase="run"><header class="pl-top"><a class="icon-btn" href="${task ? '#/course' : '#/'}" aria-label="${task ? T('Back to the course', 'Kursa dön') : T('Home', 'Ana sayfa')}">${icon('back')}</a><h1 tabindex="-1" class="sr-only">${T('Free bench', 'Serbest masa')}</h1>
       ${task ? `<p class="fb-name task-name"><small>${esc(task.label)}</small><b></b></p>` : `<button class="fb-name" data-do="projects" aria-haspopup="dialog"><b></b>${icon('menu', 18)}</button>`}<span class="grow"></span>
       <button class="icon-btn" data-do="undo" aria-label="${T('Undo', 'Geri al')}" title="${T('Undo', 'Geri al')} (Ctrl Z)">${icon('again')}</button><button class="icon-btn" data-do="redo" aria-label="${T('Redo', 'Yinele')}" title="${T('Redo', 'Yinele')} (Ctrl Y)">${icon('turn')}</button>
       ${task ? '' : `<button class="btn small dark" data-do="guide">${icon('learn', 18)}<span>${T('As a guide', 'Yönergeye çevir')}</span></button><button class="btn small dark" data-do="share">${icon('share', 18)}<span>${T('Share', 'Paylaş')}</span></button>`}
       <button class="icon-btn" data-do="sound" aria-pressed="${soundOn()}" aria-label="${T('Sound', 'Ses')}">${icon(soundOn() ? 'voice' : 'mute')}</button><button class="icon-btn lang" data-do="lang" lang="${getLang() === 'tr' ? 'en' : 'tr'}">${getLang() === 'tr' ? 'EN' : 'TR'}</button></header>
      <aside class="fb-parts" aria-label="${T('Parts', 'Parçalar')}"><div class="fb-find">${icon('search', 18)}<input type="search" placeholder="${T('Find a part', 'Parça ara')}" aria-label="${T('Find a part', 'Parça ara')}"><button class="icon-btn fb-close" data-do="drawer" aria-label="${T('Close', 'Kapat')}">${icon('close')}</button></div><div class="fb-list"></div></aside>
      <div class="pl-stage"><div class="pl-bench"></div><div class="pl-view"><button class="icon-btn" data-do="fit" aria-label="${T('Show everything', 'Hepsini göster')}" title="${T('Show everything', 'Hepsini göster')}">${icon('fit')}</button><button class="icon-btn" data-do="top" aria-label="${T('View from above', 'Üstten bak')}" title="${T('View from above', 'Üstten bak')}">${icon('top')}</button></div>
       <div class="pl-live"><button class="btn run" data-do="run"></button><div class="seg on-dark"><button data-do="slow" aria-pressed="false">${icon('slow', 16)}${T('Slow motion', 'Ağır çekim')}</button><button data-do="current" aria-pressed="false">${icon('bolt', 16)}${T('See the current', 'Akımı gör')}</button></div></div>
       <button class="btn main fb-add" data-do="drawer">${icon('plus')}${T('Add a part', 'Parça ekle')}</button><div class="pl-hint" role="status"></div><div class="fb-sel" role="toolbar" aria-label="${T('Selected part', 'Seçili parça')}" hidden></div></div>
      <section class="pl-panel" aria-label="${T('Sketch and checks', 'Kod ve kontrol')}"><div class="tabs" role="tablist">${[...(task ? [['task', T('Task', 'Görev')]] : []), ['code', T('Code', 'Kod')], ['check', T('Check', 'Kontrol')], ['hands', T('Controls', 'Kumanda')], ['serial', T('Serial monitor', 'Seri monitör')]].map(([k, l]) => `<button role="tab" data-do="tab" data-arg="${k}" id="tab-${k}" aria-controls="pane-${k}">${l}<i></i></button>`).join('')}</div>
       <div class="panes">${task ? '<section class="pane page task" id="pane-task" role="tabpanel" aria-labelledby="tab-task"></section>' : ''}<section class="pane" id="pane-code" role="tabpanel" aria-labelledby="tab-code"><div class="ed-box tall"><div class="ed-name"><span class="ino"></span><button class="link" data-do="starter">${T('Write a start for me', 'Başlangıç kodunu yaz')}</button></div><div class="ed-host"></div><div class="ed-ask" hidden></div></div></section>
        <section class="pane page" id="pane-check" role="tabpanel" aria-labelledby="tab-check"><div class="fb-check"></div></section>
        <section class="pane page" id="pane-hands" role="tabpanel" aria-labelledby="tab-hands"><p class="quiet none">${T('Parts that you can press, turn or cover appear here: buttons, knobs, sensors.', 'Basabildiğin, çevirebildiğin ya da önünü kapatabildiğin parçalar burada görünür: butonlar, düğmeler, sensörler.')}</p><div class="ctls"></div><div class="notes"></div></section>
        <section class="pane" id="pane-serial" role="tabpanel" aria-labelledby="tab-serial"><pre class="serial" tabindex="0" aria-label="${T('Serial output', 'Seri çıktı')}"></pre><form class="send"><input aria-label="${T('Text to send', 'Gönderilecek metin')}" placeholder="${T('Send a message to the board', 'Karta mesaj gönder')}"><button class="btn small">${T('Send', 'Gönder')}</button></form></section></div></section></div>`;
    const $ = s => root.querySelector(s); [this.hint, this.sel, this.panel, this.listEl, this.box] = ['.pl-hint', '.fb-sel', '.pl-panel', '.fb-list', '.player'].map($);
    this.bench = new Bench($('.pl-bench')); this.live = new Live(this.bench, { status: (k, e) => this.status(k, e), serial: t => this.serial(t), line: n => this.line(n), warning: w => this.warning(w), tick: s => task?.tick(s) });
    this.editor = new Editor($('.ed-host'), { value: project.code, label: T('Your sketch', 'Kodun'), onChange: () => { $('.ed-ask').hidden = true; this.keep(); this.touch(); }, onLine: n => this.ask(n) });
    this.out = $('.serial'); $('.send').onsubmit = e => { e.preventDefault(); const el = e.target.querySelector('input'); if (el.value && this.live.send(el.value + '\n')) el.value = ''; };
    const canvas = this.bench.canvas, on = (t, f, el = canvas, o) => { el.addEventListener(t, f, o); return () => el.removeEventListener(t, f, o); };
    this.offs = [handsOn(this.bench, this.live, () => this.d, () => this.controls), on('pointerdown', e => this.down(e), canvas, true), on('pointermove', e => this.move(e)), on('pointerup', e => this.up(e)), on('pointercancel', () => this.drop(true)), on('keydown', e => this.key(e), window), on('pointerdown', () => unlock(), root, { once: true }), on('pagehide', () => this.store(), window),
      actions(root, new Proxy({}, { get: (_, k) => this.acts()[k] }))];
    canvas.setAttribute('aria-label', T('Bench. Tab through the parts with N, move with the arrow keys, R turns, Delete removes.', 'Masa. N ile parçalar arasında gez, ok tuşlarıyla taşı, R döndürür, Delete siler.')); canvas.setAttribute('role', 'application');
    $('.fb-find input').oninput = e => this.drawer(e.target.value); this.listEl.addEventListener('pointerdown', e => this.pull(e)); this.sel.addEventListener('change', e => this.attr(e));
    this.drawer(''); if (this.bench.w < 620) this.bench.setShift(0, -0.06); this.show(true); task?.mount(this, $('#pane-task')); this.setTab(task ? 'task' : 'code'); this.status('stop'); if (!task && this.d.parts.length <= 2 && !this.d.wires.length) this.say(T('Add a part, then tap two holes to join them with a wire.', 'Bir parça ekle, sonra iki deliğe dokunup kabloyla bağla.'));
  }
  destroy() { this.store(); clearTimeout(this.later); clearTimeout(this.soon); this.offs.forEach(f => f()); this.live.destroy(); this.bench.destroy(); }

  // ---------- showing and keeping ----------
  show(frame) { this.select(null); this.cancelWire(); this.bench.setDiagram(this.d); this.bench.usb(true); if (frame) this.bench.frame(null, { ms: 0, el: 52 }); this.root.querySelector('.fb-name b').textContent = this.name; this.root.querySelector('.ino').textContent = this.file; this.after(true); }
  get file() { return (this.name.normalize('NFKD').replace(/ı/g, 'i').replace(/[^\w]+/g, '_').replace(/^_+|_+$/g, '') || 'sketch') + '.ino'; }
  get data() { return { name: this.name, code: this.editor.value, diagram: this.d }; }
  touch() { this.touched = true; this.task?.changed(); }
  store() { clearTimeout(this.later); this.later = null; if (this.task && !this.touched) return; if (!(this.task ? this.task.store(clone(this.data)) : saveProject(this.id, clone(this.data))) && !this.told) { this.told = true; toast(T('This browser does not keep your projects.', 'Bu tarayıcı projelerini kaydetmiyor.')); } }
  keep() { clearTimeout(this.later); this.later = setTimeout(() => this.store(), 500); }
  // call before a change
  mark() { this.live.stop(); this.undoList.push(JSON.stringify(this.d)); if (this.undoList.length > 80) this.undoList.shift(); this.redoList = []; }
  // call after a change
  after(quiet) {
    if (!quiet) { this.keep(); this.touch(); } const has = controlled(this.d).length; this.controls = mountControls(this.root.querySelector('.ctls'), this.d, this.live, { names: p => this.label(p) }); this.root.querySelector('#pane-hands .none').hidden = !!has;
    for (const [k, list] of [['undo', this.undoList], ['redo', this.redoList]]) this.root.querySelector(`[data-do=${k}]`).disabled = !list.length;
    clearTimeout(this.soon); this.soon = setTimeout(() => this.examine(quiet), 220);
  }
  label(p) { const same = this.d.parts.filter(q => q.type === p.type), n = pick(partInfo(p.type).label); return p.type === 'led' ? pick(colorName(p.attrs?.color || 'red')) + ' LED' + (same.filter(q => q.attrs?.color === p.attrs?.color).length > 1 ? ' ' + (same.indexOf(p) + 1) : '') : same.length > 1 ? `${n} ${same.indexOf(p) + 1}` : n; }
  travel(from, to) { if (!from.length) return; this.live.stop(); to.push(JSON.stringify(this.d)); this.d = JSON.parse(from.pop()); this.show(); this.keep(); this.touch(); }
  // another circuit and sketch in the same project; Undo brings the circuit back
  replace(p) { this.mark(); this.d = p.diagram; this.editor.set(p.code); this.known = null; this.show(true); this.touch(); this.store(); this.status('stop'); this.after(true); }

  // ---------- the parts drawer ----------
  drawer(query) {
    const plain = s => s.toLocaleLowerCase(getLang()).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i'), q = plain(query.trim()), fits = t => !q || plain([t, ...Object.values(partInfo(t).label)].join(' ')).includes(q);
    const mine = this.task && !q ? this.task.types : []; const row = t => `<li><button data-do="add" data-arg="${t}" title="${esc(pick(partInfo(t).label))}">${thumb({ type: t })}<span>${esc(pick(partInfo(t).label))}</span></button></li>`;
    this.listEl.innerHTML = (mine.length ? `<h3>${T('For this task', 'Bu görev için')}</h3><ul class="for-task">${mine.map(row).join('')}</ul>` : '') + Object.entries(GROUPS).map(([g, name]) => { const list = TYPES.filter(t => partInfo(t).group === g && fits(t)); return list.length ? `<h3>${esc(pick(name))}</h3><ul>${list.map(t => `<li><button data-do="add" data-arg="${t}" class="${this.kit[t] ? 'mine' : ''}" title="${esc(pick(partInfo(t).label))}">${thumb({ type: t })}<span>${esc(pick(partInfo(t).label))}</span></button></li>`).join('')}</ul>` : ''; }).join('') || `<p class="quiet">${T('No part with this name.', 'Bu isimde parça yok.')}</p>`;
  }
  // dragging a part out of the drawer
  pull(e) {
    const btn = e.target.closest('[data-do=add]'); if (!btn || e.pointerType === 'touch' || e.button) return; const type = btn.dataset.arg, x0 = e.clientX, y0 = e.clientY; let part = null; this.pulled = false;
    const move = ev => {
      if (!part && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 9) return;
      if (!part) { this.pulled = true; this.mark(); part = this.make(type, { ...freeSpot(type, this.attrsOf(type), this.d) }); this.d.parts.push(part); this.bench.index(); this.bench.addPart(part); this.hold(part, null); document.body.style.cursor = 'grabbing'; }
      this.carry(ev);
    };
    const end = ev => { removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); document.body.style.cursor = ''; if (!part) return; const r = this.bench.canvas.getBoundingClientRect(), inside = ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom; if (inside) this.drop(); else { this.held = null; this.bench.controls.enabled = true; this.d = JSON.parse(this.undoList.pop()); this.show(); } setTimeout(() => { this.pulled = false; }, 0); };
    addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  }
  attrsOf(type) { return type === 'breadboard' ? { front: 'a' } : {}; }
  make(type, spot) { return { id: uniqueId(this.d.parts, type), type, x: spot.x, y: spot.y, rot: spot.rot || 0, attrs: { ...(PARTS[type].attrs || {}), ...this.attrsOf(type), ...(spot.attrs || {}) } }; }
  add(type) {
    if (this.pulled) return; this.mark(); const part = this.make(type, freeSpot(type, this.attrsOf(type), this.d)); this.d.parts.push(part); this.box.classList.remove('drawer-open');
    this.bench.index(); this.bench.fitMat(); this.bench.placePart(part, { ms: 700 }).then(() => { play.part(); this.bench.forgetPins(); this.bench.rewire(); if (['uno', 'esp32', 'nano'].includes(type)) this.bench.usb(true); }); this.after(); this.select({ part: part.id });
    if (partInfo(type).seat === 'mat') this.bench.frame(null, { el: 52, ms: 600 }); announce(T(`${this.label(part)} added`, `${this.label(part)} eklendi`));
  }

  // ---------- pointer ----------
  down(e) {
    if (e.button || this.live.running) { if (this.live.running) this.press = { x: e.clientX, y: e.clientY, run: true }; return; }
    const hit = this.bench.pickPart(e), part = hit && this.d.parts.find(p => p.id === hit.id); this.press = { x: e.clientX, y: e.clientY, part, id: e.pointerId };
    // small parts can be dragged at once, large boards only after they were selected (else the bench turns)
    if (part && !this.first && (this.selected?.part === part.id || !(isBoard(part.type) || partInfo(part.type).group === 'board'))) { this.press.drag = true; this.bench.controls.enabled = false; }
  }
  move(e) {
    const p = this.press; if (this.held) { this.carry(e); return; }
    if (p?.drag && Math.hypot(e.clientX - p.x, e.clientY - p.y) > (e.pointerType === 'touch' ? 12 : 6)) { this.mark(); this.hold(p.part, p); this.bench.canvas.setPointerCapture?.(e.pointerId); this.carry(e); return; }
    if (e.buttons || this.live.running || e.pointerType === 'touch') return;
    const q = this.pin(e); this.bench.canvas.style.cursor = q ? 'crosshair' : this.bench.pickPart(e) ? 'grab' : ''; this.tipOn(q); if (this.first) this.stretch(q, e);
  }
  up(e) {
    const p = this.press; this.press = null; if (this.held) { this.drop(); return; } this.bench.controls.enabled = true; if (!p || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 9) return;
    if (p.run) { const h = this.bench.pickPart(e), t = h && this.d.parts.find(q => q.id === h.id); if (!t || !partInfo(t.type).controls) this.say(T('The sketch is running. Press Stop to change the circuit.', 'Program çalışıyor. Devreyi değiştirmek için Durdur’a bas.')); return; }
    this.tap(e, p.part);
  }
  pin(e) { const q = this.bench.pinAt(e, e.pointerType === 'touch' ? 26 : 15); if (!q) return null; if (!isBoard(q.part.type) && seatOf(q.part) === 'bb' && !freeHole(q.key, this.d)) return null; return q; }
  tap(e, part) {
    const q = this.pin(e); if (e.pointerType === 'touch' && this.closer(q)) return;
    if (this.first) { if (q) this.finish(q.key); else { this.cancelWire(); this.say(''); } return; }
    const near = q && (s => Math.hypot(s.x - e.clientX, s.y - e.clientY) < (e.pointerType === 'touch' ? 9 : 5.5))(this.bench.screen(q.a.pos)) && freeHole(q.key, this.d) === q.key;   // a free hole right beside a plug
    const wire = near ? null : this.bench.pickWire(e); if (wire && (!part || isBoard(part.type))) { this.select({ wire: wire.id }); return; }
    const small = part && !isBoard(part.type) && seatOf(part) === 'bb'; if (q && !small) { this.begin(q.key); return; }
    if (part) this.select({ part: part.id }); else this.select(null);
  }
  // On a phone the holes are too small in the full view: the first tap comes closer, the second one picks the hole
  closer(q) {
    if (!q || (q.part && !isBoard(q.part.type) && seatOf(q.part) === 'bb')) return false; const v = q.a.pos.clone(), a = this.bench.screen(v), b = this.bench.screen(v.setX(v.x + 2.54)); const gap = Math.hypot(a.x - b.x, a.y - b.y); if (gap > 15 || this.near && gap > 9) return false;   // once we came closer, the next tap always counts
    this.bench.closeUp({ pins: [q.key] }, { el: 58, min: Math.min(52, this.bench.w * 0.1), ms: 420 }); this.near = true; this.select(null); this.say(this.first ? T('Now tap the hole where the wire ends.', 'Şimdi kablonun gireceği deliğe dokun.') : T('Now tap the hole where the wire starts.', 'Şimdi kablonun başlayacağı deliğe dokun.')); return true;
  }
  far() { if (this.near) { this.near = false; this.bench.frame(null, { el: 52, ms: 420 }); } }
  tipOn(q) { if (!q) { this.tip?.remove(); this.tip = null; return; } const name = legName(q.part.type, q.name), text = pinName(q.key, this.d, true) + (name ? ' · ' + name : ''); if (!this.tip) this.tip = this.bench.label(q.a.pos, text, { cls: 'tip' }); this.tip.el.textContent = text; this.tip.move(q.a.pos.clone().addScaledVector(q.a.dir, 5)); }

  // ---------- moving ----------
  hold(part, press) { const e = press ? this.bench.pointOn({ clientX: press.x, clientY: press.y }, this.bench.surface(part)) : null; this.select(null); this.tipOn(null); this.held = { part, dx: e ? part.x - e.x / 0.254 : 0, dy: e ? part.y - e.z / 0.254 : 0, x: part.x, y: part.y, map: holes({ parts: this.d.parts.filter(p => p !== part) }), riders: isBoard(part.type) ? riders(this.d, part) : [] }; this.bench.controls.enabled = false; }
  carry(e) {
    const h = this.held, at = this.bench.pointOn(e, h.part.type.startsWith('breadboard') ? 4 : 9); if (!at) return; const s = snap(h.part, at.x / 0.254 + h.dx, at.z / 0.254 + h.dy, this.d, h.map); if (s.x === h.part.x && s.y === h.part.y) return;
    const dx = s.x - h.part.x, dy = s.y - h.part.y; for (const p of [h.part, ...h.riders]) { p.x += dx; p.y += dy; } if (h.riders.length || isBoard(h.part.type)) this.bench.index();
    for (const p of [h.part, ...h.riders]) { this.bench.movePart(p.id); const m = this.bench.parts.get(p.id); if (m) m.model.object.position.y += 3; } if (isBoard(h.part.type)) for (const w of [...this.bench.wires.values()]) this.bench.addWire(w.wire); this.bench.strip(s.on ? holesInStrip(this.firstHole(h.part), this.d) : []);
  }
  firstHole(part) { const q = partPins(part)[0], o = this.bench.holeMap.get(Math.round(q.x) + ',' + Math.round(q.y)); return o ? o.bb.id + ':' + o.name : null; }
  drop(cancel) { const h = this.held; this.held = null; this.press = null; this.bench.controls.enabled = true; this.bench.clearStrip(); if (!h) return; void cancel; for (const p of [h.part, ...h.riders]) this.bench.movePart(p.id); this.bench.rewire(); if (partInfo(h.part.type).group === 'board') this.bench.usb(true); if (h.x === h.part.x && h.y === h.part.y && this.undoList.at(-1) === JSON.stringify(this.d)) this.undoList.pop(); play.part(); this.after(); this.select({ part: h.part.id }); }
  shiftBy(dx, dy) { const part = this.part; if (!part) return; this.mark(); const list = [part, ...(isBoard(part.type) ? riders(this.d, part) : [])]; for (const p of list) { p.x += dx; p.y += dy; } this.bench.index(); for (const p of list) this.bench.movePart(p.id); this.bench.rewire(); this.after(); this.select({ part: part.id }); }

  // ---------- wires ----------
  begin(key) { const from = freeHole(key, this.d); if (!from) { this.say(T('Every hole here is in use. One hole or pin takes one wire: continue from a rail or another strip.', 'Burada boş delik yok. Bir delik ya da pin tek kablo alır: bir raydan ya da başka bir sütundan devam et.'), 'no'); play.wrong(); return; } this.select(null); this.first = from; this.bench.mark(from, pinName(from, this.d)); this.bench.strip(this.stripOf(from)); this.say(T(`From **${pinName(from, this.d, true)}**. Tap where the wire ends.`, `Başlangıç: **${pinName(from, this.d, true)}**. Kablonun gideceği yere dokun.`)); play.key?.(); this.far(); }
  stripOf(key) { const p = this.d.parts.find(q => q.id === split(key)[0]); return p && isBoard(p.type) ? holesInStrip(key, this.d) : []; }
  finish(key) {
    const from = this.first; if (key === from) { this.cancelWire(); this.say(''); return; } const to = freeHole(key, this.d); if (!to || to === from) { this.say(T('No free hole there. Tap another one.', 'Orada boş delik yok. Başka bir yere dokun.'), 'no'); play.wrong(); return; }
    this.cancelWire(); this.mark(); const w = { id: wireId(this.d.wires), a: from, b: to, color: this.nextColor(from, to) }; this.d.wires.push(w); this.bench.addWire(w); this.bench.forgetPins(); play.wire(); this.after(); this.say(''); this.far(); this.select({ wire: w.id }); announce(T('Wire added', 'Kablo eklendi'));
  }
  nextColor(a, b) { const names = [a, b].map(k => split(k)[1]); if (names.some(n => /^GND|^[tb]n\d/.test(n))) return 'black'; if (names.some(n => /^(5V|3V3|VCC|VIN)|^[tb]p\d/.test(n))) return 'red'; const list = ['yellow', 'green', 'blue', 'orange', 'purple', 'white']; return list[this.color++ % list.length]; }
  stretch(q, e) { const A = this.bench.anchor(this.first), v = q ? null : this.bench.pointOn(e, 16); this.rub(); if (!q && !v) return; const end = q ? { ...q.a, pos: q.a.pos.clone().addScaledVector(q.a.dir, 9), kind: q.a.kind === 'hole' ? 'hole*' : q.a.kind } : { pos: v, dir: v.clone().set(0, 1, 0), kind: 'hole*' }; this.rubber = this.bench.buildWire(A, end, 'white', { seed: 3 }); this.rubber.traverse(o => { o.raycast = () => {}; }); this.bench.world.add(this.rubber); this.bench.invalidate(true); }
  rub() { if (this.rubber) { this.bench.world.remove(this.rubber); this.rubber = null; this.bench.invalidate(true); } }
  cancelWire() { this.first = null; this.rub(); this.bench.clearMarks(); this.bench.clearStrip(); }

  // ---------- selection ----------
  get part() { return this.selected?.part ? this.d.parts.find(p => p.id === this.selected.part) : null; }
  get wire() { return this.selected?.wire ? this.d.wires.find(w => w.id === this.selected.wire) : null; }
  select(what) {
    this.selected = what; this.bench.focusGlow(what ? [what.part || what.wire] : [], '#ffb547'); const p = this.part, w = this.wire; this.sel.hidden = !(p || w); if (!(p || w)) return; this.hint.innerHTML = '';
    if (p) {
      const edit = Object.entries(partInfo(p.type).edit || {}); this.sel.innerHTML = `<b>${esc(this.label(p))}</b>${edit.map(([k, c]) => `<label><span>${esc(pick(c.label))}</span><select data-attr="${k}">${(c.options || Array.from({ length: Math.round((c.max - c.min) / (c.step || 1)) + 1 }, (_, i) => c.min + i * (c.step || 1))).map(o => `<option value="${o}" ${String(p.attrs?.[k] ?? PARTS[p.type].attrs?.[k]) === String(o) ? 'selected' : ''}>${esc(this.option(k, o))}</option>`).join('')}</select></label>`).join('')}
       <span class="fb-tools"><button class="icon-btn" data-do="turn" aria-label="${T('Turn', 'Döndür')}" title="${T('Turn', 'Döndür')} (R)">${icon('turn')}</button><button class="icon-btn" data-do="twin" aria-label="${T('One more', 'Bir tane daha')}" title="${T('One more', 'Bir tane daha')}">${icon('copy')}</button><a class="icon-btn" href="#/part/${p.type}" aria-label="${T('About this part', 'Bu parça nedir?')}" title="${T('About this part', 'Bu parça nedir?')}">${icon('learn')}</a><button class="icon-btn" data-do="remove" aria-label="${T('Remove', 'Kaldır')}" title="${T('Remove', 'Kaldır')} (Delete)">${icon('trash')}</button></span>`;
    } else this.sel.innerHTML = `<b>${esc(pinName(w.a, this.d))} → ${esc(pinName(w.b, this.d))}</b><span class="fb-colors" role="group" aria-label="${T('Colour', 'Renk')}">${Object.entries(WIRE_COLORS).map(([c, hex]) => `<button data-do="color" data-arg="${c}" style="--c:${hex}" aria-pressed="${w.color === c}" aria-label="${esc(pick(colorName(c)))}" title="${esc(pick(colorName(c)))}"></button>`).join('')}</span><span class="fb-tools"><button class="icon-btn" data-do="remove" aria-label="${T('Remove', 'Kaldır')}" title="${T('Remove', 'Kaldır')} (Delete)">${icon('trash')}</button></span>`;
  }
  option(key, v) { if (key === 'color') return pick(colorName(v)); if (key === 'ohms') return v >= 1000 ? num(v / 1000, v % 1000 ? 1 : 0) + ' kΩ' : v + ' Ω'; if (key === 'uf') return v + ' µF'; const words = { cathode: T('common −', 'ortak −'), anode: T('common +', 'ortak +'), passive: T('passive', 'pasif'), active: T('active', 'aktif'), strip: T('strip', 'şerit'), ring: T('ring', 'halka') }; return words[v] || String(v); }
  attr(e) { const k = e.target.dataset.attr, p = this.part; if (!k || !p) return; const old = partInfo(p.type).edit[k], raw = e.target.value, v = (old.options || [0]).some(o => typeof o === 'number') ? Number(raw) : raw; this.mark(); p.attrs = { ...(p.attrs || {}), [k]: v }; this.bench.addPart(p); this.bench.rewire(); this.after(); this.select({ part: p.id }); }
  turn() { const p = this.part; if (!p) return; this.mark(); const first = partPins(p)[0]; p.rot = ((p.rot || 0) + 90) % 360; if (seatOf(p) === 'bb') { const now = partPins(p)[0], s = snap(p, p.x + first.x - now.x, p.y + first.y - now.y, this.d); p.x = s.x; p.y = s.y; } this.bench.index(); this.bench.addPart(p); this.bench.rewire(); if (partInfo(p.type).group === 'board') this.bench.usb(true); this.after(); this.select({ part: p.id }); }
  remove() {
    const p = this.part, w = this.wire; if (!p && !w) return; this.mark(); this.select(null);
    if (w) { this.d.wires = this.d.wires.filter(q => q !== w); this.bench.diagram = this.d; this.bench.removeWire(w.id); }
    else { const gone = this.d.wires.filter(q => [q.a, q.b].some(k => split(k)[0] === p.id)); this.d.wires = this.d.wires.filter(q => !gone.includes(q)); this.d.parts = this.d.parts.filter(q => q !== p); this.bench.diagram = this.d; gone.forEach(q => this.bench.removeWire(q.id)); this.bench.removePart(p.id); this.bench.rewire(); if (partInfo(p.type).group === 'board') this.bench.usb(true); }
    this.bench.forgetPins(); this.after(); play.wire(); this.say(T('Removed. Undo brings it back.', 'Kaldırıldı. Geri al düğmesi geri getirir.'));
  }
  key(e) {
    if (e.target.closest?.('input,textarea,select,dialog')) return; const cmd = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (cmd && k === 'z') { e.preventDefault(); this.acts()[e.shiftKey ? 'redo' : 'undo'](); return; } if (cmd && k === 'y') { e.preventDefault(); this.acts().redo(); return; } if (cmd || e.altKey) return;
    if (k === 'escape') { this.cancelWire(); this.select(null); this.say(''); this.box.classList.remove('drawer-open'); return; } if (this.live.running) return;
    if ((k === 'delete' || k === 'backspace') && this.selected) { e.preventDefault(); this.remove(); } else if (k === 'r' && this.part) this.turn();
    else if (k === 'n' && this.d.parts.length) { const i = this.d.parts.indexOf(this.part), p = this.d.parts[(i + 1) % this.d.parts.length]; this.select({ part: p.id }); announce(this.label(p)); }
    else if (/^arrow/.test(k) && this.part) { e.preventDefault(); const s = { arrowleft: [-10, 0], arrowright: [10, 0], arrowup: [0, -10], arrowdown: [0, 10] }[k]; this.shiftBy(...s); }
  }

  // ---------- check ----------
  examine(quiet) {
    let list = []; try { list = diagnose(this.d); } catch (e) { console.warn(e); } this.findings = list; const bad = list.filter(f => f.level !== 'hint'), tab = this.root.querySelector('#tab-check'), key = f => f.code + f.parts.join() + f.holes.join(), old = this.known || new Set();
    tab.innerHTML = T('Check', 'Kontrol') + (bad.length ? `<em class="${bad.some(f => f.level === 'error') ? 'bad' : ''}">${bad.length}</em>` : '') + '<i></i>';
    this.root.querySelector('.fb-check').innerHTML = `<h2>${bad.length ? T('Look at this first', 'Önce buna bak') : this.d.wires.length ? T('The wiring looks right', 'Bağlantılar doğru görünüyor') : T('Circuit check', 'Devre kontrolü')}</h2>${list.length ? `<ul class="finds">${list.map((f, i) => `<li class="${f.level}"><button data-do="find" data-arg="${i}">${icon(f.level === 'hint' ? 'lamp' : 'warn', 20)}<span>${md(pick(f.text))}</span></button></li>`).join('')}</ul>` : `<p>${this.d.wires.length ? T('No short circuit, no reversed part, no open leg found. Whether the sketch uses the right pins shows when it runs.', 'Kısa devre, ters parça ya da boşta kalan bacak bulunmadı. Programın doğru pinleri kullanıp kullanmadığı çalışınca belli olur.') : T('As soon as you connect something, short circuits, reversed parts and forgotten wires are listed here, each with its reason.', 'Bir şey bağladığın anda kısa devreler, ters takılmış parçalar ve unutulan kablolar nedeniyle birlikte burada listelenir.')}</p>`}`;
    const news = bad.find(f => f.level === 'error' && !old.has(key(f))); this.known = new Set(list.map(key)); if (news && !quiet) { this.say(esc(pick(news.text)), 'no'); tab.classList.toggle('new', this.tab !== 'check'); }
  }
  find(i) { const f = this.findings[i]; if (!f) return; this.select(null); this.cancelWire(); this.bench.focusGlow([...f.parts, ...f.wires.map(w => typeof w === 'number' ? this.d.wires[w]?.id : w)].filter(Boolean), '#ff6d5f'); f.holes.slice(0, 6).forEach(h => this.bench.mark(h, pinName(h, this.d), { color: '#ff8a7e', strong: false })); this.bench.closeUp({ parts: f.parts.filter(id => !isBoard(this.d.parts.find(p => p.id === id)?.type || '')), pins: f.holes }, { el: 54, min: 110 }); }

  // ---------- code and running ----------
  setTab(k) { this.tab = k; for (const b of this.panel.querySelectorAll('[role=tab]')) { const on = b.dataset.arg === k; b.setAttribute('aria-selected', on); if (on) b.classList.remove('new'); } for (const el of this.panel.querySelectorAll('.pane')) el.hidden = el.id !== 'pane-' + k; if (k === 'code') this.editor.paint(); }
  start() {
    this.cancelWire(); this.select(null); this.say(''); this.out.textContent = ''; this.root.querySelector('.notes').innerHTML = ''; this.editor.fail(0);
    if (!this.d.parts.some(p => partInfo(p.type).group === 'board')) { this.say(T('A board has to run the sketch. Add an Arduino Uno.', 'Programı bir kart çalıştırır. Bir Arduino Uno ekle.'), 'no'); return; }
    if (blankCode(this.editor.value)) { this.setTab('code'); this.say(T('The sketch is still empty. “Write a start for me” fills in the first lines for this circuit.', 'Program henüz boş. “Başlangıç kodunu yaz” bu devre için ilk satırları yazar.'), 'no'); return; }
    if (!this.live.start(this.d, this.editor.value)) { this.task?.start(); this.live.setSlow(!!this.slow); this.live.showCurrent(!!this.current); if (controlled(this.d).length && (this.tab === 'code' || this.tab === 'task') && !this.slow) this.root.querySelector('#tab-hands').classList.add('new'); }
  }
  async status(kind, error) { const b = this.root.querySelector('.run'), on = kind === 'run'; b.innerHTML = on ? icon('stop', 18) + T('Stop', 'Durdur') : icon('play', 18) + T('Run', 'Çalıştır'); b.classList.toggle('on', on); this.box.classList.toggle('running', on); if (kind === 'error') { this.setTab('code'); this.editor.fail(error.line); const d = await errorText(error), box = this.root.querySelector('.ed-ask'); if (!box) return; box.hidden = false; box.innerHTML = `<p class="bad"><b>${error.line ? T('Line ', 'Satır ') + error.line : T('Problem', 'Sorun')}</b> ${esc(d.text)}</p>`; announce(d.text); play.wrong(); } }
  serial(text) { const near = this.out.scrollHeight - this.out.scrollTop - this.out.clientHeight < 40; this.out.textContent = text.slice(-9000); if (near) this.out.scrollTop = this.out.scrollHeight; if (this.tab !== 'serial') this.root.querySelector('#tab-serial').classList.add('new'); }
  line(n) { this.editor?.running(n); if (n && this.asked !== n) { this.asked = n; this.ask(n, true); } }
  async warning(w) { const text = await warningText(w), box = this.root.querySelector('.notes'); if (!box) return; box.insertAdjacentHTML('beforeend', `<p class="note">${icon('warn', 18)}<span>${esc(text)}</span></p>`); this.say(esc(text), 'no'); }
  ask(n, live) { const line = this.editor.value.split('\n')[n - 1], box = this.root.querySelector('.ed-ask'), text = line?.trim() ? pick(explainLine(line, this.editor.value)) : ''; if (!live) this.editor.ask(text ? n : 0); box.hidden = !text; box.innerHTML = text ? `<code>${highlight(line.trim())}</code><p>${md(text)}</p>` : ''; }
  say(text, kind = '') { this.box.classList.toggle('wiring', !!(this.first || this.near)); this.hint.innerHTML = text ? md(text).replace(/&amp;(\w+|#\d+);/g, '&$1;') : ''; this.hint.className = 'pl-hint ' + kind; if (text) { this.sel.hidden = true; if (kind) { void this.hint.offsetWidth; this.hint.classList.add('pulse'); } announce(this.hint.textContent); } }
  async writeStart() {
    const s = starter(this.d); if (!s) { this.say(T('Connect a part to a pin of the board first. The first lines depend on the wiring.', 'Önce bir parçayı kartın bir pinine bağla. İlk satırlar bağlantıya göre yazılır.'), 'no'); return; }
    if (!blankCode(this.editor.value)) { const { value } = await dialog({ title: T('Replace your sketch?', 'Kodun değişsin mi?'), body: `<p>${T('The new lines replace everything in the editor.', 'Yeni satırlar editördeki her şeyin yerine geçer.')}</p>`, buttons: [{ value: 'no', label: T('Keep mine', 'Benimki kalsın') }, { value: 'yes', label: T('Replace', 'Değiştir'), main: true }] }); if (value !== 'yes') return; }
    this.live.stop(); this.editor.set(s.code); this.keep(); if (s.rest.length) toast(T(`Not covered: ${s.rest.map(t => partInfo(t).label.en).join(', ')}. Their part pages show a sketch.`, `Eklenmeyenler: ${s.rest.map(t => partInfo(t).label.tr).join(', ')}. Parça sayfalarında örnek program var.`));
  }

  // ---------- projects, links ----------
  async projects() {
    this.store(); const all = projects(), body = `<ul class="fb-projects">${all.list.map(p => `<li><label><input type="radio" name="p" value="${esc(p.id)}" ${p.id === this.id ? 'checked' : ''}><span>${esc(p.name)}</span><small>${p.updated ? new Date(p.updated).toLocaleDateString(getLang() === 'tr' ? 'tr-TR' : 'en-GB') : ''}</small></label></li>`).join('')}</ul><label class="field"><span>${T('Name of the open project', 'Açık projenin adı')}</span><input name="name" maxlength="60" value="${esc(this.name)}"></label>`;
    const { value, el } = await dialog({ title: T('Your projects', 'Projelerin'), body, buttons: [{ value: 'delete', label: T('Delete the open one', 'Açık olanı sil') }, { value: 'new', label: T('New', 'Yeni') }, { value: 'ok', label: T('Open', 'Aç'), main: true }] }), chosen = el.querySelector('input[name=p]:checked')?.value, name = el.querySelector('input[name=name]').value.trim();
    if (!value) return; if (name && name !== this.name && value !== 'delete') { this.name = name; this.store(); this.show(); }
    if (value === 'new') this.open(newId(), fresh()); else if (value === 'ok' && chosen && chosen !== this.id) this.openSaved(chosen);
    else if (value === 'delete') { const sure = await dialog({ title: T(`Delete “${this.name}”?`, `“${this.name}” silinsin mi?`), body: `<p>${T('It is only saved in this browser and cannot be brought back.', 'Proje yalnızca bu tarayıcıda kayıtlı, geri getirilemez.')}</p>`, buttons: [{ value: 'no', label: T('Keep it', 'Kalsın') }, { value: 'yes', label: T('Delete', 'Sil'), main: true }] }); if (sure.value === 'yes') { clearTimeout(this.later); removeProject(this.id); const next = projects(); if (next.current) this.openSaved(next.current); else this.open(newId(), fresh()); } }
  }
  openSaved(id) { const p = clean(projects().list.find(q => q.id === id)); if (!p) { toast(T('This project cannot be read.', 'Bu proje okunamıyor.')); return; } this.open(id, p); }
  open(id, project) { this.live.stop(); this.id = id; this.name = project.name; this.d = project.diagram; this.undoList = []; this.redoList = []; this.known = null; this.editor.set(project.code); this.show(true); this.store(); }
  async share() {
    let link; try { link = location.href.split('#')[0] + '#/bench/' + await pack(this.data); } catch { toast(T('This browser is too old to make a link.', 'Bu tarayıcı bağlantı oluşturmak için çok eski.')); return; }
    const { value } = await dialog({ title: T('Share this circuit', 'Bu devreyi paylaş'), body: `<p>${T('The whole circuit and its sketch are inside the link. Nothing is stored on a server.', 'Devrenin tamamı ve kodu bağlantının içindedir. Sunucuya hiçbir şey kaydedilmez.')}</p><textarea class="fb-link" readonly rows="4" aria-label="${T('Link', 'Bağlantı')}">${esc(link)}</textarea>`, buttons: [{ value: 'ino', label: T('Save as .ino', '.ino olarak kaydet') }, { value: 'copy', label: T('Copy the link', 'Bağlantıyı kopyala'), main: true }] });
    if (value === 'copy') copy(link); if (value === 'ino') download(this.file, this.editor.value);
  }
  acts() {
    const press = (el, on) => el.setAttribute('aria-pressed', String(on));
    return {
      ...this.task?.acts(), add: t => this.add(t), drawer: () => { this.box.classList.toggle('drawer-open'); }, run: () => { if (this.live.running) this.live.stop(); else this.start(); }, tab: k => this.setTab(k), find: i => this.find(i),
      slow: (_, el) => { this.slow = !this.slow; press(el, this.slow); this.live.setSlow(this.slow); if (this.slow) this.setTab('code'); else this.editor.running(0); }, current: (_, el) => { this.current = !this.current; press(el, this.current); this.live.showCurrent(this.current); },
      undo: () => this.travel(this.undoList, this.redoList), redo: () => this.travel(this.redoList, this.undoList), fit: () => this.bench.frame(null, { el: 52 }), top: () => this.bench.frame(null, { el: 88 }),
      turn: () => this.turn(), remove: () => this.remove(), twin: () => { const p = this.part; if (!p) return; const attrs = p.attrs, type = p.type; this.add(type); const n = this.d.parts.at(-1); if (JSON.stringify(n.attrs) !== JSON.stringify(attrs)) { n.attrs = { ...attrs }; Object.assign(n, (({ x, y, rot }) => ({ x, y, rot }))(freeSpot(type, attrs, { parts: this.d.parts.filter(q => q !== n), wires: this.d.wires }))); this.bench.addPart(n); this.after(); this.select({ part: n.id }); } },
      color: c => { const w = this.wire; if (!w) return; this.mark(); w.color = c; this.bench.addWire(w); this.after(); this.select({ wire: w.id }); }, starter: () => this.writeStart(), projects: () => this.projects(), share: () => this.share(),
      guide: () => { if (this.d.parts.length < 2) { this.say(T('Put some parts on the bench first.', 'Önce masaya birkaç parça koy.'), 'no'); return; } this.store(); this.navigate.to('#/guide'); },
      sound: (_, el) => { const on = toggleSound(); press(el, on); el.innerHTML = icon(on ? 'voice' : 'mute'); }, lang: () => { this.store(); this.navigate.lang(getLang() === 'tr' ? 'en' : 'tr'); }
    };
  }
}

// Which project opens: a shared link, a draft from a guided project, the last one, or an empty bench
export function firstProject(shared) {
  const box = load(KEYS.bench, {}); if (shared) return { id: newId(), project: shared, isNew: true };
  if (box.draft) { const p = clean(box.draft); delete box.draft; save(KEYS.bench, box); if (p) return { id: newId(), project: p, isNew: true }; }
  const all = projects(), it = all.list.find(p => p.id === all.current) || all.list[0], p = it && clean(it); return p ? { id: it.id, project: p } : { id: newId(), project: fresh(), isNew: true };
}
