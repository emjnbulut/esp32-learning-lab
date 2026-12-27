// The code phase: the sketch grows piece by piece. For every piece the person chooses how much help to take:
//   show  the piece is written for them        fill  a few values are missing        type  they write it themselves
import { T, pick, esc, md, icon, announce, toast } from '../ui.mjs';
import { play } from '../sound.mjs';
import { Editor, highlight, compareCode, differenceText } from '../editor.mjs';
import { explainLine } from '../../content/explain.mjs';

export class Coach {
  constructor(p) { this.p = p; this.byId = new Map(p.chunks.map(c => [c.id, c])); this.list = p.build.chunks; }
  get st() { return this.p.st; }
  get at() { return Math.min(this.st.chunk || 0, this.list.length); }
  get how() { return this.st.how || 'show'; }
  enter() {
    const { bench } = this.p; bench.setDiagram(this.p.diagram); bench.usb(true); bench.frame(null, { ms: 0, el: 50 }); this.turn = 0;
    this.p.panel.innerHTML = `<div class="ed-box"><div class="ed-name"><span>${esc(this.p.build.id)}.ino</span><button class="link" data-do="all">${T('Give me the whole code', 'Kodun tamamını ver')}</button></div><div class="ed-host"></div><div class="ed-ask" hidden></div></div><div class="coach"></div>`;
    this.editor = new Editor(this.p.panel.querySelector('.ed-host'), { readOnly: true, label: T('The sketch so far', 'Şimdiye kadarki kod'), onLine: n => this.ask(n) }); this.box = this.p.panel.querySelector('.coach'); this.show();
  }
  leave() { this.turn++; this.p.bench.focusGlow([]); }
  // The sketch with the first n pieces (in the order of the file). Returns the line range of one piece too.
  sketch(n, focus) {
    const have = new Set(this.list.slice(0, n).map(c => c.id)), lines = []; let range = null;
    for (const c of this.p.chunks) if (have.has(c.id)) { const from = lines.length + 1; lines.push(...c.text.replace(/\n+$/, '').split('\n'), ''); if (c.id === focus) range = [from, lines.length - 1]; }
    return { text: lines.join('\n').replace(/\n+$/, '\n'), range };
  }
  show() {
    const turn = ++this.turn, i = this.at; this.p.progress('code', i / this.list.length); this.ask(0);
    if (i >= this.list.length) { this.finish(); return; }
    const c = this.list[i], chunk = this.byId.get(c.id), text = chunk.text.replace(/^\n+|\n+$/g, ''); this.want = text; this.solved = false;
    const before = this.sketch(i); this.editor.set(before.text); this.editor.mark(0); this.p.bench.focusGlow(c.focus || []);
    const modes = [['show', 'code', T('Write it for me', 'Benim için yaz')], ['fill', 'pencil', T('Fill the gaps', 'Boşlukları doldur')], ['type', 'hand', T('I type it', 'Ben yazayım')]], how = this.how === 'fill' && !c.gaps?.length ? 'show' : this.how;
    this.box.innerHTML = `<div class="page"><div class="bignum"><b>${i + 1}</b><span>/ ${this.list.length}</span></div><h2>${esc(pick(c.title))}</h2><p>${md(pick(c.explain))}</p>
      <div class="seg" role="group" aria-label="${T('How much help do you want?', 'Ne kadar yardım istersin?')}">${modes.map(([k, ic, l]) => `<button data-do="how" data-arg="${k}" aria-pressed="${this.how === k}">${icon(ic, 18)}${l}</button>`).join('')}</div>
      <div class="try">${how === 'fill' ? this.gaps(c, text) : how === 'type' ? `<pre class="model" aria-label="${T('Copy this', 'Bunu yaz')}">${highlight(text)}</pre><div class="ed-mini"></div>` : ''}</div><p class="coach-say" role="status">${this.how === 'fill' && how === 'show' ? T('Nothing to fill in here: read this piece.', 'Bu parçada boşluk yok: okuman yeterli.') : ''}</p></div>
     <div class="bar"><button class="btn" data-do="prev" ${i ? '' : 'disabled'} aria-label="${T('Previous piece', 'Önceki parça')}">${icon('back')}</button>${how === 'show' ? '' : `<button class="btn" data-do="solve">${T('Show the answer', 'Cevabı göster')}</button>`}<button class="btn main" data-do="add" ${how === 'show' ? '' : 'disabled'}>${T('Next piece', 'Sıradaki parça')}${icon('arrow')}</button></div>`;
    this.say = this.box.querySelector('.coach-say');
    if (how === 'show') this.write(turn, i + 1, c.id);
    if (how === 'fill') this.watchGaps(c);
    if (how === 'type') { const mini = this.box.querySelector('.ed-mini'); this.mini = new Editor(mini, { label: T('Type the code here', 'Kodu buraya yaz'), onChange: v => this.typed(v) }); this.mini.text.focus({ preventScroll: true }); }
    announce(`${pick(c.title)}. ${pick(c.explain)}`);
  }
  // Types the piece into the sketch, fast enough not to wait for it
  write(turn, n, id) {
    const { text, range } = this.sketch(n, id), lines = text.split('\n'), piece = lines.slice(range[0] - 1, range[1]).join('\n'), head = lines.slice(0, range[0] - 1).join('\n') + (range[0] > 1 ? '\n' : ''), tail = '\n' + lines.slice(range[1]).join('\n');
    const end = () => { this.editor.set(text); this.editor.mark(...range); };
    if (this.p.bench.reduced) { end(); return; }
    let k = 0, last = performance.now(); const speed = Math.max(120, piece.length / 1.6);
    const step = now => { if (turn !== this.turn) return; k += (now - last) / 1000 * speed; last = now; if (k >= piece.length) { end(); return; } this.editor.set(head + piece.slice(0, Math.floor(k)) + tail); const typed = piece.slice(0, Math.floor(k)).split('\n').length; this.editor.mark(range[0], range[0] + typed - 1); requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  gaps(c, text) {
    const spots = c.gaps.map((g, i) => { let at = -1; for (let k = 0; k < (g.nth || 1); k++) at = text.indexOf(g.text, at + 1); return { g, i, at }; }).filter(s => s.at >= 0).sort((a, b) => a.at - b.at); this.spots = spots; let from = 0, html = '';
    for (const s of spots) { html += highlight(text.slice(from, s.at)) + `<input data-gap="${s.i}" size="${Math.max(3, s.g.text.length + 1)}" maxlength="${s.g.text.length + 12}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${T('Missing piece', 'Eksik parça')} ${s.i + 1}">`; from = s.at + s.g.text.length; }
    return `<pre class="gapcode">${html}${highlight(text.slice(from))}</pre><ul class="hints">${spots.map(s => `<li data-hintfor="${s.i}">${md(pick(s.g.hint))}</li>`).join('')}</ul>`;
  }
  watchGaps(c) {
    const inputs = [...this.box.querySelectorAll('[data-gap]')], right = el => { const g = c.gaps[el.dataset.gap], v = el.value.trim(); return [g.text, ...(g.accept || [])].some(a => a.replace(/\s/g, '') === v.replace(/\s/g, '')); };
    const check = final => { for (const el of inputs) { const ok = right(el); el.classList.toggle('ok', ok); el.classList.toggle('no', final && !!el.value && !ok); this.box.querySelector(`[data-hintfor="${el.dataset.gap}"]`)?.classList.toggle('ok', ok); } if (inputs.every(right)) this.correct(); };
    inputs.forEach((el, i) => { el.oninput = () => check(false); el.onchange = () => check(true); el.onfocus = () => { for (const h of this.box.querySelectorAll('.hints li')) h.classList.toggle('now', h.dataset.hintfor === el.dataset.gap); }; el.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); check(true); const next = inputs.find((q, k) => k > i && !right(q)) || inputs.find(q => !right(q)); if (next) next.focus(); else this.box.querySelector('[data-do=add]').focus(); } }; });
    inputs[0]?.focus({ preventScroll: true });
  }
  typed(v) {
    const d = compareCode(v, this.want); if (!d) { this.correct(); return; }
    // the word that is being typed right now is not a mistake yet
    const unfinished = d.want && d.got && d.want.startsWith(d.got) && v.trimEnd().endsWith(d.got) && !/\s$/.test(v); this.mini.error = d.got && !unfinished ? d.line : null; this.mini.paint();
    this.say.className = 'coach-say ' + (d.got && !unfinished ? 'no' : ''); this.say.innerHTML = unfinished ? '' : md(differenceText(d));
  }
  correct() {
    if (this.solved) return; this.solved = true; play.good(); const c = this.list[this.at], { text, range } = this.sketch(this.at + 1, c.id); this.editor.set(text); this.editor.mark(...range);
    this.say.className = 'coach-say yes'; this.say.textContent = T('Right. This piece is in your sketch now.', 'Doğru. Bu parça artık kodunda.'); const b = this.box.querySelector('[data-do=add]'); b.disabled = false; if (this.how === 'type') this.mini.error = null; b.classList.add('ready');
  }
  ask(n) {
    const box = this.p.panel.querySelector('.ed-ask'), line = n ? this.editor.value.split('\n')[n - 1] : ''; this.editor.ask(line?.trim() ? n : 0); if (!line?.trim()) { box.hidden = true; return; }
    const text = pick(explainLine(line, this.p.code)); box.hidden = !text; box.innerHTML = text ? `<code>${highlight(line.trim())}</code><p>${md(text)}</p>` : '';
  }
  finish() {
    this.editor.set(this.p.code); this.editor.mark(0); this.p.progress('code', 1); this.p.bench.focusGlow([]);
    this.box.innerHTML = `<div class="page"><h2>${T('The sketch is complete.', 'Kod tamam.')}</h2><p>${T('Tap any line above to see what it does. Then run it.', 'Ne yaptığını görmek için yukarıdaki satırlardan birine dokun. Sonra çalıştır.')}</p><div class="row"><button class="btn small" data-do="copy">${icon('copy', 18)}${T('Copy', 'Kopyala')}</button><button class="btn small" data-do="ino">${icon('download', 18)}.ino</button><button class="btn small" data-do="restart">${icon('again', 18)}${T('Go through it again', 'Baştan geç')}</button></div></div><div class="bar"><button class="btn" data-do="prev" aria-label="${T('Previous piece', 'Önceki parça')}">${icon('back')}</button><button class="btn main" data-do="phase" data-arg="run">${icon('play', 18)}${T('Run it', 'Çalıştır')}</button></div>`;
  }
  acts() {
    return {
      how: h => { this.st.how = h; this.p.save(); this.show(); }, prev: () => { this.st.chunk = Math.max(0, this.at - 1); this.p.save(); this.show(); }, add: () => { this.st.chunk = this.at + 1; this.p.save(); this.show(); },
      solve: () => { if (this.how === 'fill') for (const s of this.spots) { const el = this.box.querySelector(`[data-gap="${s.i}"]`); el.value = s.g.text; el.classList.add('ok'); } else this.mini.set(this.want); this.correct(); },
      all: () => { this.st.chunk = this.list.length; this.p.save(); this.show(); }, restart: () => { this.st.chunk = 0; this.p.save(); this.show(); },
      copy: async () => (await import('../ui.mjs')).copy(this.p.code), ino: async () => { const { sketchDownload } = await import('../../sketch-export.mjs'); void sketchDownload; (await import('../ui.mjs')).download(this.p.build.id.replace(/-/g, '_') + '.ino', this.p.code); toast(T('Saved. Open it with the Arduino IDE.', 'Kaydedildi. Arduino IDE ile aç.')); }
    };
  }
}
