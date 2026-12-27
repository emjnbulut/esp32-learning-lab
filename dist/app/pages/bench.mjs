import { FreeBench, firstProject } from '../bench/free.mjs';
import { unpack } from '../bench/project.mjs';
import { T, toast } from '../ui.mjs';

export const fullScreen = true, ownHeader = true;
export default async function page(main, { params: [link], navigate, loadBench }) {
  main.innerHTML = `<div class="loading" role="status">${T('Setting up the bench…', 'Masa hazırlanıyor…')}</div>`;
  const Bench = await loadBench(), shared = link ? await unpack(link) : null; if (link && !shared) toast(T('This link is damaged. Your last project is open instead.', 'Bu bağlantı bozuk. Onun yerine son projen açıldı.')); if (link) navigate.replace('#/bench');
  const free = window.__free = new FreeBench(main, { Bench, navigate, ...firstProject(shared) }); if (link && shared) free.store();
  return () => free.destroy();
}
