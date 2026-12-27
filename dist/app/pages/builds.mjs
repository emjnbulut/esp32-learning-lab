import { T, pick, esc, icon, actions, num, setting, setSetting } from '../ui.mjs';
import { BUILDS } from '../../content/builds/index.mjs';
import { kitOf, missing } from '../kit.mjs';
import { buildThumb, thumb } from '../thumbs.mjs';
import { partInfo } from '../live.mjs';
import { load, KEYS } from '../ui.mjs';

const LEVELS = () => [T('First steps', 'İlk adımlar'), T('Next level', 'Orta seviye'), T('Big projects', 'Büyük projeler')];
export function card(b, kit, states) {
  const st = states[b.id] || {}, lack = missing(b, kit), any = Object.keys(kit).length, p = st.progress || {}, share = st.done ? 1 : Object.values(p).reduce((a, v) => a + v, 0) / 5;
  return `<a class="card" href="#/build/${b.id}"><span class="shot"><img src="${buildThumb(b.id)}" alt="" width="640" height="420" loading="lazy" decoding="async">${st.done ? `<em class="ok">${icon('check', 16)}${T('Built', 'Kuruldu')}</em>` : share ? `<em>${T('Continue', 'Devam et')}</em>` : ''}</span>
    <strong>${esc(pick(b.title))}</strong><span class="tag">${esc(pick(b.tagline))}</span>
    <span class="meta"><span>${b.minutes} ${T('min', 'dk')}</span><span>${b.board === 'esp32' ? 'ESP32' : 'Uno'}</span>${any ? (lack.length ? `<span class="lack">${T('Missing: ', 'Eksik: ')}${lack.slice(0, 2).map(t => esc(pick(partInfo(t).label))).join(', ')}${lack.length > 2 ? ` +${lack.length - 2}` : ''}</span>` : `<span class="have">${icon('check', 14)}${T('You have the parts', 'Parçalar sende var')}</span>`) : ''}</span>${share > 0 && !st.done ? `<u style="width:${Math.round(share * 100)}%"></u>` : ''}</a>`;
}
export default async function page(main) {
  const kit = kitOf(), states = load(KEYS.builds, {}), any = Object.keys(kit).length; let mine = any && setting('onlyMine', false), board = '';
  const draw = () => {
    const list = BUILDS.filter(b => (!mine || !missing(b, kit).length) && (!board || b.board === board)), can = BUILDS.filter(b => !missing(b, kit).length).length;
    main.innerHTML = `<div class="wrap"><h1 tabindex="-1">${T('Projects', 'Projeler')}</h1><p class="lead">${T('Pick one. The bench shows every part and every wire, and helps with the code as much as you want.', 'Birini seç. Masa her parçayı ve her kabloyu gösterir, kodda da istediğin kadar yardım eder.')}</p>
      <div class="filters">${any ? `<button class="btn toggle" role="switch" aria-checked="${!!mine}" data-do="mine"><i></i>${T(`With my parts: ${can} of ${BUILDS.length}`, `Benim parçalarımla: ${BUILDS.length} projeden ${can}`)}</button>` : `<a class="btn" href="#/parts">${icon('box', 18)}${T('Tell us which parts you have', 'Elindeki parçaları işaretle')}</a>`}
       ${BUILDS.some(b => b.board === 'esp32') ? `<div class="seg" role="group" aria-label="${T('Board', 'Kart')}">${[['', T('All boards', 'Tüm kartlar')], ['uno', 'Arduino Uno'], ['esp32', 'ESP32']].map(([k, l]) => `<button data-do="board" data-arg="${k}" aria-pressed="${board === k}">${l}</button>`).join('')}</div>` : ''}</div>
      ${LEVELS().map((name, i) => { const some = list.filter(b => b.level === i + 1); return some.length ? `<section><h2>${name}</h2><div class="cards">${some.map(b => card(b, kit, states)).join('')}</div></section>` : ''; }).join('') || `<p class="empty">${T('No project fits these filters yet.', 'Bu seçimlere uyan proje henüz yok.')}</p>`}</div>`;
  };
  draw(); void num; void thumb;
  return actions(main, { mine: () => { mine = !mine; setSetting('onlyMine', mine); draw(); }, board: b => { board = b; draw(); } });
}
