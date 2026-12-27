// A quick way to build circuits for the device tests: parts lie side by side, wires go straight from pin to pin.
//   lab({r1: ['resistor', {ohms: 220}], led1: 'led'}, ['uno:13 r1:1', 'r1:2 led1:A', 'led1:C uno:GND.1'], code)
import assert from 'node:assert/strict';
import { Simulator } from '../../dist/sim/runtime.mjs';

export function diagram(parts, wires, board = 'uno') {
  const all = board ? { [board === 'esp32' ? 'esp' : board]: board, ...parts } : parts;
  return {
    parts: Object.entries(all).map(([id, spec], i) => {
      const [type, attrs = {}] = Array.isArray(spec) ? spec : [spec];
      return { id, type, x: i * 1000, y: 0, rot: 0, attrs };
    }),
    wires: wires.map((w, i) => {
      const [a, b] = w.split(' ');
      return { id: 'w' + i, a, b, color: 'red' };
    })
  };
}
export function lab(parts, wires, code, { board = 'uno', ms = 0, actions = [], nvs, errors = false } = {}) {
  const sim = new Simulator(diagram(parts, wires, board), code, { nvs });
  const problem = sim.start();
  assert.equal(problem, null, problem && `line ${problem.line}: ${problem.message}`);
  if (ms) sim.runFor(ms, actions);
  if (!errors) assert.equal(sim.error, null, sim.error && `line ${sim.error.line}: ${sim.error.message}`);
  return sim;
}
export const keys = sim => sim.warnings.map(w => w.key);
export const near = (value, wanted, tolerance, text = '') => assert.ok(Math.abs(value - wanted) <= tolerance, `${text} ${value} should be ${wanted} ± ${tolerance}`);
export const sketch = (setup, loop = '', top = '') => `${top}\nvoid setup() {\n${setup}\n}\nvoid loop() {\n${loop}\n}\n`;
export const lines = sim => sim.out.trim().split(/\r?\n/);
