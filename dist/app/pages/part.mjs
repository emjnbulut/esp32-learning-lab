import { T, pick, esc, md, icon, actions, copy } from '../ui.mjs';
import { PARTS } from '../../sim/circuit.mjs';
import { BUILDS } from '../../content/builds/index.mjs';
import { kitOf, saveKit, TYPES } from '../kit.mjs';
import { Live, partInfo } from '../live.mjs';
import { mountControls, handsOn } from '../controls.mjs';
import { isBoard } from '../names.mjs';
import { highlight } from '../editor.mjs';
import { buildThumb } from '../thumbs.mjs';
import { stripMarkers } from '../../content/kit.mjs';

export const fullScreen = false;
export default async function page(main, { params: [type], loadBench }) {
  if (!TYPES.includes(type)) { main.innerHTML = `<div class="fail"><h1 tabindex="-1">${T('There is no part with this name.', 'Bu isimde bir parça yok.')}</h1><p><a class="btn main" href="#/parts">${T('All parts', 'Tüm parçalar')}</a></p></div>`; return null; }
  const info = partInfo(type), kit = kitOf(), pins = PARTS[type].pins; let text = {}; try { text = (await import(`../../content/parts/${type}.mjs`)).default; } catch (e) { console.warn(e); }
  const used = BUILDS.filter(b => b.parts.includes(type)), demo = text.demo, li = v => `<li>${md(pick(v))}</li>`;
  main.innerHTML = `<div class="part-page"><div class="part-stage"><div class="stage-bench"></div><div class="pl-live"></div></div><div class="part-text">
    <p><a href="#/parts">${T('All parts', 'Tüm parçalar')}</a></p><h1 tabindex="-1">${esc(pick(info.label))}</h1>${text.what ? `<p class="lead">${md(pick(text.what))}</p>` : ''}
    <p class="row wrap"><label class="btn small"><input type="checkbox" id="mine" ${kit[type] ? 'checked' : ''}>${T('I have it', 'Bende var')}</label></p>
    ${demo ? `<section class="demo-box" hidden><h2>${T('Try it', 'Dene')}</h2><p>${md(pick(demo.try))}</p><div class="ctls"></div><details class="trouble"><summary>${T('The sketch', 'Program')}</summary><pre class="model">${highlight(stripMarkers(demo.code).trim())}</pre><p><button class="btn small" data-do="copy">${icon('copy', 18)}${T('Copy', 'Kopyala')}</button></p></details></section>` : ''}
    ${text.how?.length ? `<section><h2>${T('How it works', 'Nasıl çalışır')}</h2>${text.how.map(p => `<p>${md(pick(p))}</p>`).join('')}</section>` : ''}
    ${text.facts?.length ? `<section><h2>${T('Numbers', 'Sayılarla')}</h2><dl class="facts">${text.facts.map(f => `<div><dt>${md(pick(f.k))}</dt><dd>${md(pick(f.v))}</dd></div>`).join('')}</dl></section>` : ''}
    ${text.pins && Object.keys(text.pins).length ? `<section><h2>${T('Its pins', 'Bacakları')}</h2><table class="pins"><tbody>${Object.entries(text.pins).map(([k, v]) => `<tr data-pin="${esc(k)}"><td>${esc(k.replace(/\.\w+$/, ''))}</td><td>${md(pick(v))}</td></tr>`).join('')}</tbody></table></section>` : ''}
    ${text.connect ? `<section><h2>${T('Connecting it', 'Bağlantısı')}</h2><p>${md(pick(text.connect))}</p></section>` : ''}
    ${text.mistakes?.length ? `<section><h2>${T('When it does not work', 'Çalışmadığında')}</h2><ul class="bullets">${text.mistakes.map(li).join('')}</ul></section>` : ''}
    ${used.length ? `<section><h2>${T('Projects with it', 'Bu parçayla projeler')}</h2><div class="used">${used.slice(0, 8).map(b => `<a href="#/build/${b.id}"><img src="${buildThumb(b.id)}" alt="" width="92" height="66" loading="lazy">${esc(pick(b.title))}</a>`).join('')}</div></section>` : ''}</div></div>`;
  main.querySelector('#mine').onchange = e => { if (e.target.checked) kit[type] = 1; else delete kit[type]; saveKit(kit); };
  let bench = null, live = null, off = [], view = '', panel = null, tags = [];
  try {
    const Bench = await loadBench(); if (!main.isConnected) return null; bench = new Bench(main.querySelector('.stage-bench')); live = new Live(bench); bench.controls.zoomSpeed = 0.7;
    const show = (v, ms = 0) => {
      view = v; live.stop(true); tags.forEach(t => t.remove()); tags = []; bench.clearMarks(); const box = main.querySelector('.demo-box');
      if (v === 'demo') { bench.setDiagram(demo.diagram); bench.usb(true); box.hidden = false; live.start(demo.diagram, stripMarkers(demo.code)); panel = mountControls(box.querySelector('.ctls'), demo.diagram, live); bench.frame(null, { ms, el: 46 }); }
      else {
        if (box) box.hidden = true; const part = { id: 'p', type, x: 0, y: 0, rot: 0, attrs: { ...(PARTS[type].attrs || {}), ...(type === 'breadboard' ? { front: 'a' } : {}) } }; bench.usb(false); bench.setDiagram({ parts: [part], wires: [] });
        const box3 = bench.partBox(part); if (!isBoard(type) && pins.length <= 12) tags = pins.filter(p => !/^\d$/.test(p[0])).map(p => { const a = bench.anchor('p:' + p[0]); if (!a) return null; const at = a.pos.clone().addScaledVector(a.dir, 1.5).setY(Math.max(a.pos.y, 1) - (a.kind === 'leg' ? 5.5 : 0)), front = info.seat === 'bb' && box3.max.z - a.pos.z > 4; if (front) { at.y = 1; at.z = box3.max.z + 3; } return bench.label(at, p[0].replace(/\.\w+$/, ''), { cls: 'tag pin' }); }).filter(Boolean);
        const seat = info.seat === 'bb'; bench.look(box3, { ms, az: 24, el: seat ? 30 : 48, pad: 1.55 });
      }
      main.querySelector('.pl-live').innerHTML = demo ? `<div class="seg on-dark" role="group"><button data-do="view" data-arg="part" aria-pressed="${v === 'part'}">${icon('box', 16)}${T('The part', 'Parça')}</button><button data-do="view" data-arg="demo" aria-pressed="${v === 'demo'}">${icon('play', 16)}${T('In a circuit', 'Devrede')}</button></div>` : '';
    };
    show('part'); off.push(handsOn(bench, live, () => demo?.diagram || { parts: [], wires: [] }, () => panel)); main.show = show;
    const point = e => { const row = e.target.closest?.('[data-pin]'); bench.clearMarks(); if (row && view === 'part') bench.mark('p:' + row.dataset.pin, row.dataset.pin.replace(/\.\w+$/, ''), { strong: false }); }; main.addEventListener('pointerover', point); off.push(() => main.removeEventListener('pointerover', point));
  } catch (e) { console.warn(e); main.querySelector('.stage-bench').innerHTML = `<img class="hero-poster" style="object-fit:contain;background:#fff" src="./thumbs/parts/${type}.webp" alt="">`; }
  off.push(actions(main, { view: v => main.show?.(v, 700), copy: () => copy(stripMarkers(demo.code)) }));
  return () => { off.forEach(f => f()); live?.destroy(); bench?.destroy(); delete main.show; };
}
