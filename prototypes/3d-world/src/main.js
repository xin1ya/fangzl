import * as THREE from 'three';
import { dragLook, lookDirection, orbitOffset, groundMove } from './camera-controls.js';
import { WorldCollision } from './collision.js';
import { FrameMetrics } from './frame-metrics.js';
import { collectCameraObstacles, resolveCameraPosition } from './camera-collision.js';

const $ = (id) => document.getElementById(id);
const view = $('view');
const toastEl = $('toast');
const stateUI = { clock: $('clock'), herbs: $('herbs'), wildlife: $('wildlife'), ai: $('ai-state'), fps: $('fps'), journey: $('journey') };

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  view.innerHTML = '<div style="display:grid;place-items:center;height:100vh;color:#f4e8c8;padding:24px;text-align:center">当前浏览器无法启动 WebGL。请更新浏览器或在支持 WebGL 的设备上打开。</div>';
  throw err;
}

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.domElement.setAttribute('aria-label', '可交互的 3D 修仙世界');
renderer.domElement.tabIndex = 0;
view.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const dayColor = new THREE.Color(0xa8c4bd);
const nightColor = new THREE.Color(0x18293b);
scene.background = dayColor.clone();
scene.fog = new THREE.Fog(dayColor.clone(), 45, 175);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 260);
const hemi = new THREE.HemisphereLight(0xd8e9ed, 0x3d4634, 1.55);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe0a2, 2.5);
sun.position.set(-35, 58, 28);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -75; sun.shadow.camera.right = 75;
sun.shadow.camera.top = 75; sun.shadow.camera.bottom = -75;
sun.shadow.bias = -0.0003;
scene.add(sun);
scene.add(sun.target);
const ambientGlow = new THREE.PointLight(0x79c6a0, 0.7, 38, 2);
ambientGlow.position.set(0, 4, 5);
scene.add(ambientGlow);

const mat = (color, roughness = 0.88, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const mats = {
  grass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
  stone: mat(0x777b70), stoneLight: mat(0x9c9987), darkStone: mat(0x3e4742),
  wood: mat(0x594533), woodLight: mat(0x8a6944), roof: mat(0x384c49), roofEdge: mat(0x253a38),
  leaf: mat(0x345b42), leafLight: mat(0x64814c), bamboo: mat(0x74905d),
  water: new THREE.MeshPhysicalMaterial({ color: 0x5eaaad, roughness: 0.18, metalness: 0.12, transparent: true, opacity: 0.84, clearcoat: 0.8 }),
  herb: new THREE.MeshStandardMaterial({ color: 0x77bd73, emissive: 0x235a27, emissiveIntensity: 0.8, roughness: 0.7 }),
  gold: mat(0xd7b76d, 0.42), robe: mat(0x283d39), skin: mat(0xd0a982),
  deer: mat(0xb79569), wolf: mat(0x505e59),
};

function seeded(seed) {
  let x = seed >>> 0;
  return () => { x = (1664525 * x + 1013904223) >>> 0; return x / 4294967296; };
}
const rand = seeded(4312026);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const collision = new WorldCollision({
  bounds: { minX: -81, maxX: 81, minZ: -91, maxZ: 79 },
  playerRadius: 0.45,
  water: { minZ: 5.2, maxZ: 18.8 },
  bridge: { minX: -2.45, maxX: 2.45, minZ: 5.2, maxZ: 18.8 },
});
const terrainY = (x, z) => {
  const edge = Math.max(0, Math.abs(x) - 42);
  const north = Math.max(0, -z - 63);
  const south = Math.max(0, z - 62);
  return Math.min(17, edge * edge * 0.008 + north * 0.055 + south * 0.035
    + 0.22 * Math.sin(x * 0.13) * Math.cos(z * 0.09)
    + 0.12 * Math.sin(z * 0.2 + x * 0.07));
};

function addMesh(geometry, material, position, parent = scene, castShadow = true, receiveShadow = true) {
  if (!Array.isArray(position) || position.length !== 3 || !position.every(Number.isFinite)) {
    throw new TypeError('Mesh position must contain three finite numbers');
  }
  const materials = Array.isArray(material) ? material : [material];
  if (!materials.length || !materials.every(value => value && value.isMaterial)) {
    throw new TypeError('Mesh material must be a Three.js Material');
  }
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
  return mesh;
}

function makeGround() {
  const geometry = new THREE.PlaneGeometry(180, 190, 84, 88);
  geometry.rotateX(-Math.PI / 2);
  const positions = geometry.attributes.position;
  const colors = [];
  const c = new THREE.Color();
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), z = positions.getZ(i);
    const y = terrainY(x, z);
    positions.setY(i, y);
    const damp = 0.5 + 0.5 * Math.sin(x * 0.08 + z * 0.035);
    if (y > 8) c.setRGB(0.31 + damp * 0.06, 0.34 + damp * 0.05, 0.31 + damp * 0.04);
    else if (Math.abs(x) < 13 && z > -40 && z < 58) c.setRGB(0.34 + damp * 0.05, 0.42 + damp * 0.06, 0.28 + damp * 0.04);
    else c.setRGB(0.22 + damp * 0.07, 0.34 + damp * 0.08, 0.23 + damp * 0.05);
    colors.push(c.r, c.g, c.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const ground = addMesh(geometry, mats.grass, [0, 0, 0], scene, false, true);
  ground.userData.cameraOccluder = false; // Camera uses terrainY, not a whole-terrain AABB.
}

function addBox(name, size, position, material, parent = scene, rotation = [0, 0, 0]) {
  const mesh = addMesh(new THREE.BoxGeometry(size[0], size[1], size[2]), material, position, parent);
  mesh.name = name;
  mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  return mesh;
}

function makeBuilding(x, z, scale = 1, main = false) {
  const g = new THREE.Group();
  g.position.set(x, terrainY(x, z), z);
  scene.add(g);
  const w = (main ? 15 : 9) * scale, d = (main ? 10 : 7) * scale, h = (main ? 6.5 : 4.8) * scale;
  collision.addBox(x, z, w / 2 + 0.8 * scale, d / 2 + 0.8 * scale, '宗门建筑');
  addBox('stone-foundation', [w + 1.3 * scale, 0.8 * scale, d + 1.3 * scale], [0, 0.4 * scale, 0], mats.stone, g);
  addBox('wooden-hall', [w, h, d], [0, h / 2 + 0.7 * scale, 0], mats.wood, g);
  addBox('front-veranda', [w + 1.3 * scale, 0.35 * scale, 1.6 * scale], [0, 1.4 * scale, d / 2], mats.woodLight, g);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    addMesh(new THREE.CylinderGeometry(0.23 * scale, 0.3 * scale, h + 0.35 * scale, 8), mats.woodLight,
      [sx * (w / 2 - 0.5 * scale), h / 2 + 0.85 * scale, sz * (d / 2 - 0.5 * scale)], g);
  }
  // Layered hip roof placeholder: real curved eaves and tile meshes belong to the art pass.
  addBox('roof-underlay', [w + 2.4 * scale, 0.45 * scale, d + 2.4 * scale], [0, h + 1.05 * scale, 0], mats.roof, g, [-0.035, 0, 0]);
  addBox('roof-ridge', [w + 0.8 * scale, 0.34 * scale, 0.5 * scale], [0, h + 1.37 * scale, 0], mats.roofEdge, g);
  for (const sx of [-1, 1]) {
    addBox('roof-eave', [0.48 * scale, 0.36 * scale, d + 3 * scale], [sx * (w / 2 + 1.05 * scale), h + 0.92 * scale, 0], mats.roofEdge, g, [0, 0, -sx * 0.07]);
  }
  const plaque = addBox('golden-plaque', [2.8 * scale, 0.75 * scale, 0.18 * scale], [0, h - 0.35 * scale, d / 2 + 0.12 * scale], mats.gold, g);
  plaque.rotation.x = -0.05;
  return g;
}

function makeGate() {
  const g = new THREE.Group();
  g.position.set(0, terrainY(0, -43), -43);
  scene.add(g);
  for (const x of [-8, 8]) {
    collision.addCircle(x, -43, 1.05, '山门石柱');
    addMesh(new THREE.BoxGeometry(1.5, 8.2, 1.8), mats.darkStone, [x, 4.1, 0], g);
    addMesh(new THREE.BoxGeometry(2.05, 0.5, 2.25), mats.stoneLight, [x, 0.55, 0], g);
    addMesh(new THREE.BoxGeometry(1.8, 0.28, 2.0), mats.gold, [x, 7.0, 0], g);
  }
  addMesh(new THREE.BoxGeometry(18.5, 1.0, 2.0), mats.wood, [0, 8.1, 0], g);
  addMesh(new THREE.BoxGeometry(19, 0.36, 3.0), mats.roof, [0, 8.85, 0], g);
  addMesh(new THREE.BoxGeometry(21.5, 0.45, 4.8), mats.roofEdge, [0, 9.2, 0], g);
  addMesh(new THREE.BoxGeometry(17.2, 0.34, 3.8), mats.roof, [0, 9.65, 0], g);
  for (const x of [-10.4, 10.4]) for (const z of [-2.1, 2.1]) {
    const tip = addMesh(new THREE.ConeGeometry(0.52, 1.35, 4), mats.roofEdge, [x, 9.25, z], g);
    tip.rotation.z = x < 0 ? 0.55 : -0.55;
  }
  addMesh(new THREE.BoxGeometry(3.4, 0.9, 0.24), mats.gold, [0, 7.65, 1.08], g);
  return g;
}

function makeBridge() {
  const z0 = 12;
  for (let i = -7; i <= 7; i++) {
    const plank = addBox('bridge-plank', [6.4, 0.28, 0.82], [0, 1.2, z0 + i * 0.9], mats.woodLight);
    plank.rotation.y = (rand() - 0.5) * 0.025;
  }
  for (const x of [-3, 3]) {
    collision.addBox(x, z0, 0.18, 7.2, '桥栏');
    addBox('bridge-rail', [0.25, 0.6, 14], [x, 1.7, z0], mats.wood);
    for (let i = -6; i <= 6; i += 2) addBox('bridge-post', [0.32, 1.3, 0.32], [x, 1.75, z0 + i], mats.woodLight);
  }
}

function makeStream() {
  const waterGeo = new THREE.PlaneGeometry(174, 11, 1, 1);
  waterGeo.rotateX(-Math.PI / 2);
  const water = addMesh(waterGeo, mats.water, [0, 0.38, 12], scene, false, false);
  water.name = '溪流（灰盒）';
  for (let i = 0; i < 68; i++) {
    const x = (rand() - 0.5) * 160;
    const z = 5.2 + rand() * 13.6;
    const size = 0.55 + rand() * 2.2;
    const rock = addMesh(new THREE.DodecahedronGeometry(size, 0), i % 3 ? mats.stone : mats.stoneLight,
      [x, terrainY(x, z) + size * 0.14, z]);
    rock.rotation.set(rand() * 1.3, rand() * 3, rand() * 1.1);
    rock.scale.y = 0.55 + rand() * 0.7;
  }
}

function makePath() {
  for (let i = 0; i < 130; i++) {
    const t = i / 129;
    const z = -39 + t * 45;
    const x = Math.sin(t * Math.PI * 2) * 2.2 + (rand() - 0.5) * 2.8;
    if (z > 6 && z < 18) continue;
    const w = 1.25 + rand() * 1.3;
    const d = 0.35 + rand() * 0.3;
    const stone = addBox('山道石板', [w, d, 0.9 + rand() * 0.8], [x, terrainY(x, z) + 0.14, z],
      rand() > 0.8 ? mats.stoneLight : mats.stone, scene, [0, (rand() - 0.5) * 0.25, (rand() - 0.5) * 0.05]);
    stone.scale.y = 0.7 + rand() * 0.7;
  }
  for (let z = -84; z < -48; z += 3.3) for (let x = -23; x <= 23; x += 3.4) {
    const xx = x + (rand() - 0.5) * 0.7, zz = z + (rand() - 0.5) * 0.7;
    addBox('院落石板', [2.8, 0.16, 2.7], [xx, terrainY(xx, zz) + 0.12, zz], rand() > 0.8 ? mats.stoneLight : mats.stone, scene, [0, 0, (rand() - 0.5) * 0.025]);
  }
}

function makeTree(x, z, type = 'pine', scale = 1) {
  const g = new THREE.Group();
  g.position.set(x, terrainY(x, z), z);
  g.rotation.y = rand() * Math.PI * 2;
  collision.addCircle(x, z, (type === 'bamboo' ? 0.22 : 0.48) * scale, '树干');
  scene.add(g);
  const trunkH = (type === 'bamboo' ? 8.5 : 5.5) * scale;
  addMesh(new THREE.CylinderGeometry(type === 'bamboo' ? 0.10 : 0.32, type === 'bamboo' ? 0.15 : 0.55, trunkH, 7), mats.wood,
    [0, trunkH / 2, 0], g);
  if (type === 'bamboo') {
    for (let j = 0; j < 4; j++) {
      const y = 1.1 + j * 1.65;
      addMesh(new THREE.TorusGeometry(0.12 * scale, 0.07 * scale, 4, 8), mats.bamboo, [0, y, 0], g, false, false).rotation.x = Math.PI / 2;
    }
    for (let i = 0; i < 5; i++) {
      const a = rand() * Math.PI * 2;
      const leaf = addMesh(new THREE.ConeGeometry(0.34 * scale, 2.2 * scale, 5), mats.leaf, [Math.cos(a) * 0.55, trunkH * 0.73 + rand(), Math.sin(a) * 0.55], g, false, true);
      leaf.rotation.z = Math.cos(a) * 0.9; leaf.rotation.x = Math.sin(a) * 0.9;
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const r = (3.2 - i * 0.48) * scale;
      const cone = addMesh(new THREE.ConeGeometry(r, (5.2 - i * 0.3) * scale, 7), i % 2 ? mats.leaf : mats.leafLight,
        [0, trunkH * 0.53 + i * 1.35 * scale, 0], g);
      cone.rotation.y = rand() * 0.3;
    }
  }
  return g;
}

function makeRock(x, z, scale = 1) {
  const rock = addMesh(new THREE.DodecahedronGeometry(1, 0), rand() > 0.72 ? mats.stoneLight : mats.darkStone,
    [x, terrainY(x, z) + scale * 0.48, z]);
  rock.scale.set(scale * (0.7 + rand() * 0.7), scale * (0.45 + rand() * 0.55), scale * (0.75 + rand() * 0.8));
  rock.rotation.set(rand() * 0.6, rand() * 4, rand() * 0.7);
  collision.addCircle(x, z, Math.max(0.45, scale * 0.62), '山石');
  return rock;
}

function makeHerb(x, z, index) {
  const g = new THREE.Group();
  g.position.set(x, terrainY(x, z), z);
  scene.add(g);
  for (let i = 0; i < 5; i++) {
    const angle = i * (Math.PI * 2 / 5);
    const leaf = addMesh(new THREE.SphereGeometry(0.32, 8, 6), mats.herb,
      [Math.cos(angle) * 0.35, 0.35 + (i % 2) * 0.18, Math.sin(angle) * 0.35], g, false, false);
    leaf.scale.set(1.8, 0.45, 0.65);
    leaf.rotation.y = -angle;
  }
  addMesh(new THREE.OctahedronGeometry(0.18, 0), mats.herb, [0, 0.8, 0], g, false, false);
  const halo = new THREE.PointLight(0x76e28a, 0.65, 4, 2);
  halo.position.set(0, 1.1, 0); g.add(halo);
  return { id: `herb-${index}`, group: g, x, z, readyAt: 0, harvested: false, label: `灵草 ${index}` };
}

function makePerson(x, z, robe = mats.robe, name = '弟子') {
  const g = new THREE.Group();
  const robeMesh = addMesh(new THREE.CylinderGeometry(0.34, 0.58, 1.35, 8), robe, [0, 0.84, 0], g);
  robeMesh.scale.z = 0.82;
  addMesh(new THREE.SphereGeometry(0.25, 10, 8), mats.skin, [0, 1.72, 0], g);
  addMesh(new THREE.ConeGeometry(0.31, 0.42, 7), mats.wood, [0, 1.98, -0.02], g);
  addMesh(new THREE.BoxGeometry(0.13, 0.82, 0.13), mats.woodLight, [0.48, 0.8, 0], g).rotation.z = -0.2;
  g.position.set(x, terrainY(x, z), z);
  scene.add(g);
  g.userData.name = name;
  return g;
}

function makeAnimal(x, z, kind, label) {
  const group = new THREE.Group();
  const bodyMaterial = kind === 'herbivore' ? mats.deer : mats.wolf;
  const body = addMesh(new THREE.SphereGeometry(0.72, 12, 9), bodyMaterial, [0, 0.86, 0], group);
  body.scale.set(0.85, 0.72, 1.28);
  addMesh(new THREE.SphereGeometry(0.38, 10, 8), bodyMaterial, [0, 1.2, 0.83], group).scale.set(0.8, 0.75, 1.1);
  addMesh(new THREE.SphereGeometry(0.18, 8, 8), mats.skin, [0, 1.16, 1.12], group);
  for (const sx of [-0.42, 0.42]) for (const sz of [-0.55, 0.55]) {
    addMesh(new THREE.CylinderGeometry(0.09, 0.08, 0.65, 6), bodyMaterial, [sx, 0.34, sz], group);
  }
  if (kind === 'herbivore') for (const sx of [-0.18, 0.18]) {
    const antler = addMesh(new THREE.CylinderGeometry(0.035, 0.065, 0.55, 5), mats.gold, [sx, 1.66, 0.78], group);
    antler.rotation.z = sx < 0 ? -0.3 : 0.3;
  }
  group.position.set(x, terrainY(x, z), z);
  scene.add(group);
  return { group, x, z, kind, label, state: '游荡', targetX: x, targetZ: z, think: 1 + rand() * 3, flee: 0 };
}

function buildWorld() {
  makeGround();
  makeBuilding(-11, -72, 1.08, true);
  makeBuilding(18, -73, 0.72, false);
  makeBuilding(-27, -70, 0.68, false);
  makeGate(); makePath(); makeStream(); makeBridge();
  for (let i = 0; i < 17; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (52 + rand() * 25);
    const z = -80 + rand() * 150;
    const h = 18 + rand() * 24;
    const peak = addMesh(new THREE.ConeGeometry(8 + rand() * 12, h, 5), mats.darkStone,
      [x, terrainY(x, z) + h * 0.45, z]);
    peak.rotation.y = rand() * Math.PI;
    peak.scale.z = 0.8 + rand() * 0.7;
  }
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (10 + rand() * 28);
    const z = -35 + rand() * 82;
    if (Math.abs(x) < 9 && z > -41 && z < 8) continue;
    makeTree(x, z, rand() > 0.58 ? 'bamboo' : 'pine', 0.72 + rand() * 0.82);
  }
  for (let i = 0; i < 58; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (8 + rand() * 54);
    const z = -34 + rand() * 105;
    makeRock(x, z, 0.7 + rand() * 2.4);
  }
  const npc = makePerson(-5.4, -28, mats.robe, '巡山弟子');
  collision.addCircle(-5.4, -28, 0.58, '巡山弟子');
  const herbs = [makeHerb(-14, 28, 1), makeHerb(16, 39, 2), makeHerb(27, 23, 3), makeHerb(-25, 49, 4), makeHerb(7, 55, 5), makeHerb(-36, 17, 6)];
  const animals = [makeAnimal(-12, 26, 'herbivore', '青灵鹿'), makeAnimal(23, 43, 'predator', '雾谷灵狼'), makeAnimal(32, 7, 'herbivore', '青灵鹿')];
  return { npc, herbs, animals };
}

const world = buildWorld();
const player = makePerson(0, -56, mats.robe, '玩家');
player.scale.setScalar(1.08);
const cameraObstacles = collectCameraObstacles(scene, [
  player, world.npc, ...world.animals.map(animal => animal.group), ...world.herbs.map(herb => herb.group),
]);
const frameMetrics = new FrameMetrics();
let cameraYaw = 0, cameraPitch = -0.55, elapsed = 0, herbCount = 0, toastTimer = 0;
let hasDeparted = false, tripHerbs = 0, journeyStatus = '宗门待命';
let hudTime = 0;
const keys = new Set(), moveStick = { x: 0, y: 0 };
let mouseDrag = null;

function toast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  toastTimer = 2.2;
}

function interact() {
  let best = null, bestDistance = 5.5;
  for (const herb of world.herbs) {
    if (herb.harvested) continue;
    const d = Math.hypot(herb.x - player.position.x, herb.z - player.position.z);
    if (d < bestDistance) { bestDistance = d; best = herb; }
  }
  if (best) {
    best.harvested = true; best.readyAt = elapsed + 22; best.group.visible = false;
    herbCount++; if (hasDeparted) tripHerbs++;
    stateUI.herbs.textContent = `${herbCount} 株`;
    toast(`采得${best.label}，约 22 秒后再生`); return;
  }
  const nearest = world.animals.map(a => ({ a, d: Math.hypot(a.x-player.position.x, a.z-player.position.z) })).sort((a,b) => a.d-b.d)[0];
  const npcDistance = Math.hypot(-5.4-player.position.x, -28-player.position.z);
  if (nearest && nearest.d < 6) toast(`${nearest.a.label} · ${nearest.a.state}`);
  else if (npcDistance < 7) toast('巡山弟子：前方溪谷有灵草，夜间灵兽更活跃。');
  else toast('附近没有可采集或交谈的对象。');
}

$('interact').addEventListener('click', interact);
window.addEventListener('keydown', (e) => {
  if (['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
  keys.add(e.code); if (e.code === 'KeyE' && !e.repeat) interact();
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());
renderer.domElement.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  renderer.domElement.focus({ preventScroll: true });
  mouseDrag = { x: e.clientX, y: e.clientY, id: e.pointerId };
  renderer.domElement.setPointerCapture(e.pointerId);
});
renderer.domElement.addEventListener('pointermove', (e) => {
  if (!mouseDrag || mouseDrag.id !== e.pointerId) return;
  const look = dragLook(cameraYaw, cameraPitch, e.clientX - mouseDrag.x, e.clientY - mouseDrag.y);
  cameraYaw = look.yaw; cameraPitch = look.pitch;
  mouseDrag.x = e.clientX; mouseDrag.y = e.clientY;
});
renderer.domElement.addEventListener('pointerup', () => { mouseDrag = null; });
renderer.domElement.addEventListener('pointercancel', () => { mouseDrag = null; });

const pad = $('joystick'), stick = $('stick');
let stickPointer = null;
function setStick(e) {
  const r = pad.getBoundingClientRect();
  let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
  const max = 36, len = Math.hypot(dx, dy);
  if (len > max) { dx *= max / len; dy *= max / len; }
  moveStick.x = dx / max; moveStick.y = -dy / max;
  stick.style.transform = `translate(${dx}px, ${dy}px)`;
}
pad.addEventListener('pointerdown', (e) => { e.preventDefault(); stickPointer = e.pointerId; pad.setPointerCapture(e.pointerId); setStick(e); });
pad.addEventListener('pointermove', (e) => { if (e.pointerId === stickPointer) setStick(e); });
function resetStick(e) { if (e.pointerId !== stickPointer) return; stickPointer = null; moveStick.x = 0; moveStick.y = 0; stick.style.transform = ''; }
pad.addEventListener('pointerup', resetStick); pad.addEventListener('pointercancel', resetStick);

function dayPhase() { return (elapsed % 180) / 180; }
function updateAnimal(a, dt) {
  const dx = player.position.x - a.x, dz = player.position.z - a.z, distance = Math.hypot(dx, dz);
  a.think -= dt; a.flee = Math.max(0, a.flee - dt);
  const phase = dayPhase(), night = phase > 0.76 || phase < 0.2;
  if (a.kind === 'herbivore' && distance < 13) {
    a.state = '警戒/逃跑'; a.flee = 2.4;
    const safe = Math.max(0.001, distance);
    a.targetX = a.x - dx / safe * 15; a.targetZ = a.z - dz / safe * 15;
  } else if (a.kind === 'predator' && distance < 15 && !night) {
    a.state = distance < 6 ? '威吓观察' : '追踪';
    if (distance < 6) { a.targetX = a.x; a.targetZ = a.z; }
    else { a.targetX = player.position.x; a.targetZ = player.position.z; }
  } else if (a.flee <= 0 && a.think <= 0) {
    if (night && rand() > 0.35) { a.state = '休息'; a.targetX = a.x; a.targetZ = a.z; }
    else {
      a.state = a.kind === 'herbivore' ? '觅食/游荡' : '巡猎';
      const angle = rand() * Math.PI * 2, radius = 4 + rand() * 15;
      a.targetX = clamp(a.x + Math.cos(angle) * radius, -42, 42);
      a.targetZ = clamp(a.z + Math.sin(angle) * radius, -4, 64);
    }
    a.think = 3 + rand() * 5;
  }
  const tx = a.targetX - a.x, tz = a.targetZ - a.z, len = Math.hypot(tx, tz);
  if (len > 0.7) {
    const speed = a.state === '警戒/逃跑' ? 5.3 : a.state === '追踪' ? 2.1 : 0.8;
    const step = Math.min(len, speed * dt);
    a.x += tx / len * step; a.z += tz / len * step;
    a.group.position.set(a.x, terrainY(a.x, a.z), a.z);
    a.group.rotation.y = Math.atan2(tx, tz);
  }
}

function updateLighting() {
  const phase = dayPhase();
  const daylight = clamp((Math.sin((phase - 0.22) * Math.PI * 2) + 0.18) * 0.72, 0.1, 1);
  sun.intensity = 0.25 + daylight * 2.45;
  sun.position.set(Math.cos(phase * Math.PI * 2) * 48, 18 + daylight * 45, Math.sin(phase * Math.PI * 2) * 42);
  hemi.intensity = 0.42 + daylight * 1.18;
  const color = dayColor.clone().lerp(nightColor, (1 - daylight) * 0.82);
  scene.background.copy(color); scene.fog.color.copy(color);
  ambientGlow.intensity = 0.25 + (1 - daylight) * 0.9;
  const mins = Math.floor(phase * 24 * 60), h = Math.floor(mins / 60), m = mins % 60;
  const names = ['子时','丑时','寅时','卯时','辰时','巳时','午时','未时','申时','酉时','戌时','亥时'];
  stateUI.clock.textContent = `${names[Math.floor(h / 2) % 12]} · ${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
}

function updateJourney() {
  const x = player.position.x, z = player.position.z;
  if (!hasDeparted && z > -38) {
    hasDeparted = true;
    tripHerbs = 0;
    toast('已离开青云宗外门，沿石阶前往溪谷。');
  } else if (hasDeparted && z < -50 && Math.abs(x) < 22) {
    hasDeparted = false;
    const returnedHerbs = tripHerbs;
    journeyStatus = returnedHerbs > 0 ? `已归宗 · 带回 ${returnedHerbs} 株` : '已归宗 · 未采集灵草';
    tripHerbs = 0;
    toast(returnedHerbs > 0 ? `已归宗：本次带回 ${returnedHerbs} 株灵草。` : '已归宗，尚未采集灵草。');
  }
  stateUI.journey.textContent = hasDeparted
    ? (tripHerbs > 0 ? `归宗中 · 携 ${tripHerbs} 株` : '探索中 · 找灵草')
    : (journeyStatus === '宗门待命' ? '沿石阶出门' : journeyStatus);
}

function updateCamera(dt) {
  const target = new THREE.Vector3(player.position.x, player.position.y + 1.2, player.position.z);
  const boom = orbitOffset(cameraYaw, cameraPitch, 10);
  const offset = new THREE.Vector3(boom.x, boom.y, boom.z);
  const desired = camera.position.clone().lerp(target.clone().add(offset), 1 - Math.exp(-6 * dt));
  const nearHeight = camera.near * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const padding = Math.max(0.3, Math.hypot(nearHeight, nearHeight * camera.aspect, camera.near) + 0.1);
  camera.position.copy(resolveCameraPosition(target, desired, cameraObstacles, { padding, groundHeight: terrainY }));
  const direction = lookDirection(cameraYaw, cameraPitch);
  camera.lookAt(camera.position.clone().add(new THREE.Vector3(direction.x, direction.y, direction.z)));
}

function update(dt) {
  elapsed += dt;
  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) toastEl.classList.remove('show'); }
  for (const herb of world.herbs) if (herb.harvested && elapsed >= herb.readyAt) { herb.harvested = false; herb.group.visible = true; }
  let ix = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + moveStick.x;
  let iy = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) + moveStick.y;
  const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; }
  const speed = keys.has('ShiftLeft') ? 7.2 : 4.4;
  const movement = groundMove(ix, iy, cameraYaw);
  const dx = movement.x * speed * dt;
  const dz = movement.z * speed * dt;
  const next = collision.move(player.position.x, player.position.z, dx, dz);
  const nx = next.x, nz = next.z;
  player.position.set(nx, collision.isOnBridge(nx, nz) ? 1.34 : terrainY(nx, nz), nz);
  if (il > 0.08) player.rotation.y = Math.atan2(dx, dz);
  updateJourney();
  for (const animal of world.animals) updateAnimal(animal, dt);
  updateCamera(dt);
  updateLighting();
  hudTime += dt;
  if (hudTime >= 0.7) {
    hudTime = 0;
    stateUI.wildlife.textContent = `${world.animals.length} · ${world.animals.map(a => a.label).filter((v, i, a) => a.indexOf(v) === i).join(' / ')}`;
    const nearest = world.animals.slice().sort((a,b) => Math.hypot(a.x-player.position.x,a.z-player.position.z) - Math.hypot(b.x-player.position.x,b.z-player.position.z))[0];
    const npcNear = Math.hypot(-5.4-player.position.x,-28-player.position.z) < 24;
    stateUI.ai.textContent = npcNear ? '巡山弟子：驻守山道' : `${nearest.label}：${nearest.state}`;
  }
}

let last = null;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) {
    last = null; frameMetrics.reset(); stateUI.fps.textContent = '—'; return;
  }
  const rawDt = last === null ? 0 : Math.max(0, (now - last) / 1000);
  last = now;
  const report = frameMetrics.sample(rawDt);
  if (report) {
    stateUI.fps.textContent = `${Math.round(report.fps)} FPS`;
    stateUI.fps.title = `原始帧间隔均值 ${report.meanMs.toFixed(1)}ms · P95 ${report.p95Ms.toFixed(1)}ms · >50ms ${report.longFrames}帧（短窗口，非设备验收）`;
  }
  update(Math.min(0.05, rawDt));
  renderer.render(scene, camera);
}
document.addEventListener('visibilitychange', () => {
  last = null; frameMetrics.reset(); stateUI.fps.textContent = '—'; stateUI.fps.title = '';
});
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
});
const initialBoom = orbitOffset(cameraYaw, cameraPitch, 10);
camera.position.copy(player.position).add(new THREE.Vector3(initialBoom.x, 1.2 + initialBoom.y, initialBoom.z));
updateCamera(0);
if (import.meta.env.DEV) {
  Object.defineProperty(window, '__qingyunDebug', {
    configurable: true,
    value: Object.freeze({
      getState: () => ({
        player: { x: player.position.x, z: player.position.z },
        journey: stateUI.journey.textContent,
        herbsTotal: herbCount,
        herbsThisTrip: tripHerbs,
        elapsed,
        camera: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
        yaw: cameraYaw, pitch: cameraPitch, viewDirection: camera.getWorldDirection(new THREE.Vector3()),
        frameMetrics: frameMetrics.lastReport ? { ...frameMetrics.lastReport } : null,
        herbs: world.herbs.map(h => ({ id: h.id, x: h.x, z: h.z, harvested: h.harvested, readyAt: h.readyAt, visible: h.group.visible })),
      }),
      isBlocked: (x, z) => collision.isBlocked(x, z),
      isOnBridge: (x, z) => collision.isOnBridge(x, z),
    }),
  });
}
requestAnimationFrame(frame);
