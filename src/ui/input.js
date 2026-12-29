// Thumbs, mouse and keys to { roll, pitch, yaw, throttle }. The stick is 3D_engine's floating stick: it appears under your thumb.
import { createStick } from '../../vendor/3d_engine/stick.js';
import { FLIGHT, UI } from '../config.js';

const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'back', KeyS: 'back', ArrowUp: 'fore', KeyW: 'fore', KeyQ: 'yawL', KeyE: 'yawR', KeyR: 'more', KeyF: 'less' };
export function createInput({ area, lever, knob, base, onAct }) {
  const stick = createStick(UI.stick), held = new Set(), out = { roll: 0, pitch: 0, yaw: 0, throttle: 0 }; let who = null, pulling = null, invert = false; const soft = { roll: 0, pitch: 0, yaw: 0 };
  const draw = () => { const v = stick.view(); base.hidden = !v.active; base.style.transform = `translate(${v.bx}px,${v.by}px)`; knob.style.transform = `translate(${v.kx - v.bx}px,${v.ky - v.by}px)`; };
  area.addEventListener('pointerdown', (e) => { if (who !== null) return; who = e.pointerId; area.setPointerCapture(who); stick.start(e.clientX, e.clientY); draw(); });
  area.addEventListener('pointermove', (e) => { if (e.pointerId === who) { stick.move(e.clientX, e.clientY); draw(); } });
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) area.addEventListener(k, (e) => { if (e.pointerId === who) { who = null; stick.end(); draw(); } });
  const pull = (e) => { const b = lever.getBoundingClientRect(), pad = 26; out.throttle = Math.max(0, Math.min(1, 1 - (e.clientY - b.top - pad) / (b.height - pad * 2))); };
  lever.addEventListener('pointerdown', (e) => { pulling = e.pointerId; lever.setPointerCapture(pulling); pull(e); }); lever.addEventListener('pointermove', (e) => { if (e.pointerId === pulling) pull(e); });
  for (const k of ['pointerup', 'pointercancel']) lever.addEventListener(k, (e) => { if (e.pointerId === pulling) pulling = null; });
  addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; const k = KEYS[e.code]; if (k) { held.add(k); if (e.code.startsWith('Arrow')) e.preventDefault(); } else if (!e.repeat) onAct(e.code); });
  addEventListener('keyup', (e) => held.delete(KEYS[e.code])); addEventListener('blur', () => held.clear());
  return {
    set invert(v) { invert = v; }, set throttle(v) { out.throttle = v; }, release() { held.clear(); who = null; stick.end(); draw(); soft.roll = soft.pitch = soft.yaw = 0; },
    read(dt) {
      const k = Math.min(1, dt * 7), axis = (n, a, b) => (soft[n] += ((held.has(a) ? 1 : 0) - (held.has(b) ? 1 : 0) - soft[n]) * k), v = stick.value(), r = axis('roll', 'right', 'left'), p = axis('pitch', 'back', 'fore'), y = axis('yaw', 'yawR', 'yawL');
      out.throttle = Math.max(0, Math.min(1, out.throttle + ((held.has('more') ? 1 : 0) - (held.has('less') ? 1 : 0)) * FLIGHT.throttleRate * dt));
      const tidy = (q) => (Math.abs(q) < 0.02 ? 0 : q); out.roll = v.active ? v.x : tidy(r); out.pitch = (v.active ? -v.y : tidy(p)) * (invert ? -1 : 1); out.yaw = tidy(y); return out;
    },
  };
}
