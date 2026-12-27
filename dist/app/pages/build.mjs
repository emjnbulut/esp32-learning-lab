import { Player } from '../player/player.mjs';
import { BUILDS } from '../../content/builds/index.mjs';
import { T } from '../ui.mjs';

export const fullScreen = true, ownHeader = true;
export default async function page(main, { params: [id, phase], navigate, loadBench }) {
  if (!BUILDS.some(b => b.id === id)) { main.innerHTML = `<div class="fail"><h1 tabindex="-1">${T('This project does not exist.', 'Böyle bir proje yok.')}</h1><p><a class="btn main" href="#/builds">${T('All projects', 'Tüm projeler')}</a></p></div>`; return null; }
  main.innerHTML = `<div class="loading" role="status">${T('Setting up the bench…', 'Masa hazırlanıyor…')}</div>`;
  const [{ default: build }, Bench] = await Promise.all([import(`../../content/builds/${id}.mjs`), loadBench()]);
  const player = window.__player = new Player(main, build, phase, { Bench, navigate });
  return () => player.destroy();
}
