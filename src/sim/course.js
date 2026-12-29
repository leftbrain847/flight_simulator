// The ring course: which ring is next, how long it has taken, and when it is won (every ring, then a landing on the runway).
import { COURSE } from '../config.js';
import { throughRing } from '../../vendor/3d_engine/kits/aviation/sky.js';

/** Rings placed over the ground, each facing the way the path runs, the last one down the runway. */
export function layCourse(height, C = COURSE) {
  const P = C.rings.map(([x, z, up]) => { let top = -Infinity; for (const [a, b] of [[0, 0], [60, 0], [-60, 0], [0, 60], [0, -60]]) top = Math.max(top, height(x + a, z + b), 0); return { x, y: top + up, z }; });
  return P.map((p, i) => { const a = P[i - 1] ?? { x: 0, z: 300 }, b = P[i + 1] ?? { x: 0, z: -380 }, la = Math.hypot(p.x - a.x, p.z - a.z), lb = Math.hypot(b.x - p.x, b.z - p.z); return { ...p, angle: i === P.length - 1 ? 0 : Math.atan2((p.x - a.x) / la + (b.x - p.x) / lb, (p.z - a.z) / la + (b.z - p.z) / lb) }; });
}
export function createCourse(rings, r = COURSE.r) {
  const c = {
    rings, next: 0, time: 0, running: false, won: false,
    get left() { return rings.length - c.next; },
    /** One sim step from a to b. Returns 'ring', 'all' (the last ring) or null. */
    move(a, b, dt) { if (c.running) c.time += dt; const q = rings[c.next]; if (!q || !throughRing(a, b, q, q.angle, r)) return null; if (!c.next) { c.running = true; } c.next++; return c.next === rings.length ? 'all' : 'ring'; },
    /** Down and slow on the runway after every ring: won. */
    landed() { if (c.won || c.left) return false; c.won = true; c.running = false; return true; },
    reset() { c.next = 0; c.time = 0; c.running = c.won = false; },
  }; return c;
}
