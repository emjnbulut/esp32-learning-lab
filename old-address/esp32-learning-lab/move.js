// This address moved. Saved work belongs to an address, so it is sent along behind the #, a part that stays in the browser.
// Nothing is deleted here.
(async () => {
  const NEW = 'https://pinbypinlab.github.io/pbyp-learninglab/', MAX = 900000;
  const file = /[^/]*$/.exec(location.pathname)[0], to = (['course.html', 'licensing.html'].includes(file) ? file : '') + location.hash;
  const go = url => location.replace(url), saved = {};
  try { for (const key of Object.keys(localStorage).sort()) if (key.startsWith('pin-by-pin-')) saved[key] = localStorage.getItem(key); } catch { /* storage is blocked: nothing to bring */ }
  const tr = (saved['pin-by-pin-lang'] || navigator.language || '').toLowerCase().startsWith('tr');
  if (!Object.keys(saved).some(k => k !== 'pin-by-pin-lang')) return go(NEW + to);
  const bytes = new TextEncoder().encode(JSON.stringify(saved));
  const b64 = a => { let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  let data;
  try { data = 'z' + b64(new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())); } catch { data = 'r' + b64(bytes); }
  if (data.length <= MAX) return go(NEW + '#/moved/' + data + '?' + encodeURIComponent(to));

  // too much for an address: the visitor carries it as a backup file
  const get = (key, other) => { try { return JSON.parse(saved[key]) ?? other; } catch { return other; } };
  const backup = { format: 'pin-by-pin-backup', version: 1, progress: get('pin-by-pin-progress-v1', { version: 1, completed: [], dates: [] }), work: get('pin-by-pin-work-v1', {}), projects: get('pin-by-pin-projects-v1', { current: null, list: [] }), guided: { builds: get('pin-by-pin-builds-v1', {}), kit: get('pin-by-pin-kit-v1', {}) } };
  document.documentElement.lang = tr ? 'tr' : 'en';
  document.getElementById('text').textContent = tr ? 'Sitenin adresi değişti. Kayıtlı çalışman kendiliğinden taşınamayacak kadar büyük: yedeği indir, sonra yeni adresteki defterde “Yedek yükle” düğmesine bas.' : 'The site has a new address. Your saved work is too large to move by itself: download the backup, then press “Load a backup” in the notebook at the new address.';
  const save = document.getElementById('save'), link = document.getElementById('go');
  save.textContent = tr ? 'Yedeği indir' : 'Download the backup'; save.hidden = false; link.textContent = tr ? 'Yeni adresteki defteri aç' : 'Open the notebook at the new address'; link.href = NEW + '#/notebook';
  save.onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: 'application/json' })); a.download = 'pin-by-pin-backup.json'; a.click(); };
})();
