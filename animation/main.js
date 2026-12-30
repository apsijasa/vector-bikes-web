// Drivetrain animation for vectorbikes.cl (embedded in the home page): 1x13, chain length kept constant by solving the derailleur cage angle.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {createStage} from 'teardown-kit/stage3d.js';

// units: millimetres
const PITCH = 12.7;                       // half inch bicycle chain
const RING = 40;
const COGS = [46, 38, 32, 28, 24, 21, 19, 17, 15, 13, 12, 11, 10]   // change here to match the real cassette;
const AXLE = {x: -432, y: 45};
const JOCKEY_GUIDE = 12, JOCKEY_TENSION = 14, CAGE = 115;
const LINKS = 118;
const radius = (teeth) => (teeth * PITCH) / (2 * Math.PI);
const cogZ = (i) => (i - (COGS.length - 1) / 2) * 3.3;
const TAU = Math.PI * 2;
const mod = (a, n) => ((a % n) + n) % n;

// ---- path: circles visited by the chain, s = +1 counterclockwise, -1 clockwise
function circlesFor(cog, z, angle) {
  const rc = radius(cog);
  const guide = {x: AXLE.x + 14, y: AXLE.y - rc - 34, r: radius(JOCKEY_GUIDE), s: 1, z};
  const tension = {x: guide.x + CAGE * Math.cos(angle), y: guide.y + CAGE * Math.sin(angle), r: radius(JOCKEY_TENSION), s: -1, z};
  return [{x: 0, y: 0, r: radius(RING), s: -1, z: 0}, tension, guide, {x: AXLE.x, y: AXLE.y, r: rc, s: -1, z}];
}
function tangent(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
  const ra = a.s * a.r, rb = b.s * b.r;
  const beta = Math.atan2(dy, dx) - Math.asin(Math.max(-1, Math.min(1, (ra - rb) / d)));
  const nx = Math.sin(beta), ny = -Math.cos(beta);       // normal of the travel direction
  return {from: {x: a.x + ra * nx, y: a.y + ra * ny}, to: {x: b.x + rb * nx, y: b.y + rb * ny}};
}
function buildPath(circles) {
  const tans = circles.map((c, i) => tangent(c, circles[(i + 1) % circles.length]));
  const segs = [];
  let len = 0;
  circles.forEach((c, i) => {
    const inPt = tans[(i + circles.length - 1) % circles.length].to, out = tans[i].from;
    const a0 = Math.atan2(inPt.y - c.y, inPt.x - c.x), a1 = Math.atan2(out.y - c.y, out.x - c.x);
    const sweep = mod((a1 - a0) * c.s, TAU);
    segs.push({type: 'arc', c, a0, sweep, start: len, len: sweep * c.r, index: i});
    len += sweep * c.r;
    const next = circles[(i + 1) % circles.length];
    const l = Math.hypot(tans[i].to.x - out.x, tans[i].to.y - out.y);
    segs.push({type: 'line', from: out, to: tans[i].to, z0: c.z, z1: next.z, start: len, len: l});
    len += l;
  });
  return {segs, len, circles};
}
function pointAt(path, s) {
  const u = mod(s, path.len);
  const g = path.segs.find((q) => u < q.start + q.len) || path.segs.at(-1);
  const k = (u - g.start) / (g.len || 1);
  if (g.type === 'line') return {x: g.from.x + (g.to.x - g.from.x) * k, y: g.from.y + (g.to.y - g.from.y) * k, z: g.z0 + (g.z1 - g.z0) * k};
  const a = g.a0 + g.c.s * g.sweep * k;
  return {x: g.c.x + Math.cos(a) * g.c.r, y: g.c.y + Math.sin(a) * g.c.r, z: g.c.z};
}
// cage angle that makes the path as long as the chain (the spring of a real derailleur)
function solveCage(cog, z, target) {
  const at = (a) => buildPath(circlesFor(cog, z, a)).len;
  let best = null, prevA = -Math.PI * 0.98, prev = at(prevA) - target;
  for (let a = prevA + 0.06; a <= 0.1; a += 0.06) {
    const cur = at(a) - target;
    if (prev * cur <= 0) { best = [prevA, a]; break; }
    prevA = a; prev = cur;
  }
  if (!best) return null;
  let [lo, hi] = best;
  for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if ((at(m) - target) * (at(lo) - target) <= 0) hi = m; else lo = m; }
  return (lo + hi) / 2;
}
start();

function start() {
const app = document.getElementById('app');
app.innerHTML = `<canvas id="gl"></canvas>
<div class="p" id="head"><span class="k">Vector Bikes · transmisión 13 velocidades</span><h1 id="title"></h1><p id="text"></p></div>
<div class="p" id="parts"><span class="k">Ver pieza</span></div>
<button id="tour"></button>
<div class="p" id="gauge"><span class="k">Cambio</span><div class="big" id="ratio"></div><div class="note" id="turns"></div>
<span class="k">Desgaste de cadena</span><div class="bar"><i id="wearbar"></i></div><div class="note" id="weartext"></div><div class="note opt" id="stretch"></div></div>
<div class="p" id="ctrl"><span class="k">Cambios</span><div id="cogs"></div><div class="row"><button id="easy">◀ Más liviano</button><button id="hard">Más rápido ▶</button></div>
<span class="k">Cadencia de pedaleo</span><input id="rpm" type="range" min="0" max="90" step="1" value="28">
<span class="k opt">Simular desgaste</span><input class="opt" id="wear" type="range" min="0" max="1" step="0.05" value="0"></div>
<div class="p" id="time"><button id="play"></button><button id="explode">Separar piezas</button><button class="on" id="book">Reservar hora</button></div>
<svg id="cursor" viewBox="0 0 24 24"><path d="M4 2l16 11-7 1-4 7z" fill="#151515" stroke="#fff" stroke-width="1.5"/></svg>`;
const $ = (id) => document.getElementById(id);
const canvas = $('gl');
const st = createStage(canvas, {viewport: () => ({top: 0, bottom: 0})}, {bg: '#f3f2ee', fov: 30, bloom: {strength: 0, radius: 0, threshold: 1}});
const {renderer, scene, camera} = st;
renderer.shadowMap.enabled = true;
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.7;
const sun = new THREE.DirectionalLight(0xffffff, 1.8);
sun.position.set(3, 8, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {left: -6, right: 6, top: 6, bottom: -6});
scene.add(sun);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({opacity: 0.13}));
floor.rotation.x = -Math.PI / 2; floor.position.y = -3.2; floor.receiveShadow = true;
scene.add(floor);

const world = new THREE.Group();
world.scale.setScalar(0.01);
world.position.set(2.0, 0, 0);
scene.add(world);
const mat = (color, metalness = 0.85, roughness = 0.38, extra = {}) => new THREE.MeshStandardMaterial({color, metalness, roughness, ...extra});
const M = {dark: mat('#2c2e31'), steel: mat('#b9bcc0'), alloy: mat('#6f747a'), black: mat('#17181a', 0.4, 0.55), active: mat('#d8362b', 0.6, 0.4),
  plate: mat('#4a4d52'), pin: mat('#c8cbcf'), ghost: mat('#9a978d', 0.1, 0.8, {transparent: true, opacity: 0.22, depthWrite: false})};
const add = (parent, geo, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = material !== M.ghost; parent.add(m); return m; };
const disc = (r, h, seg = 40) => new THREE.CylinderGeometry(r, r, h, seg).rotateX(Math.PI / 2);
const bar = (parent, a, b, r, material) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va);
  const m = add(parent, new THREE.CylinderGeometry(r, r, d.length(), 16), material);
  m.position.copy(va).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
};
function sprocket(teeth, thick, material, windows = 0) {
  const r = radius(teeth), shape = new THREE.Shape();
  const root = r - 3.6, tip = r + 3.4, step = TAU / teeth;
  // tooth tips sit half a pitch away from angle 0, where a roller rests
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    [[-0.17, root], [0.17, root], [0.36, tip], [0.64, tip]].forEach(([k, rr], j) => {
      const p = [Math.cos(a + k * step) * rr, Math.sin(a + k * step) * rr];
      if (i === 0 && j === 0) shape.moveTo(...p); else shape.lineTo(...p);
    });
  }
  const inner = Math.max(8, r - 16);
  if (windows && inner > 24) {
    for (let w = 0; w < windows; w++) {
      const hole = new THREE.Path(), a0 = (w / windows) * TAU + 0.14, a1 = ((w + 1) / windows) * TAU - 0.14;
      hole.absarc(0, 0, inner, a0, a1, false); hole.absarc(0, 0, 18, a1, a0, true);
      shape.holes.push(hole);
    }
  } else { const hole = new THREE.Path(); hole.absarc(0, 0, Math.min(8, r - 9), 0, TAU, true); shape.holes.push(hole); }
  return new THREE.ExtrudeGeometry(shape, {depth: thick, bevelEnabled: false, curveSegments: 32}).translate(0, 0, -thick / 2);
}

// ---- parts modelled from the owner's reference photos (no logos, no lettering)
const paint = new THREE.MeshPhysicalMaterial({color: '#6f8f86', metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12, transparent: true});
const P = {chrome: mat('#c9ccce', 1, 0.24), cogDark: mat('#575a5e', 0.9, 0.42), body: mat('#1c1d1f', 0.35, 0.55), gloss: mat('#111214', 0.6, 0.28),
  red: mat('#d93a2b', 0.3, 0.45), rubber: mat('#1a1a1b', 0, 0.9, {transparent: true}), tan: mat('#a8683a', 0, 0.75, {transparent: true}),
  rim: mat('#101113', 0.5, 0.35, {transparent: true}), spoke: mat('#222325', 0.8, 0.35, {transparent: true}), guard: mat('#1c1d1f', 0.35, 0.55, {transparent: true})};
const poly = (pts, depth, holes = []) => {
  const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  return new THREE.ExtrudeGeometry(sh, {depth, bevelEnabled: true, bevelSize: 2, bevelThickness: 2, bevelSegments: 2}).translate(0, 0, -depth / 2);
};
const tube = (parent, pts, r, material, flat = 1) => {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2] / flat)));
  const m = add(parent, new THREE.TubeGeometry(curve, 40, r, 20), material);
  m.scale.z = flat;
  return m;
};

const frame = new THREE.Group(); world.add(frame);
// drive side stays, dropout and main triangle
tube(frame, [[AXLE.x, AXLE.y, 56], [-290, 26, 50], [-120, 4, 36], [0, 0, 30]], 13, paint);
tube(frame, [[AXLE.x, AXLE.y, 56], [-330, 140, 48], [-190, 290, 26], [-128, 372, 8]], 9, paint);
tube(frame, [[AXLE.x, AXLE.y, -58], [-240, 20, -48], [0, 0, -34]], 13, paint);
tube(frame, [[AXLE.x, AXLE.y, -58], [-260, 220, -40], [-128, 372, -8]], 9, paint);
tube(frame, [[0, 0, -4], [-60, 190, -4], [-150, 450, -4]], 18, paint);
tube(frame, [[0, 0, -4], [190, 190, -4], [395, 395, -4]], 31, paint, 0.85);
tube(frame, [[-134, 396, -4], [120, 455, -4], [372, 468, -4]], 17, paint);
tube(frame, [[386, 482, -4], [412, 380, -4]], 27, paint);
add(frame, disc(34, 86), paint, 0, 0, -4);
tube(frame, [[-300, 30, 58], [-200, 16, 52], [-70, 4, 40]], 9, P.guard);

// rear wheel: tan wall gravel tyre, deep black rim, straight spokes
const wheel = new THREE.Group(); wheel.position.set(AXLE.x, AXLE.y, -52); world.add(wheel);
add(wheel, new THREE.TorusGeometry(342, 19, 18, 160), P.rubber);
for (const z of [-13, 13]) add(wheel, new THREE.TorusGeometry(328, 11, 8, 160), P.tan, 0, 0, z).scale.z = 0.5;
add(wheel, new THREE.TorusGeometry(308, 14, 10, 160), P.rim);
const knobs = new THREE.InstancedMesh(new THREE.BoxGeometry(7, 4, 9), P.rubber, 480);
for (let i = 0; i < 480; i++) {
  const a = (Math.floor(i / 4) / 120) * TAU + (i % 2 ? 0.026 : 0), k = i % 4;
  knobs.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * (360 - Math.abs(k - 1.5) * 3), Math.sin(a) * (360 - Math.abs(k - 1.5) * 3), (k - 1.5) * 9),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a - Math.PI / 2), new THREE.Vector3(1, 1, 1)));
}
wheel.add(knobs);
for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, b = a + (i % 2 ? 0.45 : -0.45);
  bar(wheel, [Math.cos(b) * 30, Math.sin(b) * 30, i % 2 ? 22 : -22], [Math.cos(a) * 298, Math.sin(a) * 298, 0], 1.1, P.spoke); }

// sprocket: hooked teeth, open spider and rivets
function openSprocket(teeth, material) {
  const r = radius(teeth), sh = new THREE.Shape(), step = TAU / teeth;
  const at = (a, rr) => [Math.cos(a) * rr, Math.sin(a) * rr];
  sh.moveTo(...at(0.2 * step, r - 4));
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    sh.quadraticCurveTo(...at(a + 0.3 * step, r - 3.2), ...at(a + 0.36 * step, r + 3.4));
    sh.lineTo(...at(a + 0.6 * step, r + 3.6));
    sh.quadraticCurveTo(...at(a + 0.75 * step, r - 3.5), ...at(a + 1.2 * step, r - 4));
  }
  const inner = Math.max(9, r * 0.24);
  const n = Math.max(5, Math.round(teeth / 3)), band = r - 13;
  if (band - inner > 12) for (let w = 0; w < n; w++) {
    const h = new THREE.Path(), a0 = (w / n) * TAU + 0.35 / n * Math.PI, a1 = ((w + 0.72) / n) * TAU;
    h.moveTo(...at(a0, band)); h.quadraticCurveTo(...at((a0 + a1) / 2, band + 5), ...at(a1, band));
    h.quadraticCurveTo(...at(a1 + 0.06, (band + inner) / 2), ...at(a1 - 0.08, inner + 3));
    h.lineTo(...at(a0 + 0.1, inner + 3)); h.quadraticCurveTo(...at(a0 - 0.04, (band + inner) / 2), ...at(a0, band));
    sh.holes.push(h);
  }
  const bore = new THREE.Path(); bore.absarc(0, 0, Math.min(9, r - 9), 0, TAU, true); sh.holes.push(bore);
  return new THREE.ExtrudeGeometry(sh, {depth: 1.3, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.4, bevelSegments: 1, curveSegments: 10}).translate(0, 0, -0.65);
}

// chainring and cranks
const crankset = new THREE.Group(); world.add(crankset);
const ring = new THREE.Group(); crankset.add(ring);
add(ring, sprocket(RING, 2.2, P.body, 8), P.body);
for (let i = 0; i < 4; i++) {
  const g = new THREE.Group(); g.rotation.z = (i / 4) * TAU + 0.5; ring.add(g);
  add(g, poly([[14, -20], [68, -10], [70, 10], [14, 20]], 7, [[[30, -7], [52, -4], [52, 4], [30, 7]]]), P.gloss, 0, 0, 5);
  add(g, disc(5, 9), P.chrome, 63, 0, 9);
}
add(ring, disc(24, 34), P.gloss);
const arms = new THREE.Group(); crankset.add(arms);
const pedals = [];
[[1, 34], [-1, -82]].forEach(([dir, z]) => {
  const arm = add(arms, poly([[-20, -19], [40, -17], [172, -13], [184, 0], [172, 13], [40, 17], [-20, 19], [-28, 0]], 13), P.gloss, 0, 0, z);
  arm.rotation.z = dir > 0 ? 0 : Math.PI;
  add(arms, disc(12, 24), P.body, 0, 0, z); add(arms, new THREE.TorusGeometry(9, 2, 8, 30), P.chrome, 0, 0, z + Math.sign(z) * 13);
  const pedal = new THREE.Group(); pedal.position.set(dir * 170, 0, z + Math.sign(z) * 36); arms.add(pedal);
  add(pedal, disc(7, 50), P.chrome);
  for (const y of [-10, 10]) add(pedal, poly([[-32, -3], [-14, 4], [14, 4], [32, -3], [14, -6], [-14, -6]], 30), P.body, 0, y, Math.sign(z) * 8).scale.y = Math.sign(y);
  for (const x of [-20, 20]) add(pedal, new THREE.BoxGeometry(9, 26, 34), P.chrome, x, 0, Math.sign(z) * 8);
  pedals.push(pedal);
});

// cassette: polished steel, dark largest sprocket, red spacers
const cassette = new THREE.Group(); cassette.position.set(AXLE.x, AXLE.y, 0); world.add(cassette);
const COG_MAT = COGS.map((t, i) => (i === 0 ? P.cogDark : P.chrome));
const cogs = COGS.map((t, i) => {
  const c = add(cassette, openSprocket(t, COG_MAT[i]), COG_MAT[i], 0, 0, cogZ(i));
  const rr = radius(t) - 8;
  if (rr > 14) for (let k = 0; k < Math.round(t / 4); k++) { const a = (k / Math.round(t / 4)) * TAU + i; add(c, disc(2.2, 2.4, 10), M.steel, Math.cos(a) * rr, Math.sin(a) * rr, 0.4); }
  return c;
});
add(cassette, disc(21, 2), P.red, 0, 0, cogZ(10) - 1.6); add(cassette, disc(30, 2), P.red, 0, 0, cogZ(7) - 1.6);
add(cassette, disc(9, 130), P.body, 0, 0, -10);
add(cassette, disc(24, 40), P.body, 0, 0, -50);

// derailleur: wireless style body bolted on the axle, parallelogram and open cage
const mech = new THREE.Group(); world.add(mech);
const mount = new THREE.Group(); mount.position.set(AXLE.x, AXLE.y, 62); mech.add(mount);
add(mount, poly([[-20, 14], [8, 20], [24, -4], [8, -30], [-18, -62], [-46, -52], [-30, -14]], 14), P.body);
add(mount, poly([[-30, -4], [-62, -28], [-72, -58], [-46, -70], [-22, -42], [-18, -16]], 30), P.body, 0, 0, -8);
add(mount, poly([[-58, -36], [-66, -56], [-48, -62], [-40, -44]], 6), P.gloss, 0, 0, 10);
add(mount, disc(17, 14), P.gloss, 0, 0, 10); add(mount, new THREE.TorusGeometry(11, 3, 10, 36), P.body, 0, 0, 18);
add(mount, disc(7, 16, 6), M.steel, 0, 0, 10);
const guide = new THREE.Group(), tens = new THREE.Group(); mech.add(guide, tens);
for (const [g, t] of [[guide, JOCKEY_GUIDE], [tens, JOCKEY_TENSION]]) {
  add(g, sprocket(t, 2.6, P.body, 0), P.body);
  for (let k = 0; k < 5; k++) add(g, disc(3.6, 3.4, 12), P.gloss, Math.cos((k / 5) * TAU) * 14, Math.sin((k / 5) * TAU) * 14, 0);
  add(g, disc(7, 20), M.steel);
}
const cage = [-9, 9].map((dz) => {
  const g = new THREE.Group(); mech.add(g);
  // no bevel: the group is stretched along x to the cage length
  add(g, new THREE.ExtrudeGeometry(new THREE.Shape([[-0.56, -11], [-0.42, -17], [0.1, -8], [0.5, -13], [0.57, 0], [0.5, 13], [0.1, 8], [-0.42, 17], [-0.56, 11]].map(([x, y]) => new THREE.Vector2(x, y))), {depth: 2.6, bevelEnabled: false}).translate(0, 0, -1.3), dz > 0 ? P.gloss : P.body);
  return g;
});
const links = [[14, 10], [20, -8]].map(([w, z]) => ({m: add(mech, new THREE.BoxGeometry(1, w, 9), P.body), z}));
const knuckle = add(mech, poly([[-18, 16], [16, 18], [24, -8], [4, -24], [-20, -12]], 24), P.body);

// chain
const plateShape = (() => {
  const s = new THREE.Shape(), h = PITCH / 2, r = 4.5;
  s.absarc(-h, 0, r, Math.PI / 2, Math.PI * 1.5, false); s.quadraticCurveTo(0, -2.2, h, -r);
  s.absarc(h, 0, r, -Math.PI / 2, Math.PI / 2, false); s.quadraticCurveTo(0, 2.2, -h, r);
  for (const x of [-h, h]) { const o = new THREE.Path(); o.absarc(x, 0, 2.4, 0, TAU, true); s.holes.push(o); }
  const slot = new THREE.Path(); slot.moveTo(-2.4, -1.3); slot.lineTo(2.4, -1.3); slot.absarc(2.4, 0, 1.3, -Math.PI / 2, Math.PI / 2, false); slot.lineTo(-2.4, 1.3); slot.absarc(-2.4, 0, 1.3, Math.PI / 2, Math.PI * 1.5, false); s.holes.push(slot);
  return new THREE.ExtrudeGeometry(s, {depth: 0.9, bevelEnabled: false, curveSegments: 8}).translate(0, 0, -0.45);
})();
const chainMat = new THREE.MeshPhysicalMaterial({color: '#382c8c', metalness: 0.9, roughness: 0.3, iridescence: 0.2, iridescenceIOR: 1.8, iridescenceThicknessRange: [250, 450]}), chain = new THREE.Group(); world.add(chain);
const plates = new THREE.InstancedMesh(plateShape, chainMat, LINKS * 2);
const rollers = new THREE.InstancedMesh(disc(2.5, 7.4, 14), chainMat, LINKS);
plates.castShadow = true;
for (let n = 0; n < LINKS * 2; n++) plates.setColorAt(n, new THREE.Color().setScalar(Math.floor(n / 2) % 2 ? 0.8 : 1.35)); plates.frustumCulled = rollers.frustumCulled = false;
chain.add(plates, rollers);

const PARTS = {
  all: ['Toda la transmisión', 0, [-0.4, 0.5, 0], [0.6, 1.8, 14.5]],
  ring: ['Plato y bielas', 0, [1.8, 0, 0], [3.4, 1.0, 7]],
  cass: ['Piñones', 0, [-2.3, 0.45, 0], [-6.2, 1.9, 5]],
  mech: ['Cambio trasero', 0, [-2.2, -0.45, 0], [-2.9, 0.2, 7.2]],
  chain: ['Cadena de cerca', 0, [-0.2, 0.7, 0], [0.1, 0.8, 1.5]],
};
let focus = 'all', fly = 0;
camera.position.set(...PARTS.all[3]);
const orbit = new OrbitControls(camera, canvas);
orbit.target.set(...PARTS.all[2]); orbit.enableDamping = true;
orbit.enableZoom = false; orbit.enablePan = false;
canvas.style.touchAction = 'pan-y';
function focusOn(key) {
  focus = key; fly = 1.4;
  document.querySelectorAll('#parts button').forEach((b) => b.classList.toggle('on', b.dataset.k === key));
}
for (const [key, [label]] of Object.entries(PARTS)) {
  const b = document.createElement('button');
  b.textContent = label; b.dataset.k = key; b.id = `f-${key}`; b.className = key === 'all' ? 'on' : '';
  b.onclick = () => focusOn(key);
  $('parts').append(b);
}

const S = {gear: 6, shown: 6, rpm: 28, wear: 0, wearShown: 0, explode: 0, exploded: false, travel: 0, solid: 1, playing: true};
const shift = (d) => { S.gear = Math.max(0, Math.min(COGS.length - 1, S.gear + d)); };
$('easy').onclick = () => shift(-1);
$('hard').onclick = () => shift(1);
$('rpm').oninput = (e) => { S.rpm = +e.target.value; };
$('wear').oninput = (e) => { S.wear = +e.target.value; };
$('play').onclick = () => { S.playing = !S.playing; };
$('explode').onclick = () => { S.exploded = !S.exploded; focusOn('all'); };
COGS.forEach((t, i) => {
  const b = document.createElement('i');
  b.style.height = `${(t / COGS[0]) * 100}%`; b.title = `Cambio ${i + 1}`; b.onclick = () => { S.gear = i; };
  $('cogs').append(b);
});

// auto tour: a list of moves, each one pressed by the cursor
const click = (id) => () => $(id).click();
const setWear = (v) => () => { S.wear = v; $('wear').value = v; };
const TOUR = [
  {d: 6, at: 'f-all', title: 'Así trabaja la transmisión', text: 'Pedaleas, el plato mueve la cadena y la cadena mueve la rueda trasera.', run: () => { focusOn('all'); S.exploded = false; setWear(0)(); S.gear = 6; }},
  {d: 2.5, at: 'easy', title: 'Cambios para subir', text: 'Un piñón más grande hace el pedaleo más liviano.', run: click('easy')},
  {d: 2.5, at: 'easy', run: click('easy')},
  {d: 2.5, at: 'easy', run: click('easy')},
  {d: 6, at: 'f-mech', title: 'El cambio trasero', text: 'Mueve la cadena de piñón y la mantiene tensa con sus dos roldanas.', run: () => focusOn('mech')},
  {d: 2.5, at: 'hard', title: 'Cambios para ir rápido', text: 'Un piñón chico da más vueltas de rueda por cada pedaleada.', run: () => { focusOn('cass'); S.gear = 9; }},
  {d: 2.5, at: 'hard', run: click('hard')},
  {d: 2.5, at: 'hard', run: click('hard')},
  {d: 6, at: 'f-chain', title: 'La cadena se alarga', text: 'Con el uso se desgasta. Entre 0,5% y 0,75% se cambia, según el tipo de uso.', run: () => { focusOn('chain'); setWear(0.6)(); }},
  {d: 6, at: 'wear', title: 'Te avisamos antes', text: 'Sobre 0,75% hay que cambiarla. Antes de hacerlo te consultamos.', run: setWear(0.85)},
  {d: 7, at: 'explode', title: 'Pieza por pieza', text: 'Plato, piñones, roldanas y bielas, cada uno por separado.', run: () => { setWear(0)(); focusOn('all'); S.exploded = true; }},
  {d: 5, at: 'book', title: 'Tu bici lista', text: 'Reserva tu hora en el taller.', run: () => { S.exploded = false; }},
];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let tour = true, step = -1, left = 0, quiet = 0, last = performance.now();
const cur = {x: innerWidth * 0.6, y: innerHeight * 0.6};
const takeOver = (e) => { if (e.isTrusted) { tour = false; quiet = 0; fly = 0; if (e.target.closest?.('#parts,#ctrl,#time')) { $('title').textContent = 'Es tu turno'; $('text').textContent = 'Cambia de piñón, acelera el pedaleo o gira la vista.'; } } };
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, takeOver, {capture: true});
const resume = () => { tour = true; step = -1; left = 0; };
$('tour').onclick = resume;

function fit() {
  st.resize();
  const narrow = innerWidth < 760;
  camera.fov = narrow ? Math.min(66, 34 / camera.aspect) : 30;
  if (narrow) camera.setViewOffset(innerWidth, innerHeight, 0, -innerHeight * 0.03, innerWidth, innerHeight); else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
addEventListener('resize', fit); fit();

const V = new THREE.Vector3(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), Z = new THREE.Vector3(0, 0, 1), MX = new THREE.Matrix4();
const place = (mesh, i, x, y, z, a) => mesh.setMatrixAt(i, MX.compose(V.set(x, y, z), Q.setFromAxisAngle(Z, a), ONE));
const span = (mesh, a, b, z) => { mesh.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, z); mesh.rotation.z = Math.atan2(b.y - a.y, b.x - a.x); mesh.scale.x = Math.hypot(b.x - a.x, b.y - a.y); };

function pose(dt) {
  S.shown += (S.gear - S.shown) * Math.min(1, dt * 7);
  if (Math.abs(S.gear - S.shown) < 0.002) S.shown = S.gear;
  S.wearShown += (S.wear - S.wearShown) * Math.min(1, dt * 3);
  S.explode += ((S.exploded ? 1 : 0) - S.explode) * Math.min(1, dt * 3);
  const i = Math.floor(S.shown), k = S.shown - i;
  const teeth = COGS[i] + ((COGS[Math.min(COGS.length - 1, i + 1)] - COGS[i]) * k), z = cogZ(S.shown);
  const pitch = PITCH * (1 + S.wearShown / 100), target = LINKS * pitch;
  const angle = solveCage(teeth, z, target) ?? -Math.PI / 2;
  const path = buildPath(circlesFor(teeth, z, angle));
  const R = radius(RING);
  if (S.playing) S.travel += dt * (S.rpm / 60) * TAU * R;
  const [, cTens, cGuide] = path.circles;
  const arc = (n) => path.segs.find((q) => q.type === 'arc' && q.index === n);
  const phase = (n) => { const a = arc(n); return a.a0 + a.c.s * (mod(S.travel - a.start, PITCH * 1e6) / a.c.r); };
  ring.rotation.z = phase(0);
  arms.rotation.z = -S.travel / R;
  for (const p of pedals) p.rotation.z = -arms.rotation.z;
  cassette.rotation.z = phase(3);
  guide.position.set(cGuide.x, cGuide.y, z); tens.position.set(cTens.x, cTens.y, z);
  guide.rotation.z = phase(2); tens.rotation.z = phase(1);
  cage.forEach((g, n) => { const d = {x: cTens.x - cGuide.x, y: cTens.y - cGuide.y}; g.position.set((cGuide.x + cTens.x) / 2, (cGuide.y + cTens.y) / 2, z + (n ? 9 : -9)); g.rotation.z = Math.atan2(d.y, d.x); g.scale.x = Math.hypot(d.x, d.y); });
  knuckle.position.set(cGuide.x + 4, cGuide.y + 4, z + 24);
  links.forEach((l, n) => span(l.m, {x: AXLE.x - 40 + n * 24, y: AXLE.y - 46}, {x: cGuide.x - 6 + n * 14, y: cGuide.y + 10}, z + 30 + l.z));
  wheel.rotation.z = cassette.rotation.z;
  const run = path.segs.findLast((q) => q.type === 'line');
  S.top = (run.from.y + (run.to.y - run.from.y) * ((-220 - run.from.x) / (run.to.x - run.from.x))) / 100;
  const step = path.len / LINKS, offset = mod(S.travel, path.len);
  const pins = Array.from({length: LINKS}, (_, n) => pointAt(path, offset + n * step));
  pins.forEach((a, n) => {
    const b = pins[(n + 1) % LINKS], ang = Math.atan2(b.y - a.y, b.x - a.x), w = n % 2 ? 1.7 : 2.6;
    place(plates, n * 2, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2 + w, ang);
    place(plates, n * 2 + 1, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2 - w, ang);
    place(rollers, n, a.x, a.y, a.z, 0);
  });
  plates.instanceMatrix.needsUpdate = rollers.instanceMatrix.needsUpdate = true;

  const e = S.explode;
  crankset.position.z = e * 90; arms.position.z = e * 80;
  cogs.forEach((c, n) => { c.position.z = cogZ(n) + e * (n - (COGS.length - 1) / 2) * 24; c.material = n === S.gear && e < 0.05 ? M.active : COG_MAT[n]; });
  chain.position.set(0, e * 190, 0); mech.position.y = -e * 110; guide.position.y = cGuide.y; tens.position.y = cTens.y;
  chainMat.iridescence = S.wearShown >= 0.5 ? 0 : 0.2; chainMat.color.set(S.wearShown > 0.75 ? '#c22f24' : S.wearShown >= 0.5 ? '#c98a12' : '#382c8c');
}

const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
function hud() {
  const w = S.wear;
  $('ratio').textContent = `${S.gear + 1} de ${COGS.length}`;
  $('turns').textContent = S.gear < 4 ? 'Liviano, para subir' : S.gear > 8 ? 'Rápido, para el plano' : 'Intermedio';
  $('wearbar').style.width = `${Math.max(3, w * 100)}%`;
  $('wearbar').style.background = w > 0.75 ? '#d8362b' : w >= 0.5 ? '#c98a12' : '#1f9d55';
  $('weartext').textContent = `${fmt(w)}% · ${w > 0.75 ? 'Hay que cambiarla' : w >= 0.5 ? 'En el rango de cambio según el uso' : 'En buen estado'}`;
  $('stretch').textContent = `24 pasos de cadena miden ${fmt(PITCH * 24 * (1 + w / 100), 1)} mm (nueva: ${fmt(PITCH * 24, 1)} mm)`;
  document.querySelectorAll('#cogs i').forEach((b, i) => b.classList.toggle('on', i === S.gear));
  $('play').textContent = S.playing ? 'Pausa' : 'Reproducir';
  $('explode').textContent = S.exploded ? 'Juntar piezas' : 'Separar piezas';
  $('tour').textContent = tour ? '● Recorrido automático' : 'Volver al recorrido';
}

let visible = true;
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(canvas);
function loop(now) {
  if (!visible) { last = now; requestAnimationFrame(loop); return; }
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
  last = now;
  if (tour) {
    left -= dt;
    if (left <= 0) {
      step = (step + 1) % TOUR.length;
      const m = TOUR[step];
      left = m.d;
      if (m.title) { $('title').textContent = m.title; $('text').textContent = m.text; }
      m.run();
    }
    const r = $(TOUR[step].at).getBoundingClientRect();
    if (r.width) { cur.x += (r.left + r.width / 2 - cur.x) * Math.min(1, dt * 4); cur.y += (r.top + r.height / 2 - cur.y) * Math.min(1, dt * 4); }
  } else { quiet += dt; if (quiet > 25 && !calm) resume(); }
  $('cursor').style.opacity = tour ? 1 : 0;
  $('cursor').style.transform = `translate(${cur.x}px,${cur.y}px)`;
  if (fly > 0) {
    fly -= dt;
    const a = Math.min(1, dt * 3.5);
    let [, , look, eye] = PARTS[focus];
    if (focus === 'all' && S.exploded) { look = [-0.2, 0.3, 0]; eye = [8.5, 3.2, 11.5]; }
    if (focus === 'chain' && S.top) { look = [-0.2, S.top, 0]; eye = [0.1, S.top + 0.1, 1.6]; }
    orbit.target.lerp(V.set(...look), a);
    camera.position.lerp(V.set(...eye), a);
  }
  const solid = focus === 'all' && !S.exploded ? 1 : focus === 'ring' ? 0.25 : 0.08;
  S.solid += (solid - S.solid) * Math.min(1, dt * 4);
  for (const m of [paint, P.rubber, P.tan, P.rim, P.spoke, P.guard]) { m.opacity = S.solid; m.depthWrite = S.solid > 0.6; }
  pose(dt); hud();
  orbit.update(); st.render();
  requestAnimationFrame(loop);
}
// the booking link lives in the host page, so analytics and cross-domain tagging apply to it
$('book').onclick = () => {
  const link = window.parent !== window && window.parent.document.getElementById('animacion-reservar');
  if (link) { link.dispatchEvent(new window.parent.MouseEvent('mousedown', {bubbles: true})); link.click(); } else window.top.location.href = 'https://llave15.cl/vector-bikes/reservar';
};
if (calm) { tour = false; S.playing = false; $('title').textContent = 'Así trabaja la transmisión'; $('text').textContent = 'Pulsa Reproducir para verla en movimiento.'; }
window.demo = {state: S, focusOn, stop: () => { tour = false; quiet = -1e9; }};
requestAnimationFrame(loop);
}
