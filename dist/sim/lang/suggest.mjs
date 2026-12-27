// "Did you mean …?": the known name that is closest to a misspelled one.
function distance(a, b) {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 0; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1];
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (same ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}

export function suggest(name, known) {
  const allowed = name.length <= 3 ? 1 : name.length <= 7 ? 2 : 3;
  let best = null, bestDistance = Infinity;
  for (const candidate of new Set(known)) {
    if (candidate === name || Math.abs(candidate.length - name.length) > allowed) continue;
    // a wrong capital letter or a missing _ is the most usual mistake: it counts less than a wrong letter
    const plain = s => s.toLowerCase().replaceAll('_', '');
    const d = plain(candidate) === plain(name) ? 0.5 : distance(name.toLowerCase(), candidate.toLowerCase());
    // "printn" is one letter away from print and from println: a forgotten letter is more usual than one too many
    if (d < bestDistance || (d === bestDistance && candidate.length > best.length)) { best = candidate; bestDistance = d; }
  }
  // short names need to be nearly equal, otherwise "x" would suggest "y"
  return bestDistance <= allowed && bestDistance < name.length / 2 ? best : null;
}
