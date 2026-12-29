// How the plane flies. Pure: no drawing, no clock, no randomness.
//   const p = createPlane({ x, y, z, heading }); step(p, { roll, pitch, yaw, throttle, steady }, dt, world);
// roll, pitch, yaw: -1..1 (right, nose up, right). world: { height(x, z), waterLevel, runway(x, z), hit(x, y, z) }.
// The plane's own axes: f forward, u up, l left. Heading 0 looks along +z; right turns make it grow (as a compass does).
// p.events collects what happened in a step: 'takeoff', 'landed', 'crash', 'splash'.
import { FLIGHT } from '../config.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** v turned by angle a about unit axis k. */
export function turned(v, k, a) { const c = Math.cos(a), s = Math.sin(a), d = dot(k, v) * (1 - c), q = cross(k, v); return [v[0] * c + q[0] * s + k[0] * d, v[1] * c + q[1] * s + k[1] * d, v[2] * c + q[2] * s + k[2] * d]; }

export const headingOf = (p) => Math.atan2(-p.f[0], p.f[2]), pitchOf = (p) => Math.asin(clamp(p.f[1], -1, 1));
/** Bank, right wing down positive. */
export function bankOf(p) { const l = Math.hypot(p.f[0], p.f[2]); if (l < 1e-3) return 0; return Math.atan2(cross(p.u, p.f)[1], p.u[1]); }

function aim(p, heading, pitch) { p.f = [-Math.sin(heading) * Math.cos(pitch), Math.sin(pitch), Math.cos(heading) * Math.cos(pitch)]; const l = [Math.cos(heading), 0, Math.sin(heading)]; p.u = cross(p.f, l); }
export function createPlane({ x = 0, y = 0, z = 0, heading = 0, speed = 0, ground = true } = {}) {
  const p = { x, y, z, f: [0, 0, 1], u: [0, 1, 0], d: [0, 0, 1], speed, throttle: 0, rpm: 0, rate: [0, 0, 0], ground, down: false, stalling: 0, events: [], air: 0, rolled: Infinity }; aim(p, heading, 0); p.d = [...p.f]; return p;
}
function rotate(p, axis, a) { if (!a) return; p.f = turned(p.f, axis, a); p.u = turned(p.u, axis, a); }
function square(p) { p.f = unit(p.f); p.u = unit(cross(p.f, unit(cross(p.u, p.f)))); }
const crash = (p, how) => { p.down = true; p.speed = 0; p.events.push(how); };

export function step(p, input, dt, world, C = FLIGHT) {
  p.events.length = 0; if (p.down) return p;
  p.throttle = clamp(input.throttle ?? p.throttle, 0, 1); p.rpm += (0.22 + p.throttle * 0.78 - p.rpm) * Math.min(1, C.spool * dt);
  const floor = Math.max(world.height(p.x, p.z), world.waterLevel);
  if (p.ground) rolling(p, input, dt, world, C, floor); else flying(p, input, dt, world, C);
  return p;
}
const push = (p, C) => C.thrust * p.throttle * Math.min(1, p.rpm / (0.22 + p.throttle * 0.78)) - C.drag * p.speed * p.speed - (p.throttle < 0.04 && !p.ground ? C.idle : 0);

function rolling(p, input, dt, world, C, floor) {
  p.rolled += dt; const G = C.ground, paved = world.runway(p.x, p.z), can = clamp((p.speed / C.stall - 0.75) / 0.4, 0, 1), heading = headingOf(p), pitch = pitchOf(p);
  p.speed += (push(p, C) - (p.speed > 0.05 ? (paved ? G.roll : G.grass) : 0) - (p.throttle < 0.04 ? G.brake * Math.min(1, p.speed) : 0)) * dt; p.speed = Math.max(0, p.speed);
  const steer = clamp((input.roll ?? 0) + (input.yaw ?? 0), -1, 1) * G.steer * Math.min(1, p.speed / 6) * clamp(1.3 - p.speed / 45, 0.25, 1);
  const want = Math.max(0, input.pitch ?? 0) * G.rotate * can; aim(p, heading + steer * dt, pitch + (want - pitch) * Math.min(1, 3 * dt));
  p.x += p.f[0] * p.speed * dt; p.z += p.f[2] * p.speed * dt; p.d = [...p.f]; p.rate = [0, 0, 0]; p.stalling = 0;
  const y = world.height(p.x, p.z); if (y < world.waterLevel) { p.y = world.waterLevel; return crash(p, 'splash'); }
  if (y - (p.y - C.gear) > G.bump + p.speed * dt * 0.5 || world.hit?.(p.x, p.y, p.z)) return crash(p, 'crash');
  const drop = p.y - C.gear - y; p.y = y + C.gear;
  if (p.speed > C.stall * G.lift && ((p.rolled > G.settle && (pitchOf(p) > 0.05 || (p.speed > C.stall * 1.8 && (input.pitch ?? 0) > -0.05))) || drop > 0.4)) { p.ground = false; p.air = 0; p.y += 0.05; p.events.push('takeoff'); }
  return p;
}

function flying(p, input, dt, world, C) {
  p.air += dt;
  const S = C.steady, grip = Math.min(1, (p.speed / C.stall) ** 2), bank = bankOf(p), pitch = pitchOf(p), away = Math.hypot(p.x, p.z);
  const roll = clamp(input.roll ?? 0, -1, 1), up = clamp(input.pitch ?? 0, -1, 1), yaw = clamp(input.yaw ?? 0, -1, 1); let want;
  if (input.steady) { // the stick asks for a bank and a climb; let go and it flies level
    const b = roll * S.bank, c = up * S.climb; want = [clamp((c - pitch) * (up ? S.hold : S.level), -C.rates.pitch, C.rates.pitch), clamp((b - bank) * S.hold, -C.rates.roll, C.rates.roll), yaw * C.rates.yaw];
  } else want = [up * C.rates.pitch, roll * C.rates.roll, yaw * C.rates.yaw];
  for (let i = 0; i < 3; i++) p.rate[i] += (want[i] * (0.25 + 0.75 * grip) - p.rate[i]) * Math.min(1, C.ease * dt);
  const left = unit(cross(p.u, p.f)), flat = Math.hypot(p.f[0], p.f[2]), level = flat > 0.05 ? [p.f[2] / flat, 0, -p.f[0] / flat] : left;
  rotate(p, input.steady ? level : left, -p.rate[0] * dt); rotate(p, p.f, p.rate[1] * dt); rotate(p, input.steady ? [0, 1, 0] : p.u, -p.rate[2] * dt);
  // a banked wing pulls the nose round
  const lean = Math.sin(bank) * Math.cos(pitch) / Math.max(0.42, Math.abs(Math.cos(bank))); rotate(p, [0, 1, 0], -(C.gravity / Math.max(p.speed, C.stall * 0.8)) * C.turn * clamp(lean, -1.9, 1.9) * grip * dt);
  if (away > C.edge.turn) { const home = -(p.x * p.f[2] - p.z * p.f[0]) / away; rotate(p, [0, 1, 0], clamp(home * 2, -1, 1) * 0.5 * dt + (Math.abs(home) < 0.05 && p.x * p.f[0] + p.z * p.f[2] > 0 ? 0.3 * dt : 0)); }
  // too slow: the wing lets go, the plane sinks and the nose drops
  p.stalling = clamp(1 - p.speed / C.stall, 0, 1); const over = p.y - C.gear - Math.max(world.height(p.x, p.z), world.waterLevel);
  if (p.stalling > 0 && pitchOf(p) > -0.55) rotate(p, level, C.stallDrop * clamp(over / C.cushion, 0, 1) * Math.min(1, p.stalling * 4) * dt);
  if (p.y > C.ceiling && p.f[1] > 0) rotate(p, level, 0.6 * dt);
  square(p);
  p.speed = Math.max(6, p.speed + (push(p, C) - C.gravity * p.d[1] - C.turnDrag * (Math.abs(p.rate[0]) + Math.abs(Math.sin(bank)) * 0.5) * grip) * dt);
  const k = 1 - Math.exp(-C.gripAt * grip * dt); p.d = unit(p.d.map((v, i) => v + (p.f[i] - v) * k)); if (p.stalling > 0) p.d = unit([p.d[0], p.d[1] - p.stalling * 1.2 * dt, p.d[2]]);
  p.x += p.d[0] * p.speed * dt; p.y += p.d[1] * p.speed * dt; p.z += p.d[2] * p.speed * dt;
  if (world.hit?.(p.x, p.y, p.z)) return crash(p, 'crash');
  const y = world.height(p.x, p.z), wet = y < world.waterLevel, floor = wet ? world.waterLevel : y; if (p.y - C.gear > floor) return p;
  p.y = floor + (wet ? 0 : C.gear); if (wet) return crash(p, 'splash');
  // touching down: gently, wings level, nose not down, on ground that is flat enough
  const ahead = world.height(p.x + p.f[0] * 12, p.z + p.f[2] * 12) - y, sink = -p.d[1] * p.speed + Math.max(0, ahead / 12) * p.speed, b = bankOf(p), n = pitchOf(p); p.sink = sink;
  if (sink > C.crash.sink || Math.abs(b) > C.crash.bank || n < C.crash.nose) return crash(p, 'crash');
  p.ground = true; p.rolled = 0; aim(p, headingOf(p), Math.max(0, Math.min(n, C.ground.rotate))); p.d = [...p.f]; p.events.push('landed'); return p;
}
