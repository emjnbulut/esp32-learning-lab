// The learning path of the ESP32 course: every unit with its tasks, questions and checkpoint.
import { T, esc, icon, num } from '../ui.mjs';
import * as C from '../course/data.mjs';
import { highlight } from '../editor.mjs';

export const kind = l => (l.type === 'mission' ? (l.tag === 'CHALLENGE' ? T('Challenge', 'Meydan okuma') : l.tag === 'YOUR TURN' ? T('Your turn', 'Sıra sende') : T('Build', 'Kur')) : l.type === 'checkpoint' ? T('Checkpoint', 'Kontrol noktası') : T('Question', 'Soru'));
export const videos = u => (u?.videos || []).map(v => `<a class="watch" href="https://youtu.be/${v.id}" target="_blank" rel="noopener">${icon('play', 14)}${v.recap ? T(`Recap ${v.recap}`, `Tekrar ${v.recap}`) : T(`Watch episode ${v.ep}`, `${v.ep}. bölümü izle`)}</a>`).join('');
function step(l, p, now) {
  const done = p.completed.includes(l.id), c = l.type === 'mission' ? null : C.lessonText(l), name = C.titleOf(l);
  const face = c ? `<span class="ask-face">${c.code ? `<code>${highlight(C.codeOf(c.code).split('\n').slice(0, 7).join('\n'))}</code>` : `<q>${esc(c.question)}</q>`}</span>` : `<img src="${C.picture(l.id)}" alt="" width="640" height="420" loading="lazy" decoding="async">`;
  return `<li><a class="card step${done ? ' done' : ''}${now ? ' now' : ''}" href="#/lesson/${l.id}" data-id="${l.id}"><span class="shot">${face}${done ? `<em class="ok">${icon('check', 16)}${T('Done', 'Tamam')}</em>` : now ? `<em>${T('Next step', 'Sıradaki')}</em>` : ''}</span>
    <strong>${esc(name)}</strong><span class="meta"><span>${kind(l)}</span><span>${l.minutes} ${T('min', 'dk')}</span></span></a></li>`;
}
export default async function page(main) {
  const p = C.progress(), now = C.next(p), s = C.share(p), begun = s.count > 0;
  main.innerHTML = `<section class="course-top"><div class="wrap"><div><h1 tabindex="-1">${T('ESP32 From Zero', 'Sıfırdan ESP32')}</h1><p class="lead">${T('You build every circuit on the 3D bench and write its code. The bench shows where each part goes, and your goals are checked while the circuit runs. No kit needed. Nothing is locked: follow the order or open any task.', 'Her devreyi 3D masada kurar, kodunu yazarsın. Masa her parçanın yerini gösterir, hedeflerin de devre çalışırken kontrol edilir. Set gerekmez. Hiçbir görev kilitli değil: sırayla git ya da istediğini aç.')}</p>
     <div class="row wrap-row">${now ? `<a class="btn main big" href="#/lesson/${now.id}">${icon('play')}${begun ? T('Continue', 'Devam et') : T('Start', 'Başla')}</a><p class="next-name"><small>${kind(now)} · ${now.minutes} ${T('min', 'dk')}</small><b>${esc(C.titleOf(now))}</b></p>` : `<a class="btn main big" href="#/bench">${icon('bench')}${T('Every task is done. Open the free bench', 'Bütün görevler bitti. Serbest masayı aç')}</a>`}</div></div>
     <div class="course-side"><p class="count"><b>${num(s.count)}</b> / ${C.lessons.length} ${T('tasks', 'görev')}</p><div class="track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${s.percent}" aria-label="${T('Progress', 'İlerleme')}"><i style="width:${s.percent}%"></i></div><a class="link" href="#/notebook">${T('My notebook and backup', 'Defterim ve yedek')}</a></div></div></section>
   <div class="wrap course">${C.open.map(u => {
      const x = C.unitText(u), list = C.lessons.filter(l => l.unit === u.id && l.type !== 'checkpoint'), n = list.filter(l => p.completed.includes(l.id)).length, check = C.checkpointOf(u.id), ok = C.passed(u.id, p);
      return `<section id="unit-${u.id}" class="unit"><header><span class="unit-no">${u.id}</span><div><h2>${esc(x.title)}</h2><p>${esc(x.subtitle)}</p></div><span class="unit-state${n === list.length || ok ? ' ok' : ''}">${ok && n < list.length ? T('Passed', 'Geçildi') : n === list.length ? `${icon('check', 16)}${T('Finished', 'Bitti')}` : `${n} / ${list.length}`}</span>${videos(u)}</header>
       <ol class="cards">${list.map(l => step(l, p, now?.id === l.id)).join('')}</ol>
       ${check ? `<div class="checkpoint${now?.id === check.id ? ' now' : ''}"><div><b>${esc(C.lessonText(check).title)}</b><p>${p.completed.includes(check.id) ? T('Passed. You know this unit.', 'Geçildi. Bu üniteyi biliyorsun.') : T(`Already know this unit? Answer ${check.questions.length} questions; with ${check.pass} right answers “Continue” skips it.`, `Bu üniteyi biliyor musun? ${check.questions.length} soruyu yanıtla; ${check.pass} doğru cevapla “Devam et” bu üniteyi atlar.`)}</p></div><a class="btn" href="#/lesson/${check.id}">${p.completed.includes(check.id) ? T('Take it again', 'Tekrar çöz') : T('Take the checkpoint', 'Kontrole gir')}</a></div>` : ''}</section>`;
    }).join('')}
    ${C.coming.length ? `<section class="coming"><h2>${T('Coming with the next videos', 'Sıradaki videolarla geliyor')}</h2><ul>${C.coming.map(u => { const x = C.unitText(u); return `<li><b>${u.id}</b><span><strong>${esc(x.title)}</strong> ${esc(x.subtitle)}</span></li>`; }).join('')}</ul></section>` : ''}</div>`;
  if (begun && now) { const el = main.querySelector('#unit-' + now.unit); if (el && now.unit > 1) el.querySelector('h2').insertAdjacentHTML('beforeend', `<em>${T('You are here', 'Buradasın')}</em>`); }
}
