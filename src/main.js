// Puts it together: loads the island step by step, runs the sim at a fixed step, draws, and talks to the HUD.
import * as THREE from 'three';
import { FLIGHT, WORLD, LOOK, UI, STEP } from './config.js';
import { createMap } from './world/map.js';
import { createPlane, step, headingOf, pitchOf, bankOf } from './sim/flight.js';
import { layCourse, createCourse } from './sim/course.js';
import { worldSteps, hitSolid } from './render/world.js';
import { createLight } from './render/light.js';
import { createHud, clock } from './ui/hud.js';
import { createInput } from './ui/input.js';
import { createSound } from './ui/sound.js';
import { createBeastFx } from '../vendor/3d_engine/beast_fx.js';
import { toyPlane, createFlightCamera } from '../vendor/3d_engine/kits/aviation/index.js';

const phone = matchMedia('(max-width: 940px)').matches || /iPhone|iPad|iPod|Android/.test(navigator.userAgent), touch = matchMedia('(pointer: coarse)').matches;
const saved = (() => { try { return JSON.parse(localStorage.getItem(UI.save)) ?? {}; } catch { return {}; } })(), keep = (o) => { Object.assign(saved, o); try { localStorage.setItem(UI.save, JSON.stringify(saved)); } catch { /* private window: settings last until it closes */ } };
const hud = createHud(), { E } = hud, sound = createSound(), canvas = document.getElementById('view_canvas');
const START = { x: WORLD.runway.x, z: WORLD.runway.z - 330, y: WORLD.runway.y + FLIGHT.gear, heading: 0 };
let color = UI.colors.some(([, c]) => c === saved.color) ? saved.color : UI.colors[0][1], steady = saved.steady !== false; document.documentElement.style.setProperty('--team', color);

async function start() {
  const wait = () => new Promise((r) => setTimeout(r, 16)); hud.load(0.05, 'Drawing the map'); await wait();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, LOOK.view.near, LOOK.view.far);
  const map = createMap(), course = createCourse(layCourse(map.height)), light = createLight(scene, renderer, phone), world = worldSteps({ map, rings: course.rings, paint: color, scene, renderer }), W = world.W;
  for (let i = 0; i < world.steps.length; i++) { hud.load((i + 1) / (world.steps.length + 1), world.steps[i][0]); await wait(); world.steps[i][1](); }
  const fx = createBeastFx({ sides: [color, color] }); scene.add(fx.group);
  const ground = { height: map.height, waterLevel: map.waterLevel, runway: (x, z) => map.onRunway(x, z), hit: hitSolid(W) }, cam = createFlightCamera(); cam.set(UI.views[saved.view] ? saved.view : 'behind');
  let plane = toyPlane({ body: color }), p = createPlane(START), mode = 'title', t = 0, spare = 0, last = 0, hudAt = 0, w = 1, h = 1, said = {}, broke = 0, fps = 60; scene.add(plane.group);
  const before = { x: p.x, y: p.y, z: p.z }, basis = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), goal = new THREE.Vector3();
  const input = createInput({ area: document.getElementById('area'), lever: E.lever, knob: document.getElementById('knob'), base: document.getElementById('base'), onAct: (k) => { if (k === 'KeyC') nextView(); else if (k === 'KeyP' || k === 'Escape') (mode === 'fly' ? pause() : mode === 'pause' && resume()); } }); input.invert = saved.invert === true;

  const showView = () => { E.view.textContent = `View: ${UI.views[cam.mode]}`; plane.inside(cam.mode === 'cockpit' && mode !== 'title'); };
  const nextView = () => { cam.next(); keep({ view: cam.mode }); showView(); };
  const paintRings = () => W.rings.forEach((m, i) => { m.visible = i >= course.next && i < course.next + 3; const now = i === course.next; m.material.color.set(now ? '#e9b22c' : '#efe9da'); m.material.emissive.set(now ? '#e9b22c' : '#efe9da'); m.material.emissiveIntensity = now ? 0.45 : 0.1; });
  const options = () => { E.steady.innerHTML = `<span>Steady flying</span><b>${steady ? 'On' : 'Off: loops and rolls'}</b>`; E.invert.innerHTML = `<span>Climb with</span><b>${saved.invert ? 'stick up' : 'stick down'}</b>`; E.sound.innerHTML = `<span>Sound</span><b>${sound.on ? 'On' : 'Off'}</b>`; };
  const toRunway = () => { p = createPlane(START); Object.assign(before, { x: p.x, y: p.y, z: p.z }); input.throttle = 0; input.release(); cam.cut(); spare = 0; plane.group.visible = true; said = {}; hud.warn(''); };
  const pause = () => { mode = 'pause'; input.release(); E.opts.hidden = false; options(); hud.card('Paused', touch ? 'Drag anywhere to steer. The lever is power.' : 'Arrows or WASD steer, Q and E are the rudder.\nR and F are power, C changes view, P pauses.', 'Keep flying'); };
  const resume = () => { mode = 'fly'; sound.start(); hud.card(null); };
  const begin = () => { mode = 'fly'; sound.start(); E.title.classList.add('gone'); E.hud.hidden = false; hud.card(null); toRunway(); showView(); hud.toast(touch ? 'Slide the power lever up' : 'Hold R for power', 6); };
  const end = (title, body, go) => { mode = 'over'; input.release(); E.opts.hidden = true; hud.card(title, body, go); };
  E.fly.onclick = begin; E.view.onclick = nextView; E.pause.onclick = pause; E.go.onclick = () => { if (mode === 'pause') return resume(); if (course.won) { course.reset(); paintRings(); } hud.card(null); mode = 'fly'; toRunway(); hud.toast(touch ? 'Slide the power lever up' : 'Hold R for power', 5); };
  E.again.onclick = () => { course.reset(); paintRings(); resume(); toRunway(); hud.toast(touch ? 'Slide the power lever up' : 'Hold R for power', 5); };
  E.steady.onclick = () => { steady = !steady; keep({ steady }); options(); }; E.invert.onclick = () => { keep({ invert: !saved.invert }); input.invert = saved.invert; options(); }; E.sound.onclick = () => { sound.set(!sound.on); keep({ sound: sound.on }); options(); }; if (saved.sound === false) sound.set(false);
  addEventListener('visibilitychange', () => { if (document.hidden && mode === 'fly') pause(); if (document.hidden) sound.update(0, 0, true); });
  const resize = () => { w = innerWidth; h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? LOOK.view.dprPhone : LOOK.view.dprDesktop)); renderer.setSize(w, h, false); camera.aspect = w / h; }; addEventListener('resize', resize); resize();

  const home = () => map.onRunway(p.x, p.z, 390, 20);
  const win = () => { if (!course.landed()) return false; const best = Math.min(saved.best ?? Infinity, course.time), record = best < (saved.best ?? Infinity); keep({ best }); sound.win(); said.win = record; broke = 2.4; return true; };
  const winCard = () => { const r = said.win; delete said.win; end('Course complete', `${clock(course.time)}${r ? ', your best yet' : `. Best: ${clock(saved.best)}`}`, 'Fly it again'); };
  function happened(e) {
    if (e === 'takeoff' && !course.won) hud.toast(course.left ? `Fly through the gold ring` : 'Land back on the runway');
    if (e === 'landed') { sound.thump(); fx.dust(p.x, p.y - FLIGHT.gear, p.z, { burst: true, size: 1.4 }); if (!(home() && win())) hud.toast(p.sink < FLIGHT.smooth ? 'Smooth landing' : home() ? 'Down in one piece' : 'Landed in the open'); }
    if (e === 'crash' || e === 'splash') { broke = 1.9; sound.crash(); hud.warn(''); plane.group.visible = false; if (e === 'splash') { fx.splash(p.x, map.waterLevel, p.z, { size: 3.4 }); } else { const y = map.height(p.x, p.z); fx.impact(p.x, Math.max(y + 1, p.y), p.z, { kind: 'wood', power: 4, nx: 0, ny: 1, nz: 0, groundY: y }); fx.dust(p.x, y, p.z, { burst: true, size: 4 }); for (let i = 0; i < 4; i++) fx.smoke(p.x, y + i, p.z, { size: 3 }); } said.how = e; mode = 'broken'; }
  }
  function simulate(dt) {
    const c = input.read(dt); c.steady = steady; before.x = p.x; before.y = p.y; before.z = p.z; step(p, c, dt, ground); for (const e of p.events) happened(e); if (p.down) return;
    const got = course.move(before, p, dt); if (got) { sound.ring(); paintRings(); hud.toast(got === 'all' ? 'All rings done. Land on the runway' : `Ring ${course.next} of ${course.rings.length}`, got === 'all' ? 5 : 1.6); }
    if (p.ground && p.speed < FLIGHT.stall && !course.left && !course.won && home()) win(); // came down short and rolled on
    if (p.ground && !said.pull && p.speed > FLIGHT.stall * FLIGHT.ground.lift) { said.pull = true; hud.toast(saved.invert ? 'Push up to climb' : touch ? 'Drag down to climb' : 'Hold down arrow to climb'); }
  }
  function look(dt) {
    const f = p.f, u = p.u; Z.set(...f); Y.set(...u); X.crossVectors(Y, Z); plane.group.quaternion.setFromRotationMatrix(basis.makeBasis(X, Y, Z)); const k = spare / STEP; plane.group.position.set(before.x + (p.x - before.x) * k, before.y + (p.y - before.y) * k, before.z + (p.z - before.z) * k); const at = plane.group.position;
    const c = mode === 'title' ? { roll: 0, pitch: 0, yaw: 0 } : p.controls ?? {}; plane.update(dt, { rpm: mode === 'title' ? 0.3 : p.rpm, aileron: c.roll, elevator: c.pitch, rudder: c.yaw });
    if (mode === 'title') { const a = t * 0.16 + 2.4, r = w < h ? 21 : 15; camera.position.set(at.x + Math.sin(a) * r, at.y + 3.4, at.z + Math.cos(a) * r); camera.up.set(0, 1, 0); camera.lookAt(at.x, at.y + 0.4, at.z); camera.fov = 48; }
    else { const v = cam.update(dt, { x: at.x, y: at.y, z: at.z, f, u, speed: Math.min(1, p.speed / 80), reach: w < h ? LOOK.view.tallReach : 1 }, (x, z) => Math.max(map.height(x, z), map.waterLevel)); camera.position.set(...v.pos); camera.up.set(...v.up); camera.lookAt(...v.look); camera.fov = v.fov; }
    camera.near = cam.mode === 'cockpit' && mode !== 'title' ? LOOK.view.near : LOOK.view.nearOutside; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const up = Math.max(0, at.y - map.height(at.x, at.z)); light.update(at, 50 + up * (cam.mode === 'above' ? 1.6 : 1.1)); world.update(camera, t, dt); fx.update(dt);
    if (cam.mode === 'cockpit' && mode !== 'title') plane.dash({ speed: p.speed * 3.6, alt: up, pitch: pitchOf(p), roll: bankOf(p), heading: headingOf(p), rpm: p.rpm });
    renderer.render(scene, camera);
    if (mode === 'title') return; hud.tick(dt); const q = course.rings[course.next] ?? { x: WORLD.runway.x, y: WORLD.runway.y, z: WORLD.runway.z - 330 }; goal.set(q.x, q.y, q.z); const far = goal.distanceTo(at); goal.applyMatrix4(camera.matrixWorldInverse); const behind = goal.z > -0.1; goal.applyMatrix4(camera.projectionMatrix); E.arrow.hidden = mode !== 'fly' || course.won; if (!E.arrow.hidden) hud.guide({ x: goal.x, y: goal.y, behind }, far, w, h);
    if (t < hudAt) return; hudAt = t + 1 / UI.hudHz; hud.text('speed', String(Math.round(p.speed * 3.6))); hud.text('alt', String(Math.max(0, Math.round(up - FLIGHT.gear)))); hud.text('rings', `${course.next}/${course.rings.length}`); hud.text('time', clock(course.time)); hud.lever(p.throttle);
    if (mode === 'fly') hud.warn(!p.ground && p.speed < FLIGHT.stall * 1.12 ? 'Too slow: add power' : Math.hypot(p.x, p.z) > FLIGHT.edge.warn ? 'Open sea: turn back' : '');
  }
  function frame(ms) {
    const dt = Math.min(0.1, last ? (ms - last) / 1000 : 0.016); last = ms; t += dt; fps += (1 / Math.max(dt, 0.001) - fps) * 0.05; flight.advance(dt); requestAnimationFrame(frame);
  }
  const flight = { // also what the headless check drives
    advance(dt, draw = true) {
      if (mode === 'fly') { spare += dt; while (spare >= STEP && mode === 'fly') { simulate(STEP); spare -= STEP; } p.controls = { ...input.read(0) }; if (said.win !== undefined && (broke -= dt) <= 0 && p.ground) winCard(); }
      if (mode === 'broken') { spare = 0; if ((broke -= dt) <= 0) if (said.win !== undefined) winCard(); else end(said.how === 'splash' ? 'In the drink' : 'Crashed', course.next ? `You keep your ${course.next} ring${course.next > 1 ? 's' : ''}.` : 'Ease the power off and level the wings before you touch down.', 'Back to the runway'); }
      sound.update(p.rpm, p.speed, mode !== 'fly'); if (draw) look(mode === 'pause' || mode === 'over' ? 0 : dt);
    },
    get state() { return { mode, x: p.x, y: p.y, z: p.z, speed: p.speed, ground: p.ground, ring: course.next, view: cam.mode, fps, trees: W.treeCount, calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; },
  };
  if (new URLSearchParams(location.search).has('check')) Object.assign(window, { flight, flightParts: { get p() { return p; }, set p(v) { p = v; Object.assign(before, { x: v.x, y: v.y, z: v.z }); cam.cut(); }, createPlane, course, cam, input, paintRings, showView, map } });
  paintRings(); hud.ready(color, (c) => { color = c; keep({ color }); document.documentElement.style.setProperty('--team', color); plane.dispose(); plane = toyPlane({ body: color }); scene.add(plane.group); }); requestAnimationFrame(frame);
}
start().catch((e) => { console.error(e); hud.load(1, 'This browser could not start the 3D picture.'); });
