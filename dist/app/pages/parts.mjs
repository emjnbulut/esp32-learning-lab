import { T, pick, esc, icon, actions, toast } from '../ui.mjs';
import { GROUPS } from '../../sim/catalog.mjs';
import { BUILDS } from '../../content/builds/index.mjs';
import { TYPES, STARTER, kitOf, saveKit, missing } from '../kit.mjs';
import { partInfo } from '../live.mjs';
import { thumb } from '../thumbs.mjs';

export default async function page(main) {
  const kit = kitOf();
  const status = () => { const n = Object.keys(kit).length, can = BUILDS.filter(b => !missing(b, kit).length).length; return n ? `<b>${T(`${n} kinds of parts`, `${n} çeşit parça`)}</b><span>${T(`enough for ${can} of ${BUILDS.length} projects`, `${BUILDS.length} projeden ${can} tanesine yetiyor`)}</span><a class="btn main" href="#/builds">${T('Show them', 'Göster')}${icon('arrow')}</a>` : `<b>${T('Your box is empty.', 'Kutun boş.')}</b><span>${T('Mark what you have, or start with a typical starter kit.', 'Elindekileri işaretle ya da tipik bir başlangıç setiyle başla.')}</span><button class="btn main" data-do="starter">${T('I have a starter kit', 'Başlangıç setim var')}</button>`; };
  main.innerHTML = `<div class="wrap"><h1 tabindex="-1">${T('Parts', 'Parçalar')}</h1><p class="lead">${T('What is this thing in my kit? Open a part to turn it around, see its pins and watch it work in a circuit.', 'Setimdeki bu şey ne? Bir parçayı aç, çevirip bak, bacaklarını gör ve devrede nasıl çalıştığını izle.')}</p>
   <div class="kitbar">${status()}</div>
   ${Object.entries(GROUPS).map(([g, name]) => { const types = TYPES.filter(t => partInfo(t).group === g); return types.length ? `<section><h2>${esc(pick(name))}</h2><ul class="partgrid">${types.map(t => `<li class="${kit[t] ? 'mine' : ''}" data-type="${t}"><a href="#/part/${t}">${thumb({ type: t })}<strong>${esc(pick(partInfo(t).label))}</strong></a><label><input type="checkbox" data-kit="${t}" ${kit[t] ? 'checked' : ''}><span>${T('I have it', 'Bende var')}</span></label></li>`).join('')}</ul></section>` : ''; }).join('')}</div>`;
  const refresh = () => { saveKit(kit); main.querySelector('.kitbar').innerHTML = status(); };
  main.onchange = e => { const t = e.target.dataset.kit; if (!t) return; if (e.target.checked) kit[t] = 1; else delete kit[t]; e.target.closest('li').classList.toggle('mine', e.target.checked); refresh(); };
  const off = actions(main, { starter: () => { for (const t of STARTER) kit[t] = 1; for (const li of main.querySelectorAll('[data-type]')) { const on = !!kit[li.dataset.type]; li.classList.toggle('mine', on); li.querySelector('input').checked = on; } refresh(); toast(T('Marked the parts of a typical starter kit. Take out what you do not have.', 'Tipik bir setin parçaları işaretlendi. Sende olmayanları kaldır.')); } });
  return () => { off(); main.onchange = null; };
}
