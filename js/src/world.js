/* =========================================================
   Biba · the world behind the top of the page.
   A miniature town of small businesses. Night in the hero,
   dawn while "Sound familiar?" plays, day for the journey:
   street → data rises into space → the chart among the stars →
   back down to a delivery driver reading the morning brief.

   Source. The site loads the bundled js/world.min.js
   (rebuild: see js/src/README.md).
   ========================================================= */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
let seed = 11;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

export function supported() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

/* ---------- the story's businesses ---------- */
const BIZ = [
  { key: 'cafe', name: 'Harbour Lane Café', at: V(-15, 0, -11), label: ['Square', 'A$8,412 sales yesterday'] },
  { key: 'shop', name: 'Northside Home & Gift', at: V(15, 0, -11.5), label: ['Shopify', '96 online orders'] },
  { key: 'trades', name: 'Brightline Electrical', at: V(-16, 0, 12.5), label: ['Xero', 'A$14,860 owed to you'] },
  { key: 'clinic', name: 'Studio Nine Physio', at: V(15, 0, 12), label: ['Deputy', '146 staff hours'] },
];
const CHART = [62, 66, 64, 70, 74, 71, 69, 72, 75, 52, 73, 76, 74, 78];
const DIP = 9;

export function create(canvas, labelsEl, opts = {}) {
  const mobile = !!opts.mobile;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const DPR_MAX = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5);
  let DPR = DPR_MAX;
  renderer.setPixelRatio(DPR);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(mobile ? 52 : 38, 1, 0.5, 900);
  camera.position.set(62, 46, 78);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  /* ---------- sky dome: a soft vertical gradient with a horizon glow ---------- */
  const skyU = { uTop: { value: new THREE.Color() }, uBot: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uGlowAmt: { value: 0 } };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(600, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `varying vec3 vP; uniform vec3 uTop; uniform vec3 uBot; uniform vec3 uGlow; uniform float uGlowAmt;
        void main(){ float h = clamp(vP.y*1.6+0.08, 0.0, 1.0); vec3 c = mix(uBot, uTop, smoothstep(0.0,1.0,h));
        float g = exp(-abs(vP.y-0.02)*9.0); c += uGlow*g*uGlowAmt; gl_FragColor = vec4(c,1.0); }`,
    }),
  );
  scene.add(sky);
  scene.fog = new THREE.Fog(0x23262d, 10, 140);

  /* ---------- lights ---------- */
  const hemi = new THREE.HemisphereLight(0xffffff, 0xcfcfcf, 1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.position.set(-60, 90, 50);
  sun.castShadow = true;
  sun.shadow.mapSize.set(mobile ? 1024 : 1536, mobile ? 1024 : 1536);
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 260 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 4;
  scene.add(sun);

  /* ---------- materials ---------- */
  const M = {
    clay: new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: 0.92 }),
    clay2: new THREE.MeshStandardMaterial({ color: 0xe2e2df, roughness: 0.95 }),
    road: new THREE.MeshStandardMaterial({ color: 0xd2d2cf, roughness: 1 }),
    ink: new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.42, metalness: 0.2 }),
    frame: new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.6 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x23272b, roughness: 0.12, metalness: 0.4, emissive: 0xffcf8f, emissiveIntensity: 0 }),
    lampHead: new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffc878, emissiveIntensity: 0 }),
    sign: new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.5, emissive: 0xffe3b5, emissiveIntensity: 0 }),
    tree: new THREE.MeshStandardMaterial({ color: 0xe9eae6, roughness: 0.95 }),
    skin: new THREE.MeshStandardMaterial({ color: 0xd9d5cf, roughness: 0.75 }),
  };

  const shadowed = (m, cast = true) => { m.castShadow = cast; m.receiveShadow = true; return m; };
  // every box gets soft, rounded edges
  const box = (w, h, d, x, y, z, mat, r = 0) => {
    const rr = Math.min(Math.max(r, Math.min(w, h, d) * 0.12), Math.min(w, h, d) * 0.49);
    const g = new RoundedBoxGeometry(w, h, d, 4, rr);
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, y, z);
    return shadowed(m);
  };
  const town = new THREE.Group();
  scene.add(town);

  /* ground, roads, kerbs */
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), M.clay2);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  town.add(ground);
  const ROAD = 8;
  [[0, 0, 400, ROAD], [0, 0, ROAD, 400]].forEach(([x, z, w, d]) => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M.road);
    r.rotation.x = -Math.PI / 2; r.position.set(x, 0.02, z); r.receiveShadow = true; town.add(r);
  });
  // lane dashes
  const dashG = new THREE.PlaneGeometry(1.6, 0.18);
  const dashes = new THREE.InstancedMesh(dashG, M.clay, 220);
  const dm = new THREE.Object3D();
  let di = 0;
  for (let s = -198; s <= 198 && di < 218; s += 4) {
    if (Math.abs(s) < 6) continue;
    dm.rotation.set(-Math.PI / 2, 0, 0); dm.position.set(s, 0.04, 0); dm.updateMatrix(); dashes.setMatrixAt(di++, dm.matrix);
    dm.rotation.set(-Math.PI / 2, 0, Math.PI / 2); dm.position.set(0, 0.04, s); dm.updateMatrix(); dashes.setMatrixAt(di++, dm.matrix);
  }
  dashes.count = di;
  town.add(dashes);
  // footpaths: raised slabs around the four corner blocks
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    town.add(box(38, 0.25, 38, sx * (ROAD / 2 + 19), 0.125, sz * (ROAD / 2 + 19), M.clay, 0));
  });

  /* windows that glow at night */
  const windowPane = (w, h, x, y, z, ry = 0, parent = town) => {
    const f = box(w + 0.24, h + 0.24, 0.16, x, y, z, M.frame);
    f.rotation.y = ry;
    const g = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.glass);
    g.position.set(0, 0, 0.09);
    f.add(g);
    parent.add(f);
    return f;
  };

  /* --- the café: awning, tables and big windows --- */
  (function cafe() {
    const { x, z } = BIZ[0].at;
    const g = new THREE.Group(); g.position.set(x, 0, z); town.add(g);
    g.add(box(11, 5.2, 8, 0, 2.85, 0, M.clay, 0.15));
    g.add(box(11.4, 0.5, 8.4, 0, 5.5, 0, M.clay2, 0.1)); // parapet
    windowPane(4, 2.6, -2.8, 2.1, 4.02, 0, g); windowPane(4, 2.6, 2.6, 2.1, 4.02, 0, g);
    g.add(box(1.4, 2.8, 0.14, 0, 1.65, 4.05, M.frame));
    const awn = box(10.6, 0.16, 2.6, 0, 3.9, 5.1, M.ink, 0.06); awn.rotation.x = 0.28; g.add(awn);
    const sign = box(3.6, 0.9, 0.2, 0, 4.85, 4.1, M.sign, 0.08); g.add(sign);
    for (let i = -1; i <= 1; i++) {
      const t = new THREE.Group(); t.position.set(i * 3.2, 0.25, 7.6); g.add(t);
      const top = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.08, 40), M.clay)); top.position.y = 0.95; t.add(top);
      const leg = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.95, 12), M.frame)); leg.position.y = 0.48; t.add(leg);
      const stem = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 12), M.frame)); stem.position.y = 1.6; t.add(stem);
      const um = shadowed(new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.6, 40), M.clay)); um.position.y = 2.75; t.add(um);
    }
  })();

  /* --- the shop: big display window and a lit roof sign --- */
  (function shop() {
    const { x, z } = BIZ[1].at;
    const g = new THREE.Group(); g.position.set(x, 0, z); town.add(g);
    g.add(box(13, 6.2, 9, 0, 3.35, 0, M.clay, 0.15));
    windowPane(8.5, 3.2, -1.4, 2.2, 4.52, 0, g);
    g.add(box(1.6, 3.2, 0.14, 4.6, 1.85, 4.55, M.frame));
    g.add(box(7, 1.3, 0.3, 0, 7.4, 1, M.sign, 0.1));
    g.add(box(0.2, 0.9, 0.2, -2.5, 6.6, 1, M.frame)); g.add(box(0.2, 0.9, 0.2, 2.5, 6.6, 1, M.frame));
  })();

  /* --- the trades workshop: pitched roof, roller door, a ute out front --- */
  (function workshop() {
    const { x, z } = BIZ[2].at;
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.PI; town.add(g);
    g.add(box(14, 6, 11, 0, 3.25, 0, M.clay, 0.12));
    const roofShape = new THREE.Shape([new THREE.Vector2(-7.4, 0), new THREE.Vector2(7.4, 0), new THREE.Vector2(0, 2.6)]);
    const roof = shadowed(new THREE.Mesh(new THREE.ExtrudeGeometry(roofShape, { depth: 11.2, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.18, bevelSegments: 4 }), M.clay2));
    roof.position.set(0, 6.25, -5.6); g.add(roof);
    for (let i = 0; i < 9; i++) g.add(box(6, 0.32, 0.12, -2.5, 0.55 + i * 0.5, 5.55, i % 2 ? M.clay2 : M.clay));
    windowPane(2.6, 1.6, 3.8, 3, 5.52, 0, g);
    // ute
    const ute = new THREE.Group(); ute.position.set(3, 0, 8.2); g.add(ute);
    ute.add(box(5.6, 1.1, 2.2, 0, 1.05, 0, M.clay, 0.25));
    ute.add(box(2.2, 1.1, 2.1, -1.2, 2.05, 0, M.clay, 0.3));
    ute.add(box(1.9, 0.75, 2.12, -1.25, 2.1, 0, M.glass, 0.2));
    [[-1.8, 1.1], [1.8, 1.1], [-1.8, -1.1], [1.8, -1.1]].forEach(([wx, wz]) => {
      const w = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 32), M.ink)); w.rotation.x = Math.PI / 2; w.position.set(wx, 0.5, wz); ute.add(w);
    });
  })();

  /* --- the clinic: two storeys of windows --- */
  (function clinic() {
    const { x, z } = BIZ[3].at;
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.PI; town.add(g);
    g.add(box(11, 8.4, 9, 0, 4.45, 0, M.clay, 0.15));
    g.add(box(11.4, 0.5, 9.4, 0, 8.85, 0, M.clay2, 0.1));
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) windowPane(1.8, 1.7, -3.9 + c * 2.6, 2.3 + r * 3.4, 4.52, 0, g);
    g.add(box(2.4, 0.5, 2.6, 0, 3.2, 5.6, M.clay2, 0.1));
  })();

  /* --- the city around them: instanced towers with window grids --- */
  const winTex = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 256);
    for (let r = 0; r < 16; r++) for (let k = 0; k < 6; k++) { x.fillStyle = '#8f9396'; x.fillRect(8 + k * 20, 8 + r * 15.5, 12, 9); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  })();
  const litTex = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, 128, 256);
    for (let r = 0; r < 16; r++) for (let k = 0; k < 6; k++) if (rnd() < 0.42) { x.fillStyle = rnd() < 0.55 ? '#e8b46a' : rnd() < 0.7 ? '#f2cd8e' : '#c9a56e'; x.fillRect(8 + k * 20, 8 + r * 15.5, 12, 9); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const towerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: winTex, roughness: 0.9, emissive: 0xffffff, emissiveMap: litTex, emissiveIntensity: 0 });
  const towerSpots = [];
  for (let gx = -6; gx <= 6; gx++) for (let gz = -6; gz <= 6; gz++) {
    const px = gx * 22 + (rnd() - 0.5) * 6, pz = gz * 22 + (rnd() - 0.5) * 6;
    const d = Math.hypot(px, pz);
    if (d < 44 || Math.abs(px) < 9 || Math.abs(pz) < 9) continue;
    { // distance from the line the camera flies in on (64,82) → (0,0)
      const t = Math.max(0, Math.min(1, (px * 64 + pz * 82) / (64 * 64 + 82 * 82)));
      if (Math.hypot(px - 64 * t, pz - 82 * t) < 30 && d < 140) continue;
    }
    if (rnd() < 0.18) continue;
    towerSpots.push([px, pz, 7 + rnd() * 7, 8 + rnd() * (d < 90 ? 22 : 48), 7 + rnd() * 7]);
  }
  const towers = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 4, 0.035), towerMat, towerSpots.length);
  towerSpots.forEach(([px, pz, w, h, dd], i) => { dm.rotation.set(0, 0, 0); dm.position.set(px, h / 2, pz); dm.scale.set(w, h, dd); dm.updateMatrix(); towers.setMatrixAt(i, dm.matrix); });
  towers.castShadow = true; towers.receiveShadow = true;
  town.add(towers);

  /* trees and street lamps along the footpaths */
  const treeSpots = [], lampSpots = [];
  let step = 0;
  for (let s = -60; s <= 60; s += 7) {
    if (Math.abs(s) < 8) continue;
    step++;
    [[s, 5.6], [s, -5.6], [5.6, s], [-5.6, s]].forEach(([tx, tz], k) => { if (rnd() < 0.75 && !(Math.abs(s) < 22 && k < 2 && Math.abs(s) > 9 && Math.abs(s) < 21)) treeSpots.push([tx + (rnd() - 0.5), tz + (rnd() - 0.5)]); });
    if (step % 2 === 0) { lampSpots.push([s, 4.8]); lampSpots.push([4.8, s]); lampSpots.push([s, -4.8]); lampSpots.push([-4.8, s]); }
  }
  const clearOfDriver = ([x, z]) => Math.hypot(x + 26, z + 3) > 4.5;
  treeSpots.splice(0, treeSpots.length, ...treeSpots.filter(clearOfDriver));
  lampSpots.splice(0, lampSpots.length, ...lampSpots.filter(clearOfDriver));
  const canopy = new THREE.InstancedMesh(new THREE.SphereGeometry(1.5, 28, 18), M.tree, treeSpots.length);
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.2, 2.2, 14), M.frame, treeSpots.length);
  treeSpots.forEach(([tx, tz], i) => {
    const s = 0.8 + rnd() * 0.5;
    dm.position.set(tx, 1.1, tz); dm.scale.set(1, 1, 1); dm.rotation.set(0, 0, 0); dm.updateMatrix(); trunk.setMatrixAt(i, dm.matrix);
    dm.position.set(tx, 2.6 + s, tz); dm.scale.set(s, s * 1.25, s); dm.rotation.set(0, rnd() * 3, 0); dm.updateMatrix(); canopy.setMatrixAt(i, dm.matrix);
  });
  [canopy, trunk].forEach((m) => { m.castShadow = true; m.receiveShadow = true; town.add(m); });
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.1, 5, 14), M.frame, lampSpots.length);
  const head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.32, 20, 14), M.lampHead, lampSpots.length);
  lampSpots.forEach(([lx, lz], i) => {
    dm.scale.set(1, 1, 1); dm.rotation.set(0, 0, 0);
    dm.position.set(lx, 2.5, lz); dm.updateMatrix(); pole.setMatrixAt(i, dm.matrix);
    dm.position.set(lx, 5.1, lz); dm.updateMatrix(); head.setMatrixAt(i, dm.matrix);
  });
  pole.castShadow = true; town.add(pole); town.add(head);

  /* delivery trucks working the two streets, headlights on at night */
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff4e0, emissive: 0xffdca0, emissiveIntensity: 0 });
  const wheelG = new THREE.CylinderGeometry(0.48, 0.48, 0.36, 32);
  const makeTruck = (bodyMat) => {
    const t = new THREE.Group();
    t.add(box(4.6, 2.7, 2.3, -0.75, 1.95, 0, bodyMat, 0.22));          // cargo box
    t.add(box(1.9, 1.85, 2.2, 2.45, 1.5, 0, M.clay, 0.32));            // cab
    t.add(box(0.12, 0.9, 1.9, 3.38, 1.9, 0, M.glass, 0.05));           // windscreen
    t.add(box(1.2, 0.7, 0.08, 2.4, 1.95, 1.11, M.glass, 0.03));        // side windows
    t.add(box(1.2, 0.7, 0.08, 2.4, 1.95, -1.11, M.glass, 0.03));
    t.add(box(6.6, 0.32, 2.0, 0, 0.62, 0, M.frame, 0.12));             // chassis
    [[-2.2, 1.06], [-2.2, -1.06], [2.4, 1.06], [2.4, -1.06]].forEach(([wx, wz]) => {
      const w = shadowed(new THREE.Mesh(wheelG, M.ink)); w.rotation.x = Math.PI / 2; w.position.set(wx, 0.5, wz); t.add(w);
    });
    [0.72, -0.72].forEach((hz) => { const hl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), headMat); hl.scale.set(0.5, 1, 1); hl.position.set(3.42, 1.0, hz); t.add(hl); });
    return t;
  };
  const trucks = [];
  const TN = mobile ? 5 : 8;
  for (let i = 0; i < TN; i++) {
    const t = makeTruck(i % 3 ? M.clay : M.ink);
    // one lane each way on the cross street, one lane on the main street (the other has a parked truck)
    const lane = i % 3;
    const alongX = lane === 0, dir = lane === 2 ? -1 : 1;
    t.userData = { alongX, dir, lane: alongX ? 2 : (dir > 0 ? -2 : 2), off: (i / TN) * 300 + rnd() * 20 };
    if (!alongX) t.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
    trucks.push(t); town.add(t);
  }

  /* the parked delivery truck we end up inside: an open cab with a dashboard and a phone on a stand.
     Truck-local: the nose points +x, the driver sits on the +z side. */
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbfc6cc, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.1, depthWrite: false });
  const parked = new THREE.Group(); parked.position.set(-25.4, 0, -2.4); parked.rotation.y = Math.PI; town.add(parked);
  (() => {
    const t = parked;
    t.add(box(4.6, 2.7, 2.3, -0.75, 1.95, 0, M.clay, 0.22));             // cargo box (also the cab's back wall)
    t.add(box(6.6, 0.32, 2.0, 0, 0.62, 0, M.frame, 0.12));               // chassis
    t.add(box(2.0, 0.12, 2.2, 2.45, 0.78, 0, M.frame, 0.05));            // cab floor
    t.add(box(2.05, 0.14, 2.3, 2.45, 2.42, 0, M.clay, 0.06));            // roof
    t.add(box(0.2, 0.75, 2.3, 3.36, 1.15, 0, M.clay, 0.08));             // nose under the windscreen
    t.add(box(1.95, 0.78, 0.1, 2.45, 1.2, 1.1, M.clay, 0.04));           // driver door (window down)
    t.add(box(1.95, 0.78, 0.1, 2.45, 1.2, -1.1, M.clay, 0.04));          // passenger door
    [[3.38, 1.1], [3.38, -1.1], [1.52, 1.1], [1.52, -1.1]].forEach(([px, pz]) => t.add(box(0.12, 0.95, 0.12, px, 1.95, pz, M.clay, 0.04)));
    const ws = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.88), glassMat); ws.position.set(3.4, 1.95, 0); ws.rotation.y = Math.PI / 2; t.add(ws);
    const pw = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.82), glassMat); pw.position.set(2.45, 1.97, -1.1); t.add(pw);
    t.add(box(0.5, 0.3, 2.1, 3.05, 1.5, 0, M.clay2, 0.1));               // dashboard
    t.add(box(0.7, 0.14, 0.75, 2.05, 1.12, 0.5, M.ink, 0.06));           // seats
    t.add(box(0.14, 0.8, 0.75, 1.72, 1.55, 0.5, M.ink, 0.06));
    t.add(box(0.7, 0.14, 0.75, 2.05, 1.12, -0.5, M.ink, 0.06));
    t.add(box(0.14, 0.8, 0.75, 1.72, 1.55, -0.5, M.ink, 0.06));
    const wheel = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 14, 48), M.ink));
    wheel.position.set(2.68, 1.68, 0.5); wheel.rotation.set(0, Math.PI / 2, 0); wheel.rotateX(-0.45); t.add(wheel);
    const col = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 14), M.ink));
    col.position.set(2.85, 1.6, 0.5); col.rotation.z = Math.PI / 2 - 0.45; t.add(col);
    [[-2.2, 1.06], [-2.2, -1.06], [2.4, 1.06], [2.4, -1.06]].forEach(([wx, wz]) => {
      const w = shadowed(new THREE.Mesh(wheelG, M.ink)); w.rotation.x = Math.PI / 2; w.position.set(wx, 0.5, wz); t.add(w);
    });
    [0.72, -0.72].forEach((hz) => { const hl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), headMat); hl.scale.set(0.5, 1, 1); hl.position.set(3.48, 1.0, hz); t.add(hl); });
    // the phone stand: a short arm off the dash with a cradle
    const arm = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.2, 16), M.frame));
    arm.position.set(2.86, 1.72, 0.08); arm.rotation.z = 0.5; t.add(arm);
    const ball = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.03, 20, 14), M.frame)); ball.position.set(2.82, 1.8, 0.08); t.add(ball);
  })();
  parked.updateMatrixWorld(true);
  const TL = (x, y, z) => parked.localToWorld(V(x, y, z));

  /* data rising off every business, up into the sky (chapter 2) */
  const ROOFS = [V(-15, 6, -11), V(15, 8, -11.5), V(-16, 9, 12.5), V(15, 9.2, 12), V(-48, 30, -40), V(52, 36, -30), V(40, 26, 50), V(-46, 24, 46)];
  const MOTE = mobile ? 26 : 44;
  const moteBase = [], moteP = new Float32Array(ROOFS.length * MOTE * 3);
  ROOFS.forEach((r) => { for (let i = 0; i < MOTE; i++) moteBase.push([r.x + (rnd() - 0.5) * 6, r.y, r.z + (rnd() - 0.5) * 6, rnd(), 0.6 + rnd() * 0.8]); });
  const moteG = new THREE.BufferGeometry(); moteG.setAttribute('position', new THREE.BufferAttribute(moteP, 3));

  /* ---------- the chart in the sky ---------- */
  const barMat = new THREE.MeshStandardMaterial({ color: 0x8c8c8c, roughness: 0.35, metalness: 0.35 });
  const dipMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, emissive: 0xffffff, emissiveIntensity: 0.55 });
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  const CH_Y = 200;
  const chart = new THREE.Group(); chart.position.set(0, CH_Y, -14); scene.add(chart);
  const BASE = 36, SPAN = 3.2;
  const cx = (i) => (i - (CHART.length - 1) / 2) * SPAN;
  const cy = (v) => BASE + ((v - 45) / 35) * 13;
  const bars = CHART.map((v, i) => {
    const m = shadowed(new THREE.Mesh(new RoundedBoxGeometry(2.1, 1, 2.1, 5, 0.22), i === DIP ? dipMat : barMat));
    m.geometry.translate(0, 0.5, 0);
    m.position.set(cx(i), BASE, 0);
    m.scale.y = 0.001;
    m.userData.h = cy(v) - BASE;
    chart.add(m); return m;
  });
  const chartCurve = new THREE.CatmullRomCurve3(CHART.map((v, i) => V(cx(i), cy(v) + 1.4, 1.4)), false, 'catmullrom', 0.3);
  const lineGeo = new THREE.TubeGeometry(chartCurve, 320, 0.13, 12, false);
  const lineTotal = lineGeo.index.count;
  lineGeo.setDrawRange(0, 0);
  chart.add(new THREE.Mesh(lineGeo, lineMat));
  chart.visible = false;

  /* ---------- the phone with the morning brief ---------- */
  // the phone is modelled big (15 units tall) and scaled down into the driver's hand
  const PS = 0.0105;
  const MOUNT = TL(2.79, 1.9, 0.08);                 // the cradle on the dash
  const VIEW = TL(2.42, 1.99, 0.26);                  // the driver's seat, where the camera ends
  const phone = new THREE.Group(); phone.position.copy(MOUNT); phone.scale.setScalar(PS); scene.add(phone);
  phone.lookAt(VIEW);
  const phoneBody = new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.22, metalness: 0.85 });
  phone.add(new THREE.Mesh(new RoundedBoxGeometry(7.4, 15, 0.72, 8, 0.98), phoneBody));
  // a thin bright edge so it reads against black
  const edge = new THREE.Mesh(new RoundedBoxGeometry(7.52, 15.12, 0.5, 8, 1.0), new THREE.MeshStandardMaterial({ color: 0x9a9a9a, roughness: 0.3, metalness: 1 }));
  edge.position.z = -0.08; phone.add(edge);
  const SCR = 1.3; // draw the screen at 1.3x for crisp text
  const screenC = document.createElement('canvas'); screenC.width = Math.round(900 * SCR); screenC.height = Math.round(1840 * SCR);
  const screenT = new THREE.CanvasTexture(screenC); screenT.colorSpace = THREE.SRGBColorSpace; screenT.anisotropy = renderer.capabilities.getMaxAnisotropy(); screenT.generateMipmaps = true; screenT.minFilter = THREE.LinearMipmapLinearFilter;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 14.2), new THREE.MeshBasicMaterial({ map: screenT, toneMapped: false, fog: false, color: 0xe6e6e6 }));
  screen.position.z = 0.6; phone.add(screen);
  function drawPhone(approved) {
    const x = screenC.getContext('2d'), W = 900, H = 1840;
    x.setTransform(SCR, 0, 0, SCR, 0, 0);
    const font = (w, s) => `${w} ${s}px Inter, "Inter Tight", system-ui, sans-serif`;
    x.fillStyle = '#0b0b0b'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#fff'; x.font = font(600, 40); x.fillText('6:02', 70, 96);
    x.fillStyle = '#8a8a8a'; x.font = font(500, 34); x.fillText('Harbour Lane Café', 70, 250); x.textAlign = 'right'; x.fillText('Today', W - 70, 250); x.textAlign = 'left';
    x.fillStyle = '#fff'; x.font = font(600, 70);
    ['Sales are on track,', 'A$1,140 ahead of', 'last week.'].forEach((l, i) => x.fillText(l, 70, 380 + i * 84));
    const rr = (bx, by, bw, bh, r, fill) => { x.beginPath(); x.roundRect(bx, by, bw, bh, r); x.fillStyle = fill; x.fill(); };
    rr(50, 680, W - 100, 860, 48, '#1a1a1a');
    x.fillStyle = '#7a7a7a'; x.font = font(600, 28); x.fillText('DO THIS TODAY', 100, 770);
    x.fillStyle = '#fff'; x.font = font(600, 50);
    ['Send 41 regulars who', 'stopped coming a', 'coffee-on-us offer'].forEach((l, i) => x.fillText(l, 100, 860 + i * 64));
    x.fillStyle = '#9a9a9a'; x.font = font(500, 34); x.fillText('About A$1,240 a month', 100, 1090);
    rr(100, 1160, W - 200, 150, 34, approved ? '#2a2a2a' : '#ffffff');
    x.fillStyle = approved ? '#fff' : '#0b0b0b'; x.font = font(600, 46); x.textAlign = 'center';
    x.fillText(approved ? 'Approved ✓' : 'Approve', W / 2, 1252); x.textAlign = 'left';
    if (approved) { x.fillStyle = '#9a9a9a'; x.font = font(500, 32); x.fillText('Done. Biba checks how it went', 100, 1400); x.fillText('next Monday.', 100, 1444); }
    // small trend card
    rr(50, 1580, W - 100, 200, 40, '#141414');
    x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath();
    CHART.forEach((v, i) => { const px = 100 + i * ((W - 200) / (CHART.length - 1)); const py = 1740 - ((v - 45) / 35) * 120; i ? x.lineTo(px, py) : x.moveTo(px, py); });
    x.stroke();
    screenT.needsUpdate = true;
  }
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => drawPhone(false));
  drawPhone(false);
  // cradle clips top and bottom (phone units: 1 = ~1 cm)
  [8.2, -8.2].forEach((y) => { const c = new THREE.Mesh(new RoundedBoxGeometry(4.2, 1.1, 1.8, 4, 0.45), M.frame); c.position.set(0, y, -0.4); phone.add(c); });
  const back = new THREE.Mesh(new RoundedBoxGeometry(3, 9, 1, 4, 0.45), M.frame); back.position.set(0, 0, -0.9); phone.add(back);

  /* ---------- space: stars around the climb, dots that drift around the chart ---------- */
  const SPC = V(0, CH_Y + 43, -14);
  const space = new THREE.Group(); scene.add(space);
  const dotTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,.85)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  })();
  const starN = mobile ? 1600 : 3200;
  const starP = new Float32Array(starN * 3);
  for (let i = 0; i < starN; i++) {
    const th = rnd() * Math.PI * 2, ph = Math.acos(2 * rnd() - 1), r = 90 + rnd() * 320;
    starP[i * 3] = SPC.x + r * Math.sin(ph) * Math.cos(th);
    starP[i * 3 + 1] = Math.max(110, SPC.y + r * Math.cos(ph) * 0.9);
    starP[i * 3 + 2] = SPC.z - 40 + r * Math.sin(ph) * Math.sin(th);
  }
  const starG = new THREE.BufferGeometry(); starG.setAttribute('position', new THREE.BufferAttribute(starP, 3));
  const starM = new THREE.PointsMaterial({ size: mobile ? 1.5 : 1.15, map: dotTex, transparent: true, depthWrite: false, fog: false, opacity: 0, color: 0xffffff });
  const stars = new THREE.Points(starG, starM); stars.frustumCulled = false; space.add(stars);
  const dotN = mobile ? 160 : 320;
  const dotBase = [], dotP = new Float32Array(dotN * 3);
  for (let i = 0; i < dotN; i++) {
    const r = 20 + rnd() * 70, th = rnd() * Math.PI * 2;
    dotBase.push([SPC.x + Math.cos(th) * r, SPC.y + (rnd() - 0.5) * 70, SPC.z - 8 - Math.abs(Math.sin(th)) * r * 0.9, rnd() * 6.28, 0.4 + rnd() * 0.8]);
  }
  const dotG = new THREE.BufferGeometry(); dotG.setAttribute('position', new THREE.BufferAttribute(dotP, 3));
  const dotM = new THREE.PointsMaterial({ size: mobile ? 0.55 : 0.42, map: dotTex, transparent: true, depthWrite: false, fog: false, opacity: 0, color: 0xdedede });
  const dots = new THREE.Points(dotG, dotM); dots.frustumCulled = false; space.add(dots);
  space.visible = false;
  const dustN = mobile ? 500 : 1100, dustP = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) { dustP[i * 3] = (rnd() - 0.5) * 140; dustP[i * 3 + 1] = 0.5 + rnd() * 26; dustP[i * 3 + 2] = (rnd() - 0.5) * 140; }
  const dustG = new THREE.BufferGeometry(); dustG.setAttribute('position', new THREE.BufferAttribute(dustP, 3));
  const dust = new THREE.Points(dustG, new THREE.PointsMaterial({ size: mobile ? 0.3 : 0.22, map: dotTex, transparent: true, depthWrite: false, opacity: 0.55, color: 0xdfe4ec }));
  dust.frustumCulled = false; scene.add(dust);
  const moteM = new THREE.PointsMaterial({ size: mobile ? 0.7 : 0.55, map: dotTex, transparent: true, depthWrite: false, opacity: 0, color: 0x111111 });
  const motes = new THREE.Points(moteG, moteM); motes.frustumCulled = false; motes.visible = false; scene.add(motes);
  // light for the chart once we're up there
  const spaceKey = new THREE.DirectionalLight(0xffffff, 0); spaceKey.position.set(SPC.x - 30, SPC.y + 40, SPC.z + 60); spaceKey.target.position.copy(SPC); scene.add(spaceKey, spaceKey.target);
  const spaceRim = new THREE.DirectionalLight(0xffffff, 0); spaceRim.position.set(SPC.x + 50, SPC.y + 10, SPC.z - 50); spaceRim.target.position.copy(SPC); scene.add(spaceRim, spaceRim.target);

  /* ---------- labels pinned to places in the world ---------- */
  const labels = [];
  const addLabel = (pos, kicker, text, from, to, cls = '') => {
    const el = document.createElement('div');
    el.className = 'wlab wlab--space ' + cls;
    el.innerHTML = '<i></i><span class="wlab__k"></span><span class="wlab__t"></span>';
    el.querySelector('.wlab__k').textContent = kicker;
    el.querySelector('.wlab__t').textContent = text;
    labelsEl.appendChild(el);
    labels.push({ el, pos, from, to });
  };
  BIZ.forEach((b, i) => addLabel(V(b.at.x, i === 2 ? 10.5 : i === 3 ? 10 : i === 1 ? 9 : 7, b.at.z), b.label[0], b.label[1], 0.33, 0.53));
  addLabel(V(-48, 33, -40), 'Bank', 'A$4,200 rent paid', 0.36, 0.53);
  addLabel(V(52, 39, -30), 'Xero', 'A$2,340 bill due Friday', 0.36, 0.53);
  addLabel(V(cx(0), CH_Y + BASE + 17, -14), 'Biba', '12,480 records, checked', 0.62, 0.7, 'wlab--space');
  addLabel(V(cx(DIP), CH_Y + cy(CHART[DIP]) + 3.2, -12.6), 'Tuesday', 'Sales down 18%', 0.7, 0.8, 'wlab--space');
  addLabel(V(cx(DIP) + 8, CH_Y + cy(CHART[DIP]) - 4, -11), 'Why', 'Morning regulars down 22%', 0.72, 0.8, 'wlab--space');

  /* ---------- camera flight ---------- */
  const A = (v) => [v.x, v.y, v.z], L = (x, y, z) => A(TL(x, y, z));
  const K = [
    [0.0, [64, 44, 82], [-2, 3, 0]],
    [0.11, [52, 34, 64], [-3, 4, 0]],
    [0.29, [30, 11, 36], [-8, 4, -6]],
    [0.39, [6, 6, 17], [-16, 4, -10]],
    [0.5, [-10, 8, 22], [14, 5, -10]],
    [0.56, [-2, 34, 42], [0, 80, -10]],
    [0.63, [0, CH_Y + 34, 60], [0, CH_Y + 46, -14]],
    [0.7, [0, CH_Y + 45, 50], [0, CH_Y + 43, -14]],
    [0.79, [-10, CH_Y + 44, 18], [cx(DIP), CH_Y + 42, -14]],
    [0.84, [-40, CH_Y - 30, 70], [-26, CH_Y - 90, 0]],
    [0.9, L(-2, 12, 16), L(2.6, 1.6, 0)],
    [0.95, L(2.3, 2.15, 3.4), L(2.7, 1.85, 0)],
    [1.0, A(VIEW), L(3.4, 1.86, -0.45)],
  ];
  // Portrait screens: frame the dip and the phone instead of the whole width.
  const KP = K.map((k) => k.slice());
  KP[0] = [0.0, [70, 50, 96], [-4, 3, 0]];
  KP[7] = [0.7, [6, CH_Y + 44, 34], [cx(DIP), CH_Y + 40, -14]];
  KP[8] = [0.79, [4, CH_Y + 41.5, 22], [cx(DIP), CH_Y + 39.5, -14]];
  KP[12] = [1.0, L(2.3, 1.98, 0.2), L(3.0, 1.88, 0.1)];
  let posC, atC, portrait = null;
  const setPath = (p) => {
    if (p === portrait) return;
    portrait = p;
    const src = p ? KP : K;
    posC = new THREE.CatmullRomCurve3(src.map((k) => V(...k[1])), false, 'centripetal');
    atC = new THREE.CatmullRomCurve3(src.map((k) => V(...k[2])), false, 'centripetal');
  };
  setPath(false);
  const along = (T) => {
    let i = 0;
    while (i < K.length - 2 && T > K[i + 1][0]) i++;
    const l = clamp01((T - K[i][0]) / (K[i + 1][0] - K[i][0]));
    const DROP = K.length - 5;   // the segment that leaves the chart
    const e = i < DROP ? ease(l) : i === DROP ? l * l : i === K.length - 2 ? 1 - (1 - l) * (1 - l) : l;
    return (i + e) / (K.length - 1);
  };
  const camPos = V(64, 44, 82), camAt = V(-2, 3, 0), goalPos = V(), goalAt = V();

  /* ---------- post-processing: glow, vignette, grain ---------- */
  // multisampled buffer: smooth edges instead of jaggies
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: mobile ? 2 : 4 }));
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.42, 0.8);
  if (!mobile) composer.addPass(bloom);
  const finish = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 0.35 }, uGrain: { value: 0.05 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; uniform float uVig; uniform float uGrain; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec4 c = texture2D(tDiffuse, vUv); float d = distance(vUv, vec2(0.5)); c.rgb *= 1.0 - uVig*smoothstep(0.35, 0.95, d);
      c.rgb += (h(vUv*vec2(1311.0,977.0) + uTime) - 0.5)*uGrain; gl_FragColor = c; }`,
  });
  composer.addPass(finish);
  composer.addPass(new OutputPass());

  /* ---------- palette: night → dawn → day ---------- */
  const C = {
    nightTop: new THREE.Color(0x020203), nightBot: new THREE.Color(0x101113),
    dawnTop: new THREE.Color(0x6c7078), dawnBot: new THREE.Color(0xd9d4cc),
    dayTop: new THREE.Color(0xc9ccd0), dayBot: new THREE.Color(0xf1f1ef),
    haze: new THREE.Color(0x2c3039),
    glow: new THREE.Color(0x8a7458),
    space: new THREE.Color(0x000000), space2: new THREE.Color(0x050506),
  };
  const tmpA = new THREE.Color(), tmpB = new THREE.Color();

  /* ---------- state ---------- */
  let T = 0, approved = false, running = true, visible = true;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let last = performance.now(), time = 0;

  let baseFov = 38, VW = 1, VH = 1;
  function resize() {
    const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    VW = w; VH = h;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    composer.setPixelRatio(DPR);
    bloom.resolution.set(w / 2, h / 2);
    camera.aspect = w / h;
    baseFov = w / h < 0.8 ? 58 : mobile ? 50 : 38;
    camera.fov = baseFov;
    setPath(w / h < 0.8);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  const proj = V();
  let frameN = 0, slowAcc = 0, slowN = 0, cool = 0;
  function adapt(ms) {
    // ignore hitches (tab switches, first frames); average the rest
    if (ms > 100 || frameN < 30) return;
    slowAcc += ms; slowN++;
    if (cool > 0) { cool--; return; }
    if (slowN < 40) return;
    const avg = slowAcc / slowN; slowAcc = 0; slowN = 0;
    let next = DPR;
    if (avg > 21 && DPR > 0.75) next = Math.max(0.75, DPR - 0.25);
    else if (avg < 13 && DPR < DPR_MAX) next = Math.min(DPR_MAX, DPR + 0.25);
    if (next !== DPR) { DPR = next; renderer.setPixelRatio(DPR); composer.setPixelRatio(DPR); composer.setSize(VW, VH); cool = 60; }
  }
  function frame(now) {
    const rawMs = now - last;
    const dt = Math.max(0, Math.min(0.05, rawMs / 1000 || 0)); last = Math.max(now, last); time += dt;
    if (!running || !visible) return;
    frameN++; adapt(rawMs);
    if (frameN % 3 === 0 || frameN < 3) renderer.shadowMap.needsUpdate = true;
    pointer.x += (pointer.tx - pointer.x) * 0.04; pointer.y += (pointer.ty - pointer.y) * 0.04;

    // light: a soft, foggy night the whole way. Darker in the hero, a little moonlight for the story.
    const moon = smooth(0.2, 0.32, T), day = 0, night = 1;
    skyU.uTop.value.copy(C.nightTop); skyU.uBot.value.copy(C.haze);
    skyU.uGlow.value.copy(C.glow); skyU.uGlowAmt.value = lerp(0.18, 0.3, moon);
    scene.fog.color.copy(C.haze);
    scene.fog.near = lerp(8, 2, moon); scene.fog.far = lerp(120, 78, moon);
    hemi.intensity = lerp(0.22, 0.5, moon);
    hemi.color.setHex(0xd4dae4); hemi.groundColor.setHex(0x2a2c31);
    sun.intensity = lerp(0.35, 1.1, moon);
    sun.color.setHex(0xcdd6e8);
    sun.position.set(-60, 80, 40);
    scene.environmentIntensity = lerp(0.1, 0.22, moon);
    M.glass.emissiveIntensity = 0.8;
    towerMat.emissiveIntensity = 1.05;
    M.lampHead.emissiveIntensity = 1.6;
    headMat.emissiveIntensity = 2.2;
    M.sign.emissiveIntensity = 0.9;
    const high = smooth(14, 60, camPos.y);
    bloom.strength = lerp(0.45, 0.22, high); bloom.threshold = lerp(0.72, 0.88, high); bloom.radius = 0.6;
    towerMat.color.setScalar(lerp(0.36, 0.48, moon));
    M.clay.color.setScalar(lerp(0.4, 0.5, moon));
    M.clay2.color.setScalar(lerp(0.26, 0.3, moon));
    dust.visible = town.visible;
    dust.rotation.y = time * 0.01; dust.position.y = Math.sin(time * 0.3) * 0.6;
    // space: up through the sky for the chart, then back down to the street
    const sp = smooth(0.53, 0.59, T) * (1 - smooth(0.82, 0.875, T));
    const deep = smooth(0.96, 1, sp);
    if (sp > 0) {
      skyU.uTop.value.lerp(C.space, sp); skyU.uBot.value.lerp(C.space2, sp); skyU.uGlowAmt.value *= 1 - sp;
      scene.fog.color.copy(skyU.uBot.value);
      scene.fog.near = lerp(scene.fog.near, 900, deep); scene.fog.far = lerp(scene.fog.far, 2400, deep);
      hemi.intensity = lerp(hemi.intensity, 0.1, sp); sun.intensity = lerp(sun.intensity, 0.2, sp);
      scene.environmentIntensity = lerp(scene.environmentIntensity, 0.5, deep);
      bloom.strength = lerp(bloom.strength, 0.35, sp); bloom.threshold = lerp(bloom.threshold, 0.85, sp);
    }
    const mist = smooth(0.78, 0.82, T) * smooth(6, 26, camPos.y) * (1 - smooth(170, 200, camPos.y));
    if (mist > 0) {
      scene.fog.color.lerp(C.haze, mist);
      scene.fog.near = lerp(scene.fog.near, 0, mist); scene.fog.far = lerp(scene.fog.far, 42, mist);
      skyU.uTop.value.lerp(C.nightTop, mist); skyU.uBot.value.lerp(C.haze, mist);
      bloom.strength = lerp(bloom.strength, 0.3, mist); bloom.threshold = lerp(bloom.threshold, 0.9, mist);
      towerMat.emissiveIntensity = lerp(towerMat.emissiveIntensity, 0.6, mist);
      M.lampHead.emissiveIntensity = lerp(M.lampHead.emissiveIntensity, 1.0, mist);
    }
    town.visible = sp < 0.97;
    phone.visible = town.visible;
    const stOn = smooth(0.52, 0.58, T) * (1 - smooth(0.81, 0.86, T));
    space.visible = stOn > 0.001;
    spaceKey.intensity = deep * 2.2; spaceRim.intensity = deep * 1.6;
    starM.opacity = stOn; dotM.opacity = sp * 0.9;
    stars.rotation.y = time * 0.004;
    if (space.visible) {
      for (let i = 0; i < dotN; i++) {
        const b = dotBase[i];
        dotP[i * 3] = b[0] + Math.sin(time * 0.2 * b[4] + b[3]) * 2.2;
        dotP[i * 3 + 1] = b[1] + Math.cos(time * 0.16 * b[4] + b[3] * 1.3) * 1.8;
        dotP[i * 3 + 2] = b[2] + Math.sin(time * 0.12 * b[4] + b[3] * 0.7) * 2.2;
      }
      dotG.attributes.position.needsUpdate = true;
    }
    // the lens widens while we rise and while we fall, then settles
    const warp = Math.sin(Math.PI * clamp01((T - 0.52) / 0.12)) + Math.sin(Math.PI * clamp01((T - 0.81) / 0.11)) * 0.8;
    const f = baseFov + warp * 14;
    // up close to the hand the near plane has to come in
    const nearV = lerp(0.5, 0.06, smooth(0.9, 0.95, T));
    if (Math.abs(camera.fov - f) > 0.01 || camera.near !== nearV) { camera.fov = f; camera.near = nearV; camera.updateProjectionMatrix(); }
    finish.uniforms.uTime.value = time;
    finish.uniforms.uVig.value = lerp(lerp(0.22, 0.55, night), 0.6, sp);
    renderer.toneMappingExposure = lerp(0.98, 0.95, night);

    // delivery trucks keep moving
    trucks.forEach((c) => {
      const u = c.userData;
      const s = ((u.off + time * 6) % 300) - 150;
      if (u.alongX) c.position.set(s * u.dir, 0, u.lane); else c.position.set(u.lane, 0, s * u.dir);
    });

    // data rises off the rooftops as Biba reads it (chapter 2)
    const mOn = smooth(0.49, 0.53, T) * (1 - smooth(0.6, 0.64, T));
    motes.visible = mOn > 0.001;
    if (motes.visible) {
      moteM.opacity = mOn;
      moteM.color.setScalar(1);
      for (let i = 0; i < moteBase.length; i++) {
        const b = moteBase[i], u = (time * 0.09 * b[4] + b[3]) % 1;
        moteP[i * 3] = b[0] + Math.sin(u * 9 + b[3] * 6) * 0.8;
        moteP[i * 3 + 1] = b[1] + u * 90;
        moteP[i * 3 + 2] = b[2] + Math.cos(u * 7 + b[3] * 5) * 0.8;
      }
      moteG.attributes.position.needsUpdate = true;
    }

    // the chart rises, the line draws, one bar drops
    const cOn = smooth(0.6, 0.68, T);
    chart.visible = cOn > 0.001 && T < 0.86;
    bars.forEach((b, i) => {
      const t = clamp01(cOn * 1.6 - i * 0.045);
      b.scale.y = Math.max(0.001, ease(t) * b.userData.h);
    });
    const lineOn = smooth(0.66, 0.75, T);
    lineGeo.setDrawRange(0, Math.floor((lineTotal / 3) * lineOn) * 3);
    chart.position.y = CH_Y + (1 - cOn) * -6;
    chart.rotation.y = Math.sin(time * 0.15) * 0.02;


    // camera: follow the path, smoothed, with a little hand-held drift and pointer lean
    const q = along(T);
    posC.getPoint(q, goalPos); atC.getPoint(q, goalAt);
    const near = 1 - smooth(0.86, 0.95, T), sway = 0.006 + near * 0.994;   // up close, only a breath of movement
    goalPos.x += (Math.sin(time * 0.21) * 0.6 + pointer.x * (night > 0.5 ? 4 : 1.2)) * sway;
    goalPos.y += (Math.sin(time * 0.27) * 0.35 - pointer.y * (night > 0.5 ? 2 : 0.6)) * sway;
    const damp = 1 - Math.exp(-dt * lerp(4.2, 6, 1 - near));
    camPos.lerp(goalPos, damp); camAt.lerp(goalAt, damp);
    camera.position.copy(camPos); camera.lookAt(camAt);

    composer.render(dt);

    // labels follow their places
    const w = VW, h = VH;
    labels.forEach((L) => {
      const a = smooth(L.from, L.from + 0.03, T) * (1 - smooth(L.to - 0.03, L.to, T));
      proj.copy(L.pos).project(camera);
      const front = proj.z < 1 && Math.abs(proj.x) < 1.1 && Math.abs(proj.y) < 1.1;
      const o = front ? a : 0;
      const os = o.toFixed(2);
      if (os !== L.o) { L.el.style.opacity = os; L.o = os; }
      if (o > 0.001) L.el.style.transform = `translate3d(${((proj.x + 1) / 2 * w).toFixed(1)}px, ${((1 - proj.y) / 2 * h).toFixed(1)}px, 0)`;
    });
  }

  let raf = 0;
  const loop = (now) => { frame(now); raf = requestAnimationFrame(loop); };
  if (opts.static) { T = opts.staticT ?? 1; last = performance.now(); setTimeout(() => { camPos.copy(posC.getPoint(along(T))); camAt.copy(atC.getPoint(along(T))); frame(performance.now()); }, 50); }
  else raf = requestAnimationFrame(loop);

  return {
    setProgress(t) { T = clamp01(t); },
    setPointer(x, y) { pointer.tx = x; pointer.ty = y; },
    setVisible(v) { visible = v; if (v) last = performance.now(); },
    approve() { if (approved) return false; approved = true; drawPhone(true); return true; },
    resize,
    stop() { running = false; cancelAnimationFrame(raf); },
  };
}

window.BibaWorld = { supported, create };
