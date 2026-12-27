// The run phase: the finished circuit works on the bench, the person tries it, changes the code, looks inside.
import { T, pick, esc, md, icon, announce, getLang } from '../ui.mjs';
import { play } from '../sound.mjs';
import { Editor, highlight } from '../editor.mjs';
import { mountControls, controlled } from '../controls.mjs';
import { explainError } from '../../error-text.mjs';
import { explainLine } from '../../content/explain.mjs';

export async function errorText(error) {
  let t = s => s; if (getLang() === 'tr') { const { TR } = await import('../../i18n.mjs'); t = s => TR[s] || s; }
  return explainError(error.message, t);
}
// warnings of the simulator carry a template and its values
export async function warningText(w) { let tpl = w.tpl || w.msg; if (getLang() === 'tr') { const { TR } = await import('../../i18n.mjs'); tpl = TR[tpl] || tpl; } for (const [k, v] of Object.entries(w.vars || {})) tpl = tpl.split('{' + k + '}').join(v); return tpl; }

export class Run {
  constructor(p) { this.p = p; }
  enter() {
    const { build, bench, panel, st } = this.p; this.tab = 'try'; this.mem = {}; this.ok = build.play.map((_, i) => !!st.tried?.[i]);
    bench.setDiagram(this.p.diagram); bench.usb(true); bench.frame(null, { ms: 0, el: 48 });
    panel.innerHTML = `<div class="tabs" role="tablist">${[['try', T('Try it', 'Dene')], ['code', T('Code', 'Kod')], ['serial', T('Serial monitor', 'Seri monitör')]].map(([k, l]) => `<button role="tab" data-do="tab" data-arg="${k}" id="tab-${k}" aria-controls="pane-${k}">${l}<i></i></button>`).join('')}</div>
     <div class="panes"><section class="pane page" id="pane-try" role="tabpanel" aria-labelledby="tab-try"><h2>${T('Try it', 'Dene')}</h2><ul class="checks">${build.play.map((c, i) => `<li data-check="${i}">${icon('check', 18)}<span>${this.p.text(c.do)}</span></li>`).join('')}</ul><div class="ctls"></div><p class="quiet touch-note" ${controlled(build.diagram).length ? '' : 'hidden'}>${T('You can also press the buttons and turn the knobs right on the bench.', 'Butonlara ve düğmelere masanın üstünde de dokunabilirsin.')}</p><div class="notes"></div></section>
     <section class="pane" id="pane-code" role="tabpanel" aria-labelledby="tab-code"><div class="ed-box tall"><div class="ed-name"><span>${esc(build.id)}.ino</span><button class="link" data-do="reset" hidden>${T('Back to the original', 'İlk haline dön')}</button></div><div class="ed-host"></div><div class="ed-ask" hidden></div></div></section>
     <section class="pane" id="pane-serial" role="tabpanel" aria-labelledby="tab-serial"><pre class="serial" tabindex="0" aria-label="${T('Serial output', 'Seri çıktı')}"></pre><form class="send"><input aria-label="${T('Text to send', 'Gönderilecek metin')}" placeholder="${T('Send a message to the board', 'Karta mesaj gönder')}"><button class="btn small">${T('Send', 'Gönder')}</button></form></section></div>
     <div class="bar"><button class="btn" data-do="phase" data-arg="code">${icon('back')}${T('Code', 'Kod')}</button><button class="btn main" data-do="phase" data-arg="more">${T('Make it real', 'Gerçeğe taşı')}${icon('arrow')}</button></div>`;
    this.p.liveBox.innerHTML = `<button class="btn run" data-do="run"></button><div class="seg on-dark"><button data-do="slow" aria-pressed="false" title="${T('One line at a time', 'Satır satır')}">${icon('slow', 16)}${T('Slow motion', 'Ağır çekim')}</button><button data-do="current" aria-pressed="false">${icon('bolt', 16)}${T('See the current', 'Akımı gör')}</button></div>`;
    this.editor = new Editor(panel.querySelector('.ed-host'), { value: st.code || this.p.code, label: T('Your sketch', 'Kodun'), onChange: v => this.edited(v), onLine: n => this.ask(n) });
    this.out = panel.querySelector('.serial'); panel.querySelector('.send').onsubmit = e => { e.preventDefault(); const el = e.target.querySelector('input'); if (el.value && this.p.live.send(el.value + '\n')) el.value = ''; };
    this.controls = mountControls(panel.querySelector('.ctls'), this.p.diagram, this.p.live, { names: this.p.build.names }); this.edited(this.editor.value, true); this.setTab('try'); this.paintChecks(); this.start();
  }
  leave() { this.p.live.setSlow(false); this.p.live.stop(true); this.controls = null; }
  setTab(k) { this.tab = k; for (const b of this.p.panel.querySelectorAll('[role=tab]')) { const on = b.dataset.arg === k; b.setAttribute('aria-selected', on); if (on) b.classList.remove('new'); } for (const el of this.p.panel.querySelectorAll('.pane')) el.hidden = el.id !== 'pane-' + k; if (k === 'code') this.editor.paint(); }
  start() { this.mem = {}; this.out.textContent = ''; this.p.panel.querySelector('.notes').innerHTML = ''; this.editor.fail(0); const e = this.p.live.start(this.p.diagram, this.editor.value); if (!e) { this.p.live.setSlow(this.slow); this.p.live.showCurrent(this.current); } }
  async status(kind, error) {
    const b = this.p.liveBox.querySelector('.run'), on = kind === 'run'; if (b) { b.innerHTML = on ? icon('stop', 18) + T('Stop', 'Durdur') : icon('play', 18) + T('Run', 'Çalıştır'); b.classList.toggle('on', on); }
    if (kind === 'error') { this.setTab('code'); this.editor.fail(error.line); const d = await errorText(error), box = this.p.panel.querySelector('.ed-ask'); box.hidden = false; box.innerHTML = `<p class="bad"><b>${error.line ? T('Line ', 'Satır ') + error.line : T('Problem', 'Sorun')}</b> ${esc(d.text)}</p>`; announce(d.text); play.wrong(); }
  }
  serial(text) { const near = this.out.scrollHeight - this.out.scrollTop - this.out.clientHeight < 40; this.out.textContent = text.slice(-9000); if (near) this.out.scrollTop = this.out.scrollHeight; if (this.tab !== 'serial') this.p.panel.querySelector('#tab-serial')?.classList.add('new'); }
  line(n) { this.editor?.running(n); if (n && this.asked !== n) { this.asked = n; this.ask(n, true); } }
  async warning(w) { const box = this.p.panel.querySelector('.notes'); const text = await warningText(w); if (!box.isConnected) return; box.insertAdjacentHTML('beforeend', `<p class="note">${icon('warn', 18)}<span>${esc(text)}</span></p>`); }
  tick(sim) {
    this.p.build.play.forEach((c, i) => { if (this.ok[i]) return; let good = false; try { good = c.check(sim, this.mem); } catch { /* the part has no state yet */ } if (good) { this.ok[i] = true; this.p.st.tried = { ...(this.p.st.tried || {}), [i]: 1 }; play.good(); this.paintChecks(); } });
  }
  paintChecks() { for (const li of this.p.panel.querySelectorAll('[data-check]')) li.classList.toggle('ok', this.ok[li.dataset.check]); const n = this.ok.filter(Boolean).length; this.p.progress('run', n / this.ok.length); if (n === this.ok.length && !this.p.st.done) { this.p.st.done = Date.now(); this.p.save(); setTimeout(() => play.done(), 350); announce(T('Everything works.', 'Her şey çalışıyor.')); } }
  edited(v, quiet) { const same = v === this.p.code; this.p.st.code = same ? null : v; if (!quiet) this.p.save(); this.p.panel.querySelector('[data-do=reset]').hidden = same; const ask = this.p.panel.querySelector('.ed-ask'); if (ask) ask.hidden = true; }
  ask(n, live) { const line = this.editor.value.split('\n')[n - 1], box = this.p.panel.querySelector('.ed-ask'), text = line?.trim() ? pick(explainLine(line, this.editor.value)) : ''; if (!live) this.editor.ask(text ? n : 0); box.hidden = !text; box.innerHTML = text ? `<code>${highlight(line.trim())}</code><p>${md(text)}</p>` : ''; }
  acts() {
    const press = (el, on) => el.setAttribute('aria-pressed', String(on));
    return {
      run: () => { if (this.p.live.running) this.p.live.stop(); else this.start(); }, tab: k => this.setTab(k),
      slow: (_, el) => { this.slow = !this.slow; press(el, this.slow); this.p.live.setSlow(this.slow); if (this.slow) this.setTab('code'); else this.editor.running(0); },
      current: (_, el) => { this.current = !this.current; press(el, this.current); this.p.live.showCurrent(this.current); },
      reset: () => { this.editor.set(this.p.code); this.edited(this.p.code); this.start(); }
    };
  }
}
