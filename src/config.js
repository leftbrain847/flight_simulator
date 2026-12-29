// Every number that shapes the simulator. Metres, seconds, radians unless a line says otherwise.
export const FLIGHT = {
  stall: 23, thrust: 6.2, drag: 0.00155, idle: 1.7, gravity: 9.8, turnDrag: 1.1,  // full power settles near 63 m/s (227 km/h) in level flight; idle: the braking of a propeller with the power right off
  gripAt: 4.2,              // how fast the path follows the nose, per second
  rates: { pitch: 0.95, roll: 2.1, yaw: 0.42 }, ease: 5.5, // rad/s at full stick, and how fast the plane answers it
  steady: { bank: 1.02, climb: 0.62, hold: 2.6, level: 1.1 }, // Steady mode: most bank and climb, how fast it goes there and levels itself
  turn: 1.35,               // times as fast round a banked turn as a real plane, so the island feels small enough
  stallDrop: 0.75, cushion: 12, // how fast the nose falls when too slow, rad/s; within this height of the ground it falls less, so a slow flare settles
  throttleRate: 0.75,       // of the lever a second, from the keys
  spool: 1.6,               // how fast the engine follows the lever, per second
  gear: 1.5, ground: { roll: 0.25, grass: 0.9, brake: 7, steer: 0.75, lift: 1.18, rotate: 0.2, bump: 0.42, settle: 0.6 }, // lift: takes off from this many times stall speed; settle: seconds the wheels stay down after a landing
  crash: { sink: 7.5, bank: 0.55, nose: -0.24 }, smooth: 2.2, // touching down harder than this breaks it; smooth: m/s for a good landing
  edge: { warn: 2500, turn: 3000 },   // metres from the island's middle: a warning, then the plane is turned back
  ceiling: 1400,
};
export const WORLD = {
  n: 417, cell: 10, seed: 11, waterLevel: 0, runway: { x: 0, z: 0, y: 9, half: [150, 480], blend: 190 },
  coast: { r: 1720, wobble: 330, wobbleSpan: 620, shore: 330, deep: -26 },
  meadow: { base: 7, roll: 15, span: 420, ripple: 2.4, rippleSpan: 95 },
  // [x, z, long radius, short radius, turn, height]
  mountains: [[620, 1130, 520, 300, 0.5, 300], [150, 1330, 340, 230, -0.2, 215], [1130, 700, 330, 210, 1.1, 165]],
  mesas: [[-820, 420, 190, 62], [-1120, 700, 150, 92], [-560, 900, 130, 48], [860, -520, 180, 58], [1190, -330, 120, 84], [-1010, -720, 170, 70]], // [x, z, radius, height]
  mesaRun: 34, mesaBend: 46,
  lakes: [[430, 330, 210, 9], [-420, -880, 180, 9]], // [x, z, radius, depth under the water line]
  forest: { spacing: 13.5, span: 300, from: 0.56, size: 1.75, lineAt: 150, clearRunway: [180, 540] },
  castle: { x: -820, z: 420, scale: 1.9 }, village: { x: 560, z: -40, scale: 1.8 },
  camp: { x: 860, z: -520, scale: 1.9 },
  balloons: [[-300, 150, 640], [330, 190, 700], [-700, 210, -200], [900, 240, 150], [250, 170, -820]], // [x, height, z]
};
// The rings, in order: [x, z, height over the ground below it]. The last lines you up with the runway.
export const COURSE = { rings: [[0, 720, 95], [-430, 1080, 90], [-900, 960, 105], [-1130, 420, 95], [-1010, -160, 90], [-900, -760, 75], [-330, -1010, 80], [360, -960, 85], [860, -620, 75], [1120, -90, 95], [930, 380, 85], [520, 380, 80], [330, 20, 80], [540, -540, 80], [290, -960, 72], [0, -690, 56]], r: 25 };
export const LOOK = {
  sky: { top: '#6f9dbd', horizon: '#c6d2d3' }, fog: [900, 4300],
  sun: '#ffedd0', sunPower: 3.3, sunFrom: [-0.62, 0.72, -0.46], hemiSky: '#eef2fb', hemiGround: '#8a8268', hemiPower: 1.15, exposure: 0.96, // Castle Wars' light
  env: { top: '#b9c8e6', horizon: '#d9d9d2', ground: '#6d6654', power: 0.34 },
  shadow: { phone: 1024, desktop: 2048, steps: [26, 60, 130, 280, 560], bias: -0.0004, normalBias: 0.06 },
  land: { minDist: [0, 220, 560, 1300], error: 0.0028, highFrom: 95, highTo: 230, colors: { low: '#6f7a58', grass: '#868c62', high: '#a3a08a', sand: '#cdbd92', rock: '#8f8a80' }, relief: 2.2, shadowRange: 26, lowShore: 12 },
  trees: { dist: [80, 190], triBudget: 420000, cell: 170, cullPad: 60, moveStep: 14, turnStep: 0.05, eye: { from: 6, to: 8, fade: 0.9 }, sway: 0.05 },
  water: { foam: { reach: 9, amount: 0.42, depth: 3 }, shoreDepth: 0.05, lightDepth: 1.6, midDepth: 5, deepDepth: 13, clearDepth: 3.5, edgeDepth: 0.5, ripple: { fadeNear: 120, fadeFar: 520, far: 0, tileA: 74, tileB: 31 }, drift: { tile: 390, amount: 0.05, ripple: 0.05 }, merge: [32, 16, 8, 4, 2] },
  sea: { out: 14000, color: '#5a93a3' },
  view: { near: 0.12, nearOutside: 1, far: 12000, tallReach: 1.4, dprPhone: 1.5, dprDesktop: 2 },
};
export const UI = {
  colors: [['Blue', '#2f6fde'], ['Red', '#d8432f'], ['Gold', '#e9b22c'], ['Purple', '#7a46c4'], ['Green', '#1f9d63'], ['Ivory', '#efe9da']], // Castle Wars' plastics
  stick: { radius: 62, curve: 1.35 }, save: 'flight_simulator_1', toastS: 3.2, hudHz: 10,
  views: { cockpit: 'Pilot', behind: 'Behind', above: 'Above' },
};
export const STEP = 1 / 60; // the sim's step
