// A small nodal-analysis solver for direct current. It keeps its matrices between calls, because the
// simulator asks for a new solution every time a pin changes.
//
// Elements are plain objects; the simulator changes their numbers and solves again:
//   {t:'R', a, b, g}            resistor, g = 1/ohms (0 = open contact)
//   {t:'V', a, b, v, g}         voltage source v(a)-v(b)=v behind the series conductance g (0 = switched off)
//   {t:'D', a, k, vf, g}        diode or LED: conducts above vf with the series conductance g
//   {t:'Q', b, c, e, beta}      NPN transistor: off, active (ic = beta*ib) or saturated
// a, b, k, c, e are pin keys; nodeName(key) gives the net, 'GND' is the reference.

const LEAK = 1e-9;          // a tiny leak on every node keeps floating nets solvable
const VBE = 0.65, G_BE = 1 / 20;    // base-emitter diode of a small NPN transistor
const VCE_SAT = 0.08, G_CE = 1 / 0.8; // what is left between collector and emitter when it is fully on

export class Engine {
  // extra: places at the end of V and driven for nets that need no solving (the caller fills them)
  constructor(elements, nodeName, extra = 0) {
    this.elements = elements;
    this.publish = true; // write every current into its element as well (e.i)
    const count = elements.length;
    const names = this.names = new Map();
    this.a = new Int32Array(count);
    this.b = new Int32Array(count);
    this.c = new Int32Array(count);
    const index = key => {
      const name = nodeName(key);
      if (name === 'GND') return -1;
      if (!names.has(name)) names.set(name, names.size);
      return names.get(name);
    };
    elements.forEach((e, i) => {
      this.a[i] = index(e.t === 'Q' ? e.b : e.a);
      this.b[i] = index(e.t === 'D' ? e.k : e.t === 'Q' ? e.c : e.b);
      this.c[i] = e.t === 'Q' ? index(e.e) : -1;
    });
    const n = this.n = names.size;
    // ground gets the last index, so that stamping needs no special case
    for (const list of [this.a, this.b, this.c]) for (let i = 0; i < count; i++) if (list[i] < 0) list[i] = n;
    this.size = n + 1;
    this.A = new Float64Array(this.size * this.size);
    this.rhs = new Float64Array(this.size);
    this.V = new Float64Array(this.size + extra);
    this.I = new Float64Array(count);     // current of every element, a -> b (collector current for Q)
    this.Ib = new Float64Array(count);    // base current for Q
    this.state = new Uint8Array(count);   // diode: 0 off, 1 on; transistor: 0 off, 1 active, 2 saturated
    this.driven = new Uint8Array(this.size + extra);
    this.parent = new Int32Array(this.size);
    this.rows = Array.from({ length: n }, (_, i) => i);
    this.nonlinear = elements.map((e, i) => (e.t === 'D' || e.t === 'Q' ? i : -1)).filter(i => i >= 0);
  }

  // index of a net by its name, -1 when no element touches it
  indexOf(name) {
    if (name === 'GND') return this.n;
    return this.names.has(name) ? this.names.get(name) : -1;
  }

  conductance(i, j, g) {
    const { A, size } = this;
    A[i * size + i] += g;
    A[j * size + j] += g;
    A[i * size + j] -= g;
    A[j * size + i] -= g;
  }

  stamp() {
    const { A, rhs, size, n, elements, a, b, c, state } = this;
    A.fill(0);
    rhs.fill(0);
    for (let i = 0; i < n; i++) A[i * size + i] = LEAK;
    for (let i = 0; i < elements.length; i++) {
      const e = elements[i];
      if (e.t === 'R') {
        if (e.g) this.conductance(a[i], b[i], e.g);
      } else if (e.t === 'V') {
        if (!e.g) continue;
        this.conductance(a[i], b[i], e.g);
        rhs[a[i]] += e.v * e.g;
        rhs[b[i]] -= e.v * e.g;
      } else if (!state[i]) {
        continue;
      } else if (e.t === 'D') {
        this.conductance(a[i], b[i], e.g);
        rhs[a[i]] += e.vf * e.g;
        rhs[b[i]] -= e.vf * e.g;
      } else {
        const base = a[i], col = b[i], em = c[i];
        this.conductance(base, em, G_BE);
        rhs[base] += VBE * G_BE;
        rhs[em] -= VBE * G_BE;
        if (state[i] === 2) {
          this.conductance(col, em, G_CE);
          rhs[col] += VCE_SAT * G_CE;
          rhs[em] -= VCE_SAT * G_CE;
        } else {
          const gm = e.beta * G_BE; // a current controlled by the base voltage
          A[col * size + base] += gm;
          A[col * size + em] -= gm;
          A[em * size + base] -= gm;
          A[em * size + em] += gm;
          rhs[col] += gm * VBE;
          rhs[em] -= gm * VBE;
        }
      }
    }
  }

  // Gaussian elimination with row pivoting; most entries are zero and are skipped
  eliminate() {
    const { A, rhs, size, n, rows, V } = this;
    for (let i = 0; i < n; i++) rows[i] = i;
    for (let col = 0; col < n; col++) {
      let best = col, bestAbs = Math.abs(A[rows[col] * size + col]);
      for (let r = col + 1; r < n; r++) {
        const value = Math.abs(A[rows[r] * size + col]);
        if (value > bestAbs) { best = r; bestAbs = value; }
      }
      const pivotRow = rows[best];
      rows[best] = rows[col];
      rows[col] = pivotRow;
      if (bestAbs < 1e-18) continue;
      const p = pivotRow * size, pivot = A[p + col];
      for (let r = col + 1; r < n; r++) {
        const q = rows[r] * size;
        if (A[q + col] === 0) continue;
        const f = A[q + col] / pivot;
        A[q + col] = 0;
        for (let k = col + 1; k < n; k++) if (A[p + k] !== 0) A[q + k] -= f * A[p + k];
        rhs[rows[r]] -= f * rhs[pivotRow];
      }
    }
    for (let r = n - 1; r >= 0; r--) {
      const p = rows[r] * size;
      let sum = rhs[rows[r]];
      for (let k = r + 1; k < n; k++) if (A[p + k] !== 0) sum -= A[p + k] * V[k];
      V[r] = Math.abs(A[p + r]) < 1e-18 ? 0 : sum / A[p + r];
    }
    V[n] = 0;
  }

  // Which way should diode or transistor i switch? Returns its new state.
  nextState(i) {
    const e = this.elements[i], { V, a, b, c, state } = this, s = state[i];
    if (e.t === 'D') {
      const v = V[a[i]] - V[b[i]];
      return s ? (v < e.vf - 1e-6 ? 0 : 1) : (v > e.vf + 1e-4 ? 1 : 0);
    }
    const vbe = V[a[i]] - V[c[i]], vce = V[b[i]] - V[c[i]];
    if (!s) return vbe > VBE + 1e-4 ? 2 : 0;
    if (vbe < VBE - 1e-6) return 0;
    if (s === 2) return (vce - VCE_SAT) * G_CE > e.beta * (vbe - VBE) * G_BE + 1e-7 ? 1 : 2;
    return vce < VCE_SAT ? 2 : 1;
  }

  solve() {
    const { nonlinear, state } = this;
    // Normally two or three rounds. If the states keep swapping, change only one element per round.
    for (let round = 0; round < 80; round++) {
      this.stamp();
      this.eliminate();
      let changed = false;
      for (const i of nonlinear) {
        const next = this.nextState(i);
        if (next === state[i]) continue;
        state[i] = next;
        changed = true;
        if (round > 12) break;
      }
      if (!changed) break;
    }
    this.currents();
    this.findDriven();
  }

  currents() {
    const { elements, a, b, c, V, I, Ib, state } = this;
    for (let i = 0; i < elements.length; i++) {
      const e = elements[i], v = V[a[i]] - V[b[i]];
      if (e.t === 'R') I[i] = v * e.g;
      else if (e.t === 'V') I[i] = (v - e.v) * e.g;
      else if (e.t === 'D') I[i] = state[i] ? (v - e.vf) * e.g : 0;
      else {
        const vbe = V[a[i]] - V[c[i]];
        Ib[i] = state[i] ? (vbe - VBE) * G_BE : 0;
        I[i] = state[i] === 2 ? (V[b[i]] - V[c[i]] - VCE_SAT) * G_CE : state[i] === 1 ? e.beta * Ib[i] : 0;
      }
      if (this.publish) e.i = I[i];
    }
  }

  // A net is driven when some conducting path joins it to ground; all others float.
  findDriven() {
    const { elements, a, b, c, state, parent, driven, size, n } = this;
    for (let i = 0; i < size; i++) parent[i] = i;
    for (let i = 0; i < elements.length; i++) {
      const e = elements[i];
      if (e.t === 'R' || e.t === 'V') { if (e.g) this.join(a[i], b[i]); }
      else if (state[i]) {
        this.join(a[i], b[i]);
        if (e.t === 'Q') this.join(a[i], c[i]);
      }
    }
    const ground = this.root(n);
    for (let i = 0; i < size; i++) driven[i] = this.root(i) === ground ? 1 : 0;
  }
  root(i) {
    const { parent } = this;
    while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; }
    return i;
  }
  join(i, j) {
    const ri = this.root(i), rj = this.root(j);
    if (ri !== rj) this.parent[ri] = rj;
  }
}

// One-off solution of a list of elements given in ohms, in the format of the first version:
// {t:'R',a,b,r} {t:'V',a,v,r} {t:'D',a,k,vf,rs}. Every element gets its current as `i`
// (for a source: the current it delivers).
export function solve(elements) {
  const list = elements.map(e => e.t === 'R' ? { t: 'R', a: e.a, b: e.b, g: 1 / Math.max(e.r, 1e-3) }
    : e.t === 'V' ? { t: 'V', a: e.a, b: e.b ?? 'GND', v: e.v, g: 1 / e.r } : { t: 'D', a: e.a, k: e.k, vf: e.vf, g: 1 / e.rs });
  const engine = new Engine(list, key => key);
  engine.solve();
  elements.forEach((e, i) => { e.i = e.t === 'V' ? -engine.I[i] : engine.I[i]; });
  const at = name => engine.indexOf(name);
  return { v: name => (at(name) < 0 ? 0 : engine.V[at(name)]), driven: name => at(name) >= 0 && engine.driven[at(name)] === 1 };
}
