import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FLIGHT, WORLD, COURSE, STEP } from '../src/config.js';
import { createPlane, step, headingOf, pitchOf, bankOf } from '../src/sim/flight.js';
import { layCourse, createCourse } from '../src/sim/course.js';
import { createMap } from '../src/world/map.js';

const flat = { height: () => 0, waterLevel: -10, runway: () => true }, sea = { ...flat, height: () => -50, waterLevel: 0 };
const fly = (p, input, s, world = flat) => { const seen = []; for (let t = 0; t < s && !p.down; t += STEP) { step(p, typeof input === 'function' ? input(p) : input, STEP, world); seen.push(...p.events); } return seen; };
const air = (o = {}) => Object.assign(createPlane({ y: 500, speed: 55, ground: false, ...o }), { throttle: 0.8, rpm: 0.8 });

test('full power and stick back takes off from inside the runway', () => {
  const p = createPlane({ y: FLIGHT.gear }), seen = fly(p, (q) => ({ throttle: 1, pitch: q.speed > 26 ? 0.6 : 0, steady: true }), 14);
  assert.ok(seen.includes('takeoff')); assert.ok(p.y > 15, `at ${p.y} m`); const q = createPlane({ y: FLIGHT.gear }); while (q.ground) step(q, { throttle: 1, pitch: 0.6 }, STEP, flat); assert.ok(q.z < 350, `ran ${q.z} m`);
});
test('no power, no take-off; power off on the ground stops it', () => {
  const p = createPlane({ y: FLIGHT.gear }); fly(p, { throttle: 0, pitch: 1 }, 5); assert.ok(p.ground && p.speed < 0.1); p.speed = 30; fly(p, { throttle: 0 }, 8); assert.ok(p.speed < 0.5);
});
test('hands off in Steady, it flies level and holds its height', () => {
  const p = air(); p.throttle = 0.8; fly(p, { roll: 1, steady: true }, 2); assert.ok(bankOf(p) > 0.7, 'right stick banks right'); fly(p, { steady: true }, 5); const y = p.y; assert.ok(Math.abs(bankOf(p)) < 0.05 && Math.abs(pitchOf(p)) < 0.05); fly(p, { steady: true }, 10); assert.ok(Math.abs(p.y - y) < 15);
});
test('right stick turns right (heading grows, as on a compass), rudder too', () => {
  for (const c of [{ roll: 0.6, steady: true }, { yaw: 1, steady: true }]) { const p = air(); fly(p, c, 2); assert.ok(headingOf(p) > 0.1, `${headingOf(p)}`); assert.ok(p.x < 0, 'right is -x'); }
});
test('Steady never banks or climbs past its limits; with it off a loop goes all the way round', () => {
  const p = air(); fly(p, (q) => { assert.ok(Math.abs(bankOf(q)) < FLIGHT.steady.bank + 0.15); assert.ok(Math.abs(pitchOf(q)) < FLIGHT.steady.climb + 0.1); return { roll: 1, pitch: 1, throttle: 1, steady: true }; }, 12);
  const l = air({ speed: 75 }); let over = false, back = false; fly(l, (q) => { if (q.u[1] < -0.8) over = true; if (over && q.u[1] > 0.8) back = true; return { pitch: back ? 0 : 1, throttle: 1 }; }, 10); assert.ok(over && back);
});
test('too slow, it stalls: the nose drops, and speed brings it back', () => {
  const p = air({ speed: 14, y: 900 }); fly(p, { throttle: 0, pitch: 0 }, 2); assert.ok(p.stalling > 0 || p.speed > 14); assert.ok(pitchOf(p) < -0.1 && p.y < 900); fly(p, { throttle: 1, steady: true }, 12); assert.ok(p.stalling === 0 && Math.abs(pitchOf(p)) < 0.1 && !p.down);
});
test('a soft touch lands, a dive or a wing low breaks it, and water splashes', () => {
  const p = air({ y: 20, speed: 32 }); assert.ok(fly(p, (q) => ({ throttle: 0, pitch: q.y < 6 ? -0.05 : -0.2, steady: true }), 25).includes('landed')); assert.ok(!p.down);
  const f = air({ y: 5, speed: 30 }); assert.ok(fly(f, { throttle: 0, steady: true }, 25).includes('landed'), 'power off just over the ground, it settles by itself'); assert.ok(!f.down);
  assert.ok(fly(air({ y: 80 }), { pitch: -1, throttle: 1 }, 10).includes('crash')); assert.ok(fly(air({ y: 80 }), { pitch: -1 }, 10, sea).includes('splash'));
  assert.ok(fly(air(), {}, 1, { ...flat, hit: () => true }).includes('crash'));
});
test('a fast landing stays down: the wheels settle before it can lift off again', () => {
  const p = air({ y: 3, speed: 46 }), seen = []; p.throttle = 0.5; let down = -1, up = Infinity;
  for (let i = 0; i < 8 / STEP && !p.down; i++) { step(p, { throttle: 0.5, pitch: -0.12, steady: true }, STEP, flat); for (const e of p.events) { seen.push(e); if (e === 'landed') down = i; if (e === 'takeoff') up = Math.min(up, (i - down) * STEP); } }
  assert.ok(!p.down && seen.includes('landed')); assert.ok(up >= FLIGHT.ground.settle, `up again after ${up} s`); assert.ok(seen.length <= 8, `no flutter: ${seen.length} events`);
});
test('it stays a plane: axes square and numbers finite under any stick, and the sea turns it back', () => {
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1, p = air({ y: 1000 });
  for (let i = 0; i < 20000; i++) { if (p.y < 300) p.y = 1000; step(p, { roll: r(), pitch: r(), yaw: r(), throttle: 0.9, steady: i % 4000 < 2000 }, STEP, flat); const d = p.f[0] * p.u[0] + p.f[1] * p.u[1] + p.f[2] * p.u[2]; assert.ok(Math.abs(d) < 1e-6 && Math.abs(Math.hypot(...p.f) - 1) < 1e-6 && Number.isFinite(p.speed + p.x + p.y + p.z)); }
  const q = air(); let far = 0; fly(q, (a) => { far = Math.max(far, Math.hypot(a.x, a.z)); return { throttle: 1, steady: true }; }, 200); assert.ok(far > 2800 && far < FLIGHT.edge.turn + 700, `${far}`);
});

const map = createMap(), rings = layCourse(map.height), island = { height: map.height, waterLevel: map.waterLevel, runway: map.onRunway };
test('the island: a level runway, sea all round, room at every place, the same every time', () => {
  for (let z = -380; z <= 380; z += 20) for (const x of [-17, 0, 17]) assert.ok(Math.abs(map.height(x, z) - WORLD.runway.y) < 1e-3);
  const h = map.size / 2 - 10; for (let k = -h; k <= h; k += 50) for (const [x, z] of [[k, h], [k, -h], [h, k], [-h, k]]) assert.ok(map.isWater(x, z), `${x} ${z}`);
  for (const [name, r] of [['castle', 46], ['village', 36], ['camp', 30]]) { const c = WORLD[name], y = map.height(c.x, c.z); assert.ok(y > 3); for (let a = 0; a < 6.28; a += 0.4) assert.ok(Math.abs(map.height(c.x + Math.sin(a) * r * c.scale, c.z + Math.cos(a) * r * c.scale) - y) < 7, `${name} is not level`); }
  for (const [x, z] of WORLD.lakes) assert.ok(map.isWater(x, z)); assert.deepEqual(createMap().h, map.h);
});
test('rings clear the ground and the balloons', () => {
  for (const q of rings) for (let a = 0; a < 6.28; a += 0.5) { const x = q.x + Math.cos(a) * 40, z = q.z + Math.sin(a) * 40; assert.ok(q.y - COURSE.r - map.height(x, z) > 25, `ring at ${q.x},${q.z}`); }
  for (const [x, up, z] of WORLD.balloons) for (const q of rings) assert.ok(Math.hypot(q.x - x, q.z - z) > 70 || Math.abs(map.height(x, z) + up - q.y) > 70, `balloon ${x},${z}`);
});
/** Steers like a player in Steady: stick only. */
export const pilot = (to) => (p) => { const dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz); let turn = Math.atan2(-dx, dz) - headingOf(p); turn = Math.atan2(Math.sin(turn), Math.cos(turn)); return { roll: Math.max(-1, Math.min(1, turn * 2.2)), pitch: Math.max(-1, Math.min(1, (Math.atan2(to.y - p.y, d) * 1.6) / FLIGHT.steady.climb)), throttle: 0.7, steady: true }; };
test('the whole course can be flown: take off, every ring in order, land on the runway, win', () => {
  const p = createPlane({ x: 0, z: -330, y: map.height(0, -330) + FLIGHT.gear }), c = createCourse(rings); let time = 0, won = false, round = false, rounds = 0; const seen = [];
  while (time < 900 && !p.down && !won) {
    const q = rings[c.next], a = { x: p.x, y: p.y, z: p.z }; let input;
    if (p.ground && c.left) input = { throttle: 1, pitch: p.speed > 26 ? 0.5 : 0, steady: true };
    else if (q) { // join the line through the ring; past it without going through: go round again
      const n = [Math.sin(q.angle), Math.cos(q.angle)], along = (p.x - q.x) * n[0] + (p.z - q.z) * n[1], entry = { x: q.x - n[0] * 420, y: q.y, z: q.z - n[1] * 420 }; if (round && Math.hypot(entry.x - p.x, entry.z - p.z) < 90) round = false; if (along > 0 && along < 200 && Math.hypot(q.x - p.x, q.z - p.z) < 200) round = true;
      const off = (p.x - q.x) * n[1] - (p.z - q.z) * n[0], on = Math.min(0, along + Math.max(70, Math.abs(off) * 0.8)); input = pilot(round ? entry : along > -25 ? q : { x: q.x + n[0] * on, y: q.y, z: q.z + n[1] * on })(p); if (round) rounds++;
    } else { const down = Math.max(0, -300 - p.z), y = WORLD.runway.y + down * 0.13; input = { ...pilot({ x: 0, y, z: p.z + 160 })(p), throttle: p.speed > 33 || p.y < WORLD.runway.y + 9 ? 0 : 0.45 }; if (p.y < WORLD.runway.y + 7) input.pitch = -0.06; if (p.ground) input.throttle = 0; }
    step(p, input, STEP, island); time += STEP; c.move(a, p, STEP); seen.push(...p.events); if (p.events.includes('landed') && map.onRunway(p.x, p.z, 390, 20)) won = c.landed();
  }
  assert.ok(won, `stopped at ring ${c.next}, ${time.toFixed(0)} s, at ${p.x | 0},${p.y | 0},${p.z | 0}, ${seen}`); assert.ok(c.time > 60 && c.time < 400, `${c.time} s`); assert.equal(rounds, 0, 'every ring was made at the first try');
});
test('rings only count in order, and landing early does not win', () => { const c = createCourse(rings), q = rings[1], n = [Math.sin(q.angle), Math.cos(q.angle)]; assert.equal(c.move({ x: q.x - n[0] * 5, y: q.y, z: q.z - n[1] * 5 }, { x: q.x + n[0] * 5, y: q.y, z: q.z + n[1] * 5 }, STEP), null); assert.equal(c.landed(), false); assert.equal(c.time, 0); });
