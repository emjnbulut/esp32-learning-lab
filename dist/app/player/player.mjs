// One guided project: meet it, build it, write the code, run it, take it to the real board.
import { T, pick, esc, md, icon, load, save, KEYS, actions, toast, getLang } from '../ui.mjs';
import { Live } from '../live.mjs';
import { toggleSound, soundOn, unlock, play } from '../sound.mjs';
import { handsOn } from '../controls.mjs';
import { chunksOf, stripMarkers } from '../../content/kit.mjs';
import { Meet } from './meet.mjs';
import { Assemble } from './assemble.mjs';
import { Coach } from './coach.mjs';
import { Run } from './run.mjs';
import { More } from './more.mjs';

export const PHASES = ['meet', 'build', 'code', 'run', 'more'];
export const phaseName = p => ({ meet: T('Meet it', 'Tanış'), build: T('Build', 'Kur'), code: T('Code', 'Kodla'), run: T('Run', 'Çalıştır'), more: T('Make it real', 'Gerçeğe taşı') }[p]);
export const buildState = id => load(KEYS.builds, {})[id] || {};

export class Player {
  constructor(root, build, phase, { Bench, navigate, home = '#/builds', address = p => `#/build/${build.id}/${p}`, keep = true, only = PHASES, finished }) {
    this.only = only; this.finished = finished;
    this.root = root; this.address = address; this.keep = keep; this.build = build; this.navigate = navigate; this.st = { step: 0, chunk: 0, mode: 'place', how: 'show', ...(keep ? buildState(build.id) : {}) };
    this.code = stripMarkers(build.code); this.chunks = chunksOf(build);
    root.innerHTML = `<div class="player"><header class="pl-top"><a class="icon-btn" href="${home}" aria-label="${keep ? T('All projects', 'Tüm projeler') : T('Back to the bench', 'Masaya dön')}">${icon('back')}</a><h1 tabindex="-1">${esc(pick(build.title))}</h1>
      <nav class="phases" aria-label="${T('Parts of this project', 'Projenin bölümleri')}">${only.map((p, i) => `<button data-do="phase" data-arg="${p}"><i>${i + 1}</i><span>${phaseName(p)}</span><u></u></button>`).join('')}</nav>
      <div class="pl-tools-top"><button class="icon-btn" data-do="sound" aria-pressed="${soundOn()}" aria-label="${T('Sound', 'Ses')}">${icon(soundOn() ? 'voice' : 'mute')}</button><button class="icon-btn lang" data-do="lang" lang="${getLang() === 'tr' ? 'en' : 'tr'}">${getLang() === 'tr' ? 'EN' : 'TR'}</button></div></header>
     <div class="pl-stage"><div class="pl-bench"></div><div class="pl-view"><button class="icon-btn" data-do="fit" aria-label="${T('Show everything', 'Hepsini göster')}" title="${T('Show everything', 'Hepsini göster')}">${icon('fit')}</button><button class="icon-btn" data-do="top" aria-label="${T('View from above', 'Üstten bak')}" title="${T('View from above', 'Üstten bak')}">${icon('top')}</button></div><div class="pl-live"></div><div class="pl-hint" role="status"></div></div>
     <section class="pl-panel" aria-label="${T('Instructions', 'Yönergeler')}"></section></div>`;
    [this.stage, this.panel, this.hint, this.liveBox] = ['.pl-stage', '.pl-panel', '.pl-hint', '.pl-live'].map(s => root.querySelector(s));
    this.bench = new Bench(root.querySelector('.pl-bench')); this.live = new Live(this.bench, { status: (...a) => this.at?.status?.(...a), serial: t => this.at?.serial?.(t), line: n => this.at?.line?.(n), tick: s => this.at?.tick?.(s), warning: w => this.at?.warning?.(w) });
    this.offHands = handsOn(this.bench, this.live, () => this.live.diagram || build.diagram, () => this.at?.controls);
    this.phases = { meet: new Meet(this), build: new Assemble(this), code: new Coach(this), run: new Run(this), more: new More(this) };
    this.offActs = actions(root, new Proxy({}, { get: (_, name) => this.acts()[name] }));
    this.wake = () => unlock(); root.addEventListener('pointerdown', this.wake, { once: true });
    this.go(PHASES.includes(phase) ? phase : 'meet', true);
  }
  acts() {
    return {
      phase: p => this.go(p), sound: (_, el) => { const on = toggleSound(); el.setAttribute('aria-pressed', on); el.innerHTML = icon(on ? 'voice' : 'mute'); if (on) play.key(); },
      lang: () => this.navigate.lang(getLang() === 'tr' ? 'en' : 'tr'), fit: () => this.bench.frame(null, { el: 50 }), top: () => this.bench.frame(null, { el: 88 }), ...(this.at?.acts?.() || {})
    };
  }
  get diagram() { return this.phases.build.work; }
  go(phase, first) {
    if (!this.only.includes(phase)) { this.at?.leave?.(); this.at = null; this.finished?.(); return; }
    this.at?.leave?.(); this.hint.innerHTML = ''; this.hint.className = 'pl-hint'; this.liveBox.innerHTML = ''; this.phase = phase; this.at = this.phases[phase]; this.st.phase = phase;
    const el = this.root.querySelector('.player'); el.dataset.phase = phase; this.panel.scrollTop = 0; this.navigate.replace(this.address(phase)); this.save(); this.marks();
    this.bench.resize(); this.at.enter(first); if (!first) this.root.querySelector('h1').focus({ preventScroll: true });
  }
  progress(phase, value) { this.st.progress = { ...(this.st.progress || {}), [phase]: Math.max(value, this.st.progress?.[phase] || 0) }; this.save(); this.marks(); }
  marks() { const done = this.st.progress || {}; for (const b of this.root.querySelectorAll('.phases button')) { const p = b.dataset.arg; if (p === this.phase) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.classList.toggle('done', (done[p] || 0) >= 1); b.querySelector('u').style.width = Math.round((done[p] || 0) * 100) + '%'; } }
  save() { if (!this.keep) return; const all = load(KEYS.builds, {}); all[this.build.id] = this.st; if (!save(KEYS.builds, all) && !this.told) { this.told = true; toast(T('This browser does not keep your progress.', 'Bu tarayıcı ilerlemeni kaydetmiyor.')); } }
  destroy() { this.at?.leave?.(); this.offActs(); this.offHands(); this.live.destroy(); this.bench.destroy(); }
  text(s) { return md(pick(s)); }
}
