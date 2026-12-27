// The site moved from emjnbulut.github.io/esp32-learning-lab. A browser keeps saved data per address, so the page at the
// old address (old-address/) sends it along behind the #, which never reaches a server: #/moved/<data>?<page to open>
import { T, KEYS, load, setLang, setSetting, toast } from './ui.mjs';
import { validateBackup } from '../backup.mjs';
import { sanitizeProgress } from '../model.mjs';
import { HEAD, joined, keep } from './learner.mjs';

const DONE = 'pin-by-pin-moved-v1', MAX = 20e6;
const un64 = text => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function read(text) {   // first letter: z = compressed, r = as it is
  let bytes = un64(text.slice(1));
  if (text[0] === 'z') {
    const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts = []; let size = 0;
    for (;;) { const { done, value } = await reader.read(); if (done) break; size += value.length; if (size > MAX) { reader.cancel(); throw new Error('size'); } parts.push(value); }
    bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
  }
  return new TextDecoder().decode(bytes);
}
const mark = text => { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return text.length + '-' + (h >>> 0).toString(36); };

// One damaged sketch must not hold back the rest, so every piece is checked by itself
export function sound(get) {
  const nothing = { ...HEAD, progress: sanitizeProgress({}), work: {}, projects: { current: null, list: [] }, guided: { builds: {}, kit: {} } };
  const ok = piece => { try { validateBackup({ ...nothing, ...piece }); return true; } catch { return false; } };
  const some = (value, piece) => Object.fromEntries(Object.entries(value && typeof value === 'object' ? value : {}).filter(([k, v]) => ok(piece({ [k]: v }))));
  const projects = get(KEYS.projects), seen = new Set(), list = (Array.isArray(projects?.list) ? projects.list : []).filter(p => ok({ projects: { current: p?.id, list: [p] } }) && !seen.has(p.id) && seen.add(p.id)).slice(-200);
  return { ...nothing, progress: sanitizeProgress(get(KEYS.progress)), work: some(get('pin-by-pin-work-v1'), work => ({ work })), projects: { current: list.find(p => p.id === projects.current)?.id ?? list[0]?.id ?? null, list },
    guided: { builds: some(get(KEYS.builds), builds => ({ guided: { builds, kit: {} } })), kit: some(get(KEYS.kit), kit => ({ guided: { builds: {}, kit } })) } };
}

export default async function moved() {
  const [, data, page] = /^#\/moved\/([\w-]+)(?:\?(.*))?$/.exec(location.hash) || []; let to = '';
  try { to = decodeURIComponent(page || ''); } catch { /* a cut-off link opens the home page */ }
  if (!/^(course\.html|licensing\.html)?(#\S*)?$/.test(to)) to = '';
  let brought = false;
  try {
    const text = await read(data), id = mark(text);
    if (localStorage.getItem(DONE) !== id) {   // old links are opened again and again; the same data is added only once
      const old = JSON.parse(text), get = key => { try { return JSON.parse(old[key]); } catch { return undefined; } }, backup = sound(get);
      if (!localStorage.getItem('pin-by-pin-lang') && ['en', 'tr'].includes(old['pin-by-pin-lang'])) setLang(old['pin-by-pin-lang']);
      if (!localStorage.getItem(KEYS.settings)) for (const [k, v] of Object.entries(get(KEYS.settings) || {})) if (/^\w{1,40}$/.test(k) && ['boolean', 'number', 'string'].includes(typeof v)) setSetting(k, v);
      keep(joined(backup)); localStorage.setItem(DONE, id);
      brought = !!(backup.progress.completed.length || backup.projects.list.length || Object.keys(backup.work).length || Object.keys(backup.guided.builds).length);
    }
  } catch (e) { console.warn('Nothing could be brought from the old address:', e); toast(T('Your saved work could not be brought here. It is still kept at the old address.', 'Kayıtlı çalışman buraya getirilemedi. Eski adreste duruyor.')); }
  if (/^\w/.test(to)) { location.replace('./' + to); return new Promise(() => {}); }
  history.replaceState(null, '', to || '#/');
  if (brought) toast(T('Pin by Pin Lab has a new address. Your progress came with you.', 'Pin by Pin Lab’ın adresi değişti. İlerlemen de seninle geldi.'));
}
