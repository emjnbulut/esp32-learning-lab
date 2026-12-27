// Everything this site keeps in the browser for a learner: read it all, add a backup to it.
import { load, KEYS } from './ui.mjs';
import * as C from './course/data.mjs';
import { mergeBackup, persistEntries } from '../backup.mjs';

export const HEAD = { format: 'pin-by-pin-backup', version: 1 };
export const everything = () => ({ progress: C.progress(), work: load(C.WORK, {}), projects: load(KEYS.projects, { current: null, list: [] }), guided: { builds: load(KEYS.builds, {}), kit: load(KEYS.kit, {}) } });
// What is already here wins. Throws before anything is written if the backup is damaged, and puts everything back if there is no room.
export const joined = backup => mergeBackup(everything(), backup);
export const keep = v => persistEntries(localStorage, [[C.WORK, v.work], [KEYS.projects, v.projects], [KEYS.builds, v.guided.builds], [KEYS.kit, v.guided.kit], [C.STORAGE_KEY, v.progress]]);
