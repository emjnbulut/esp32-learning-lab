// A circuit of the free bench, played as a step-by-step guide.
import { Player } from '../player/player.mjs';
import { projects, clean, unpack } from '../bench/project.mjs';
import { guideFrom } from '../bench/guide.mjs';
import { T } from '../ui.mjs';

export const fullScreen = true, ownHeader = true;
export default async function page(main, { params: [phase, link], navigate, loadBench }) {
  main.innerHTML = `<div class="loading" role="status">${T('Setting up the bench…', 'Masa hazırlanıyor…')}</div>`;
  const all = projects(), project = link ? await unpack(link) : clean(all.list.find(p => p.id === all.current)); if (!project) { main.innerHTML = `<div class="fail"><h1 tabindex="-1">${T('There is no circuit here yet.', 'Burada henüz bir devre yok.')}</h1><p><a class="btn main" href="#/bench">${T('Open the free bench', 'Serbest masayı aç')}</a></p></div>`; return null; }
  const player = window.__player = new Player(main, guideFrom(project), phase, { Bench: await loadBench(), navigate, home: '#/bench', address: p => '#/guide/' + p + (link ? '/' + link : ''), keep: false });
  return () => player.destroy();
}
