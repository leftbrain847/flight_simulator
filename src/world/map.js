// The island as plain numbers: heights, beaches and woods from WORLD. Pure and the same every time.
import { WORLD } from '../config.js';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (i, j, s) => { const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
export function noise(x, z, s) { const i = Math.floor(x), j = Math.floor(z), u = ss(0, 1, x - i), v = ss(0, 1, z - j); return mix(mix(hash(i, j, s), hash(i + 1, j, s), u), mix(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v) * 2 - 1; }
// turned a little each octave, so no grid shows
const fbm = (x, z, s, n = 4) => { let v = 0, a = 0.55; for (let k = 0; k < n; k++) { v += noise(x, z, s + k * 7) * a; const t = x * 1.62 - z * 1.18; z = x * 1.18 + z * 1.62; x = t; a *= 0.48; } return v; };

export function heightAt(x, z, W = WORLD) {
  const C = W.coast, M = W.meadow, s = W.seed, r = Math.hypot(x, z) + fbm(x / C.wobbleSpan, z / C.wobbleSpan, s) * C.wobble, inland = 1 - ss(C.r - C.shore, C.r, r);
  let h = M.base + (fbm(x / M.span, z / M.span, s + 20) + 0.25) * M.roll + noise(x / M.rippleSpan, z / M.rippleSpan, s + 40) * M.ripple; h = Math.max(h, 3.2 + h * 0.12);
  for (const [cx, cz, a, b, turn, top] of W.mountains) {
    const dx = x - cx, dz = z - cz, c = Math.cos(turn), q = Math.sin(turn), d = Math.hypot((dx * c + dz * q) / a, (dz * c - dx * q) / b); if (d > 1.25) continue;
    const ridge = 1 - Math.abs(fbm(x / 270, z / 270, s + 60, 5)) * 1.25; h += top * (1 - ss(0, 1.2, d + fbm(x / 160, z / 160, s + 80, 3) * 0.16)) * mix(0.45, 1.12, clamp(ridge));
  }
  for (const [cx, cz, rad, up] of W.mesas) {
    const d = Math.hypot(x - cx, z - cz); if (d > rad * 1.9) continue; const e = d + fbm(x / 88, z / 88, s + 100, 3) * W.mesaBend, k = 1 - ss(rad - W.mesaRun / 2, rad + W.mesaRun / 2, e);
    h = mix(h, up + noise(x / 70, z / 70, s + 9) * 0.8, k) + (1 - k) * (1 - ss(rad, rad * 1.6, e)) * up * 0.14;
  }
  for (const [cx, cz, rad, deep] of W.lakes) { const d = Math.hypot(x - cx, z - cz) + fbm(x / 120, z / 120, s + 130, 3) * 60; h = mix(h, W.waterLevel - deep, 1 - ss(rad * 0.45, rad, d)); }
  h = mix(C.deep, h, inland);
  const R = W.runway, away = Math.hypot(Math.max(0, Math.abs(x - R.x) - R.half[0]), Math.max(0, Math.abs(z - R.z) - R.half[1])); return mix(R.y, h, ss(0, R.blend, away));
}

export function createMap(W = WORLD) {
  const { n, cell } = W, size = (n - 1) * cell, half = size / 2, h = new Float32Array(n * n), sand = new Float32Array(n * n), forest = new Float32Array(n * n), F = W.forest, w = W.waterLevel;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = heightAt(i * cell - half, j * cell - half, W);
  const at = (i, j) => h[clamp(j, 0, n - 1) * n + clamp(i, 0, n - 1)], clear = [W.castle, W.village, W.camp].map((c) => [c.x, c.z, 62 * c.scale]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, x = i * cell - half, z = j * cell - half, y = h[k], slope = Math.hypot(at(i + 1, j) - at(i - 1, j), at(i, j + 1) - at(i, j - 1)) / (2 * cell);
    sand[k] = 1 - ss(w + 1.6, w + 3.4, y + noise(x / 60, z / 60, 5) * 0.7);
    if (y < w + 3.6 || slope > 0.5 || (Math.abs(x) < F.clearRunway[0] && Math.abs(z) < F.clearRunway[1]) || clear.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) continue;
    // nothing tall on the way in or out
    if (Math.abs(x) < 110 && Math.abs(z) < 1000) continue;
    forest[k] = ss(F.from - 0.12, F.from + 0.2, fbm(x / F.span, z / F.span, W.seed + 200) + 0.5) * (1 - ss(F.lineAt * 0.7, F.lineAt, y));
  }
  /** Height of the ground; past the grid it is sea bed. */
  const height = (x, z) => { const fx = (x + half) / cell, fz = (z + half) / cell; if (fx < 0 || fz < 0 || fx >= n - 1 || fz >= n - 1) return W.coast.deep; const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j; return mix(mix(at(i, j), at(i + 1, j), u), mix(at(i, j + 1), at(i + 1, j + 1), u), v); };
  return { n, cell, size, h, sand, forest, height, waterLevel: w, isWater: (x, z) => height(x, z) < w, onRunway: (x, z, len = 380, wide = 17) => Math.abs(x - W.runway.x) < wide && Math.abs(z - W.runway.z) < len };
}
