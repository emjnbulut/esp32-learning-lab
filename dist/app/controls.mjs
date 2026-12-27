// What a person can do to the parts while the sketch runs: sliders, buttons, keys, the remote control.
import { esc, T, pick, num, icon } from './ui.mjs';
import { partInfo } from './live.mjs';

const REMOTE = ['POWER', 'VOL+', 'FUNC', 'LEFT', 'OK', 'RIGHT', 'DOWN', 'VOL-', 'UP', '0', 'EQ', 'ST', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
const REMOTE_TEXT = { POWER: '⏻', LEFT: '⏮', OK: '⏯', RIGHT: '⏭', DOWN: '▼', UP: '▲', 'VOL+': 'VOL+', 'VOL-': 'VOL−' };
export const controlled = diagram => diagram.parts.filter(p => Object.keys(partInfo(p.type).controls || {}).length);

const shown = (c, v) => c.kind === 'range' ? num(v * (c.scale || 1), (c.step * (c.scale || 1)) % 1 ? 1 : 0) + (c.unit ? (c.unit === '%' ? '%' : ' ' + c.unit) : '') : '';
function widget(part, key, c, live) {
  const id = `${part.id}/${key}`, value = live.value(part, key) ?? (c.kind === 'range' ? c.min : 0), label = esc(pick(c.label));
  switch (c.kind) {
    case 'range': return `<label class="ctl range"><span>${label}</span><output data-out="${id}">${shown(c, value)}</output><input type="range" min="${c.min}" max="${c.max}" step="${c.step}" value="${value}" data-ctl="${id}"${c.center ? ' data-center' : ''}></label>`;
    case 'press': return `<button type="button" class="btn hold" data-hold="${id}">${icon('hand', 18)}${label}</button>`;
    case 'toggle': return `<button type="button" class="btn toggle" role="switch" aria-checked="${!!value}" data-toggle="${id}"><i></i>${label}</button>`;
    case 'keys': return `<div class="keys" role="group" aria-label="${label}">${c.keys.map(k => `<button type="button" data-key="${id}" data-value="${k}" class="${/[A-D]/.test(k) ? 'a' : /[*#]/.test(k) ? 'b' : ''}">${k}</button>`).join('')}</div>`;
    case 'turn': return `<div class="turn" role="group" aria-label="${label}"><button type="button" class="btn" data-turn="${id}" data-value="-1" aria-label="${T('Turn left', 'Sola çevir')}">↺</button><span>${label}</span><button type="button" class="btn" data-turn="${id}" data-value="1" aria-label="${T('Turn right', 'Sağa çevir')}">↻</button></div>`;
    case 'remote': return `<div class="remote" role="group" aria-label="${label}">${REMOTE.map(k => `<button type="button" data-remote="${id}" data-value="${k}" aria-label="${k}">${REMOTE_TEXT[k] || k}</button>`).join('')}</div>`;
    case 'cards': return `<div class="cards-ctl" role="group" aria-label="${label}">${c.cards.map(k => `<button type="button" class="btn" data-card="${id}" data-value="${k.id}" aria-pressed="false">${esc(pick(k.label))}</button>`).join('')}</div>`;
    default: return '';
  }
}
export function mountControls(root, diagram, live, { names = {} } = {}) {   // names: { partId: {en, tr} } for projects with several equal parts
  const list = controlled(diagram);
  root.innerHTML = list.length ? list.map(p => `<section class="ctl-part" data-ctlpart="${p.id}"><h4>${esc(pick(partInfo(p.type).label) + (names[p.id] ? ': ' + pick(names[p.id]) : ''))}</h4><div class="ctl-row">${Object.entries(partInfo(p.type).controls).map(([k, c]) => widget(p, k, c, live)).join('')}</div></section>`).join('') : '';
  const spec = id => { const i = id.lastIndexOf('/'), part = diagram.parts.find(p => p.id === id.slice(0, i)), key = id.slice(i + 1); return { part, key, c: partInfo(part.type).controls[key] }; };
  const set = (id, value, keep) => { const { part, key } = spec(id); live.set(part.id, key, value, keep); };
  root.oninput = e => { const id = e.target.dataset.ctl; if (!id) return; const v = Number(e.target.value); set(id, v); root.querySelector(`[data-out="${id}"]`).textContent = shown(spec(id).c, v); };
  let held = null;
  const press = (el, down) => {
    if (el.dataset.hold) set(el.dataset.hold, down, false);
    else if (el.dataset.key) set(el.dataset.key, down ? el.dataset.value : null, false);
    else if (el.dataset.remote) set(el.dataset.remote, down ? el.dataset.value : null, false);
    el.classList.toggle('on', down);
  };
  const HOLD = '[data-hold],[data-key],[data-remote]';
  root.onpointerdown = e => { const el = e.target.closest(HOLD); if (!el) return; e.preventDefault(); el.focus({ preventScroll: true }); held = el; el.setPointerCapture?.(e.pointerId); press(el, true); };
  root.onpointerup = root.onpointercancel = () => { if (held) press(held, false); held = null; };
  root.onkeydown = e => { const el = e.target.closest(HOLD); if (el && (e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(el, true); } };
  root.onkeyup = e => { const el = e.target.closest(HOLD); if (el && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); press(el, false); } };
  root.onclick = e => {
    const t = e.target.closest('[data-toggle]'); if (t) { const on = t.getAttribute('aria-checked') !== 'true'; t.setAttribute('aria-checked', String(on)); set(t.dataset.toggle, on); return; }
    const turn = e.target.closest('[data-turn]'); if (turn) { set(turn.dataset.turn, Number(turn.dataset.value), false); return; }
    const card = e.target.closest('[data-card]'); if (card) { const on = card.getAttribute('aria-pressed') !== 'true'; for (const b of root.querySelectorAll(`[data-card="${card.dataset.card}"]`)) b.setAttribute('aria-pressed', String(b === card && on)); set(card.dataset.card, on ? card.dataset.value : null, false); }
  };
  // used when a person moves the part itself on the bench
  return { sync(partId, key, value) { const id = `${partId}/${key}`, el = root.querySelector(`[data-ctl="${id}"]`); if (el) { el.value = value; root.querySelector(`[data-out="${id}"]`).textContent = shown(spec(id).c, value); } const t = root.querySelector(`[data-toggle="${id}"]`); if (t) t.setAttribute('aria-checked', String(!!value)); },
    point(partId) { const el = root.querySelector(`[data-ctlpart="${partId}"]`); if (!el) return; el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); el.classList.remove('point'); void el.offsetWidth; el.classList.add('point'); } };
}

// Touching the parts on the 3D bench: press buttons, drag knobs and sliders.
export function handsOn(bench, live, getDiagram, panel) {
  let grab = null; const canvas = bench.canvas;
  const down = e => {
    if (!live.running || e.button) return; const hit = bench.pickPart(e); if (!hit) return; const part = getDiagram().parts.find(p => p.id === hit.id), controls = part && partInfo(part.type).controls; if (!controls) return;
    const model = bench.parts.get(part.id)?.model, entries = Object.entries(controls); let key = entries[0][0], c = entries[0][1], value;
    for (const [k, handle] of Object.entries(model?.handles || {})) {          // a keypad has one mesh per key
      if (handle && !handle.isObject3D) { for (const [v, mesh] of Object.entries(handle)) if (within(hit.object, mesh)) { key = k; c = controls[k]; value = v; } } else if (handle && within(hit.object, handle)) { key = k; c = controls[k]; }
    }
    if (c.kind === 'keys' && value === undefined) { panel()?.point(part.id); return; }
    if (!['press', 'keys', 'range', 'toggle', 'turn'].includes(c.kind)) { panel()?.point(part.id); return; }
    e.stopPropagation(); bench.controls.enabled = false; canvas.setPointerCapture?.(e.pointerId);
    grab = { part, key, c, value, x: e.clientX, y: e.clientY, from: Number(live.value(part, key) ?? c.min ?? 0), steps: 0 };
    if (c.kind === 'press') live.set(part.id, key, true, false);
    if (c.kind === 'keys') live.set(part.id, key, value, false);
    if (c.kind === 'toggle') { const on = !live.value(part, key); live.set(part.id, key, on); panel()?.sync(part.id, key, on); }
  };
  const move = e => {
    if (!grab) { if (live.running && e.pointerType === 'mouse' && !e.buttons) { const hit = bench.pickPart(e); canvas.style.cursor = hit && partInfo(getDiagram().parts.find(p => p.id === hit.id)?.type).controls ? 'pointer' : ''; } return; }
    const { part, key, c } = grab, travel = e.clientX - grab.x - (e.clientY - grab.y);
    if (c.kind === 'range') { const v = Math.min(c.max, Math.max(c.min, grab.from + travel / 220 * (c.max - c.min))), stepped = Math.round(v / c.step) * c.step; live.set(part.id, key, stepped); panel()?.sync(part.id, key, stepped); }
    if (c.kind === 'turn') { const steps = Math.trunc(travel / 14); while (steps !== grab.steps) { const d = Math.sign(steps - grab.steps); grab.steps += d; live.set(part.id, key, d, false); } }
  };
  const up = () => { if (!grab) return; const { part, key, c } = grab; if (c.kind === 'press') live.set(part.id, key, false, false); if (c.kind === 'keys') live.set(part.id, key, null, false); if (c.center) { live.set(part.id, key, partInfo(part.type).controls[key].min < 0 ? 0 : 0.5); panel()?.sync(part.id, key, c.min < 0 ? 0 : 0.5); } bench.controls.enabled = true; grab = null; };
  canvas.addEventListener('pointerdown', down, true); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  return () => { canvas.removeEventListener('pointerdown', down, true); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); };
}
const within = (object, ancestor) => { for (let o = object; o; o = o.parent) if (o === ancestor) return true; return false; };
