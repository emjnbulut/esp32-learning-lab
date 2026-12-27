// Entry point: top bar, router, language.
import { T, getLang, setLang, esc, icon, actions } from './ui.mjs';

const app = document.getElementById('app');
const OLD = [[/^#\/(workshop|atolye)$/, '#/bench'], [/^#\/learn$/, '#/course'], [/^#\/defter$/, '#/notebook'], [/^#\/ders\//, '#/lesson/']];   // addresses of the first version
const ROUTES = [
  [/^#?\/?$/, () => import('./pages/home.mjs'), 'home'],
  [/^#\/builds$/, () => import('./pages/builds.mjs'), 'builds'],
  [/^#\/build\/([\w-]+)(?:\/([\w-]+))?$/, () => import('./pages/build.mjs'), 'builds'],
  [/^#\/course$/, () => import('./pages/course.mjs'), 'course'],
  [/^#\/lesson\/([\w-]+)(?:\/(build))?$/, () => import('./pages/lesson.mjs'), 'course'],
  [/^#\/notebook$/, () => import('./pages/notebook.mjs'), 'course'],
  [/^#\/parts$/, () => import('./pages/parts.mjs'), 'parts'],
  [/^#\/part\/([\w-]+)$/, () => import('./pages/part.mjs'), 'parts'],
  [/^#\/guide(?:\/(meet|build|code|run|more))?(?:\/([\w-]+))?$/, () => import('./pages/guide.mjs'), 'bench'],
  [/^#\/bench(?:\/([\w-]+))?$/, () => import('./pages/bench.mjs'), 'bench']
];
export const loadBench = async () => { const m = await import('../bench3d/bench.mjs'); if (!m.webglOK()) throw new Error('no-webgl'); await fontsReady(); return m.Bench; };
// The labels printed on the parts are drawn with these fonts, so they have to be there first
const fontsReady = () => Promise.race([Promise.all(['600 20px "Barlow Semi Condensed"', '700 20px "Barlow Semi Condensed"', '500 20px "JetBrains Mono"'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 1500))]);

const LOGO = `<svg viewBox="0 0 34 40" width="30" height="35" fill="none" aria-hidden="true"><path d="M5 5h24v30H5z" stroke="currentColor" stroke-width="2.2"/><path d="M12.500 29V11.500h6.800a5.200 5.200 0 0 1 0 10.400h-6.800" stroke="currentColor" stroke-width="2.600"/><path d="M1 11h4M1 20h4M1 29h4M29 11h4M29 20h4M29 29h4" stroke="var(--amber)" stroke-width="2.200"/></svg>`;
function topBar(section) {
  const link = (href, key, ic, label) => `<a href="${href}" ${section === key ? 'aria-current="page"' : ''}>${icon(ic)}<span>${label}</span></a>`;
  return `<header class="top"><a class="brand" href="#/" aria-label="Pin by Pin Lab, ${T('home', 'ana sayfa')}">${LOGO}<span>Pin by Pin <b>Lab</b></span></a>
   <nav class="nav" aria-label="${T('Main menu', 'Ana menü')}">${link('#/builds', 'builds', 'box', T('Projects', 'Projeler'))}${link('#/parts', 'parts', 'parts', T('Parts', 'Parçalar'))}${link('#/bench', 'bench', 'bench', T('Free bench', 'Serbest masa'))}${link('#/course', 'course', 'learn', T('ESP32 course', 'ESP32 kursu'))}</nav>
   <div class="lang-switch" role="group" aria-label="Language / Dil">${['en', 'tr'].map(l => `<button data-do="lang" data-arg="${l}" lang="${l}" aria-pressed="${getLang() === l}">${l.toUpperCase()}</button>`).join('')}</div></header>`;
}
const footer = () => `<footer class="foot"><p>${T('Free, no account, no tracking. Your progress stays in this browser.', 'Ücretsiz, hesapsız, takipsiz. İlerlemen bu tarayıcıda kalır.')}</p><p><a href="https://www.youtube.com/channel/UCOGFzocCfvfYWiA5-MfHHwQ">YouTube</a><a href="https://github.com/emjnbulut/pinbypinlab">GitHub</a><a href="./licensing.html">${T('Licences', 'Lisanslar')}</a></p></footer>`;

let current = null, token = 0;
export const navigate = {
  to: hash => { location.hash = hash; },
  replace: hash => { if (location.hash !== hash) history.replaceState(null, '', hash); },
  lang: l => { setLang(l); render(); },
  render: () => render()
};
async function render() {
  const old = OLD.find(([re]) => re.test(location.hash)); if (old) navigate.replace(location.hash.replace(...old));
  const mine = ++token, hash = location.hash;
  const route = ROUTES.find(([re]) => re.test(hash)) || ROUTES[0], params = (route[0].exec(hash) || []).slice(1);
  let mod; try { mod = await route[1](); } catch (e) { console.error(e); failed(T('This page could not be loaded. Check your connection and reload.', 'Bu sayfa yüklenemedi. Bağlantını kontrol edip yenile.')); return; }
  if (mine !== token) return;
  current?.(); current = null; document.querySelectorAll('dialog').forEach(d => d.remove()); window.scrollTo(0, 0);
  const full = typeof mod.fullScreen === 'function' ? mod.fullScreen(params) : mod.fullScreen; document.body.className = full ? 'full' : ''; document.querySelector('.skip').textContent = T('Skip to content', 'İçeriğe geç');
  app.innerHTML = `${full && mod.ownHeader ? '' : topBar(route[2])}<main id="main" tabindex="-1"></main>${full ? '' : footer()}`;
  const main = document.getElementById('main');
  try { const off = await mod.default(main, { params, navigate, loadBench }); if (mine !== token) { off?.(); return; } current = off || null; }
  catch (e) { console.error(e); if (mine === token) failed(e.message === 'no-webgl' ? T('Your browser cannot show 3D here. The 2D version works without it.', 'Tarayıcın burada 3D gösteremiyor. 2D sürüm onsuz da çalışır.') : T('Something went wrong on this page.', 'Bu sayfada bir sorun oluştu.'), e.message === 'no-webgl'); return; }
  const h1 = main.querySelector('h1'); document.title = (h1 && hash.length > 2 ? h1.textContent.trim() + ' · ' : '') + 'Pin by Pin Lab'; if (mine > 1) h1?.focus?.({ preventScroll: true });
}
function failed(text, lab) { const main = document.getElementById('main') || app; main.innerHTML = `<div class="fail"><h1 tabindex="-1">${esc(text)}</h1><p>${lab ? `<a class="btn main" href="./course.html${/^#\/lesson\/[\w-]+/.exec(location.hash)?.[0] || '#/workshop'}">${T('Open the 2D version', '2D sürümü aç')}</a>` : `<a class="btn main" href="#/">${T('Home', 'Ana sayfa')}</a>`}</p></div>`; }

document.documentElement.lang = getLang();
actions(app, { lang: l => navigate.lang(l) });
if (location.hash.startsWith('#/moved/')) await import('./moved.mjs').then(m => m.default()).catch(e => console.error(e));   // coming from the old address
addEventListener('hashchange', render);
render();
