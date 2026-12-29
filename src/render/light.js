// Castle Wars' light: one warm sun with a shadow box that follows the plane, a sky and ground fill, and haze the colour of the horizon.
import * as THREE from 'three';
import { LOOK } from '../config.js';

function sheen(renderer, env) { // a tiny sky painted once, for the sheen on plastic and water
  const w = 32, h = 16, data = new Float32Array(w * h * 4), top = new THREE.Color(env.top), mid = new THREE.Color(env.horizon), low = new THREE.Color(env.ground), c = new THREE.Color();
  for (let j = 0; j < h; j++) { const up = ((j + 0.5) / h) * 2 - 1; c.copy(mid).lerp(up > 0 ? top : low, Math.min(1, Math.abs(up) * 1.6)).multiplyScalar(env.power); for (let i = 0; i < w; i++) data.set([c.r, c.g, c.b, 1], (j * w + i) * 4); }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  const gen = new THREE.PMREMGenerator(renderer), out = gen.fromEquirectangular(t); gen.dispose(); t.dispose(); return out.texture;
}
export function createLight(scene, renderer, phone) {
  const S = LOOK.shadow, size = phone ? S.phone : S.desktop;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.LinearToneMapping; renderer.toneMappingExposure = LOOK.exposure;
  scene.fog = new THREE.Fog(LOOK.sky.horizon, ...LOOK.fog); scene.environment = sheen(renderer, LOOK.env);
  const sun = new THREE.DirectionalLight(LOOK.sun, LOOK.sunPower); sun.castShadow = true; sun.shadow.mapSize.set(size, size); sun.shadow.bias = S.bias; scene.add(new THREE.HemisphereLight(LOOK.hemiSky, LOOK.hemiGround, LOOK.hemiPower), sun, sun.target);
  const from = new THREE.Vector3(...LOOK.sunFrom).normalize(), right = new THREE.Vector3(0, 1, 0).cross(from).normalize(), up = new THREE.Vector3().crossVectors(from, right), at = new THREE.Vector3(); let half = 0;
  return { /** want: metres round the plane that need shadows. Box sizes are fixed steps and move in whole texels, so edges do not crawl. */ update(p, want) {
    const next = S.steps.find((s) => s >= want) ?? S.steps.at(-1), texel = (2 * next) / size;
    if (next !== half) { half = next; const c = sun.shadow.camera; c.left = c.bottom = -half; c.right = c.top = half; c.near = 1; c.far = half * 5 + 1600; c.updateProjectionMatrix(); sun.shadow.normalBias = S.normalBias * Math.max(1, texel / 0.06); }
    at.set(p.x, p.y, p.z); const x = at.dot(right), y = at.dot(up); at.addScaledVector(right, Math.round(x / texel) * texel - x).addScaledVector(up, Math.round(y / texel) * texel - y);
    sun.target.position.copy(at); sun.position.copy(at).addScaledVector(from, half * 2 + 100); sun.target.updateMatrixWorld();
  } };
}
