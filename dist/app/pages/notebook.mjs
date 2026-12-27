// What a learner has done in the course, and the backup of everything this site keeps in the browser.
import { T, esc, icon, actions, download, toast, dialog, load, save, KEYS, num } from '../ui.mjs';
import * as C from '../course/data.mjs';
import { MAX_FILE_BYTES, validateBackup, mergeBackup, persistEntries } from '../../backup.mjs';
import { sanitizeProgress } from '../../model.mjs';

const everything = () => ({ progress: C.progress(), work: load(C.WORK, {}), projects: load(KEYS.projects, { current: null, list: [] }), guided: { builds: load(KEYS.builds, {}), kit: load(KEYS.kit, {}) } });
export default async function page(main) {
  const draw = () => {
    const p = C.progress(), done = C.lessons.filter(l => p.completed.includes(l.id));
    main.innerHTML = `<div class="wrap note"><p class="crumbs"><a class="link" href="#/course">${icon('back', 18)}${T('ESP32 course', 'ESP32 kursu')}</a></p><h1 tabindex="-1">${T('My notebook', 'Defterim')}</h1><p class="lead">${T(`${num(done.length)} tasks done on ${num(p.dates.length)} different days.`, `${num(p.dates.length)} ayrı günde ${num(done.length)} görev bitti.`)}</p>
     <section class="panel"><h2>${T('Backup', 'Yedek')}</h2><p>${T('Your progress, code, circuits, projects and parts list live only in this browser. The backup file holds all of them; loading it on another device adds them to what is there.', 'İlerlemen, kodların, devrelerin, projelerin ve parça listen yalnızca bu tarayıcıda durur. Yedek dosyası hepsini içerir; başka bir cihazda yükleyince oradakilere eklenir.')}</p><div class="row wrap-row"><button class="btn main" data-do="export">${icon('download', 18)}${T('Download a backup', 'Yedeği indir')}</button><button class="btn" data-do="import">${T('Load a backup', 'Yedek yükle')}</button><button class="btn" data-do="reset">${T('Reset the course progress', 'Kurs ilerlemesini sıfırla')}</button><input type="file" accept="application/json,.json" hidden></div></section>
     <section><h2>${T('Finished tasks', 'Biten görevler')}</h2>${done.length ? `<ul class="done-list">${done.map(l => `<li><span class="unit-no small">${l.unit}</span><b>${esc(C.titleOf(l))}</b><a class="link" href="#/lesson/${l.id}">${T('Open again', 'Yeniden aç')}</a></li>`).join('')}</ul>` : `<p class="empty">${T('Nothing here yet.', 'Burada henüz bir şey yok.')} <a href="#/lesson/${C.lessons[0].id}">${T('Go to the first task', 'İlk göreve git')}</a></p>`}</section></div>`;
    main.querySelector('input[type=file]').onchange = read;
  };
  // files of the first version are read too: a full backup, or the small notebook file with progress only
  const read = async e => {
    const f = e.target.files[0]; if (!f) return; let value;
    try { if (f.size > MAX_FILE_BYTES) throw new Error('size'); value = JSON.parse(await f.text()); if (value.format !== 'pin-by-pin-backup') { if (value.version !== 1 || !Array.isArray(value.completed) || !Array.isArray(value.dates)) throw new Error('format'); value = { ...validateBackup({ format: 'pin-by-pin-backup', version: 1, ...everything() }), progress: sanitizeProgress(value), work: {}, projects: { current: null, list: [] } }; } value = mergeBackup(everything(), value); }
    catch { toast(T('This is not a Pin by Pin Lab backup (10 MB at most).', 'Bu bir Pin by Pin Lab yedeği değil (en çok 10 MB).')); return; }
    try { persistEntries(localStorage, [[C.WORK, value.work], [KEYS.projects, value.projects], [KEYS.builds, value.guided.builds], [KEYS.kit, value.guided.kit], [C.STORAGE_KEY, value.progress]]); } catch { toast(T('This browser has no room for the backup. Nothing was changed.', 'Bu tarayıcıda yedek için yer yok. Hiçbir şey değişmedi.')); return; }
    draw(); toast(T('Backup loaded. What was here is still here.', 'Yedek yüklendi. Buradakiler de duruyor.'));
  };
  draw();
  return actions(main, {
    export: () => { try { const text = JSON.stringify(validateBackup({ format: 'pin-by-pin-backup', version: 1, ...everything() }), null, 2); if (new Blob([text]).size > MAX_FILE_BYTES) throw new Error('size'); download(`pin-by-pin-backup-${new Date().toISOString().slice(0, 10)}.json`, text, 'application/json'); } catch (e) { console.warn(e); toast(T('The backup could not be made.', 'Yedek oluşturulamadı.')); } },
    import: () => main.querySelector('input[type=file]').click(),
    reset: async () => { const { value } = await dialog({ title: T('Reset the course progress?', 'Kurs ilerlemesi sıfırlansın mı?'), body: `<p>${T('All tasks count as open again. Your code and circuits stay. This cannot be undone; download a backup first if you are not sure.', 'Bütün görevler yeniden yapılmamış sayılır. Kodların ve devrelerin kalır. Bu geri alınamaz; emin değilsen önce yedek indir.')}</p>`, buttons: [{ value: 'no', label: T('Keep it', 'Kalsın'), main: true }, { value: 'yes', label: T('Reset', 'Sıfırla') }] }); if (value === 'yes') { save(C.STORAGE_KEY, sanitizeProgress({})); draw(); } }
  });
}
