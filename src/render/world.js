// The island as you see it: 3D_engine's land, water, woods, castles and aviation kit, placed from the map. Built in steps, so
// a loading bar can move. Knows no rules; `solids` says what a plane can hit.
import * as THREE from 'three';
import { WORLD, COURSE, LOOK } from '../config.js';
import { createLand } from '../../vendor/3d_engine/land.js';
import { createShoreWater } from '../../vendor/3d_engine/shore_water.js';
import { createToyTrees, plantForest } from '../../vendor/3d_engine/toy_trees.js';
import { shapePen } from '../../vendor/3d_engine/shape_pen.js';
import { castleTexture, castleMaterial, castleLibrary, castleView } from '../../vendor/3d_engine/kits/castle/index.js';
import { airfield, paintedSky, toyClouds, toyBalloon, skyRing } from '../../vendor/3d_engine/kits/aviation/index.js';

const ring = (r, wall, gates = [0]) => ({ r, wall, gates, hp: 100, hpMax: 100, segs: new Array(24).fill(100) }), put = (kind, x, z, ry = 0) => ({ kind, x, z, ry, done: 1, hp: 1e6 });
const round = (list, r, from = 0.4) => list.map((k, i) => { const a = from + (i / list.length) * Math.PI * 2; return put(k, Math.sin(a) * r, Math.cos(a) * r, a + Math.PI); });
/** What stands where: a castle on a mesa, a village by the lake, a camp on the far mesa. */
export const PLACES = {
  castle: { rings: [ring(46, 'stone')], buildings: [put('keep', 0, -8), put('gatehouse', 0, 46), ...round(['house', 'house', 'market', 'barracks', 'granary', 'house', 'stables', 'well'], 29), put('tower', 46 * 0.9, -20), put('tower', -46 * 0.9, -20)] },
  village: { rings: [], buildings: [put('well', 0, 0), ...round(['house', 'market', 'house', 'granary', 'house', 'house', 'stables'], 17), ...round(['house', 'house', 'workshop', 'house', 'house', 'house'], 36, 0.9)] },
  camp: { rings: [ring(30, 'palisade')], buildings: [put('yurt', 0, 0), ...round(['tent', 'yurt', 'tent', 'watchtower', 'tent', 'range'], 18)] },
};
const TINT = { castle: '#d8432f', village: '#e9b22c', camp: '#7a46c4' };

export function worldSteps({ map, rings, paint, scene, renderer }) {
  const W = { solids: [] }, height = map.height, add = (o) => { scene.add(o); return o; };
  const views = [];
  return { W, steps: [
    ['Raising the island', () => { W.land = createLand(map, { sand: map.sand, seed: WORLD.seed, config: { ...LOOK.land, waterLevel: map.waterLevel } }); add(W.land.group); }],
    ['Filling the sea', () => {
      const half = map.size / 2; W.water = createShoreWater(map, [{ kind: 'lake', level: map.waterLevel, x: -half + 20, z: 0 }, ...WORLD.lakes.map(([x, z]) => ({ kind: 'lake', level: map.waterLevel, x, z }))], { seed: 3, config: LOOK.water, renderer }); add(W.water.group);
      const out = LOOK.sea.out, sea = new THREE.MeshStandardMaterial({ color: LOOK.sea.color, roughness: 0.6, envMapIntensity: 0.8 }), mid = (out + half) / 2, w = out - half; // open sea past the grid
      for (const [a, b, x, z] of [[out * 2, w, 0, mid], [out * 2, w, 0, -mid], [w, half * 2, mid, 0], [w, half * 2, -mid, 0]]) { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(a, b).rotateX(-Math.PI / 2), sea)); m.position.set(x, map.waterLevel, z); }
    }],
    ['Planting the woods', () => {
      const F = WORLD.forest, list = plantForest(map, map.forest, { seed: 5, spacing: F.spacing, clump: 60, minHeight: 3 }); for (const t of list) t.s *= F.size;
      W.trees = createToyTrees(list, { seed: 3, config: LOOK.trees }); add(W.trees.group); W.trees.group.children.at(-1).castShadow = false; W.treeCount = list.length;
      const cell = 40, at = new Map(); for (const t of list) { const k = Math.floor(t.x / cell) * 1e4 + Math.floor(t.z / cell); if (!at.has(k)) at.set(k, []); at.get(k).push(t); }
      W.hitTree = (x, y, z) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const t of at.get((Math.floor(x / cell) + i) * 1e4 + Math.floor(z / cell) + j) ?? []) if (y < t.y + 6.2 * t.s && (t.x - x) ** 2 + (t.z - z) ** 2 < (2.1 * t.s) ** 2) return true; return false; };
    }],
    ['Building castles', () => {
      const tex = castleTexture(THREE), lib = castleLibrary(THREE, { shapePen });
      for (const [name, place] of Object.entries(PLACES)) {
        const { x, z, scale } = WORLD[name], base = height(x, z), v = castleView(THREE, lib, { material: castleMaterial(THREE, tex, TINT[name]), height: (a, b) => (height(x + a * scale, z + b * scale) - base) / scale, full: {}, towers: 2 });
        const holder = add(new THREE.Group()); holder.name = name; holder.position.set(x, base, z); holder.scale.setScalar(scale); holder.add(v.group); v.sync({ x: 0, z: 0, town: {}, ...place }); v.look(60); v.work(1e9); views.push({ v, x, y: base, z, scale, far: 0 });
        for (const b of place.buildings) W.solids.push({ x: x + b.x * scale, z: z + b.z * scale, r: (b.kind === 'keep' ? 7 : 3.4) * scale, top: base + (b.kind === 'keep' ? 20 : /tower|gate/.test(b.kind) ? 11 : 6) * scale });
      }
    }],
    ['Opening the airfield', () => { W.field = airfield({ at: { x: WORLD.runway.x, y: WORLD.runway.y, z: WORLD.runway.z }, paint }); add(W.field.group); W.solids.push(...W.field.solids); }],
    ['Hanging the clouds', () => {
      W.sky = paintedSky({ ...LOOK.sky, sun: LOOK.sunFrom }); W.clouds = toyClouds({ seed: 4 }); add(W.sky.mesh); add(W.clouds.group);
      const pairs = [['#d8432f', '#efe9da'], ['#2f6fde', '#e9b22c'], ['#1f9d63', '#efe9da'], ['#7a46c4', '#efe9da'], ['#e9b22c', '#d8432f']];
      W.balloons = WORLD.balloons.map(([x, up, z], i) => { const b = add(toyBalloon({ colors: pairs[i % pairs.length], r: 13 })); b.position.set(x, height(x, z) + up, z); b.userData.y = b.position.y; W.solids.push({ x, z, r: 14, top: b.position.y + 14, low: b.position.y - 27 }); return b; });
      W.rings = rings.map((q) => { const m = add(skyRing({ r: COURSE.r })); m.position.set(q.x, q.y, q.z); m.rotation.y = q.angle; return m; });
    }],
  ], update(camera, t, dt) {
    W.land.update(camera); W.water.update(t); W.trees.update(camera, null, null, dt); W.sky.update(camera); W.clouds.update(dt, camera); W.field.update(t);
    W.balloons.forEach((b, i) => { b.position.y = b.userData.y + Math.sin(t * 0.35 + i * 2) * 3; b.rotation.y = t * 0.05 + i; });
    for (const q of views) { const d = Math.hypot(camera.position.x - q.x, camera.position.y - q.y, camera.position.z - q.z) / q.scale; q.v.look(Math.max(30, d)); q.v.work(2); q.v.update(dt); }
  } };
}
/** Did something at (x, y, z) hit a building, a balloon or a tree? */
export const hitSolid = (W) => (x, y, z) => W.solids.some((s) => y < s.top && y > (s.low ?? -Infinity) && (s.x - x) ** 2 + (s.z - z) ** 2 < (s.r + 2) ** 2) || W.hitTree(x, y, z);
