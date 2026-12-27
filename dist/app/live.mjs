// Runs a sketch and shows it on the 3D bench in real time.
import { Simulator } from '../sim/runtime.mjs';
import { CATALOG, CLASSIC } from '../sim/catalog.mjs';
import { buzzer } from './sound.mjs';

export const partInfo = type => CATALOG[type] || CLASSIC[type] || {};
const SLOW_LINE = 0.42;          // seconds one line stays on screen in slow motion

export class Live {
  // on: {serial(text), line(n|null), status('run'|'stop'|'error', error), tick(sim), warning(w)}
  constructor(bench, on = {}) { this.bench = bench; this.on = on; this.nvs = {}; this.slow = false; this.sim = null; this.inputs = new Map(); this.wait = 0; this.off = bench.on('tick', dt => this.tick(dt)); }
  get running() { return this.sim?.status === 'running'; }
  start(diagram, code) {
    this.stop(true); const sim = new Simulator(diagram, code, { nvs: this.nvs }); const error = sim.start();
    if (error) { this.on.status?.('error', error); return error; }
    this.sim = sim; this.diagram = diagram; this.shown = 0; this.seen = 0; this.line = null; this.wait = 0;
    for (const [key, value] of this.inputs) { const i = key.lastIndexOf('/'); if (diagram.parts.some(p => p.id === key.slice(0, i))) sim.setInput(key.slice(0, i), key.slice(i + 1), value); }
    this.buzzers = diagram.parts.filter(p => p.type === 'buzzer').map(p => p.id);
    this.bench.run(id => sim.state(id)); this.on.status?.('run'); return null;
  }
  stop(silent) { if (!this.sim) return; this.sim.stop(); this.sim = null; this.bench.stop(); this.showCurrent(false); buzzer(0); this.on.line?.(null); if (!silent) this.on.status?.('stop'); }
  // The value a person set is kept, so a slider keeps its place when the sketch is started again
  set(part, key, value, keep = true) { if (keep) this.inputs.set(part + '/' + key, value); this.sim?.setInput(part, key, value); }
  value(part, key) { return this.inputs.get(part.id + '/' + key) ?? part.attrs?.[key]; }
  send(text) { return this.sim?.receiveSerial(text); }
  tick(dt) {
    const sim = this.sim; if (!sim || sim.status !== 'running') { if (sim) this.finish(); return; }
    if (this.slow) {
      this.wait -= dt;
      if (this.wait <= 0) { const before = sim.now; sim.stepLine(); this.on.line?.(sim.line); this.wait = Math.max(SLOW_LINE, Math.min(1.4, (sim.now - before) / 1e6)); }
    } else sim.advance(dt * 1e6);
    if (sim.out.length !== this.shown || sim.out.length < this.shown) { this.shown = sim.out.length; this.on.serial?.(sim.out); }
    while (this.seen < sim.warnings.length) this.on.warning?.(sim.warnings[this.seen++]);
    buzzer(this.slow ? 0 : Math.max(0, ...this.buzzers.map(id => sim.state(id)?.f || 0)));
    this.on.tick?.(sim);
  }
  finish() { const sim = this.sim; if (sim.status === 'error') { const e = sim.error; this.stop(true); this.on.status?.('error', e); } }
  setSlow(on) { this.slow = on; this.wait = 0; if (!on) this.on.line?.(null); }
  // Moving dots along the wires
  showCurrent(on) {
    this.current = !!on; if (!on || !this.sim) { this.bench.setFlow(null); return; }
    let last = 0, cache = { volts: {}, amps: {} };
    const read = () => { const t = performance.now(); if (t - last > 90 && this.sim) { last = t; cache = this.sim.electric(); } return cache; };
    const from = new Map(this.diagram.wires.map(w => [w.id, w.a]));
    this.bench.setFlow({ amps: id => read().amps[id] || 0, volts: id => read().volts[from.get(id)] || 0 });
  }
  destroy() { this.stop(true); this.off(); }
}
