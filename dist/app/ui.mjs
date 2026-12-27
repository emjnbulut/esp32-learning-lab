// Small helpers shared by every page: language, storage, markup, icons, messages.

const LANG_KEY = 'pin-by-pin-lang';            // shared with the course pages
const read = key => { try { return localStorage.getItem(key); } catch { return null; } };

let lang = read(LANG_KEY) || ((navigator.language || '').toLowerCase().startsWith('tr') ? 'tr' : 'en');
if (lang !== 'tr') lang = 'en';
export const getLang = () => lang;
export function setLang(value) {
  lang = value === 'tr' ? 'tr' : 'en';
  try { localStorage.setItem(LANG_KEY, lang); } catch { /* private mode: the choice lasts for this visit */ }
  document.documentElement.lang = lang;
}
// Texts are written next to where they are used: T('Next', 'İleri'). pick() takes {en, tr} objects from content files.
export const T = (en, tr) => (lang === 'tr' ? tr : en);
export const pick = value => (value && typeof value === 'object' ? value[lang] ?? value.en ?? '' : value ?? '');

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Texts may use `code` and **bold**
export const md = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
export const num = (value, digits = 0) => Number(value).toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US', { maximumFractionDigits: digits, minimumFractionDigits: digits });

// ---------- storage ----------
export function load(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; }
}
export function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}
export const KEYS = { builds: 'pin-by-pin-builds-v1', kit: 'pin-by-pin-kit-v1', bench: 'pin-by-pin-bench-v1', settings: 'pin-by-pin-settings-v1', projects: 'pin-by-pin-projects-v1', progress: 'pin-by-pin-progress-v1' };
const settings = load(KEYS.settings, {});
export const setting = (key, fallback) => settings[key] ?? fallback;
export function setSetting(key, value) { settings[key] = value; save(KEYS.settings, settings); }

// ---------- icons (24 px grid, drawn like the bench: square ends, one weight) ----------
const PATHS = {
  arrow: 'M4 12h15M13 6l6 6-6 6', back: 'M20 12H5M11 6l-6 6 6 6', check: 'M4 13l5 5L20 7', close: 'M6 6l12 12M18 6L6 18',
  play: 'M7 4.5v15l12-7.5z', stop: 'M6 6h12v12H6z', pause: 'M8 5v14M16 5v14', again: 'M5 5v5h5M5.6 10A7.5 7.5 0 1 1 4.5 14',
  hand: 'M8 13V6a1.6 1.6 0 0 1 3.2 0v5V4.6a1.6 1.6 0 0 1 3.2 0V11V6a1.6 1.6 0 0 1 3.2 0v8.5c0 3.6-2.4 6-5.8 6-2.6 0-4.2-1.1-5.4-3.2L4 12.6c-.8-1.5 1-2.7 2.1-1.5z',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9.2a2.8 2.8 0 1 1 0 5.6 2.8 2.8 0 0 1 0-5.6z',
  desk: 'M3 8h18M5 8v11M19 8v11M8 8V5h8v3M5 13h14', code: 'M8 7l-5 5 5 5M16 7l5 5-5 5', bolt: 'M13 3L5 13.5h6L10 21l9-11h-6.4z',
  slow: 'M12 7v5l3.5 2M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z', usb: 'M12 21V5M9 8l3-4 3 4M12 17l-5-3v-3M12 14l5-3V8.5M5.8 8.5h2.4v2.4H5.8zM15.8 6h2.4v2.4h-2.4z',
  mic: 'M12 3.5a3 3 0 0 1 3 3V12a3 3 0 0 1-6 0V6.5a3 3 0 0 1 3-3zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3', voice: 'M4 9.5v5h4l5 4v-13l-5 4zM16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11', mute: 'M4 9.5v5h4l5 4v-13l-5 4zM17 9.5l4 5M21 9.5l-4 5',
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', trash: 'M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13', turn: 'M19 5v5h-5M18.4 10A7.5 7.5 0 1 0 19.5 14', share: 'M12 15V4M8 7.5L12 3.5l4 4M5 12v8h14v-8', print: 'M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1', download: 'M12 4v11M8 11l4 4 4-4M5 20h14', lamp: 'M9 18h6M10 21h4M8 14.5A6 6 0 1 1 16 14.5c-.7.6-1 1.2-1 2V17H9v-.5c0-.8-.3-1.4-1-2z', wrench: 'M14.5 6.5a4 4 0 0 1 5-1.2l-2.7 2.7.8 2 2 .8 2.1-2.2a4 4 0 0 1-5.4 4.6L8.5 21 4 16.5l8.3-7.6a4 4 0 0 1 2.2-2.4z',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  fit: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', top: 'M4 4h16v16H4zM4 12h16M12 4v16', box: 'M3.5 8L12 3.5 20.5 8v8.5L12 21l-8.5-4.5zM3.5 8l8.5 4.5L20.5 8M12 12.5V21', parts: 'M7 7h10v10H7zM9.5 7V3.5M14.5 7V3.5M9.5 20.5V17M14.5 20.5V17M3.5 9.5H7M3.5 14.5H7M17 9.5h3.5M17 14.5h3.5', learn: 'M4 5h6a2 2 0 0 1 2 2v13a2.5 2.5 0 0 0-2.5-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2.5 2.5 0 0 1 2.5-2H20z', bench: 'M3 17h18M5 17v3M19 17v3M6 13h12v4H6zM9 13V9.5M15 13V7M13.5 5.5a1.5 1.5 0 1 1 3 0 1.5 1.5 0 0 1-3 0z', warn: 'M12 4l9 16H3zM12 10v5M12 17.6v.2', video: 'M3.5 6h17v12h-17zM10.5 9.2v5.6l4.6-2.8z', external: 'M9 5H5v14h14v-4M13 5h6v6M19 5l-9 9', wire: 'M4 19c0-9 5 0 8-7s8 2 8-7M4 21.500v-2.500M20 5V2.500', pencil: 'M5 19l1-4L16 5l3 3L9 18z', menu: 'M4 7h16M4 12h16M4 17h16', search: 'M10.500 4a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13zM15.300 15.300L20.500 20.500'
};
const SOLID = new Set(['play', 'stop']);
export const icon = (name, size = 20) => `<svg class="i" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="${SOLID.has(name) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${PATHS[name] || ''}"/></svg>`;

// ---------- messages ----------
export function announce(text) { const el = document.getElementById('announcer'); if (el) { el.textContent = ''; requestAnimationFrame(() => { el.textContent = text; }); } }
let toastTimer;
export function toast(text, kind = '') {
  document.querySelector('.toast')?.remove(); clearTimeout(toastTimer);
  const el = document.createElement('div'); el.className = 'toast ' + kind; el.setAttribute('role', 'status'); el.textContent = text;
  document.body.append(el); toastTimer = setTimeout(() => el.remove(), 4200);
}
// A dialog that returns the pressed button's value. Uses <dialog>, so focus and Escape work by themselves.
export function dialog({ title, body, buttons = [{ value: 'ok', label: 'OK', main: true }], wide = false }) {
  return new Promise(done => {
    const d = document.createElement('dialog'); d.className = 'sheet' + (wide ? ' wide' : '');
    d.innerHTML = `<form method="dialog"><h2>${esc(title)}</h2><div class="sheet-body">${body}</div><div class="row end">${buttons.map(b => `<button value="${esc(b.value)}" class="btn ${b.main ? 'main' : ''}">${esc(b.label)}</button>`).join('')}</div></form>`;
    d.addEventListener('close', () => { done({ value: d.returnValue, el: d }); d.remove(); });
    document.body.append(d); d.showModal();
  });
}
export const download = (name, text, type = 'text/plain') => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
export async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast(T('Copied', 'Kopyalandı')); }
  catch { toast(T('Copying was blocked by the browser', 'Tarayıcı kopyalamaya izin vermedi')); }
}
// Event delegation: buttons carry data-do="name" and optional data-arg
export function actions(root, table) {
  const run = event => {
    const el = event.target.closest('[data-do]'); if (!el || !root.contains(el) || el.disabled) return;
    const fn = table[el.dataset.do]; if (fn) { fn(el.dataset.arg, el, event); }
  };
  root.addEventListener('click', run); return () => root.removeEventListener('click', run);
}
