// First page of a project: the finished thing running, what is needed, what it teaches.
import { T, pick, esc, icon, load, save, KEYS, num } from '../ui.mjs';
import { partsList } from '../../content/wording.mjs';
import { boxOf } from '../../sim/circuit.mjs';
import { partInfo } from '../live.mjs';
import { partName } from '../names.mjs';
import { thumb } from '../thumbs.mjs';

// All parts of a circuit laid out side by side on the mat, the way you would put them ready on a table
export function layOut(diagram, width = 640) {
  const groups = new Map(); for (const p of diagram.parts) { const key = p.type + JSON.stringify(p.attrs || {}); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(p); }
  const size = p => { const [x0, y0, x1, y1] = boxOf(p); return { x0, y0, w: x1 - x0, h: y1 - y0 }; };
  const list = [...groups.values()].sort((a, b) => size(b[0]).w * size(b[0]).h - size(a[0]).w * size(a[0]).h), parts = [], labels = []; let x = 0, y = 0, row = 0;
  for (const group of list) {
    const s = size(group[0]), many = group.slice(0, 8), w = s.w + (many.length - 1) * (s.w + 22); if (x && x + w > width) { x = 0; y += row + 78; row = 0; }
    many.forEach((p, i) => parts.push({ ...p, attrs: { ...p.attrs }, id: 'k' + parts.length, rot: 0, x: Math.round(x + i * (s.w + 22) - s.x0), y: Math.round(y - s.y0) }));
    labels.push({ id: 'k' + (parts.length - many.length), part: group[0], count: group.length }); x += w + 58; row = Math.max(row, s.h);
  }
  return { diagram: { parts, wires: [] }, labels };
}

export class Meet {
  constructor(p) { this.p = p; this.view = 'done'; }
  enter() { this.render(); this.show(this.view, true); }
  leave() { clearInterval(this.timer); this.p.live.stop(true); for (const l of this.tags || []) l.remove(); this.tags = []; }
  show(view, first) {
    const { bench, live, build } = this.p; this.view = view; live.stop(true); for (const l of this.tags || []) l.remove(); this.tags = [];
    if (view === 'done') { bench.setDiagram(build.diagram); bench.usb(true); this.play(); bench.frame(null, { ms: first ? 0 : 700, el: 46 }); }
    else { const k = layOut(build.diagram); bench.usb(false); bench.setDiagram(k.diagram); this.tags = k.labels.map(l => bench.partLabel(l.id, (l.count > 1 ? l.count + '× ' : '') + partName(l.part), { cls: 'tag' })); bench.frame(null, { ms: first ? 0 : 700, el: 62 }); }
    this.p.liveBox.innerHTML = `<div class="seg on-dark" role="group"><button data-do="show" data-arg="done" aria-pressed="${view === 'done'}">${icon('play', 16)}${T('Finished', 'Bitmiş hali')}</button><button data-do="show" data-arg="parts" aria-pressed="${view === 'parts'}">${icon('parts', 16)}${T('The parts', 'Parçalar')}</button></div>`;
  }
  // The project's own test script plays the person: it presses the buttons and moves the sliders
  play() {
    const { live, build } = this.p, script = build.script; if (live.start(build.diagram, this.p.code)) return; this.t = 0; this.todo = [...(script?.actions || [])].sort((a, b) => a.at - b.at);
  }
  tick(sim) { const script = this.p.build.script; if (!script) return; const ms = sim.now / 1000; while (this.todo.length && this.todo[0].at <= ms) { const a = this.todo.shift(); if (a.set) sim.setInput(a.set, a.key, a.value); else if (a.press !== undefined) sim.setInput(a.press, 'down', true); else if (a.release !== undefined) sim.setInput(a.release, 'down', false); } if (ms > script.ms + 1500 && this.view === 'done') this.play(); }
  render() {
    const { build, st } = this.p, list = partsList(build.diagram), kit = load(KEYS.kit, {}), jumpers = i => i.type.startsWith('wire') || i.type.startsWith('jumper'), going = st.step > 0 && !st.built;
    this.p.panel.innerHTML = `<div class="page"><p class="meta"><span class="lv l${build.level}">${[T('First steps', 'İlk adımlar'), T('Next level', 'Orta seviye'), T('Big project', 'Büyük proje')][build.level - 1]}</span><span>${T(`about ${build.minutes} min`, `yaklaşık ${build.minutes} dk`)}</span><span>${build.board === 'esp32' ? 'ESP32' : 'Arduino Uno'}</span></p>
      <p class="lead">${esc(pick(build.tagline))}</p>
      ${build.learn.length ? `<h3>${T('Afterwards you know', 'Bitirince şunları bileceksin')}</h3><ul class="learn">${build.learn.map(l => `<li>${icon('check', 18)}<span>${this.p.text(l)}</span></li>`).join('')}</ul>` : ''}
      <h3>${T('You need', 'Gerekenler')}</h3><ul class="need">${list.map(i => `<li>${jumpers(i) ? `<span class="thumb wirebox">${icon('wire', 30)}</span>` : thumb({ type: i.type, attrs: i.attrs })}<b>${num(i.count)}×</b><span>${esc(pick(i.name))}${pick(i.detail) ? `<small>${esc(pick(i.detail))}</small>` : ''}</span>${jumpers(i) ? '' : `<label class="have"><input type="checkbox" data-kit="${i.type}" ${kit[i.type] ? 'checked' : ''}><span>${T('I have it', 'Bende var')}</span></label>`}</li>`).join('')}</ul>
      <p class="quiet">${T('No kit? Build it on the screen. The circuit and the code behave the same way.', 'Setin yok mu? Ekranda kur. Devre ve kod aynı şekilde davranır.')}</p></div>
     <div class="bar col"><button class="btn main big" data-do="start" data-arg="place">${icon('hand')}${going ? T(`Continue at step ${st.step + 1}`, `${st.step + 1}. adımdan devam et`) : T('Build it on the screen', 'Ekranda kur')}</button><div class="row"><button class="btn" data-do="start" data-arg="desk">${icon('desk', 18)}${T('I have the parts', 'Parçalar bende')}</button><button class="btn" data-do="start" data-arg="watch">${icon('eye', 18)}${T('Just watch', 'Sadece izle')}</button></div></div>`;
    this.p.panel.querySelector('.need').onchange = e => { const k = e.target.dataset.kit; if (!k) return; const all = load(KEYS.kit, {}); if (e.target.checked) all[k] = 1; else delete all[k]; save(KEYS.kit, all); };
    void partInfo;
  }
  status() {}
  acts() { return { show: v => this.show(v), start: mode => { this.p.st.mode = mode; if (this.p.st.built) this.p.st.step = 0; this.p.progress('meet', 1); this.p.go('build'); } }; }
}
