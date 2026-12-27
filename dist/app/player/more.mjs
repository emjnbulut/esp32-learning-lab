// After it works on the screen: put it on the real board, change its values, solve problems, go further.
import { T, pick, esc, md, icon, copy, download, load, save, KEYS, toast } from '../ui.mjs';
import { wiringTable } from '../../content/wording.mjs';
import { play } from '../sound.mjs';

const ADVICE = {
  'no-sync': () => T('The board did not answer. Choose the port of the Uno, take the wires off pins 0 and 1, and close other programs that use the board.', 'Kart cevap vermedi. Uno’nun bağlı olduğu portu seç, 0 ve 1 numaralı pinlerdeki kabloları çıkar, kartı kullanan diğer programları kapat.'),
  'wrong-chip': () => T('This is not an Uno R3. The ready-made program only fits its chip (ATmega328P).', 'Bu kart Uno R3 değil. Hazır program yalnızca onun çipine (ATmega328P) uyar.'),
  verify: () => T('The board returned something else than what was sent. Check the USB cable and try again.', 'Karttan geri okunan program gönderilenle aynı değil. USB kablosunu kontrol edip tekrar dene.'),
  lost: () => T('The connection broke. Check the USB cable and try again.', 'Bağlantı koptu. USB kablosunu kontrol edip tekrar dene.'),
  aborted: () => T('Stopped. The board may hold half a program: upload again.', 'Durduruldu. Kartta yarım program kalmış olabilir: yeniden yükle.'),
  'too-big': () => T('The program does not fit into the Uno.', 'Program Uno’ya sığmıyor.')
};
export class More {
  constructor(p) { this.p = p; }
  enter() {
    const { build, bench, panel, st } = this.p, uno = build.board === 'uno', serial = 'serial' in navigator, own = st.code && st.code !== this.p.code; bench.setDiagram(this.p.diagram); bench.usb(true); bench.frame(null, { ms: 0, el: 50 }); this.values = { ...(st.tune || {}) };
    this.run();
    panel.innerHTML = `<div class="page more"><h2>${T('Put it on the real board', 'Gerçek karta yükle')}</h2>
      ${uno ? `<div class="up">${serial ? `<p>${T('Connect your Uno with its USB cable. The browser writes the program into it, no installation needed.', 'Uno’yu USB kablosuyla bağla. Tarayıcı programı karta yazar, kurulum gerekmez.')}</p>${own ? `<p class="quiet">${T('This uploads the original sketch, not your changes. For your own version use the .ino file.', 'Bu düğme senin değişikliklerini değil, projenin kendi kodunu yükler. Kendi sürümün için .ino dosyasını kullan.')}</p>` : ''}<button class="btn main" data-do="upload">${icon('usb')}${T('Upload to my Uno', 'Uno’ma yükle')}</button><div class="up-state" hidden><progress max="1" value="0"></progress><p role="status"></p></div>` : `<p>${T('Uploading from the browser works in Chrome and Edge on a computer. In other browsers, open the .ino file with the Arduino IDE.', 'Tarayıcıdan yükleme, bilgisayardaki Chrome ve Edge ile çalışır. Diğerlerinde .ino dosyasını Arduino IDE ile aç.')}</p>`}</div>` : `<p>${T('Open the .ino file with the Arduino IDE, choose your ESP32 board and press Upload.', '.ino dosyasını Arduino IDE ile aç, ESP32 kartını seç ve Yükle’ye bas.')}</p>`}
      <div class="row wrap"><button class="btn small" data-do="ino">${icon('download', 18)}.ino</button><button class="btn small" data-do="copy">${icon('copy', 18)}${T('Copy the code', 'Kodu kopyala')}</button><button class="btn small" data-do="print">${icon('print', 18)}${T('Wiring table', 'Bağlantı tablosu')}</button></div>
      <div class="real-out" hidden><h3>${T('What your board says', 'Kartın ne diyor')}</h3><canvas class="plot"></canvas><pre class="serial"></pre></div>
      ${build.trouble?.length ? `<h2>${T('It does not work?', 'Çalışmıyor mu?')}</h2>${build.trouble.map((q, i) => `<details class="trouble" data-trouble="${i}"><summary>${this.p.text(q.q)}</summary><p>${this.p.text(q.a)}</p></details>`).join('')}` : ''}
      ${build.tune?.length ? `<h2>${T('Change its behaviour', 'Davranışını değiştir')}</h2><div class="tune">${build.tune.map(t => { const v = this.values[t.name] ?? this.value(t.name); return `<label class="ctl range"><span>${this.p.text(t.label)}</span><output data-tuneout="${t.name}">${v}${t.unit ? ' ' + esc(t.unit) : ''}</output><input type="range" data-tune="${t.name}" min="${t.min}" max="${t.max}" step="${t.step || 1}" value="${v}"><code>${esc(t.name)} = <b data-tunecode="${t.name}">${v}</b></code></label>`; }).join('')}</div>` : ''}
      ${build.challenges?.length ? `<h2>${T('Now you', 'Sıra sende')}</h2><ol class="challenges">${build.challenges.map(c => `<li><p>${this.p.text(c)}</p>${c.hint ? `<details><summary>${T('Hint', 'İpucu')}</summary><p>${this.p.text(c.hint)}</p></details>` : ''}</li>`).join('')}</ol>` : ''}
      </div><div class="bar"><button class="btn" data-do="tobench">${icon('bench')}${T('Open in the free bench', 'Serbest masada aç')}</button><a class="btn main" href="#/builds">${T('Next project', 'Sıradaki proje')}${icon('arrow')}</a></div>`;
    panel.querySelectorAll('.trouble').forEach(d => d.addEventListener('toggle', () => { const q = build.trouble[d.dataset.trouble]; if (d.open) { bench.focusGlow(q.focus || []); const parts = (q.focus || []).filter(id => bench.parts.has(id)); if (parts.length) bench.closeUp({ parts }, { el: 48, min: 110 }); } else { bench.focusGlow([]); bench.frame(null, { el: 50 }); } }));
    panel.addEventListener('input', this.onTune = e => { const n = e.target.dataset?.tune; if (!n) return; const t = build.tune.find(q => q.name === n); this.values[n] = Number(e.target.value); st.tune = this.values; this.p.save(); panel.querySelector(`[data-tuneout="${n}"]`).textContent = this.values[n] + (t.unit ? ' ' + t.unit : ''); panel.querySelector(`[data-tunecode="${n}"]`).textContent = this.values[n]; clearTimeout(this.later); this.later = setTimeout(() => this.run(), 260); });
    this.p.progress('more', 1);
  }
  leave() { this.p.panel.removeEventListener('input', this.onTune); clearTimeout(this.later); this.p.live.stop(true); this.p.bench.focusGlow([]); this.abort?.abort(); this.session?.close().catch(() => {}); this.session = null; }
  regexp(name) { return new RegExp(`(\\b${name}\\s*=\\s*)(-?[\\d.]+)`); }
  value(name) { return Number(this.regexp(name).exec(this.source)?.[2] ?? 0); }
  get source() { return this.p.st.code || this.p.code; }
  get tuned() { return Object.entries(this.values || {}).reduce((code, [n, v]) => code.replace(this.regexp(n), (_, a) => a + v), this.source); }
  run() { if (this.p.live.start(this.p.diagram, this.tuned)) return; }
  async upload() {
    const box = this.p.panel.querySelector('.up-state'), bar = box.querySelector('progress'), say = box.querySelector('p'), out = this.p.panel.querySelector('.real-out'); const [{ uploadProject }, { drawPlot }] = await Promise.all([import('../../real/upload.mjs'), import('../../real/monitor.mjs')]);
    await this.session?.close().catch(() => {}); this.session = null; this.abort = new AbortController(); this.p.live.stop(true);
    const words = { reset: T('Waking up the board…', 'Kart uyandırılıyor…'), sync: T('Waking up the board…', 'Kart uyandırılıyor…'), write: T('Writing the program…', 'Program yazılıyor…'), verify: T('Reading it back to check…', 'Kontrol için geri okunuyor…'), done: T('Done. Your board runs the project now.', 'Bitti. Kartın artık projeyi çalıştırıyor.') };
    try {
      const pre = out.querySelector('.serial'), baud = Number(/Serial\.begin\(\s*(\d+)/.exec(this.p.code)?.[1] || 9600);
      this.session = await uploadProject(this.p.build.id, { baudRate: baud, signal: this.abort.signal, onProgress: q => { box.hidden = false; say.textContent = words[q.phase] || ''; bar.value = q.total ? (q.phase === 'verify' ? 0.6 + 0.4 * q.done / q.total : q.phase === 'write' ? 0.6 * q.done / q.total : q.phase === 'done' ? 1 : 0) : 0; }, onLine: () => { pre.textContent = this.session?.monitor.lines.slice(-200).map(l => l.text).join('\n') || ''; pre.scrollTop = pre.scrollHeight; if (this.session?.plotter) drawPlot(out.querySelector('canvas'), this.session.plotter, { background: '#ffffff', text: '#33415c', grid: '#d5dce8' }); }, onDisconnect: () => { say.textContent = T('The board was unplugged.', 'Kartın bağlantısı kesildi.'); } });
      play.done(); if (/Serial\.print/.test(this.p.code)) out.hidden = false;
    } catch (e) { if (e.name === 'NotFoundError') return; box.hidden = false; bar.value = 0; say.textContent = ADVICE[e.code]?.() || e.message; play.wrong(); }
  }
  print() {
    const { build } = this.p, rows = wiringTable(this.p.diagram); let f = document.getElementById('printout'); f?.remove(); f = document.createElement('div'); f.id = 'printout';
    f.innerHTML = `<h1>${esc(pick(build.title))}</h1><table><thead><tr><th></th><th>${T('Colour', 'Renk')}</th><th>${T('From', 'Nereden')}</th><th>${T('To', 'Nereye')}</th></tr></thead><tbody>${rows.map(r => `<tr><td>☐</td><td>${esc(pick(r.color))}</td><td>${esc(pick(r.from))}</td><td>${esc(pick(r.to))}</td></tr>`).join('')}</tbody></table><p>Pin by Pin Lab</p>`; document.body.append(f); window.print();
  }
  acts() {
    const { build } = this.p;
    return {
      upload: () => this.upload(), copy: () => copy(this.tuned), ino: () => { download(build.id.replace(/-/g, '_') + '.ino', this.tuned); toast(T('Saved. Open it with the Arduino IDE.', 'Kaydedildi. Arduino IDE ile aç.')); }, print: () => this.print(),
      tobench: () => { save(KEYS.bench, { ...(load(KEYS.bench, {})), draft: { name: pick(build.title), diagram: this.p.diagram, code: this.tuned } }); this.p.navigate.to('#/bench'); }
    };
  }
}
