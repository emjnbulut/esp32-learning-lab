// The bar above the course: the way back to the projects, the parts and the free bench.
// A first visit starts in the language of the browser, like the rest of the site (app.mjs reads this key)
try { if (!localStorage.getItem('pin-by-pin-lang') && /^tr/i.test(navigator.language || '')) localStorage.setItem('pin-by-pin-lang', 'tr'); } catch { /* private mode */ }
const bar = document.querySelector('.site-bar');
const icons = { box: 'M3.5 8L12 3.5 20.5 8v8.5L12 21l-8.5-4.5zM3.5 8l8.500 4.500L20.500 8M12 12.500V21', parts: 'M7 7h10v10H7zM9.500 7V3.500M14.500 7V3.500M9.500 20.500V17M14.500 20.500V17M3.500 9.500H7M3.500 14.500H7M17 9.500h3.500M17 14.500h3.500', bench: 'M3 17h18M5 17v3M19 17v3M6 13h12v4H6zM9 13V9.500M15 13V7', learn: 'M4 5h6a2 2 0 0 1 2 2v13a2.500 2.500 0 0 0-2.500-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2.500 2.500 0 0 1 2.500-2H20z' };
const icon = n => `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[n]}"/></svg>`;
const LOGO = '<svg viewBox="0 0 34 40" width="26" height="31" fill="none" aria-hidden="true"><path d="M5 5h24v30H5z" stroke="currentColor" stroke-width="2.2"/><path d="M12.500 29V11.500h6.800a5.200 5.200 0 0 1 0 10.400h-6.800" stroke="currentColor" stroke-width="2.600"/><path d="M1 11h4M1 20h4M1 29h4M29 11h4M29 20h4M29 29h4" stroke="#ffb547" stroke-width="2.200"/></svg>';
function draw() {
  const tr = document.documentElement.lang === 'tr', T = (en, t) => (tr ? t : en), link = (href, i, label, here) => `<a href="${href}" ${here ? 'aria-current="page"' : ''}>${icon(i)}<span>${label}</span></a>`;
  bar.innerHTML = `<a class="site-brand" href="./index.html" aria-label="Pin by Pin Lab, ${T('home', 'ana sayfa')}">${LOGO}<span>Pin by Pin <b>Lab</b></span></a><nav aria-label="${T('Site', 'Site')}">${link('./index.html#/builds', 'box', T('Projects', 'Projeler'))}${link('./index.html#/parts', 'parts', T('Parts', 'Parçalar'))}${link('./index.html#/bench', 'bench', T('Free bench', 'Serbest masa'))}${link('./index.html#/course', 'learn', T('ESP32 course', 'ESP32 kursu'))}</nav>`;
}
draw(); new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
