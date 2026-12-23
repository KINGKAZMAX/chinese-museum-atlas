import * as THREE from 'three';
import { RegionKey } from '../types/museum';
import { createParchmentCanvasTexture } from '../utils/etchingTexture';
import { attachCopperplateHatchingShader } from './InkShaders';

export type ModelRenderStyle = 'engraving' | 'material';

export interface ModelPalette {
  parchment: THREE.MeshStandardMaterial;
  accent: THREE.MeshStandardMaterial;
  roof: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  water: THREE.MeshStandardMaterial;
  plinth: THREE.MeshStandardMaterial;
  bronze: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  whitePanel: THREE.MeshStandardMaterial;
  edgeColor: number;
}

const cachedParchmentTex = new Map<string, THREE.CanvasTexture>();

function getParchmentTex(key: string, base: string, hatch: string, withHatch = true) {
  if (!cachedParchmentTex.has(key)) {
    const canvas = createParchmentCanvasTexture(base, hatch, 512, withHatch);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.needsUpdate = true;
    cachedParchmentTex.set(key, tex);
  }
  return cachedParchmentTex.get(key)!;
}

function makeInscriptionTexture(text: string, bgHex = '#4a3d2e', fgHex = '#c19e5f') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = fgHex;
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = fgHex;
  ctx.font = 'bold 28px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeBambooTileTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2f493f';
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 8) {
    ctx.fillStyle = x % 16 === 0 ? '#3a594d' : '#253b32';
    ctx.fillRect(x, 0, 6, 256);
  }
  for (let y = 0; y < 256; y += 22) {
    ctx.fillStyle = 'rgba(20, 30, 26, 0.35)';
    ctx.fillRect(0, y, 256, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 2);
  return t;
}

function makeTravertineTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d9c5a0';
  ctx.fillRect(0, 0, 256, 128);
  for (let y = 0; y < 128; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(166,138,94,0.22)' : 'rgba(246,238,220,0.2)';
    ctx.fillRect(0, y, 256, 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function makeCliffStrataTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#b89365';
  ctx.fillRect(0, 0, 256, 256);
  const bands = ['#a68052', '#c8a678', '#967247', '#b38c5e', '#7d5e3c'];
  for (let y = 0; y < 256; y += 9) {
    ctx.fillStyle = bands[(y / 9) % bands.length | 0];
    ctx.globalAlpha = 0.55;
    ctx.fillRect(0, y, 256, 6);
  }
  ctx.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function createPalette(style: ModelRenderStyle, region: RegionKey): ModelPalette {
  const regionHex =
    region === 'hong_kong'
      ? 0x486a66
      : region === 'macau'
      ? 0xae7d47
      : region === 'taiwan'
      ? 0x566e4f
      : ['beijing', 'tianjin', 'hebei', 'shanxi', 'neimenggu'].includes(region)
      ? 0x8c3b32
      : ['liaoning', 'jilin', 'heilongjiang'].includes(region)
      ? 0x4b5f6b
      : ['shanghai', 'jiangsu', 'zhejiang', 'anhui', 'fujian', 'jiangxi', 'shandong'].includes(region)
      ? 0x537473
      : ['henan', 'hubei', 'hunan'].includes(region)
      ? 0xa67b46
      : ['guangdong', 'guangxi', 'hainan'].includes(region)
      ? 0x486a66
      : ['chongqing', 'sichuan', 'guizhou', 'yunnan', 'tibet'].includes(region)
      ? 0x4a6b57
      : ['shaanxi', 'gansu', 'qinghai', 'ningxia', 'xinjiang'].includes(region)
      ? 0xb58952
      : 0x8c3b32;
  const regionWashHex = region === 'hong_kong' ? '#e7ece8' : region === 'macau' ? '#f3e7d1' : '#e8ede2';

  if (style === 'engraving') {
    const tex = getParchmentTex(`eng-${region}`, '#fbf7ec', 'rgba(65,48,32,0.14)', true);
    const softTex = getParchmentTex(`eng-soft-${region}`, regionWashHex, 'rgba(65,48,32,0.11)', true);
    return {
      parchment: attachCopperplateHatchingShader(
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.94,
          metalness: 0.0,
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1,
        }),
        0x3b2c20,
        0.22
      ),
      accent: attachCopperplateHatchingShader(
        new THREE.MeshStandardMaterial({
          color: regionHex,
          roughness: 0.88,
          metalness: 0.04,
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1,
        }),
        0x3b2c20,
        0.2
      ),
      roof: attachCopperplateHatchingShader(
        new THREE.MeshStandardMaterial({
          map: softTex,
          color: 0xd9cdb5,
          roughness: 0.92,
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1,
        }),
        0x3b2c20,
        0.26
      ),
      glass: new THREE.MeshStandardMaterial({
        color: 0xd6d9cf,
        roughness: 0.72,
        transparent: true,
        opacity: 0.65,
      }),
      water: new THREE.MeshStandardMaterial({
        color: 0xe2dfd1,
        roughness: 0.6,
        transparent: true,
        opacity: 0.85,
      }),
      plinth: new THREE.MeshStandardMaterial({
        map: getParchmentTex('plinth-eng', '#efe5ce', 'rgba(72,54,36,0.18)', true),
        roughness: 0.96,
      }),
      bronze: new THREE.MeshStandardMaterial({
        color: 0x9b8262,
        roughness: 0.78,
        metalness: 0.15,
      }),
      gold: new THREE.MeshStandardMaterial({
        color: 0xb08f5a,
        roughness: 0.72,
        metalness: 0.2,
      }),
      concrete: new THREE.MeshStandardMaterial({
        map: tex,
        color: 0xede6d8,
        roughness: 0.95,
      }),
      terracotta: new THREE.MeshStandardMaterial({
        color: 0xb78466,
        roughness: 0.9,
      }),
      whitePanel: new THREE.MeshStandardMaterial({
        map: tex,
        color: 0xfefcf7,
        roughness: 0.92,
      }),
      edgeColor: 0x3b2c20,
    };
  }

  return {
    parchment: new THREE.MeshStandardMaterial({ color: 0xefe7d6, roughness: 0.72, metalness: 0.04 }),
    accent: new THREE.MeshStandardMaterial({ color: regionHex, roughness: 0.6, metalness: 0.08 }),
    roof: new THREE.MeshStandardMaterial({ color: 0x2f5e4e, roughness: 0.36, metalness: 0.18 }),
    glass: new THREE.MeshStandardMaterial({
      color: 0x6f8d94,
      roughness: 0.18,
      metalness: 0.52,
      transparent: true,
      opacity: 0.78,
    }),
    water: new THREE.MeshStandardMaterial({
      color: 0x7a9a98,
      roughness: 0.16,
      metalness: 0.25,
      transparent: true,
      opacity: 0.82,
    }),
    plinth: new THREE.MeshStandardMaterial({ color: 0xe2d6bd, roughness: 0.84, metalness: 0.03 }),
    bronze: new THREE.MeshStandardMaterial({ color: 0xb89658, roughness: 0.34, metalness: 0.62 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xc5a25d, roughness: 0.28, metalness: 0.72 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xc9c6be, roughness: 0.8, metalness: 0.05 }),
    terracotta: new THREE.MeshStandardMaterial({ color: 0xa6503b, roughness: 0.68, metalness: 0.05 }),
    whitePanel: new THREE.MeshStandardMaterial({ color: 0xf8f6f0, roughness: 0.45, metalness: 0.08 }),
    edgeColor: 0x4b3a2b,
  };
}

/** Adds delicate copperplate ink edge lines to every Mesh in a group */
function applyCopperplateEdges(group: THREE.Group, color: number, opacity = 0.68, threshold = 22) {
  const lineMat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  const meshes: THREE.Mesh[] = [];
  group.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      meshes.push(child);
    }
  });
  for (const mesh of meshes) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (mesh.userData.noEdges) continue;
    const edges = new THREE.EdgesGeometry(mesh.geometry, threshold);
    const lines = new THREE.LineSegments(edges, lineMat);
    mesh.add(lines);
  }
}

function addPlinth(group: THREE.Group, p: ModelPalette, w = 5.4, d = 5.4) {
  const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.28, d), p.plinth);
  base.position.y = -0.14;
  group.add(base);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.08, d + 0.18), p.bronze);
  rim.position.y = -0.28;
  group.add(rim);
}

// Helper for pitched traditional Chinese hip-and-gable roof
function createHipRoof(w: number, h: number, d: number, mat: THREE.Material) {
  const geo = new THREE.ConeGeometry(1, h, 4);
  geo.rotateY(Math.PI / 4);
  geo.scale(w * 0.72, 1, d * 0.72);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = h / 2;
  return mesh;
}

// ---------------------------------------------------------------------------
// 1. 香港故宫文化博物馆 — Cantilevered flared *ding* vessel silhouette
// ---------------------------------------------------------------------------
function buildHKPalaceMuseum(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 5.8, 4.8);

  // Waterfront terraced podium
  const pod = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.45, 3.3), p.parchment);
  pod.position.y = 0.22;
  g.add(pod);

  // Flared trapezoid body (custom extruded shape along X for front/back cantilevers)
  const shape = new THREE.Shape();
  shape.moveTo(-1.55, 0);
  shape.lineTo(1.55, 0);
  shape.lineTo(2.15, 2.05);
  shape.lineTo(-2.15, 2.05);
  shape.closePath();

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 2.35,
    bevelEnabled: true,
    bevelSize: 0.04,
    bevelThickness: 0.04,
    bevelSegments: 2,
  });
  extrudeGeo.center();
  const body = new THREE.Mesh(extrudeGeo, p.bronze);
  body.position.set(0, 1.48, 0);
  g.add(body);

  // Recessed glazed entrance arch (grand atrium cutout illusion)
  const atrium = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.45, 2.48), p.glass);
  atrium.position.set(0, 1.25, 0);
  g.add(atrium);

  // Horizontal aluminum louver fins wrapping the ding silhouette
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const w = 3.2 + t * 1.15;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(w, 0.045, 2.46), p.whitePanel);
    fin.position.set(0, 0.65 + t * 1.65, 0);
    g.add(fin);
  }

  // Crown roof cornice
  const crown = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.14, 2.6), p.gold);
  crown.position.y = 2.58;
  g.add(crown);

  // Grand entry staircase
  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.25), p.whitePanel);
    step.position.set(0, 0.06 + s * 0.09, 1.65 + (3 - s) * 0.18);
    g.add(step);
  }
  return g;
}

// ---------------------------------------------------------------------------
// 2. M+ 博物馆（香港） — Iconic Herzog & de Meuron inverted-T slab
// ---------------------------------------------------------------------------
function buildHKMPlus(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 6.2, 4.6);

  // Broad horizontal podium
  const podium = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.65, 2.6), p.concrete);
  podium.position.set(0, 0.32, 0);
  g.add(podium);

  // Recessed glazed perimeter band
  const band = new THREE.Mesh(new THREE.BoxGeometry(4.75, 0.34, 2.5), p.glass);
  band.position.set(0, 0.18, 0);
  g.add(band);

  // Roof garden slab rim
  const terrace = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.12, 2.8), p.whitePanel);
  terrace.position.set(0, 0.7, 0);
  g.add(terrace);

  // Iconic slender vertical LED-louvered tower slab (accurate 1.67:1 ratio + bamboo terracotta tile texture)
  const bambooMat =
    p.accent.roughness > 0.85
      ? p.accent
      : new THREE.MeshStandardMaterial({ map: makeBambooTileTexture(), roughness: 0.62, metalness: 0.08 });
  const tower = new THREE.Mesh(new THREE.BoxGeometry(3.85, 2.28, 0.58), bambooMat);
  tower.position.set(0, 1.88, -0.05);
  g.add(tower);

  // Subtle horizontal concrete ribs on the harbour-facing LED facade
  for (let i = 0; i < 8; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.036, 0.62), p.whitePanel);
    rib.position.set(0, 0.9 + i * 0.27, -0.05);
    g.add(rib);
  }

  // Waterfront plaza steps
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.22, 0.9), p.plinth);
  ramp.position.set(0, 0.11, 1.55);
  g.add(ramp);
  return g;
}

// ---------------------------------------------------------------------------
// 3. 香港太空馆 — Iconic egg-shaped white geodesic dome
// ---------------------------------------------------------------------------
function buildHKSpaceMuseum(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 5.6, 5.2);

  // Rectangular coastal podium
  const pod = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.68, 3.0), p.parchment);
  pod.position.set(0, 0.34, 0);
  g.add(pod);

  // Side cylindrical wing
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.95, 1.6), p.concrete);
  wing.position.set(-1.1, 0.75, -0.75);
  g.add(wing);

  // Iconic ovoid egg dome (flattened & elongated geodesic icosahedron)
  const eggGeo = new THREE.IcosahedronGeometry(1.42, 2);
  eggGeo.scale(1.25, 0.86, 1.0);
  const egg = new THREE.Mesh(eggGeo, p.whitePanel);
  egg.position.set(0.35, 1.38, 0.15);
  g.add(egg);

  // Shadow collar ring beneath dome
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.45, 0.18, 24), p.accent);
  collar.position.set(0.35, 0.72, 0.15);
  g.add(collar);

  return g;
}

// ---------------------------------------------------------------------------
// 4. 香港艺术馆 — Stacked modern cantilevered harbourfront galleries
// ---------------------------------------------------------------------------
function buildHKArtMuseum(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 5.6, 4.8);

  const lower = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.82, 2.5), p.glass);
  lower.position.set(0, 0.41, 0);
  g.add(lower);

  const mid = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.95, 2.85), p.concrete);
  mid.position.set(-0.1, 1.28, 0.05);
  g.add(mid);

  const top = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.85, 2.55), p.whitePanel);
  top.position.set(0.18, 2.15, -0.1);
  g.add(top);

  const roofBox = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.42, 2.0), p.glass);
  roofBox.position.set(0.65, 2.78, 0.05);
  g.add(roofBox);

  // Harbour vertical louvers
  for (let i = -3; i <= 3; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 0.25), p.whitePanel);
    fin.position.set(i * 0.55, 1.28, 1.46);
    g.add(fin);
  }
  return g;
}

// ---------------------------------------------------------------------------
// 5. 香港文化博物馆 — Traditional Chinese siheyuan courtyard compound
// ---------------------------------------------------------------------------
function buildHKHeritageMuseum(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 6.0, 5.8);

  // Four courtyard wings around a central atrium
  const north = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 0.95), p.parchment);
  north.position.set(0, 0.55, -1.65);
  const south = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.92, 0.95), p.parchment);
  south.position.set(0, 0.46, 1.65);
  const west = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.0, 2.5), p.parchment);
  west.position.set(-1.62, 0.5, 0);
  const east = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.0, 2.5), p.parchment);
  east.position.set(1.62, 0.5, 0);
  g.add(north, south, west, east);

  // Pitched roofs on each wing
  const rN = createHipRoof(4.65, 0.65, 1.35, p.roof);
  rN.position.set(0, 1.1, -1.65);
  const rS = createHipRoof(4.65, 0.55, 1.35, p.roof);
  rS.position.set(0, 0.92, 1.65);
  const rW = createHipRoof(1.35, 0.58, 3.0, p.roof);
  rW.position.set(-1.62, 1.0, 0);
  const rE = createHipRoof(1.35, 0.58, 3.0, p.roof);
  rE.position.set(1.62, 1.0, 0);
  g.add(rN, rS, rW, rE);

  // Central glazed lantern hall
  const core = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.15, 1.75), p.glass);
  core.position.set(0, 0.65, 0);
  g.add(core);
  const coreRoof = createHipRoof(2.2, 0.72, 2.2, p.accent);
  coreRoof.position.set(0, 1.22, 0);
  g.add(coreRoof);

  return g;
}

// ---------------------------------------------------------------------------
// 6. 澳门科学馆 — I. M. Pei's silver tilted cone + planetarium sphere
// ---------------------------------------------------------------------------
function buildMacaoScienceCenter(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 6.2, 5.2);

  // Sea edge pool strip
  const water = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.65, 0.06, 36), p.water);
  water.position.y = 0.03;
  water.userData.noEdges = true;
  g.add(water);

  // Curved exhibition podium
  const pod = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.15, 0.42, 32), p.whitePanel);
  pod.position.set(-0.3, 0.25, 0);
  g.add(pod);

  // Iconic tilted silver cone
  const coneGeo = new THREE.CylinderGeometry(0.45, 1.38, 2.85, 28);
  const cone = new THREE.Mesh(coneGeo, p.concrete);
  cone.position.set(-0.55, 1.62, 0);
  cone.rotation.z = -0.18;
  g.add(cone);

  // Spiral glass skylight collar near top
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.64, 0.2, 24), p.glass);
  ring.position.set(-0.33, 2.82, 0);
  ring.rotation.z = -0.18;
  g.add(ring);

  // Adjacent diamond-tilted Planetarium sphere
  const sphere = new THREE.Mesh(new THREE.IcosahedronGeometry(0.92, 2), p.whitePanel);
  sphere.position.set(1.42, 1.05, 0.35);
  g.add(sphere);

  // Connecting skybridge & cantilevered lookout deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 0.52), p.bronze);
  deck.position.set(0.5, 0.85, 0.22);
  g.add(deck);

  const lookout = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.42), p.accent);
  lookout.position.set(-1.55, 0.62, 0.85);
  lookout.rotation.y = 0.45;
  g.add(lookout);

  return g;
}

// ---------------------------------------------------------------------------
// 7. 澳门博物馆 & 大炮台 — Terraced granite fortress walls & bastion
// ---------------------------------------------------------------------------
function buildMacaoMuseum(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 5.8, 5.4);

  // Lower sloped granite fortress mound
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.75, 1.15, 4), p.plinth);
  base.rotation.y = Math.PI / 4;
  base.position.y = 0.58;
  g.add(base);

  // Corner bastions
  const offsets: [number, number][] = [
    [-1.65, -1.65],
    [1.65, -1.65],
    [-1.65, 1.65],
    [1.65, 1.65],
  ];
  for (const [ox, oz] of offsets) {
    const bastion = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 1.32, 6), p.concrete);
    bastion.position.set(ox, 0.66, oz);
    g.add(bastion);
  }

  // Embedded museum portal inside the fortress rampart
  const portal = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.72, 0.35), p.glass);
  portal.position.set(0, 0.48, 1.85);
  g.add(portal);

  // Upper observatory & colonial weather station
  const topPav = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.72, 1.15), p.whitePanel);
  topPav.position.set(0, 1.52, -0.2);
  g.add(topPav);

  const roof = createHipRoof(1.85, 0.45, 1.45, p.terracotta);
  roof.position.set(0, 1.88, -0.2);
  g.add(roof);

  // Tiny bastion cannons
  for (let i = -1; i <= 1; i += 2) {
    const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.55, 8), p.bronze);
    cannon.rotation.x = Math.PI / 2;
    cannon.position.set(i * 0.9, 1.24, 1.48);
    g.add(cannon);
  }
  return g;
}

// ---------------------------------------------------------------------------
// 8. 澳门大赛车博物馆 — Dynamic stepped gallery with racing louvers
// ---------------------------------------------------------------------------
function buildMacaoGrandPrix(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 5.6, 5.0);

  const body = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.75, 2.8), p.whitePanel);
  body.position.y = 0.88;
  g.add(body);

  // Diagonal aerodynamic glass wing facade
  const wing = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.15, 0.35), p.glass);
  wing.position.set(0.1, 1.05, 1.42);
  wing.rotation.z = 0.08;
  g.add(wing);

  // Signature horizontal speed stripes (terracotta/cinnabar accent)
  for (let i = 0; i < 4; i++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.15, 0.08, 2.9), i === 0 ? p.terracotta : p.bronze);
    stripe.position.set(0, 0.35 + i * 0.45, 0);
    g.add(stripe);
  }

  // Rooftop spoiler overhang
  const overhang = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.16, 1.4), p.accent);
  overhang.position.set(0, 1.85, 0.95);
  g.add(overhang);

  return g;
}

// ---------------------------------------------------------------------------
// 9. 台北故宫博物院（北部院区） — Imperial palace with double-eave roof
// ---------------------------------------------------------------------------
function buildTWPalaceNorth(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 6.4, 5.6);

  // Wide white marble terrace platform
  const terrace = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.42, 3.6), p.whitePanel);
  terrace.position.set(0, 0.21, 0);
  g.add(terrace);

  // Grand central double staircase
  for (let s = 0; s < 5; s++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.24), p.whitePanel);
    st.position.set(0, 0.06 + s * 0.085, 1.8 + (4 - s) * 0.2);
    g.add(st);
  }

  // Flanking museum wings
  const leftWing = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.05, 1.9), p.parchment);
  leftWing.position.set(-1.75, 0.92, -0.15);
  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.05, 1.9), p.parchment);
  rightWing.position.set(1.75, 0.92, -0.15);
  g.add(leftWing, rightWing);

  const lRoof = createHipRoof(1.85, 0.55, 2.25, p.roof);
  lRoof.position.set(-1.75, 1.45, -0.15);
  const rRoof = createHipRoof(1.85, 0.55, 2.25, p.roof);
  rRoof.position.set(1.75, 1.45, -0.15);
  g.add(lRoof, rRoof);

  // Central palace main hall
  const mainHall = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.42, 2.15), p.parchment);
  mainHall.position.set(0, 1.12, -0.2);
  g.add(mainHall);

  // Vermilion front columns
  for (let c = -2; c <= 2; c++) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 1.25, 10), p.terracotta);
    col.position.set(c * 0.45, 1.05, 0.92);
    g.add(col);
  }

  // Double-eave imperial green glazed roof
  const lowerEave = createHipRoof(3.05, 0.52, 2.75, p.roof);
  lowerEave.position.set(0, 1.62, -0.2);
  g.add(lowerEave);

  const upperTier = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.42, 1.65), p.terracotta);
  upperTier.position.set(0, 2.02, -0.2);
  g.add(upperTier);

  const upperEave = createHipRoof(2.55, 0.78, 2.25, p.roof);
  upperEave.position.set(0, 2.22, -0.2);
  g.add(upperEave);

  // Golden imperial roof ridge
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 0.14), p.bronze);
  ridge.position.set(0, 2.92, -0.2);
  g.add(ridge);

  return g;
}

// ---------------------------------------------------------------------------
// 10. 台北故宫博物院（南部院区） — Intertwined calligraphic curved ribbons
// ---------------------------------------------------------------------------
function buildTWPalaceSouth(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 6.2, 5.2);

  // Reflecting water lake base
  const lake = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.08, 4.4), p.water);
  lake.position.y = 0.04;
  lake.userData.noEdges = true;
  g.add(lake);

  // Sweeping solid ribbon wing (thick ink-brush curve)
  const curve1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.3, 0.25, 0.9),
    new THREE.Vector3(-1.1, 0.95, 0.1),
    new THREE.Vector3(0.4, 1.35, -0.45),
    new THREE.Vector3(2.2, 0.65, -0.8),
  ]);
  const rib1 = new THREE.Mesh(new THREE.TubeGeometry(curve1, 28, 0.56, 8, false), p.bronze);
  rib1.scale.set(1, 0.85, 1.4);
  g.add(rib1);

  // Intertwined glazed dragon wing
  const curve2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.1, 0.35, -0.85),
    new THREE.Vector3(-0.6, 1.25, -0.15),
    new THREE.Vector3(1.0, 1.05, 0.35),
    new THREE.Vector3(2.3, 0.28, 0.85),
  ]);
  const rib2 = new THREE.Mesh(new THREE.TubeGeometry(curve2, 28, 0.48, 8, false), p.glass);
  rib2.scale.set(1, 0.82, 1.25);
  g.add(rib2);

  // Delicate curved lake footbridge
  const bridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.2, 0.15, 2.05),
    new THREE.Vector3(0.35, 0.36, 1.15),
    new THREE.Vector3(0.05, 0.28, 0.2),
  ]);
  const bridge = new THREE.Mesh(new THREE.TubeGeometry(bridgeCurve, 20, 0.1, 6, false), p.whitePanel);
  g.add(bridge);

  return g;
}

// ---------------------------------------------------------------------------
// 11. 兰阳博物馆（宜兰） — Kris Yao's dramatic cuesta (单面山) tilted triangle
// ---------------------------------------------------------------------------
function buildTWLanyang(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 6.2, 4.8);

  // Wetland reflecting pool
  const pool = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.08, 4.0), p.water);
  pool.position.y = 0.04;
  pool.userData.noEdges = true;
  g.add(pool);

  // Cuesta triangular rock-glass silhouette rising straight out of water
  const shape = new THREE.Shape();
  shape.moveTo(-2.3, 0);
  shape.lineTo(2.4, 0);
  shape.lineTo(0.85, 2.45);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.9,
    bevelEnabled: false,
  });
  geo.center();
  const main = new THREE.Mesh(geo, p.accent);
  main.position.set(0, 1.25, 0);
  g.add(main);

  // Diagonal stratified cast-aluminum / granite ribs matching real facade
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.1 - t * 1.1, 2.0), p.whitePanel);
    rib.position.set(-1.1 + i * 0.52, 0.8 + (1 - Math.abs(t - 0.55)) * 0.35, 0);
    rib.rotation.z = -0.35;
    g.add(rib);
  }

  // Entry glass lobby slit
  const lobby = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 1.96), p.glass);
  lobby.position.set(0.65, 0.65, 0);
  g.add(lobby);

  return g;
}

// ---------------------------------------------------------------------------
// 12. 奇美博物馆（台南） — Monumental neoclassical Greco-Roman palace
// ---------------------------------------------------------------------------
function buildTWChimei(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 6.6, 5.6);

  // Grand reflecting pool & axial bridge
  const pool = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 1.8), p.water);
  pool.position.set(0, 0.03, 1.85);
  pool.userData.noEdges = true;
  g.add(pool);

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 1.9), p.whitePanel);
  bridge.position.set(0, 0.09, 1.85);
  g.add(bridge);

  // Wide neoclassical wings
  const wing = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.15, 1.9), p.whitePanel);
  wing.position.set(0, 0.58, -0.5);
  g.add(wing);

  // Central drum & hemispherical rotunda dome
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.15, 0.72, 24), p.whitePanel);
  drum.position.set(0, 1.48, -0.5);
  g.add(drum);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1.08, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    p.parchment
  );
  dome.position.set(0, 1.82, -0.5);
  g.add(dome);

  // Golden lantern finial
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.45, 10), p.bronze);
  lantern.position.set(0, 3.05, -0.5);
  g.add(lantern);

  // Portico colonnade + triangular pediment
  for (let c = -3; c <= 3; c++) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 1.05, 8), p.whitePanel);
    col.position.set(c * 0.26, 0.55, 0.65);
    g.add(col);
  }
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-1.05, 0);
  pedShape.lineTo(1.05, 0);
  pedShape.lineTo(0, 0.46);
  pedShape.closePath();
  const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: 0.42, bevelEnabled: false });
  pedGeo.center();
  const ped = new THREE.Mesh(pedGeo, p.whitePanel);
  ped.position.set(0, 1.32, 0.65);
  g.add(ped);

  return g;
}

// ---------------------------------------------------------------------------
// 13. 台南市美术馆 2 馆 — Shigeru Ban's white pentagons & fractal canopy
// ---------------------------------------------------------------------------
function buildTWTainanArt2(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 5.8, 5.4);

  // Stacked white pentagonal gallery boxes
  const positions: [number, number, number, number, number][] = [
    [-0.9, 0.42, 0.4, 1.15, 0.84],
    [0.95, 0.42, 0.25, 1.1, 0.84],
    [0.0, 0.42, -0.95, 1.25, 0.84],
    [-0.55, 1.12, -0.15, 0.95, 0.68],
    [0.72, 1.12, -0.35, 0.92, 0.68],
    [0.05, 1.65, -0.25, 0.86, 0.55],
  ];
  for (const [x, y, z, r, h] of positions) {
    const box = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 5), p.whitePanel);
    box.position.set(x, y, z);
    box.rotation.y = x * 0.4;
    g.add(box);
  }

  // Slender steel stilts holding the floating canopy
  for (const [sx, sz] of [
    [-1.4, 1.2],
    [1.45, 1.0],
    [0.0, -1.6],
  ]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.25, 6), p.whitePanel);
    col.position.set(sx, 1.12, sz);
    g.add(col);
  }

  // Iconic floating geometric fractal phoenix-flower shadow canopy
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.35, 0.1, 5), p.whitePanel);
  canopy.position.set(0.05, 2.25, -0.05);
  canopy.rotation.y = 0.25;
  g.add(canopy);

  // Inner fractal grid cut lattice
  const lattice = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.72, 0.13, 5), p.glass);
  lattice.position.set(0.05, 2.26, -0.05);
  lattice.rotation.y = -0.35;
  g.add(lattice);

  return g;
}

// ---------------------------------------------------------------------------
// 14. 亚洲大学现代美术馆（台中） — Tadao Ando's offset triangular slabs
// ---------------------------------------------------------------------------
function buildTWAsiaModern(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 5.6, 5.4);

  const heights = [0.42, 1.15, 1.88];
  const rots = [0, 0.55, 1.05];
  const mats = [p.concrete, p.concrete, p.concrete];

  for (let i = 0; i < 3; i++) {
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.95, 0.58, 3), mats[i]);
    slab.position.set(i * 0.12 - 0.1, heights[i], i * -0.08);
    slab.rotation.y = rots[i];
    g.add(slab);

    // Recessed glass V-slice between levels
    if (i < 2) {
      const gap = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.38, 0.22, 3), p.glass);
      gap.position.set(i * 0.08, heights[i] + 0.36, 0);
      gap.rotation.y = rots[i] + 0.28;
      g.add(gap);
    }
  }
  return g;
}

// ---------------------------------------------------------------------------
// Architectural Typologies — Mapping ALL remaining 150-250+ real museums
// ---------------------------------------------------------------------------
function buildTypologyColonialBrick(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 5.4, 4.6);

  const main = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.38, 2.2), p.terracotta);
  main.position.y = 0.69;
  g.add(main);

  // Veranda arcade bays
  for (let i = -2; i <= 2; i++) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.3, 0.18), p.whitePanel);
    col.position.set(i * 0.78, 0.65, 1.15);
    g.add(col);
  }
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.14, 2.45), p.whitePanel);
  cornice.position.y = 1.42;
  g.add(cornice);

  const roof = createHipRoof(4.15, 0.68, 2.55, p.roof);
  roof.position.y = 1.48;
  g.add(roof);

  // Central clock / cupola turret
  const turret = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, 0.85), p.whitePanel);
  turret.position.y = 2.15;
  g.add(turret);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.58, 4), p.accent);
  spire.rotation.y = Math.PI / 4;
  spire.position.y = 2.75;
  g.add(spire);
  return g;
}

function buildTypologyJapaneseDome(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 5.8, 4.8);

  const body = new THREE.Mesh(new THREE.BoxGeometry(4.3, 1.25, 2.3), p.parchment);
  body.position.y = 0.62;
  g.add(body);

  for (let c = -3; c <= 3; c++) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.15, 8), p.whitePanel);
    col.position.set(c * 0.55, 0.6, 1.2);
    g.add(col);
  }

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.88, 0.55, 18), p.whitePanel);
  drum.position.y = 1.5;
  g.add(drum);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.84, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    p.accent
  );
  dome.position.y = 1.76;
  g.add(dome);
  return g;
}

function buildTypologyCoastalWave(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 5.8, 4.8);

  const pool = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.08, 4.1), p.water);
  pool.position.y = 0.04;
  pool.userData.noEdges = true;
  g.add(pool);

  const shape = new THREE.Shape();
  shape.moveTo(-2.2, 0);
  shape.lineTo(2.2, 0);
  shape.lineTo(2.2, 0.9);
  shape.quadraticCurveTo(0.8, 2.3, -0.5, 1.15);
  shape.quadraticCurveTo(-1.4, 0.55, -2.2, 1.55);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: 2.1, bevelEnabled: false });
  geo.center();
  const wave = new THREE.Mesh(geo, p.glass);
  wave.position.set(0, 0.95, 0);
  g.add(wave);

  const shell = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.22, 2.25), p.whitePanel);
  shell.position.set(0, 1.48, 0);
  shell.rotation.z = -0.14;
  g.add(shell);
  return g;
}

function buildTypologyIndustrialLoft(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 5.8, 4.8);

  // Sawtooth factory bays
  for (let i = -1; i <= 1; i++) {
    const hall = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 2.6), p.concrete);
    hall.position.set(i * 1.38, 0.55, 0.15);
    g.add(hall);

    const tooth = new THREE.Shape();
    tooth.moveTo(-0.65, 0);
    tooth.lineTo(0.65, 0);
    tooth.lineTo(-0.35, 0.65);
    tooth.closePath();
    const tGeo = new THREE.ExtrudeGeometry(tooth, { depth: 2.6, bevelEnabled: false });
    tGeo.center();
    const roof = new THREE.Mesh(tGeo, p.terracotta);
    roof.position.set(i * 1.38, 1.42, 0.15);
    g.add(roof);
  }

  // Heritage kiln / mill chimney
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.95, 14), p.terracotta);
  stack.position.set(1.85, 1.48, -1.25);
  g.add(stack);

  return g;
}

function buildTypologyModernPavilion(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 5.6, 4.8);

  const lower = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.78, 2.3), p.glass);
  lower.position.y = 0.39;
  g.add(lower);

  const upper = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.95, 2.6), p.whitePanel);
  upper.position.set(-0.22, 1.24, 0.15);
  g.add(upper);

  const accentBox = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.85, 1.4), p.accent);
  accentBox.position.set(1.25, 0.92, -0.45);
  g.add(accentBox);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.1, 3.1), p.concrete);
  canopy.position.set(0, 1.76, 0.1);
  g.add(canopy);
  return g;
}

// ---------------------------------------------------------------------------
// 15. 故宫博物院（太和殿） — Triple marble sumeru terrace + golden hip roof
// ---------------------------------------------------------------------------
function buildForbiddenCity(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 6.8, 5.4);

  // Triple white marble Sumeru terrace
  for (let i = 0; i < 3; i++) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(5.6 - i * 0.45, 0.24, 3.6 - i * 0.32), p.whitePanel);
    t.position.set(0, 0.12 + i * 0.24, -0.1);
    g.add(t);
  }
  // Grand axial imperial ramp stairs
  for (let s = 0; s < 3; s++) {
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(1.15 - s * 0.18, 0.24, 0.65), p.whitePanel);
    ramp.position.set(0, 0.12 + s * 0.24, 1.9 - s * 0.28);
    g.add(ramp);
  }

  // Vermilion hall body (11 bays = 12 front columns!)
  const hallMat = p.terracotta.roughness > 0.85 ? p.terracotta : new THREE.MeshStandardMaterial({ color: 0x9b2b23, roughness: 0.64 });
  const hall = new THREE.Mesh(new THREE.BoxGeometry(4.15, 1.05, 1.95), hallMat);
  hall.position.set(0, 1.24, -0.1);
  g.add(hall);

  // 12 front colonnade pillars (true 11-bay imperial proportion)
  for (let c = 0; c < 12; c++) {
    const x = -1.96 + (c / 11) * 3.92;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 1.02, 8), p.gold);
    col.position.set(x, 1.23, 0.9);
    g.add(col);
  }

  // Golden glazed double-eave hipped roof (庑殿顶 #DFA01D)
  const roofMat = p.gold.roughness > 0.68 ? p.gold : new THREE.MeshStandardMaterial({ color: 0xdfa01d, roughness: 0.34, metalness: 0.32 });
  const eave1 = createHipRoof(5.05, 0.56, 2.75, roofMat);
  eave1.position.set(0, 1.66, -0.1);
  g.add(eave1);

  const upper = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.38, 1.48), hallMat);
  upper.position.set(0, 2.08, -0.1);
  g.add(upper);

  const eave2 = createHipRoof(4.15, 0.85, 2.15, roofMat);
  eave2.position.set(0, 2.26, -0.1);
  g.add(eave2);

  // Main imperial ridge bar with chiwen finials
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.12, 0.12), p.bronze);
  ridge.position.set(0, 3.04, -0.1);
  g.add(ridge);

  return g;
}

// ---------------------------------------------------------------------------
// 16. 中国国家博物馆 — Monumental horizontal colonnaded portico
// ---------------------------------------------------------------------------
function buildNationalMuseum(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 6.8, 4.8);

  const podium = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.34, 3.4), p.plinth);
  podium.position.y = 0.17;
  g.add(podium);

  const main = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.65, 2.7), p.parchment);
  main.position.set(0, 1.15, -0.15);
  g.add(main);

  // Tall grand square colonnade facade
  for (let i = -5; i <= 5; i++) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.6, 0.28), p.whitePanel);
    col.position.set(i * 0.45, 1.15, 1.32);
    g.add(col);
  }
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(5.65, 0.26, 3.15), p.bronze);
  cornice.position.set(0, 2.08, -0.05);
  g.add(cornice);

  // Recessed glazed atrium crown
  const skylight = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.28, 1.8), p.glass);
  skylight.position.set(0, 2.34, -0.15);
  g.add(skylight);

  return g;
}

// ---------------------------------------------------------------------------
// 17. 上海博物馆 — Iconic "天圆地方" square plinth & circular ding dome
// ---------------------------------------------------------------------------
function buildShanghaiMuseum(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 5.8, 5.6);

  // Square base (地方)
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.9, 1.32, 3.9), p.parchment);
  base.position.y = 0.66;
  g.add(base);

  // Recessed corner granite shadow slots
  const core = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.28, 4.02), p.glass);
  core.position.y = 0.66;
  g.add(core);

  // Circular ding body crown (天圆)
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.72, 0.72, 36), p.whitePanel);
  cyl.position.y = 1.68;
  g.add(cyl);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.08, 10, 42), p.bronze);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 2.05;
  g.add(ring);

  // Signature arched bronze ding handles crowning the skyline
  for (const rot of [0, Math.PI / 2]) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.14, 10, 28, Math.PI), p.whitePanel);
    arch.position.y = 2.04;
    arch.rotation.y = rot;
    g.add(arch);
  }
  return g;
}

// ---------------------------------------------------------------------------
// 18. 苏州博物馆（贝聿铭） — Authentic Jiangnan white plaster & Chinese-black granite gables
// ---------------------------------------------------------------------------
function buildSuzhouMuseum(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  const isEng = p.parchment.roughness > 0.85;
  addPlinth(g, p, 6.6, 5.8);

  const graniteMat = isEng
    ? p.accent
    : new THREE.MeshStandardMaterial({ color: 0x474a4d, roughness: 0.72, metalness: 0.1 });
  const woodMat = isEng
    ? p.bronze
    : new THREE.MeshStandardMaterial({ color: 0x9b7853, roughness: 0.65 });
  const rockMat = isEng
    ? p.concrete
    : new THREE.MeshStandardMaterial({ color: 0x6d7175, roughness: 0.88 });

  // Central courtyard reflecting pond
  const pond = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.08, 2.5), p.water);
  pond.position.set(0, 0.04, 0.65);
  pond.userData.noEdges = true;
  g.add(pond);

  // Pei's white plaster galleries crowned by crisp geometric triangular granite gable roofs
  const addGableWing = (x: number, z: number, w: number, h: number, d: number, gh: number) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), p.whitePanel);
    wall.position.set(x, h / 2, z);
    g.add(wall);
    const tri = new THREE.Shape();
    tri.moveTo(-w / 2 - 0.08, 0);
    tri.lineTo(w / 2 + 0.08, 0);
    tri.lineTo(0, gh);
    tri.closePath();
    const tGeo = new THREE.ExtrudeGeometry(tri, { depth: d + 0.12, bevelEnabled: false });
    tGeo.center();
    const roof = new THREE.Mesh(tGeo, graniteMat);
    roof.position.set(x, h + gh / 2, z);
    g.add(roof);
    // Warm timber skylight slit along ridge
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.18, gh * 0.35, d * 0.78), woodMat);
    slit.position.set(x, h + gh * 0.72, z);
    g.add(slit);
  };

  addGableWing(0, -1.55, 2.4, 1.05, 1.4, 0.52);
  addGableWing(-1.95, -0.55, 1.25, 0.86, 2.1, 0.44);
  addGableWing(1.95, -0.55, 1.25, 0.86, 2.1, 0.44);
  addGableWing(-1.75, 1.25, 1.15, 0.72, 1.1, 0.36);
  addGableWing(1.75, 1.25, 1.15, 0.72, 1.1, 0.36);

  // Iconic "片石假山" sliced-granite rock garden along north wall of the pond
  for (let i = 0; i < 9; i++) {
    const h = 0.38 + Math.sin(i * 0.7) * 0.46 + (i === 4 ? 0.35 : 0);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.22, h, 0.14), rockMat);
    slab.position.set(-1.1 + i * 0.28, h / 2 + 0.05, -0.55 + (i % 2) * 0.12);
    g.add(slab);
  }

  // Independent lakeside octagonal pavilion (correctly positioned BY the pond, NOT on top of roof!)
  const pavBase = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.58, 0.12, 8), p.whitePanel);
  pavBase.position.set(0.85, 0.1, 0.85);
  g.add(pavBase);
  const pavCore = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.58, 8), p.glass);
  pavCore.position.set(0.85, 0.45, 0.85);
  g.add(pavCore);
  const pavCap = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.38, 8), graniteMat);
  pavCap.position.set(0.85, 0.92, 0.85);
  g.add(pavCap);

  // Zig-zag white stone water bridge
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 1.15), p.whitePanel);
  b1.position.set(-0.25, 0.11, 0.85);
  b1.rotation.y = 0.22;
  g.add(b1);

  return g;
}

// ---------------------------------------------------------------------------
// 19. 南京博物院（老大殿） — Grand Liao-Jin dougong hipped hall
// ---------------------------------------------------------------------------
function buildNanjingMuseum(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 6.4, 5.4);

  const terrace = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.42, 3.3), p.whitePanel);
  terrace.position.y = 0.21;
  g.add(terrace);

  const body = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.25, 2.05), p.parchment);
  body.position.set(0, 1.04, -0.15);
  g.add(body);

  for (let i = -4; i <= 4; i++) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.15, 8), p.terracotta);
    col.position.set(i * 0.42, 1.02, 0.92);
    g.add(col);
  }

  // Deep sweeping turquoise-yellow glazed hip roof
  const roof = createHipRoof(4.95, 1.05, 2.95, p.roof);
  roof.position.set(0, 1.66, -0.15);
  g.add(roof);

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 0.16), p.gold);
  ridge.position.set(0, 2.66, -0.15);
  g.add(ridge);

  return g;
}

// ---------------------------------------------------------------------------
// 20. 景德镇御窑博物馆 — Staggered parabolic terracotta brick kiln vaults
// ---------------------------------------------------------------------------
function buildJingdezhenKiln(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 6.6, 5.2);

  // Shallow reflecting water courtyard
  const water = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.06, 4.2), p.water);
  water.position.y = 0.03;
  water.userData.noEdges = true;
  g.add(water);

  // 7 staggered parabolic brick vaults echoing ancient Jingdezhen kilns
  const vaults: [number, number, number, number][] = [
    [-2.0, 0.95, 2.2, -0.15],
    [-1.15, 1.25, 2.9, 0.3],
    [-0.25, 1.55, 3.2, -0.25],
    [0.68, 1.38, 2.8, 0.2],
    [1.55, 1.1, 2.4, -0.3],
    [2.25, 0.88, 1.9, 0.18],
  ];
  for (const [x, h, len, zOff] of vaults) {
    const vGeo = new THREE.CylinderGeometry(0.56, 0.62, len, 16, 1, false, 0, Math.PI);
    vGeo.rotateZ(Math.PI / 2);
    vGeo.rotateY(Math.PI / 2);
    vGeo.scale(1.0, h * 1.1, 1.0);
    const v = new THREE.Mesh(vGeo, p.terracotta);
    v.position.set(x, 0.1, zOff);
    g.add(v);

    // Recessed dark glass end opening
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.88, h * 0.82, 0.08), p.glass);
    cap.position.set(x, h * 0.42, zOff + len / 2 - 0.02);
    g.add(cap);
  }
  return g;
}

// ---------------------------------------------------------------------------
// 21. 广东省博物馆 — Rocco Yim's cantilevered lacquered treasure box (月光宝盒)
// ---------------------------------------------------------------------------
function buildGuangdongMuseum(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 6.0, 5.2);

  // Recessed transparent base lobby lifting the treasure box
  const lobby = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.68, 2.2), p.glass);
  lobby.position.y = 0.34;
  g.add(lobby);

  // Monumental cantilevered interlocking box
  const box = new THREE.Mesh(new THREE.BoxGeometry(4.65, 2.15, 2.95), p.concrete);
  box.position.y = 1.72;
  g.add(box);

  // Signature deep crimson/terracotta carved cutaway slits
  for (const [x, y, w, h] of [
    [-1.2, 1.65, 1.15, 1.45],
    [0.55, 2.0, 1.45, 0.92],
    [1.35, 1.25, 0.85, 0.72],
  ]) {
    const cutout = new THREE.Mesh(new THREE.BoxGeometry(w, h, 3.04), p.terracotta);
    cutout.position.set(x, y, 0);
    g.add(cutout);
  }
  const glassBand = new THREE.Mesh(new THREE.BoxGeometry(4.74, 0.24, 3.02), p.glass);
  glassBand.position.set(0, 1.12, 0);
  g.add(glassBand);

  return g;
}

// ---------------------------------------------------------------------------
// 22. 三星堆博物馆新馆 — Sweeping oxidized bronze "Eye of Bronze" wings
// ---------------------------------------------------------------------------
function buildSanxingduiNew(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  addPlinth(g, p, 6.6, 5.0);

  // Stepped earth mound base
  const mound = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.34, 3.2), p.plinth);
  mound.position.y = 0.17;
  g.add(mound);

  // Three soaring angular bronze-and-glass stacked wing shells ("堆列三星")
  const wings: [number, number, number, number, number][] = [
    [-1.85, 0.88, 2.1, 1.12, 0.16],
    [0.05, 1.18, 2.45, 1.56, -0.09],
    [1.92, 0.92, 2.05, 1.18, 0.14],
  ];
  for (const [x, y, w, h, rotZ] of wings) {
    const shell = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2.4), p.accent);
    shell.position.set(x, y, -0.1);
    shell.rotation.z = rotZ;
    g.add(shell);
    const eye = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, h * 0.56, 0.18), p.glass);
    eye.position.set(x, y - 0.08, 1.06);
    eye.rotation.z = rotZ;
    g.add(eye);
  }
  // Sweeping unifying horizontal bronze canopy
  const roof = new THREE.Mesh(new THREE.BoxGeometry(6.15, 0.18, 2.75), p.bronze);
  roof.position.set(0, 1.72, -0.12);
  roof.rotation.z = -0.04;
  g.add(roof);

  return g;
}

// ---------------------------------------------------------------------------
// 23. 陕西历史博物馆 — Zhang Jinqiu's Tang dynasty "中央殿堂、四隅崇楼"
// ---------------------------------------------------------------------------
function buildShaanxiHistory(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  const isEng = p.parchment.roughness > 0.85;
  addPlinth(g, p, 6.6, 5.8);

  const tangTile = isEng ? p.roof : new THREE.MeshStandardMaterial({ color: 0x4a5056, roughness: 0.68 });
  const whiteWall = isEng ? p.whitePanel : new THREE.MeshStandardMaterial({ color: 0xeae6dc, roughness: 0.82 });
  const wood = isEng ? p.terracotta : new THREE.MeshStandardMaterial({ color: 0x6d3b32, roughness: 0.68 });

  const terrace = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.28, 4.6), p.plinth);
  terrace.position.y = 0.14;
  g.add(terrace);

  // Central Tang grand hall
  const core = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.12, 1.75), whiteWall);
  core.position.set(0, 0.84, -0.15);
  g.add(core);
  for (let i = -3; i <= 3; i++) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.96, 8), wood);
    col.position.set(i * 0.32, 0.78, 0.76);
    g.add(col);
  }
  const cRoof1 = createHipRoof(2.85, 0.42, 2.25, tangTile);
  cRoof1.position.set(0, 1.38, -0.15);
  g.add(cRoof1);
  const cTop = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.28, 1.25), whiteWall);
  cTop.position.set(0, 1.72, -0.15);
  g.add(cTop);
  const cRoof2 = createHipRoof(2.25, 0.56, 1.75, tangTile);
  cRoof2.position.set(0, 1.88, -0.15);
  g.add(cRoof2);

  // Four iconic corner pavilions (四隅崇楼)
  for (const [cx, cz] of [[-2.05, -1.55], [2.05, -1.55], [-2.05, 1.35], [2.05, 1.35]]) {
    const tw = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.98, 1.05), whiteWall);
    tw.position.set(cx, 0.77, cz);
    g.add(tw);
    const tr = createHipRoof(1.38, 0.52, 1.38, tangTile);
    tr.position.set(cx, 1.26, cz);
    g.add(tr);
  }

  // Connecting low cloister corridors
  const corrW = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.56, 2.1), whiteWall);
  corrW.position.set(-2.05, 0.56, -0.1);
  const corrE = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.56, 2.1), whiteWall);
  corrE.position.set(2.05, 0.56, -0.1);
  const corrN = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.56, 0.52), whiteWall);
  corrN.position.set(0, 0.56, -1.55);
  g.add(corrW, corrE, corrN);
  return g;
}

// ---------------------------------------------------------------------------
// 24. 殷墟博物馆新馆 — "鼎立大地" bronze square vessel & oracle inscription lintel
// ---------------------------------------------------------------------------
function buildYinxuNew(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  const isEng = p.parchment.roughness > 0.85;
  addPlinth(g, p, 6.8, 5.8);

  const bronzeWall = isEng ? p.accent : new THREE.MeshStandardMaterial({ color: 0x5a4937, roughness: 0.48, metalness: 0.45 });
  const grass = isEng ? p.plinth : new THREE.MeshStandardMaterial({ color: 0x5f6e4c, roughness: 0.92 });
  const poolMat = isEng ? p.water : new THREE.MeshStandardMaterial({ color: 0x3f5456, roughness: 0.16, metalness: 0.25 });

  // Sunken reflecting pool
  const pool = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.08, 4.9), poolMat);
  pool.position.y = 0.04;
  pool.userData.noEdges = true;
  g.add(pool);

  // Subtle green earth berm
  const mound = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.22, 1.3), grass);
  mound.position.set(0, 0.11, -2.0);
  g.add(mound);

  // Recessed shadow base + colossal square bronze ding body
  const base = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.28, 3.2), p.glass);
  base.position.set(0, 0.24, -0.15);
  g.add(base);
  const body = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.05, 3.7), bronzeWall);
  body.position.set(0, 0.88, -0.15);
  g.add(body);

  // Vertical bronze louvered screen ribs
  for (let i = -8; i <= 8; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.96, 0.14), p.gold);
    fin.position.set(i * 0.28, 0.88, 1.74);
    fin.userData.noEdges = true;
    g.add(fin);
  }

  // Oracle-bone inscription portal lintel ("大邑商")
  const lintelMat = isEng
    ? p.bronze
    : new THREE.MeshStandardMaterial({ map: makeInscriptionTexture('大邑商'), roughness: 0.45 });
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.36, 0.18), lintelMat);
  lintel.position.set(0, 0.96, 1.76);
  g.add(lintel);

  return g;
}

// ---------------------------------------------------------------------------
// 25. 良渚博物院 — David Chipperfield's 4 travertine parallel bars on wetland
// ---------------------------------------------------------------------------
function buildLiangzhuMuseum(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  const isEng = p.parchment.roughness > 0.85;
  addPlinth(g, p, 6.6, 5.4);

  const travMat = isEng
    ? p.parchment
    : new THREE.MeshStandardMaterial({ map: makeTravertineTexture(), roughness: 0.78 });
  const pool = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.08, 4.6), p.water);
  pool.position.y = 0.04;
  pool.userData.noEdges = true;
  g.add(pool);

  // 4 signature parallel travertine bars floating across water with open-air courtyards
  const bars: [number, number, number, number, number][] = [
    [-1.65, 3.8, 0.78, 0.72, 0.02],
    [-0.55, 4.95, 1.08, 0.72, -0.02],
    [0.55, 4.4, 0.88, 0.72, 0.015],
    [1.65, 3.3, 0.68, 0.72, -0.018],
  ];
  for (const [zOff, len, h, d, rotY] of bars) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(len, h, d), travMat);
    bar.position.set(0, h / 2 + 0.08, zOff);
    bar.rotation.y = rotY;
    g.add(bar);
    // Deep recessed courtyard glazing
    const glass = new THREE.Mesh(new THREE.BoxGeometry(len * 0.25, h * 0.75, d + 0.04), p.glass);
    glass.position.set(len * 0.14, h / 2 + 0.06, zOff);
    glass.rotation.y = rotY;
    g.add(glass);
  }
  return g;
}

// ---------------------------------------------------------------------------
// 26. 敦煌莫高窟九层楼 — Red timber 9-story cliffside pagoda against sandstone strata
// ---------------------------------------------------------------------------
function buildMogao9Floor(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  const isEng = p.parchment.roughness > 0.85;
  addPlinth(g, p, 5.8, 5.2);

  const cliffMat = isEng
    ? p.plinth
    : new THREE.MeshStandardMaterial({ map: makeCliffStrataTexture(), roughness: 0.94 });
  const redTimber = isEng ? p.terracotta : new THREE.MeshStandardMaterial({ color: 0xa84432, roughness: 0.68 });
  const greyTile = isEng ? p.accent : new THREE.MeshStandardMaterial({ color: 0x52565a, roughness: 0.72 });

  // Stratified Jiuquan conglomerate cliff wall behind pavilion
  const cliff = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.05, 1.85), cliffMat);
  cliff.position.set(0, 1.52, -0.95);
  g.add(cliff);

  // Flanking small grotto cave niches
  for (const side of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const cave = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.24), p.glass);
      cave.position.set(side * (1.45 + k * 0.62), 0.72 + k * 0.55, 0.02);
      g.add(cave);
    }
  }

  // Nine tapering timber stories crowned by octagonal finial
  let y = 0.08;
  for (let lv = 0; lv < 8; lv++) {
    const t = lv / 7;
    const w = 1.68 - t * 0.72;
    const d = 1.24 - t * 0.48;
    const h = 0.34 - t * 0.06;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lv % 2 === 0 ? redTimber : p.whitePanel);
    body.position.set(0, y + h / 2, 0.25);
    g.add(body);
    const eave = createHipRoof(w + 0.38, 0.14, d + 0.32, greyTile);
    eave.position.set(0, y + h, 0.25);
    g.add(eave);
    y += h + 0.05;
  }
  const spireRoof = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.48, 8), greyTile);
  spireRoof.position.set(0, y + 0.24, 0.25);
  g.add(spireRoof);
  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.28, 8), p.gold);
  finial.position.set(0, y + 0.58, 0.25);
  g.add(finial);

  return g;
}

// ---------------------------------------------------------------------------
// 27. 河南博物院 — Qi Kang's crowned loess-granite truncated pyramid
// ---------------------------------------------------------------------------
function buildHenanMuseum(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  const isEng = p.parchment.roughness > 0.85;
  addPlinth(g, p, 6.2, 6.2);

  const loess = isEng ? p.parchment : new THREE.MeshStandardMaterial({ color: 0xa88154, roughness: 0.78 });
  const bronzeDou = isEng ? p.accent : new THREE.MeshStandardMaterial({ color: 0x68523a, roughness: 0.46, metalness: 0.42 });
  const riverGlass = isEng ? p.glass : new THREE.MeshStandardMaterial({ color: 0x7ba9be, roughness: 0.22, metalness: 0.35 });

  // Truncated pyramid body
  const pyrGeo = new THREE.CylinderGeometry(1.02, 2.42, 2.15, 4);
  pyrGeo.rotateY(Math.PI / 4);
  const pyr = new THREE.Mesh(pyrGeo, loess);
  pyr.position.y = 1.08;
  g.add(pyr);

  // Signature pale-blue "Yellow River" slanted lightwell skylight ribbon
  const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.56, 2.22, 0.16), riverGlass);
  ribbon.position.set(0, 1.08, 1.18);
  ribbon.rotation.x = -0.42;
  g.add(ribbon);

  // Bronze inverted-trapezoid "方斗" crown cap with golden trim
  const douGeo = new THREE.CylinderGeometry(1.18, 0.86, 0.58, 4);
  douGeo.rotateY(Math.PI / 4);
  const dou = new THREE.Mesh(douGeo, bronzeDou);
  dou.position.y = 2.42;
  g.add(dou);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.09, 1.68), p.gold);
  cap.position.y = 2.74;
  g.add(cap);

  // Subtle four low corner plaza piers (≤24% height, echoing the nine-grid plaza)
  for (const [ox, oz] of [[-2.1, -2.1], [2.1, -2.1], [-2.1, 2.1], [2.1, 2.1]]) {
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.44, 0.52, 4), loess);
    pier.rotation.y = Math.PI / 4;
    pier.position.set(ox, 0.26, oz);
    g.add(pier);
  }
  return g;
}

// ---------------------------------------------------------------------------
// 28. 湖北省博物馆 — Chu-style 72° canted high podium & deep slate-blue overhanging roof
// ---------------------------------------------------------------------------
function buildHubeiMuseum(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  const isEng = p.parchment.roughness > 0.85;
  addPlinth(g, p, 6.6, 5.4);

  const slateTile = isEng ? p.roof : new THREE.MeshStandardMaterial({ color: 0x354856, roughness: 0.48, metalness: 0.16 });
  const lacquerWood = isEng ? p.terracotta : new THREE.MeshStandardMaterial({ color: 0x362925, roughness: 0.65 });
  const vermilion = isEng ? p.accent : new THREE.MeshStandardMaterial({ color: 0x8f2f28, roughness: 0.62 });

  // Two-tier sloped Chu ceremonial platform
  const tier1 = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.3, 4.1), p.plinth);
  tier1.position.y = 0.15;
  g.add(tier1);
  const tier2 = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.34, 3.1), p.concrete);
  tier2.position.y = 0.46;
  g.add(tier2);

  // Main Chu timber hall with deep sweeping overhangs
  const core = new THREE.Mesh(new THREE.BoxGeometry(3.45, 1.05, 1.95), p.parchment);
  core.position.y = 1.15;
  g.add(core);
  const gate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 2.02), vermilion);
  gate.position.y = 0.98;
  g.add(gate);
  for (let i = -4; i <= 4; i++) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 1.02, 8), lacquerWood);
    col.position.set(i * 0.4, 1.14, 1.05);
    g.add(col);
  }
  const eave1 = createHipRoof(4.95, 0.52, 3.35, slateTile);
  eave1.position.y = 1.66;
  g.add(eave1);
  const eave2 = createHipRoof(3.85, 0.66, 2.45, slateTile);
  eave2.position.y = 2.15;
  g.add(eave2);

  // Flanking bronze-chime wing pavilions
  for (const sx of [-2.4, 2.4]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 1.55), p.parchment);
    w.position.set(sx, 0.68, 0.25);
    g.add(w);
    const wr = createHipRoof(1.32, 0.36, 1.9, slateTile);
    wr.position.set(sx, 1.04, 0.25);
    g.add(wr);
  }
  return g;
}

/**
 * Picks the exact architectural model preset from museum ID or building_style metadata.
 */
export function resolveMuseumModelPreset(
  id: string,
  buildingStyle?: string | null,
  category?: string | null
): string {
  const key = id.toLowerCase();
  if (key.includes('shaanxi-history')) return 'cn-shaanxi-history';
  if (key.includes('yinxu')) return 'cn-yinxu-new';
  if (key.includes('liangzhu')) return 'cn-liangzhu-museum';
  if (key.includes('mogao') || key.includes('dunhuang-academy')) return 'cn-mogao-9floor';
  if (key.includes('henan-museum')) return 'cn-henan-museum';
  if (key.includes('hubei-provincial')) return 'cn-hubei-museum';
  if (key.includes('forbidden') || key.includes('palace-museum-bj') || key === 'cn-gugong') return 'cn-forbidden-city';
  if (key.includes('national-museum-of-china')) return 'cn-national-museum';
  if (key.includes('shanghai-museum')) return 'cn-shanghai-museum';
  if (key.includes('suzhou-museum')) return 'cn-suzhou-museum';
  if (key.includes('nanjing-museum')) return 'cn-nanjing-museum';
  if (key.includes('jingdezhen') && key.includes('kiln')) return 'cn-jingdezhen-kiln';
  if (key.includes('guangdong-museum')) return 'cn-guangdong-museum';
  if (key.includes('sanxingdui')) return 'cn-sanxingdui-new';
  if (key.includes('hk-palace') || key === 'hong-kong-palace-museum') return 'hk-palace-museum';
  if (key.includes('m-plus') || key.includes('mplus')) return 'hk-m-plus';
  if (key.includes('space-museum') && key.startsWith('hk')) return 'hk-space-museum';
  if (key.includes('hk-art-museum') || key === 'hong-kong-museum-of-art') return 'hk-art-museum';
  if (key.includes('heritage-museum') && key.startsWith('hk')) return 'hk-heritage-museum';
  if (key.includes('macao-science') || key.includes('macau-science')) return 'mo-science-center';
  if (key.includes('macao-museum') || key.includes('macau-museum')) return 'mo-macao-museum';
  if (key.includes('grand-prix')) return 'mo-grand-prix';
  if (key.includes('national-palace-museum-south') || key.includes('npm-south')) return 'tw-npm-south';
  if (key.includes('national-palace-museum') || key.includes('npm-north')) return 'tw-npm-north';
  if (key.includes('lanyang')) return 'tw-lanyang';
  if (key.includes('chimei')) return 'tw-chimei';
  if (key.includes('tainan-art-museum-2') || key.includes('tainan-art-2') || key.includes('tnam-2'))
    return 'tw-tainan-art-2';
  if (key.includes('asia-university') || key.includes('asia-modern')) return 'tw-asia-modern';

  const text = `${buildingStyle || ''} ${category || ''}`;
  if (/宫殿|合院|闽南|古厝|书院|传统|中式|祠堂|寺|庙|燕尾/.test(text))
    return 'hk-heritage-museum';
  if (/红砖|洋楼|殖民|维多利亚|骑楼|葡式|巴洛克|教堂|炮台|堡垒/.test(text))
    return 'typology-colonial-brick';
  if (/圆顶|新古典|日治|希腊|罗马|对称|古典/.test(text))
    return 'typology-japanese-dome';
  if (/海洋|波浪|船|码头|灯塔|海事|水岸|曲线|玻璃穹/.test(text))
    return 'typology-coastal-wave';
  if (/工厂|仓库|铁路|烟囱|工业|酒厂|盐|糖|窑|矿|特区/.test(text))
    return 'typology-industrial-loft';
  return 'typology-modern-pavilion';
}

export const LANDMARK_PRESETS = [
  'cn-forbidden-city',
  'cn-national-museum',
  'cn-shaanxi-history',
  'cn-henan-museum',
  'cn-yinxu-new',
  'cn-hubei-museum',
  'cn-shanghai-museum',
  'cn-suzhou-museum',
  'cn-nanjing-museum',
  'cn-liangzhu-museum',
  'cn-jingdezhen-kiln',
  'cn-guangdong-museum',
  'cn-sanxingdui-new',
  'cn-mogao-9floor',
  'tw-npm-north',
  'tw-npm-south',
  'hk-palace-museum',
  'hk-m-plus',
  'hk-space-museum',
  'hk-art-museum',
  'hk-heritage-museum',
  'mo-science-center',
  'mo-macao-museum',
  'mo-grand-prix',
  'tw-lanyang',
  'tw-chimei',
  'tw-tainan-art-2',
  'tw-asia-modern',
] as const;

export function buildMuseumArchitecturalModel(
  preset: string,
  style: ModelRenderStyle,
  region: RegionKey
): THREE.Group {
  const palette = createPalette(style, region);

  let group: THREE.Group;
  switch (preset) {
    case 'cn-shaanxi-history':
      group = buildShaanxiHistory(palette);
      break;
    case 'cn-yinxu-new':
      group = buildYinxuNew(palette);
      break;
    case 'cn-liangzhu-museum':
      group = buildLiangzhuMuseum(palette);
      break;
    case 'cn-mogao-9floor':
      group = buildMogao9Floor(palette);
      break;
    case 'cn-henan-museum':
      group = buildHenanMuseum(palette);
      break;
    case 'cn-hubei-museum':
      group = buildHubeiMuseum(palette);
      break;
    case 'cn-forbidden-city':
      group = buildForbiddenCity(palette);
      break;
    case 'cn-national-museum':
      group = buildNationalMuseum(palette);
      break;
    case 'cn-shanghai-museum':
      group = buildShanghaiMuseum(palette);
      break;
    case 'cn-suzhou-museum':
      group = buildSuzhouMuseum(palette);
      break;
    case 'cn-nanjing-museum':
      group = buildNanjingMuseum(palette);
      break;
    case 'cn-jingdezhen-kiln':
      group = buildJingdezhenKiln(palette);
      break;
    case 'cn-guangdong-museum':
      group = buildGuangdongMuseum(palette);
      break;
    case 'cn-sanxingdui-new':
      group = buildSanxingduiNew(palette);
      break;
    case 'hk-palace-museum':
      group = buildHKPalaceMuseum(palette);
      break;
    case 'hk-m-plus':
      group = buildHKMPlus(palette);
      break;
    case 'hk-space-museum':
      group = buildHKSpaceMuseum(palette);
      break;
    case 'hk-art-museum':
      group = buildHKArtMuseum(palette);
      break;
    case 'hk-heritage-museum':
      group = buildHKHeritageMuseum(palette);
      break;
    case 'mo-science-center':
      group = buildMacaoScienceCenter(palette);
      break;
    case 'mo-macao-museum':
      group = buildMacaoMuseum(palette);
      break;
    case 'mo-grand-prix':
      group = buildMacaoGrandPrix(palette);
      break;
    case 'tw-npm-north':
      group = buildTWPalaceNorth(palette);
      break;
    case 'tw-npm-south':
      group = buildTWPalaceSouth(palette);
      break;
    case 'tw-lanyang':
      group = buildTWLanyang(palette);
      break;
    case 'tw-chimei':
      group = buildTWChimei(palette);
      break;
    case 'tw-tainan-art-2':
      group = buildTWTainanArt2(palette);
      break;
    case 'tw-asia-modern':
      group = buildTWAsiaModern(palette);
      break;
    case 'typology-colonial-brick':
      group = buildTypologyColonialBrick(palette);
      break;
    case 'typology-japanese-dome':
      group = buildTypologyJapaneseDome(palette);
      break;
    case 'typology-coastal-wave':
      group = buildTypologyCoastalWave(palette);
      break;
    case 'typology-industrial-loft':
      group = buildTypologyIndustrialLoft(palette);
      break;
    default:
      group = buildTypologyModernPavilion(palette);
      break;
  }

  applyCopperplateEdges(
    group,
    palette.edgeColor,
    style === 'engraving' ? 0.44 : 0.2,
    style === 'engraving' ? 24 : 30
  );
  return group;
}
