import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  AtlasFocusMode,
  AtlasGeoJSON,
  ChinaAtlasGeoJSON,
  GeoFeature,
  MuseumRecord,
} from '../types/museum';
import {
  CHINA_CAMERA_PRESETS,
  MACRO_COLORS,
  chinaLngLatToWorld,
  projectDistrictScaled,
  ringArea,
} from '../utils/geo';
import { createParchmentCanvasTexture, createSeaChartCanvasTexture } from '../utils/etchingTexture';
import { atlasAudio } from '../utils/audio';
import {
  createShanShuiMistPlane,
  createSilkSeaChartMaterial,
  disposeSceneResources,
} from '../three/InkShaders';

interface CartographicAtlas3DProps {
  chinaGeo: ChinaAtlasGeoJSON | null;
  detailGeo: AtlasGeoJSON | null;
  museums: MuseumRecord[];
  focus: AtlasFocusMode;
  onFocusChange: (next: AtlasFocusMode) => void;
  onSelectMuseum: (museum: MuseumRecord) => void;
  activeCategory: string;
  gradeFilter: string;
  searchQuery: string;
  suspended?: boolean;
}

type SceneMode = 'mainland' | 'hong_kong' | 'macau' | 'taiwan';

interface HoveredTip {
  museum: MuseumRecord;
  x: number;
  y: number;
}

interface HoveredProvince {
  name: string;
  macro: string;
  adcode: string;
  count: number;
}

interface LabelSpec {
  text: string;
  sub: string;
  lng: number;
  lat: number;
  kind: 'sea' | 'coast' | 'region' | 'city';
}

interface ProvinceEntry {
  name: string;
  adcode: string;
  macro: string;
  meshes: THREE.Mesh[];
  lines: THREE.Line[];
  activeTopMat: THREE.MeshStandardMaterial;
  dimTopMat: THREE.MeshStandardMaterial;
  activeSideMat: THREE.MeshStandardMaterial;
  dimSideMat: THREE.MeshStandardMaterial;
  activeLineMat: THREE.LineBasicMaterial;
  dimLineMat: THREE.LineBasicMaterial;
  baseDepth: number;
  currentScaleY: number;
  targetScaleY: number;
  isActive: boolean;
}

interface PinSlot {
  museum: MuseumRecord;
  x: number;
  z: number;
  baseY: number;
  targetBaseY: number;
  stemH: number;
  colorHex: number;
  isLandmark: boolean;
  visible: boolean;
  stemIndex: number;
  seed: number;
  scaleFactor: number;
}

interface PinPool {
  capacityRegular: number;
  capacityLandmark: number;
  capacityStem: number;
  regularMesh: THREE.InstancedMesh;
  landmarkMesh: THREE.InstancedMesh;
  stemMesh: THREE.InstancedMesh;
  regularHitMesh: THREE.InstancedMesh;
  landmarkHitMesh: THREE.InstancedMesh;
  regularSlots: PinSlot[];
  landmarkSlots: PinSlot[];
  regularGeo: THREE.BufferGeometry;
  landmarkGeo: THREE.BufferGeometry;
  stemGeo: THREE.BufferGeometry;
  hitGeo: THREE.BufferGeometry;
  regularMat: THREE.MeshStandardMaterial;
  landmarkMat: THREE.MeshStandardMaterial;
  stemMat: THREE.MeshBasicMaterial;
  hitMat: THREE.MeshBasicMaterial;
}

interface HoverHalo {
  group: THREE.Group;
  innerRing: THREE.Mesh;
  outerRing: THREE.Mesh;
  coreDisc: THREE.Mesh;
  innerMat: THREE.MeshBasicMaterial;
  outerMat: THREE.MeshBasicMaterial;
  coreMat: THREE.MeshBasicMaterial;
}

interface SceneRuntime {
  sceneMode: SceneMode;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  pinsGroup: THREE.Group;
  projectFn: (lng: number, lat: number) => [number, number];
  provinceMeshes: THREE.Mesh[];
  provincesByName: Map<string, ProvinceEntry>;
  hoverLineMat: THREE.LineBasicMaterial;
  riverRefs: { line: THREE.Line; chinaY: number; macroY: number; targetY: number }[];
  ridgeGroup: THREE.Group | null;
  ridgeChinaY: number;
  ridgeMacroY: number;
  ridgeTargetY: number;
  flyTo: { active: boolean; pos: THREE.Vector3; target: THREE.Vector3 };
  pinPool: PinPool | null;
  pinsRef: {
    museumsRef: MuseumRecord[] | null;
    baseElevation: number;
    dirtyElevation: boolean;
    dirtyHover: boolean;
  };
  hoveredPin: { isLandmark: boolean; index: number } | null;
  hoveredProvinceName: string | null;
  halo: HoverHalo;
  applyFocusState: (nextFocus: AtlasFocusMode, animateCamera: boolean) => void;
  wakeRender: () => void;
  syncSuspended: () => void;
  setLabelAnchors: (specs: LabelSpec[]) => void;
  updatePinPool: (
    museums: MuseumRecord[],
    nextFocus: AtlasFocusMode,
    activeCategory: string,
    gradeFilter: string,
    searchQuery: string
  ) => void;
}

const MAINLAND_BASE_DEPTH = 0.42;
const ACTIVE_FRAME_MS = 24; // ~41 FPS max during interaction/animation
const IDLE_FRAME_MS = 76; // ~13 FPS (>= 72ms) when completely idle
const MACRO_LEGEND_KEYS = ['华北', '东北', '华东', '华中', '华南', '西南', '西北'] as const;

function getSceneMode(focus: AtlasFocusMode): SceneMode {
  return focus === 'hong_kong' || focus === 'macau' || focus === 'taiwan' ? focus : 'mainland';
}

function getAdaptiveDpr(): number {
  const isTouchOrSmall =
    window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 820;
  return Math.min(window.devicePixelRatio || 1, isTouchOrSmall ? 1.2 : 1.5);
}

function buildShapes(
  polygons: number[][][][],
  projectFn: (lng: number, lat: number) => [number, number],
  minArea = 0.00001
): THREE.Shape[] {
  const shapes: THREE.Shape[] = [];
  for (const poly of polygons) {
    if (!poly || !poly[0] || poly[0].length < 4) continue;
    const outer = poly[0];
    if (ringArea(outer) < minArea) continue;
    const shape = new THREE.Shape();
    outer.forEach(([lng, lat], idx) => {
      const [wx, wz] = projectFn(lng, lat);
      if (idx === 0) shape.moveTo(wx, -wz);
      else shape.lineTo(wx, -wz);
    });
    shape.closePath();

    for (let h = 1; h < poly.length; h++) {
      const ring = poly[h];
      if (!ring || ring.length < 4) continue;
      const hole = new THREE.Path();
      ring.forEach(([lng, lat], idx) => {
        const [wx, wz] = projectFn(lng, lat);
        if (idx === 0) hole.moveTo(wx, -wz);
        else hole.lineTo(wx, -wz);
      });
      hole.closePath();
      shape.holes.push(hole);
    }
    shapes.push(shape);
  }
  return shapes;
}

function addDetailExtrusion(
  parent: THREE.Group,
  features: GeoFeature[],
  projectFn: (lng: number, lat: number) => [number, number],
  depth: number,
  topMat: THREE.Material,
  sideMat: THREE.Material,
  edgeColor: number,
  edgeOpacity: number
) {
  const lineMat = new THREE.LineBasicMaterial({ color: edgeColor, transparent: true, opacity: edgeOpacity });
  for (const feat of features) {
    const shapes = buildShapes(feat.polygons, projectFn, feat.admin === 'Macau S.A.R' ? 0 : 0.000005);
    for (const shape of shapes) {
      const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, [topMat, sideMat]);
      mesh.receiveShadow = true;
      mesh.castShadow = depth > 0.14;
      parent.add(mesh);

      const pts = shape.getPoints(Math.min(shape.curves.length * 2, 160));
      const linePts = pts.map((p) => new THREE.Vector3(p.x, depth + 0.015, -p.y));
      if (linePts.length > 2) {
        linePts.push(linePts[0].clone());
        parent.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(linePts), lineMat));
      }
    }
  }
}

/** Subtle low-profile shan-shui stepped mountain ridges (soft 7-sided layered hills) */
function addSculptedMountains(
  parent: THREE.Group,
  peaks: [number, number, number, number][],
  projectFn: (lng: number, lat: number) => [number, number],
  mat: THREE.Material,
  edgeColor: number,
  baseY: number
) {
  const eMat = new THREE.LineBasicMaterial({ color: edgeColor, transparent: true, opacity: 0.14 });
  for (const [lng, lat, r, h] of peaks) {
    const [x, z] = projectFn(lng, lat);
    const angle = lng * 0.55 + lat * 0.35;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    // Primary soft elongated ridge + two overlapping stepped shoulder mounds
    const cluster: [number, number, number, number, number][] = [
      [0, 0, r * 1.18, h, 1.55],
      [cosA * r * 0.72, sinA * r * 0.72, r * 0.85, h * 0.68, 1.38],
      [-cosA * r * 0.68, -sinA * r * 0.68, r * 0.74, h * 0.54, 1.32],
    ];

    for (const [ox, oz, cr, ch, stretch] of cluster) {
      const geo = new THREE.ConeGeometry(cr, ch, 7);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x + ox, baseY + ch * 0.44, z + oz);
      m.rotation.y = angle + ox * 0.4;
      m.scale.set(stretch, 1, 0.76);
      m.receiveShadow = true;
      parent.add(m);
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 24), eMat));
    }
  }
}

function getLabelSpecsForFocus(focus: AtlasFocusMode): LabelSpec[] {
  if (focus === 'hong_kong') {
    return [
      { text: '维多利亚港', sub: 'VICTORIA HARBOUR', lng: 114.08, lat: 22.3, kind: 'sea' },
      { text: '九龙半岛', sub: 'KOWLOON', lng: 114.27, lat: 22.36, kind: 'coast' },
      { text: '香港岛', sub: 'HK ISLAND', lng: 114.16, lat: 22.18, kind: 'coast' },
      { text: '大屿山', sub: 'LANTAU', lng: 113.94, lat: 22.26, kind: 'city' },
      { text: '新界', sub: 'NEW TERRITORIES', lng: 114.12, lat: 22.46, kind: 'coast' },
    ];
  }
  if (focus === 'macau') {
    return [
      { text: '澳门半岛', sub: 'MACAU PENINSULA', lng: 113.545, lat: 22.198, kind: 'region' },
      { text: '氹仔', sub: 'TAIPA', lng: 113.558, lat: 22.155, kind: 'coast' },
      { text: '路氹', sub: 'COTAI', lng: 113.562, lat: 22.14, kind: 'city' },
      { text: '路环', sub: 'COLOANE', lng: 113.562, lat: 22.122, kind: 'coast' },
    ];
  }
  if (focus === 'taiwan') {
    return [
      { text: '台北', sub: 'TAIPEI', lng: 121.56, lat: 25.08, kind: 'region' },
      { text: '宜兰', sub: 'YILAN', lng: 121.77, lat: 24.75, kind: 'city' },
      { text: '台中', sub: 'TAICHUNG', lng: 120.67, lat: 24.16, kind: 'city' },
      { text: '台南', sub: 'TAINAN', lng: 120.21, lat: 23.0, kind: 'city' },
      { text: '高雄', sub: 'KAOHSIUNG', lng: 120.31, lat: 22.63, kind: 'city' },
      { text: '台东', sub: 'TAITUNG', lng: 121.15, lat: 22.76, kind: 'city' },
      { text: '花莲', sub: 'HUALIEN', lng: 121.6, lat: 23.98, kind: 'city' },
      { text: '澎湖', sub: 'PENGHU', lng: 119.58, lat: 23.56, kind: 'city' },
      { text: '金门', sub: 'KINMEN', lng: 118.38, lat: 24.44, kind: 'city' },
    ];
  }
  if (focus === 'china') {
    // National overview: macro-region labels + HK/MO + Taiwan + seas only (zero city collisions)
    return [
      { text: '华北', sub: 'NORTH', lng: 113.8, lat: 41.2, kind: 'region' },
      { text: '东北', sub: 'NORTHEAST', lng: 125.8, lat: 45.2, kind: 'region' },
      { text: '华东', sub: 'EAST', lng: 121.8, lat: 32.0, kind: 'region' },
      { text: '华中', sub: 'CENTRAL', lng: 112.6, lat: 30.8, kind: 'region' },
      { text: '华南', sub: 'SOUTH', lng: 110.2, lat: 23.0, kind: 'region' },
      { text: '西南', sub: 'SOUTHWEST', lng: 98.0, lat: 29.6, kind: 'region' },
      { text: '西北', sub: 'NORTHWEST', lng: 93.8, lat: 39.2, kind: 'region' },
      { text: '东海', sub: 'EAST CHINA SEA', lng: 126.2, lat: 28.8, kind: 'sea' },
      { text: '南海', sub: 'SOUTH CHINA SEA', lng: 115.6, lat: 18.8, kind: 'sea' },
      { text: '台湾', sub: 'TAIWAN', lng: 123.0, lat: 23.6, kind: 'city' },
      { text: '港澳', sub: 'HK · MO', lng: 114.2, lat: 21.0, kind: 'city' },
    ];
  }
  // Zoomed macro-region views: crisp city & sea labels inside the active region only
  if (focus === '华北') {
    return [
      { text: '北京', sub: 'BEIJING', lng: 116.2, lat: 40.3, kind: 'city' },
      { text: '天津', sub: 'TIANJIN', lng: 118.2, lat: 38.7, kind: 'city' },
      { text: '石家庄', sub: 'SHIJIAZHUANG', lng: 114.5, lat: 37.9, kind: 'city' },
      { text: '太原', sub: 'TAIYUAN', lng: 112.3, lat: 37.8, kind: 'city' },
      { text: '呼和浩特', sub: 'HOHHOT', lng: 111.7, lat: 40.9, kind: 'city' },
    ];
  }
  if (focus === '东北') {
    return [
      { text: '哈尔滨', sub: 'HARBIN', lng: 126.6, lat: 45.8, kind: 'city' },
      { text: '长春', sub: 'CHANGCHUN', lng: 125.3, lat: 43.9, kind: 'city' },
      { text: '沈阳', sub: 'SHENYANG', lng: 123.4, lat: 41.8, kind: 'city' },
      { text: '大连', sub: 'DALIAN', lng: 121.6, lat: 38.9, kind: 'city' },
    ];
  }
  if (focus === '华东') {
    return [
      { text: '济南', sub: 'JINAN', lng: 116.6, lat: 36.8, kind: 'city' },
      { text: '青岛', sub: 'QINGDAO', lng: 121.2, lat: 36.2, kind: 'city' },
      { text: '南京', sub: 'NANJING', lng: 117.0, lat: 32.5, kind: 'city' },
      { text: '苏州', sub: 'SUZHOU', lng: 121.0, lat: 33.1, kind: 'city' },
      { text: '上海', sub: 'SHANGHAI', lng: 123.3, lat: 31.0, kind: 'city' },
      { text: '杭州', sub: 'HANGZHOU', lng: 120.2, lat: 29.2, kind: 'city' },
      { text: '南昌', sub: 'NANCHANG', lng: 115.6, lat: 28.1, kind: 'city' },
      { text: '福州', sub: 'FUZHOU', lng: 120.0, lat: 26.2, kind: 'city' },
      { text: '厦门', sub: 'XIAMEN', lng: 119.3, lat: 24.3, kind: 'city' },
      { text: '东海', sub: 'EAST CHINA SEA', lng: 125.8, lat: 29.2, kind: 'sea' },
    ];
  }
  if (focus === '华中') {
    return [
      { text: '洛阳', sub: 'LUOYANG', lng: 111.4, lat: 34.5, kind: 'city' },
      { text: '郑州', sub: 'ZHENGZHOU', lng: 114.4, lat: 34.8, kind: 'city' },
      { text: '武汉', sub: 'WUHAN', lng: 114.3, lat: 30.6, kind: 'city' },
      { text: '长沙', sub: 'CHANGSHA', lng: 113.0, lat: 28.1, kind: 'city' },
    ];
  }
  if (focus === '华南') {
    return [
      { text: '南宁', sub: 'NANNING', lng: 108.3, lat: 22.8, kind: 'city' },
      { text: '广州', sub: 'GUANGZHOU', lng: 112.8, lat: 23.6, kind: 'city' },
      { text: '深圳', sub: 'SHENZHEN', lng: 114.9, lat: 22.5, kind: 'city' },
      { text: '海口', sub: 'HAIKOU', lng: 110.3, lat: 20.0, kind: 'city' },
      { text: '港澳', sub: 'HK · MO', lng: 114.1, lat: 20.9, kind: 'city' },
      { text: '南海', sub: 'SOUTH CHINA SEA', lng: 116.0, lat: 16.5, kind: 'sea' },
    ];
  }
  if (focus === '西南') {
    return [
      { text: '成都', sub: 'CHENGDU', lng: 104.0, lat: 30.8, kind: 'city' },
      { text: '重庆', sub: 'CHONGQING', lng: 106.7, lat: 29.5, kind: 'city' },
      { text: '贵阳', sub: 'GUIYANG', lng: 106.7, lat: 26.5, kind: 'city' },
      { text: '昆明', sub: 'KUNMING', lng: 102.7, lat: 24.9, kind: 'city' },
      { text: '拉萨', sub: 'LHASA', lng: 91.1, lat: 29.6, kind: 'city' },
    ];
  }
  return [
    { text: '西安', sub: 'XI’AN', lng: 108.9, lat: 34.3, kind: 'city' },
    { text: '银川', sub: 'YINCHUAN', lng: 106.2, lat: 38.5, kind: 'city' },
    { text: '兰州', sub: 'LANZHOU', lng: 103.8, lat: 35.8, kind: 'city' },
    { text: '西宁', sub: 'XINING', lng: 100.8, lat: 36.9, kind: 'city' },
    { text: '敦煌', sub: 'DUNHUANG', lng: 94.7, lat: 40.1, kind: 'city' },
    { text: '乌鲁木齐', sub: 'URUMQI', lng: 87.6, lat: 43.8, kind: 'city' },
  ];
}

function disposePinPool(pinsGroup: THREE.Group, pool: PinPool | null) {
  if (!pool) return;
  pinsGroup.remove(pool.regularMesh);
  pinsGroup.remove(pool.landmarkMesh);
  pinsGroup.remove(pool.stemMesh);
  pinsGroup.remove(pool.regularHitMesh);
  pinsGroup.remove(pool.landmarkHitMesh);
  pool.regularMesh.dispose();
  pool.landmarkMesh.dispose();
  pool.stemMesh.dispose();
  pool.regularHitMesh.dispose();
  pool.landmarkHitMesh.dispose();
  pool.regularGeo.dispose();
  pool.landmarkGeo.dispose();
  pool.stemGeo.dispose();
  pool.hitGeo.dispose();
  pool.regularMat.dispose();
  pool.landmarkMat.dispose();
  pool.stemMat.dispose();
  pool.hitMat.dispose();
}

function createPinPool(
  pinsGroup: THREE.Group,
  sceneMode: SceneMode,
  regularCap: number,
  landmarkCap: number
): PinPool {
  const isDetail = sceneMode !== 'mainland';
  const capReg = Math.max(1, regularCap);
  const capLand = Math.max(1, landmarkCap);
  const capStem = capReg + capLand;

  const regularGeo = new THREE.SphereGeometry(isDetail ? 0.16 : 0.125, 10, 10);
  const landmarkGeo = new THREE.OctahedronGeometry(isDetail ? 0.28 : 0.24, 0);
  const stemGeo = new THREE.CylinderGeometry(isDetail ? 0.015 : 0.012, isDetail ? 0.015 : 0.012, 1, 5);
  const hitGeo = new THREE.SphereGeometry(isDetail ? 0.46 : 0.36, 8, 8);

  // Pure white base so per-instance color renders exact mineral pigment without multiplying darker
  const regularMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.54,
    metalness: 0.08,
  });
  const landmarkMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.36,
    metalness: 0.18,
    emissive: 0x3b100b,
    emissiveIntensity: 0.22,
  });
  const stemMat = new THREE.MeshBasicMaterial({
    color: 0x4e3c2c,
    transparent: true,
    opacity: 0.44,
  });
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });

  const regularMesh = new THREE.InstancedMesh(regularGeo, regularMat, capReg);
  regularMesh.castShadow = false;
  regularMesh.receiveShadow = false;
  regularMesh.frustumCulled = false;

  const landmarkMesh = new THREE.InstancedMesh(landmarkGeo, landmarkMat, capLand);
  landmarkMesh.castShadow = true;
  landmarkMesh.receiveShadow = false;
  landmarkMesh.frustumCulled = false;

  const stemMesh = new THREE.InstancedMesh(stemGeo, stemMat, capStem);
  stemMesh.castShadow = false;
  stemMesh.receiveShadow = false;
  stemMesh.frustumCulled = false;

  const regularHitMesh = new THREE.InstancedMesh(hitGeo, hitMat, capReg);
  regularHitMesh.visible = false;
  regularHitMesh.frustumCulled = false;

  const landmarkHitMesh = new THREE.InstancedMesh(hitGeo, hitMat, capLand);
  landmarkHitMesh.visible = false;
  landmarkHitMesh.frustumCulled = false;

  regularMesh.count = 0;
  landmarkMesh.count = 0;
  stemMesh.count = 0;
  regularHitMesh.count = 0;
  landmarkHitMesh.count = 0;

  pinsGroup.add(stemMesh);
  pinsGroup.add(regularMesh);
  pinsGroup.add(landmarkMesh);
  pinsGroup.add(regularHitMesh);
  pinsGroup.add(landmarkHitMesh);

  return {
    capacityRegular: capReg,
    capacityLandmark: capLand,
    capacityStem: capStem,
    regularMesh,
    landmarkMesh,
    stemMesh,
    regularHitMesh,
    landmarkHitMesh,
    regularSlots: [],
    landmarkSlots: [],
    regularGeo,
    landmarkGeo,
    stemGeo,
    hitGeo,
    regularMat,
    landmarkMat,
    stemMat,
    hitMat,
  };
}

function createHoverHalo(isDetail: boolean): HoverHalo {
  const s = isDetail ? 1.24 : 1.0;
  const group = new THREE.Group();
  group.visible = false;
  group.renderOrder = 6;

  const innerMat = new THREE.MeshBasicMaterial({
    color: 0x9e3d30,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const outerMat = new THREE.MeshBasicMaterial({
    color: 0xc59f56,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0x9e3d30,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const innerRing = new THREE.Mesh(new THREE.RingGeometry(0.22 * s, 0.31 * s, 40), innerMat);
  innerRing.rotation.x = -Math.PI / 2;

  const outerRing = new THREE.Mesh(new THREE.RingGeometry(0.35 * s, 0.43 * s, 40), outerMat);
  outerRing.rotation.x = -Math.PI / 2;

  const coreDisc = new THREE.Mesh(new THREE.CircleGeometry(0.21 * s, 32), coreMat);
  coreDisc.rotation.x = -Math.PI / 2;

  group.add(coreDisc);
  group.add(innerRing);
  group.add(outerRing);

  return { group, innerRing, outerRing, coreDisc, innerMat, outerMat, coreMat };
}

function matchesFilter(
  m: MuseumRecord,
  focus: AtlasFocusMode,
  activeCategory: string,
  gradeFilter: string,
  normalizedQuery: string
): boolean {
  const isDetail = focus === 'hong_kong' || focus === 'macau' || focus === 'taiwan';
  if (isDetail) {
    if (m.region !== focus) return false;
  } else if (focus !== 'china') {
    if (m.macro_region !== focus) return false;
  }
  if (activeCategory !== '全部' && m.category !== activeCategory) return false;
  if (gradeFilter === 'landmark' && !m.is_replica_landmark) return false;
  if (gradeFilter === 'first_grade' && m.grade !== '国家一级') return false;
  if (normalizedQuery) {
    return (
      m.name_zh.toLowerCase().includes(normalizedQuery) ||
      (m.name_en || '').toLowerCase().includes(normalizedQuery) ||
      (m.province || '').toLowerCase().includes(normalizedQuery) ||
      m.district.toLowerCase().includes(normalizedQuery)
    );
  }
  return true;
}

export const CartographicAtlas3D: React.FC<CartographicAtlas3DProps> = ({
  chinaGeo,
  detailGeo,
  museums,
  focus,
  onFocusChange,
  onSelectMuseum,
  activeCategory,
  gradeFilter,
  searchQuery,
  suspended = false,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const runtimeRef = useRef<SceneRuntime | null>(null);
  const focusRef = useRef<AtlasFocusMode>(focus);
  const suspendedRef = useRef<boolean>(suspended);
  const prevFocusRef = useRef<AtlasFocusMode>(focus);
  const prevSceneModeRef = useRef<SceneMode | null>(null);
  const onSelectRef = useRef(onSelectMuseum);
  const onFocusRef = useRef(onFocusChange);
  const latestDataRef = useRef({
    museums,
    focus,
    activeCategory,
    gradeFilter,
    searchQuery,
  });

  onSelectRef.current = onSelectMuseum;
  onFocusRef.current = onFocusChange;
  focusRef.current = focus;
  suspendedRef.current = suspended;
  latestDataRef.current = { museums, focus, activeCategory, gradeFilter, searchQuery };

  const [hovered, setHovered] = useState<HoveredTip | null>(null);
  const [hoveredProvince, setHoveredProvince] = useState<HoveredProvince | null>(null);
  const [legendExpanded, setLegendExpanded] = useState(false);

  const isDetailInset = focus === 'hong_kong' || focus === 'macau' || focus === 'taiwan';
  const sceneMode = getSceneMode(focus);
  const activeGeo = sceneMode === 'mainland' ? chinaGeo : detailGeo;

  const labelSpecs = useMemo(() => getLabelSpecsForFocus(focus), [focus]);

  const provinceCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of museums) {
      if (!m.province) continue;
      map.set(m.province, (map.get(m.province) || 0) + 1);
    }
    return map;
  }, [museums]);
  const provinceCountsRef = useRef(provinceCounts);
  provinceCountsRef.current = provinceCounts;

  // Effect 1: Heavy scene, WebGLRenderer, terrain & silk sea construction.
  // Strictly decoupled from activeCategory, gradeFilter, searchQuery, museums, and mainland macro-focus changes.
  useEffect(() => {
    const el = mountRef.current;
    if (!el || !activeGeo) return;

    const initialFocus = focusRef.current;
    const isDetail = sceneMode !== 'mainland';
    const width = el.clientWidth || window.innerWidth;
    const height = el.clientHeight || window.innerHeight - 108;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe6e1d1);
    scene.fog = new THREE.FogExp2(0xe6e1d1, isDetail ? 0.014 : 0.0075);

    const camPreset = CHINA_CAMERA_PRESETS[initialFocus] || CHINA_CAMERA_PRESETS.china;
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 240);
    camera.position.set(...camPreset.pos);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(getAdaptiveDpr());
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.03;

    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.12;
    controls.minPolarAngle = 0.18;
    controls.minDistance = 6;
    controls.maxDistance = 72;
    controls.target.set(...camPreset.target);

    // Warm antique gallery daylight
    const hemi = new THREE.HemisphereLight(0xfffcf3, 0xc7beaa, 1.18);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff4da, 1.15);
    sun.position.set(18, 34, 16);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.radius = 2.5;
    const sd = isDetail ? 22 : 34;
    sun.shadow.camera.left = -sd;
    sun.shadow.camera.right = sd;
    sun.shadow.camera.top = sd;
    sun.shadow.camera.bottom = -sd;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 96;
    sun.shadow.bias = -0.0006;
    scene.add(sun);

    // Silk dynamic antique nautical parchment sea plane (retains real coastal shadows & crisp rhumb lines)
    const seaTex = new THREE.CanvasTexture(createSeaChartCanvasTexture(1024));
    seaTex.colorSpace = THREE.SRGBColorSpace;
    seaTex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    const silkSea = createSilkSeaChartMaterial(seaTex, {
      rippleAmp: isDetail ? 0.00072 : 0.00086,
      sheenColor: 0xfff7e2,
      sheenStrength: isDetail ? 0.2 : 0.24,
    });
    const seaSize = isDetail ? 110 : 150;
    const seaMesh = new THREE.Mesh(new THREE.PlaneGeometry(seaSize, seaSize), silkSea.material);
    seaMesh.rotation.x = -Math.PI / 2;
    seaMesh.position.y = -0.01;
    seaMesh.receiveShadow = true;
    scene.add(seaMesh);

    const terrainGroup = new THREE.Group();
    scene.add(terrainGroup);

    const projectFn = (lng: number, lat: number) =>
      isDetail ? projectDistrictScaled(lng, lat, sceneMode) : chinaLngLatToWorld(lng, lat);

    const provinceMeshes: THREE.Mesh[] = [];
    const provincesByName = new Map<string, ProvinceEntry>();
    const riverRefs: { line: THREE.Line; chinaY: number; macroY: number; targetY: number }[] = [];
    let ridgeGroup: THREE.Group | null = null;
    const ridgeChinaY = 0.4;
    const ridgeMacroY = 0.19;

    const hoverLineMat = new THREE.LineBasicMaterial({
      color: 0x9e3d30,
      transparent: true,
      opacity: 0.92,
    });
    const extraLineMats: THREE.LineBasicMaterial[] = [hoverLineMat];

    if (!isDetail && chinaGeo) {
      const topMats = new Map<string, THREE.MeshStandardMaterial>();
      const dimTopMats = new Map<string, THREE.MeshStandardMaterial>();
      const sideMats = new Map<string, THREE.MeshStandardMaterial>();
      const activeLineMats = new Map<string, THREE.LineBasicMaterial>();

      Object.entries(MACRO_COLORS).forEach(([macro, col]) => {
        const tex = new THREE.CanvasTexture(
          createParchmentCanvasTexture(col.wash, 'rgba(62,48,34,0.10)', 512, true)
        );
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(0.18, 0.18);
        topMats.set(macro, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 }));
        dimTopMats.set(
          macro,
          new THREE.MeshStandardMaterial({ map: tex, color: 0xe6dfd1, roughness: 0.96 })
        );
        sideMats.set(macro, new THREE.MeshStandardMaterial({ color: col.side, roughness: 0.92 }));
        const lm = new THREE.LineBasicMaterial({
          color: col.num,
          transparent: true,
          opacity: 0.65,
        });
        activeLineMats.set(macro, lm);
        extraLineMats.push(lm);
      });

      const mutedSide = new THREE.MeshStandardMaterial({ color: 0xc8bfa9, roughness: 0.96 });
      const dimLineMat = new THREE.LineBasicMaterial({
        color: 0x8e806e,
        transparent: true,
        opacity: 0.24,
      });
      extraLineMats.push(dimLineMat);

      for (const prov of chinaGeo.provinces) {
        const isActive = initialFocus === 'china' || prov.macro === initialFocus;
        const initDepth = isActive ? (initialFocus === 'china' ? 0.42 : 0.72) : 0.2;
        const initScaleY = initDepth / MAINLAND_BASE_DEPTH;

        const activeTopMat = topMats.get(prov.macro) || topMats.get('华东')!;
        const dimTopMat = dimTopMats.get(prov.macro) || dimTopMats.get('华东')!;
        const activeSideMat = sideMats.get(prov.macro) || mutedSide;
        const activeLineMat = activeLineMats.get(prov.macro) || activeLineMats.get('华东')!;

        const shapes = buildShapes(
          prov.polygons,
          projectFn,
          prov.name.includes('香港') || prov.name.includes('澳门') ? 0 : 0.002
        );

        const meshes: THREE.Mesh[] = [];
        const lines: THREE.Line[] = [];

        for (const shape of shapes) {
          const geo = new THREE.ExtrudeGeometry(shape, { depth: MAINLAND_BASE_DEPTH, bevelEnabled: false });
          geo.rotateX(-Math.PI / 2);
          const mesh = new THREE.Mesh(
            geo,
            isActive ? [activeTopMat, activeSideMat] : [dimTopMat, mutedSide]
          );
          mesh.scale.y = initScaleY;
          mesh.receiveShadow = true;
          mesh.castShadow = isActive;
          mesh.userData.macroRegion = prov.macro;
          mesh.userData.provinceName = prov.name;
          mesh.userData.provinceAdcode = prov.adcode;
          terrainGroup.add(mesh);
          provinceMeshes.push(mesh);
          meshes.push(mesh);

          const pts = shape.getPoints(Math.min(shape.curves.length * 2, 120));
          const linePts = pts.map((p) => new THREE.Vector3(p.x, 0, -p.y));
          if (linePts.length > 2) {
            linePts.push(linePts[0].clone());
            const line = new THREE.Line(
              new THREE.BufferGeometry().setFromPoints(linePts),
              isActive ? activeLineMat : dimLineMat
            );
            line.position.y = initDepth + 0.018;
            terrainGroup.add(line);
            lines.push(line);
          }
        }

        provincesByName.set(prov.name, {
          name: prov.name,
          adcode: prov.adcode,
          macro: prov.macro,
          meshes,
          lines,
          activeTopMat,
          dimTopMat,
          activeSideMat,
          dimSideMat: mutedSide,
          activeLineMat,
          dimLineMat,
          baseDepth: MAINLAND_BASE_DEPTH,
          currentScaleY: initScaleY,
          targetScaleY: initScaleY,
          isActive,
        });
      }

      // South China Sea dashed maritime line from DataV
      const dashMat = new THREE.LineBasicMaterial({ color: 0x7b5c42, transparent: true, opacity: 0.42 });
      for (const seg of chinaGeo.dash_lines) {
        const pts = seg.map(([lng, lat]) => {
          const [x, z] = projectFn(lng, lat);
          return new THREE.Vector3(x, 0.06, z);
        });
        if (pts.length >= 2) {
          terrainGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), dashMat));
        }
      }

      // Flowing mineral-ink Yangtze & Yellow River ribbons across China parchment
      const riverMat = new THREE.LineBasicMaterial({ color: 0x4b7478, transparent: true, opacity: 0.48 });
      const yellowMat = new THREE.LineBasicMaterial({ color: 0x9b7945, transparent: true, opacity: 0.46 });
      const yangtze: [number, number][] = [
        [91.8, 33.4], [97.5, 31.8], [100.8, 27.2], [104.6, 28.8], [106.5, 29.6],
        [111.3, 30.7], [114.3, 30.6], [116.0, 29.7], [118.8, 32.1], [121.6, 31.3],
      ];
      const yellow: [number, number][] = [
        [96.0, 35.0], [101.2, 36.1], [103.8, 36.1], [106.8, 38.8], [108.5, 40.8],
        [111.0, 39.6], [110.2, 34.6], [113.6, 34.9], [116.9, 36.7], [119.0, 37.7],
      ];
      const initRiverY = initialFocus === 'china' ? 0.45 : 0.25;
      for (const [ptsArr, mat] of [
        [yangtze, riverMat],
        [yellow, yellowMat],
      ] as [[number, number][], THREE.LineBasicMaterial][]) {
        const curve = new THREE.CatmullRomCurve3(
          ptsArr.map(([lng, lat]) => {
            const [x, z] = projectFn(lng, lat);
            return new THREE.Vector3(x, 0, z);
          })
        );
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(48)), mat);
        line.position.y = initRiverY;
        terrainGroup.add(line);
        riverRefs.push({ line, chinaY: 0.45, macroY: 0.25, targetY: initRiverY });
      }

      // Sculpted low-profile shan-shui mountain ridges (Himalayas/Qinghai-Tibet, Qinling, Tianshan, Taiwan ridge)
      ridgeGroup = new THREE.Group();
      const initRidgeY = initialFocus === 'china' ? ridgeChinaY : ridgeMacroY;
      ridgeGroup.position.y = initRidgeY;
      const ridgeMat = new THREE.MeshStandardMaterial({ color: 0xd8ccb5, roughness: 0.96 });
      addSculptedMountains(
        ridgeGroup,
        [
          [86.9, 28.0, 1.38, 0.72], [89.5, 29.0, 1.25, 0.64], [93.2, 29.8, 1.14, 0.56],
          [97.0, 30.8, 1.05, 0.52], [102.0, 31.2, 0.95, 0.48], [108.0, 33.9, 0.78, 0.42],
          [84.0, 42.6, 1.12, 0.5], [121.0, 23.6, 0.54, 0.42],
        ],
        projectFn,
        ridgeMat,
        0x5a4c3d,
        0
      );
      terrainGroup.add(ridgeGroup);
    } else if (isDetail && detailGeo) {
      const topTex = new THREE.CanvasTexture(
        createParchmentCanvasTexture(
          sceneMode === 'hong_kong' ? '#e3eae5' : sceneMode === 'macau' ? '#f0e1c6' : '#e3e9dc',
          'rgba(72,58,44,0.14)',
          512,
          true
        )
      );
      topTex.colorSpace = THREE.SRGBColorSpace;
      const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.9 });
      const sideMat = new THREE.MeshStandardMaterial({
        color: sceneMode === 'hong_kong' ? 0x62807c : sceneMode === 'macau' ? 0xb68955 : 0x667c5e,
        roughness: 0.9,
      });
      const feats =
        sceneMode === 'hong_kong'
          ? detailGeo.hong_kong
          : sceneMode === 'macau'
          ? detailGeo.macau
          : detailGeo.taiwan;
      addDetailExtrusion(terrainGroup, feats, projectFn, 0.42, topMat, sideMat, 0x3f3227, 0.65);
      if (sceneMode === 'taiwan') {
        const twRidgeMat = new THREE.MeshStandardMaterial({ color: 0xcfc8b0, roughness: 0.96 });
        addSculptedMountains(
          terrainGroup,
          [
            [121.48, 24.75, 0.85, 0.42],
            [121.32, 24.38, 0.98, 0.52],
            [121.18, 23.95, 1.08, 0.62],
            [121.02, 23.48, 1.15, 0.68],
            [120.92, 23.02, 0.98, 0.56],
            [120.78, 22.58, 0.82, 0.44],
          ],
          projectFn,
          twRidgeMat,
          0x4c5844,
          0.4
        );
      }
    }

    // Pins container (populated incrementally via InstancedMesh pool)
    const pinsGroup = new THREE.Group();
    scene.add(pinsGroup);

    // Cinnabar & gold-leaf pulse halo ring beneath hovered museum pin
    const halo = createHoverHalo(isDetail);
    scene.add(halo.group);

    // Subtle floating ink-dust atmosphere + lightweight shan-shui drifting clouds
    const mist1 = createShanShuiMistPlane(isDetail ? 22 : 34, isDetail ? 14 : 20, 0xf8f3e6);
    mist1.mesh.position.set(isDetail ? 0 : -6.5, isDetail ? 1.9 : 1.75, isDetail ? -1.2 : 1.2);
    scene.add(mist1.mesh);

    const mist2 = createShanShuiMistPlane(isDetail ? 18 : 28, isDetail ? 12 : 16, 0xf5ecd6);
    mist2.mesh.position.set(isDetail ? 2.5 : 7.5, isDetail ? 1.65 : 1.45, isDetail ? 2.2 : 6.2);
    scene.add(mist2.mesh);

    const dustCount = 150;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * (isDetail ? 36 : 56);
      dustPos[i * 3 + 1] = 1.2 + Math.random() * 8;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * (isDetail ? 32 : 44);
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustPoints = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({ color: 0x8e7d63, size: 0.14, transparent: true, opacity: 0.24 })
    );
    scene.add(dustPoints);

    // Shared scratch objects for zero-GC matrix & color updates
    const tmpObj = new THREE.Object3D();
    const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
    const tmpColor = new THREE.Color();
    const hoverTint = new THREE.Color(0xd96b4d);
    const landmarkHoverTint = new THREE.Color(0xcfa14e);
    const projVec = new THREE.Vector3();

    // Smart demand-driven + throttled ambient loop state (wired into runtime methods below)
    let rafId = 0;
    let isDocHidden = document.hidden;
    let isInViewport = true;
    let isInteracting = false;
    let isDamping = false;
    let needsFullRender = true;
    let hasOngoingTween = false;
    let forceLabelSync = true;
    let lastRenderTime = -1000;
    let lastFrameTime = performance.now();
    let disposed = false;

    const prevCamPos = new THREE.Vector3();
    const prevTarget = new THREE.Vector3();

    let labelAnchors: THREE.Vector3[] = [];
    let lastLabelCoords: { sx: number; sy: number; op: string }[] = [];

    const setLabelAnchorsInternal = (specs: LabelSpec[]) => {
      labelAnchors = specs.map((l) => {
        const [lx, lz] = projectFn(l.lng, l.lat);
        const y = l.kind === 'region' ? 1.55 : l.kind === 'city' ? 0.92 : 0.72;
        return new THREE.Vector3(lx, y, lz);
      });
      lastLabelCoords = labelAnchors.map(() => ({ sx: -9999, sy: -9999, op: '' }));
      forceLabelSync = true;
      needsFullRender = true;
    };
    setLabelAnchorsInternal(getLabelSpecsForFocus(initialFocus));

    let syncLoopFn = () => {};
    const wakeRenderInternal = () => {
      needsFullRender = true;
      syncLoopFn();
    };

    const runtime: SceneRuntime = {
      sceneMode,
      scene,
      camera,
      renderer,
      controls,
      pinsGroup,
      projectFn,
      provinceMeshes,
      provincesByName,
      hoverLineMat,
      riverRefs,
      ridgeGroup,
      ridgeChinaY,
      ridgeMacroY,
      ridgeTargetY: initialFocus === 'china' ? ridgeChinaY : ridgeMacroY,
      flyTo: {
        active: false,
        pos: new THREE.Vector3(...camPreset.pos),
        target: new THREE.Vector3(...camPreset.target),
      },
      pinPool: null,
      pinsRef: {
        museumsRef: null,
        baseElevation: isDetail ? 0.44 : initialFocus === 'china' ? 0.44 : 0.74,
        dirtyElevation: false,
        dirtyHover: false,
      },
      hoveredPin: null,
      hoveredProvinceName: null,
      halo,
      wakeRender: wakeRenderInternal,
      syncSuspended: () => {
        if (suspendedRef.current) {
          setHovered(null);
        } else {
          needsFullRender = true;
          forceLabelSync = true;
        }
        syncLoopFn();
      },
      setLabelAnchors: (specs: LabelSpec[]) => {
        setLabelAnchorsInternal(specs);
        syncLoopFn();
      },
      applyFocusState(nextFocus: AtlasFocusMode, animateCamera: boolean) {
        const preset = CHINA_CAMERA_PRESETS[nextFocus] || CHINA_CAMERA_PRESETS.china;
        if (animateCamera) {
          runtime.flyTo.pos.set(...preset.pos);
          runtime.flyTo.target.set(...preset.target);
          runtime.flyTo.active = true;
        } else {
          runtime.flyTo.active = false;
          camera.position.set(...preset.pos);
          controls.target.set(...preset.target);
        }

        if (runtime.sceneMode === 'mainland') {
          const newBaseY = nextFocus === 'china' ? 0.44 : 0.74;
          runtime.pinsRef.baseElevation = newBaseY;
          runtime.provincesByName.forEach((entry) => {
            const isActive = nextFocus === 'china' || entry.macro === nextFocus;
            entry.isActive = isActive;
            const depth = isActive ? (nextFocus === 'china' ? 0.42 : 0.72) : 0.2;
            const lift = runtime.hoveredProvinceName === entry.name ? 0.095 : 0;
            entry.targetScaleY = (depth + lift) / entry.baseDepth;
            const topMat = isActive ? entry.activeTopMat : entry.dimTopMat;
            const sideMat = isActive ? entry.activeSideMat : entry.dimSideMat;
            for (const m of entry.meshes) {
              m.material = [topMat, sideMat];
              m.castShadow = isActive;
            }
            const lMat =
              runtime.hoveredProvinceName === entry.name
                ? runtime.hoverLineMat
                : isActive
                ? entry.activeLineMat
                : entry.dimLineMat;
            for (const l of entry.lines) {
              l.material = lMat;
            }
          });
          for (const rv of runtime.riverRefs) {
            rv.targetY = nextFocus === 'china' ? rv.chinaY : rv.macroY;
          }
          runtime.ridgeTargetY = nextFocus === 'china' ? runtime.ridgeChinaY : runtime.ridgeMacroY;
          hasOngoingTween = true;
        }
        wakeRenderInternal();
      },
      updatePinPool(
        allMuseums: MuseumRecord[],
        nextFocus: AtlasFocusMode,
        category: string,
        grade: string,
        query: string
      ) {
        const scopeIsDetail = runtime.sceneMode !== 'mainland';
        const baseY = scopeIsDetail ? 0.44 : nextFocus === 'china' ? 0.44 : 0.74;
        runtime.pinsRef.baseElevation = baseY;

        // Rebuild slot geometry layout ONLY when the museums array reference itself changes (or pool not yet created)
        if (!runtime.pinPool || runtime.pinsRef.museumsRef !== allMuseums) {
          runtime.pinsRef.museumsRef = allMuseums;
          const regularSlots: PinSlot[] = [];
          const landmarkSlots: PinSlot[] = [];
          const bucketCounts = new Map<string, number>();

          for (let i = 0; i < allMuseums.length; i++) {
            const m = allMuseums[i];
            if (!m.coordinates) continue;
            if (scopeIsDetail && m.region !== runtime.sceneMode) continue;

            const [rawX, rawZ] = runtime.projectFn(m.coordinates.lng, m.coordinates.lat);
            const cellKey = `${Math.round(rawX * 2.5)}_${Math.round(rawZ * 2.5)}`;
            const idx = bucketCounts.get(cellKey) || 0;
            bucketCounts.set(cellKey, idx + 1);

            let x = rawX;
            let z = rawZ;
            if (idx > 0) {
              const ring = Math.sqrt(idx);
              const angle = idx * 2.39996;
              const spread = scopeIsDetail ? (runtime.sceneMode === 'macau' ? 0.54 : 0.32) : 0.24;
              x += Math.cos(angle) * ring * spread;
              z += Math.sin(angle) * ring * spread;
            }

            const isLandmark = Boolean(m.is_replica_landmark);
            const stemH = isLandmark ? (scopeIsDetail ? 1.45 : 1.15) : scopeIsDetail ? 0.72 : 0.38;
            const colorHex = isLandmark
              ? 0x9b3328
              : MACRO_COLORS[m.macro_region]?.num ?? 0x566e4f;

            const slot: PinSlot = {
              museum: m,
              x,
              z,
              baseY,
              targetBaseY: baseY,
              stemH,
              colorHex,
              isLandmark,
              visible: false,
              stemIndex: 0,
              seed: (regularSlots.length + landmarkSlots.length) * 0.91,
              scaleFactor: 1,
            };

            if (isLandmark) landmarkSlots.push(slot);
            else regularSlots.push(slot);
          }

          let stemIdx = 0;
          for (const s of regularSlots) s.stemIndex = stemIdx++;
          for (const s of landmarkSlots) s.stemIndex = stemIdx++;

          const needNewPool =
            !runtime.pinPool ||
            regularSlots.length > runtime.pinPool.capacityRegular ||
            landmarkSlots.length > runtime.pinPool.capacityLandmark;

          if (needNewPool) {
            disposePinPool(runtime.pinsGroup, runtime.pinPool);
            runtime.pinPool = createPinPool(
              runtime.pinsGroup,
              runtime.sceneMode,
              regularSlots.length,
              landmarkSlots.length
            );
          }

          runtime.pinPool!.regularSlots = regularSlots;
          runtime.pinPool!.landmarkSlots = landmarkSlots;
          runtime.pinPool!.regularMesh.count = regularSlots.length;
          runtime.pinPool!.regularHitMesh.count = regularSlots.length;
          runtime.pinPool!.landmarkMesh.count = landmarkSlots.length;
          runtime.pinPool!.landmarkHitMesh.count = landmarkSlots.length;
          runtime.pinPool!.stemMesh.count = regularSlots.length + landmarkSlots.length;

          // Clear hover reference if museums array swapped
          runtime.hoveredPin = null;
          runtime.halo.group.visible = false;
        }

        const pool = runtime.pinPool;
        if (!pool) return;

        const normalizedQuery = query.trim().toLowerCase();
        const hoveredPin = runtime.hoveredPin;
        let stillHoverValid = false;

        // Fast incremental update (<1ms for 906+ pins): setMatrixAt + setColorAt only!
        const rSlots = pool.regularSlots;
        for (let i = 0; i < rSlots.length; i++) {
          const s = rSlots[i];
          const vis = matchesFilter(s.museum, nextFocus, category, grade, normalizedQuery);
          s.visible = vis;
          s.targetBaseY = baseY;
          const isHov = hoveredPin !== null && !hoveredPin.isLandmark && hoveredPin.index === i;
          if (isHov && vis) stillHoverValid = true;
          s.scaleFactor = isHov && vis ? 1.32 : 1;

          if (!vis) {
            pool.regularMesh.setMatrixAt(i, zeroMat);
            pool.regularHitMesh.setMatrixAt(i, zeroMat);
            pool.stemMesh.setMatrixAt(s.stemIndex, zeroMat);
          } else {
            tmpObj.position.set(s.x, s.baseY + s.stemH, s.z);
            tmpObj.rotation.set(0, 0, 0);
            tmpObj.scale.setScalar(s.scaleFactor);
            tmpObj.updateMatrix();
            pool.regularMesh.setMatrixAt(i, tmpObj.matrix);

            tmpObj.scale.setScalar(1);
            tmpObj.updateMatrix();
            pool.regularHitMesh.setMatrixAt(i, tmpObj.matrix);

            tmpObj.position.set(s.x, s.baseY + s.stemH * 0.5, s.z);
            tmpObj.scale.set(1, s.stemH, 1);
            tmpObj.updateMatrix();
            pool.stemMesh.setMatrixAt(s.stemIndex, tmpObj.matrix);
          }

          tmpColor.setHex(s.colorHex);
          if (isHov && vis) tmpColor.lerp(hoverTint, 0.35);
          pool.regularMesh.setColorAt(i, tmpColor);
        }

        const lSlots = pool.landmarkSlots;
        for (let i = 0; i < lSlots.length; i++) {
          const s = lSlots[i];
          const vis = matchesFilter(s.museum, nextFocus, category, grade, normalizedQuery);
          s.visible = vis;
          s.targetBaseY = baseY;
          const isHov = hoveredPin !== null && hoveredPin.isLandmark && hoveredPin.index === i;
          if (isHov && vis) stillHoverValid = true;
          s.scaleFactor = isHov && vis ? 1.24 : 1;

          if (!vis) {
            pool.landmarkMesh.setMatrixAt(i, zeroMat);
            pool.landmarkHitMesh.setMatrixAt(i, zeroMat);
            pool.stemMesh.setMatrixAt(s.stemIndex, zeroMat);
          } else {
            tmpObj.position.set(s.x, s.baseY + s.stemH, s.z);
            tmpObj.rotation.set(0, s.seed, 0);
            tmpObj.scale.setScalar(s.scaleFactor);
            tmpObj.updateMatrix();
            pool.landmarkMesh.setMatrixAt(i, tmpObj.matrix);

            tmpObj.rotation.set(0, 0, 0);
            tmpObj.scale.setScalar(1);
            tmpObj.updateMatrix();
            pool.landmarkHitMesh.setMatrixAt(i, tmpObj.matrix);

            tmpObj.position.set(s.x, s.baseY + s.stemH * 0.5, s.z);
            tmpObj.scale.set(1, s.stemH, 1);
            tmpObj.updateMatrix();
            pool.stemMesh.setMatrixAt(s.stemIndex, tmpObj.matrix);
          }

          tmpColor.setHex(s.colorHex);
          if (isHov && vis) tmpColor.lerp(new THREE.Color(0xcfa14e), 0.3);
          pool.landmarkMesh.setColorAt(i, tmpColor);
        }

        if (!stillHoverValid && runtime.hoveredPin !== null) {
          runtime.hoveredPin = null;
          runtime.halo.group.visible = false;
          setHovered(null);
        }

        pool.regularMesh.instanceMatrix.needsUpdate = true;
        pool.regularHitMesh.instanceMatrix.needsUpdate = true;
        pool.landmarkMesh.instanceMatrix.needsUpdate = true;
        pool.landmarkHitMesh.instanceMatrix.needsUpdate = true;
        pool.stemMesh.instanceMatrix.needsUpdate = true;
        if (pool.regularMesh.instanceColor) pool.regularMesh.instanceColor.needsUpdate = true;
        if (pool.landmarkMesh.instanceColor) pool.landmarkMesh.instanceColor.needsUpdate = true;

        pool.regularMesh.computeBoundingSphere();
        pool.regularHitMesh.computeBoundingSphere();
        pool.landmarkMesh.computeBoundingSphere();
        pool.landmarkHitMesh.computeBoundingSphere();
        pool.stemMesh.computeBoundingSphere();

        runtime.pinsRef.dirtyElevation = true;
        hasOngoingTween = true;
        wakeRenderInternal();
      },
    };

    runtimeRef.current = runtime;

    // Immediately populate InstancedMesh pins so first rendered frame has all markers
    const ld = latestDataRef.current;
    runtime.updatePinPool(ld.museums, ld.focus, ld.activeCategory, ld.gradeFilter, ld.searchQuery);

    // Track OrbitControls interaction for demand-driven frame pacing
    const onControlStart = () => {
      runtime.flyTo.active = false;
      isInteracting = true;
      wakeRenderInternal();
    };
    const onControlChange = () => {
      needsFullRender = true;
    };
    const onControlEnd = () => {
      isInteracting = false;
      isDamping = true;
      wakeRenderInternal();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);
    controls.addEventListener('end', onControlEnd);

    // Raycasting helpers (exact instanceId lookup)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
    };

    const pickPin = (e: PointerEvent): { slot: PinSlot; index: number } | null => {
      const pool = runtime.pinPool;
      if (!pool) return null;
      const targets: THREE.Object3D[] = [];
      if (pool.landmarkHitMesh.count > 0) targets.push(pool.landmarkHitMesh);
      if (pool.regularHitMesh.count > 0) targets.push(pool.regularHitMesh);
      if (targets.length === 0) return null;

      updatePointer(e);
      const hits = raycaster.intersectObjects(targets, false);
      for (const hit of hits) {
        const instanceId = hit.instanceId;
        if (instanceId === undefined) continue;
        const isLandmark = hit.object === pool.landmarkHitMesh;
        const slot = isLandmark ? pool.landmarkSlots[instanceId] : pool.regularSlots[instanceId];
        if (slot && slot.visible) {
          return { slot, index: instanceId };
        }
      }
      return null;
    };

    const setHoveredProvinceInternal = (nextName: string | null) => {
      if (runtime.hoveredProvinceName === nextName) return;
      const prevName = runtime.hoveredProvinceName;
      runtime.hoveredProvinceName = nextName;
      hasOngoingTween = true;
      wakeRenderInternal();

      if (prevName) {
        const prevEntry = runtime.provincesByName.get(prevName);
        if (prevEntry) {
          const depth = prevEntry.isActive
            ? focusRef.current === 'china'
              ? 0.42
              : 0.72
            : 0.2;
          prevEntry.targetScaleY = depth / prevEntry.baseDepth;
          const lm = prevEntry.isActive ? prevEntry.activeLineMat : prevEntry.dimLineMat;
          for (const l of prevEntry.lines) l.material = lm;
        }
      }

      if (nextName) {
        const nextEntry = runtime.provincesByName.get(nextName);
        if (nextEntry) {
          const depth = nextEntry.isActive
            ? focusRef.current === 'china'
              ? 0.42
              : 0.72
            : 0.2;
          nextEntry.targetScaleY = (depth + 0.095) / nextEntry.baseDepth;
          for (const l of nextEntry.lines) l.material = runtime.hoverLineMat;
          setHoveredProvince({
            name: nextEntry.name,
            macro: nextEntry.macro,
            adcode: nextEntry.adcode,
            count: provinceCountsRef.current.get(nextEntry.name) || 0,
          });
          return;
        }
      }
      setHoveredProvince(null);
    };

    const setHoveredPinInternal = (next: { isLandmark: boolean; index: number } | null) => {
      const prev = runtime.hoveredPin;
      const same =
        prev === null && next === null
          ? true
          : prev !== null && next !== null && prev.isLandmark === next.isLandmark && prev.index === next.index;
      if (same) return;
      runtime.hoveredPin = next;
      runtime.pinsRef.dirtyHover = true;
      runtime.halo.group.visible = next !== null;
      wakeRenderInternal();
    };

    let lastHoveredMuseumId: string | null = null;
    let lastTipX = -999;
    let lastTipY = -999;

    const onMove = (e: PointerEvent) => {
      if (suspendedRef.current || isInteracting || e.buttons !== 0) return;
      if (runtime.hoveredPin === null) lastHoveredMuseumId = null;
      const picked = pickPin(e);
      if (picked) {
        const { slot, index } = picked;
        setHoveredProvinceInternal(null);
        setHoveredPinInternal({ isLandmark: slot.isLandmark, index });
        renderer.domElement.style.cursor = 'pointer';
        if (
          lastHoveredMuseumId !== slot.museum.id ||
          Math.abs(e.clientX - lastTipX) > 2 ||
          Math.abs(e.clientY - lastTipY) > 2
        ) {
          lastHoveredMuseumId = slot.museum.id;
          lastTipX = e.clientX;
          lastTipY = e.clientY;
          setHovered({ museum: slot.museum, x: e.clientX, y: e.clientY });
        }
        return;
      }

      setHoveredPinInternal(null);
      if (lastHoveredMuseumId !== null) {
        lastHoveredMuseumId = null;
        setHovered(null);
      }
      renderer.domElement.style.cursor = 'grab';

      if (runtime.sceneMode === 'mainland' && runtime.provinceMeshes.length > 0) {
        updatePointer(e);
        const provHits = raycaster.intersectObjects(runtime.provinceMeshes, false);
        const name = (provHits[0]?.object.userData.provinceName as string | undefined) ?? null;
        setHoveredProvinceInternal(name);
      } else {
        setHoveredProvinceInternal(null);
      }
    };

    const onLeave = () => {
      setHoveredPinInternal(null);
      setHoveredProvinceInternal(null);
      if (lastHoveredMuseumId !== null) {
        lastHoveredMuseumId = null;
        setHovered(null);
      }
      renderer.domElement.style.cursor = 'grab';
    };

    const onDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };

    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
      const picked = pickPin(e);
      if (picked) {
        atlasAudio.playChime(picked.slot.isLandmark ? 587.33 : 493.88, 0.08);
        onSelectRef.current(picked.slot.museum);
      }
    };

    renderer.domElement.addEventListener('pointermove', onMove);
    renderer.domElement.addEventListener('pointerleave', onLeave);
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);

    const ro = new ResizeObserver(() => {
      if (!el) return;
      const w = el.clientWidth || window.innerWidth;
      const h = el.clientHeight || window.innerHeight - 108;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(getAdaptiveDpr());
      renderer.setSize(w, h);
      forceLabelSync = true;
      wakeRenderInternal();
    });
    ro.observe(el);

    const animate = (t: number) => {
      if (disposed || isDocHidden || !isInViewport || suspendedRef.current) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);

      const isActive =
        needsFullRender ||
        isInteracting ||
        isDamping ||
        runtime.flyTo.active ||
        hasOngoingTween ||
        runtime.pinsRef.dirtyElevation ||
        runtime.pinsRef.dirtyHover ||
        runtime.hoveredPin !== null;
      const elapsedSinceRender = t - lastRenderTime;

      if (!needsFullRender && elapsedSinceRender < (isActive ? ACTIVE_FRAME_MS : IDLE_FRAME_MS)) {
        return;
      }

      const dt = Math.min(Math.max((t - lastFrameTime) * 0.001, 0.001), 0.12);
      lastFrameTime = t;
      lastRenderTime = t;
      const sec = t * 0.001;

      // 1. Smooth camera fly-to lerp
      if (runtime.flyTo.active) {
        const camAlpha = 1 - Math.exp(-5.4 * dt);
        camera.position.lerp(runtime.flyTo.pos, camAlpha);
        controls.target.lerp(runtime.flyTo.target, camAlpha);
        if (
          camera.position.distanceToSquared(runtime.flyTo.pos) < 0.002 &&
          controls.target.distanceToSquared(runtime.flyTo.target) < 0.002
        ) {
          camera.position.copy(runtime.flyTo.pos);
          controls.target.copy(runtime.flyTo.target);
          runtime.flyTo.active = false;
        }
      }

      // 2. Silk sea chart, shan-shui mist & floating ink dust
      silkSea.uniforms.uTime.value = sec;
      mist1.material.uniforms.uTime.value = sec;
      mist2.material.uniforms.uTime.value = sec * 0.72 + 12.0;
      dustPoints.rotation.y = sec * 0.006;

      // 3. Smooth mainland province plateau transitions & hover micro-lift
      let tweenStillMoving = false;
      if (runtime.sceneMode === 'mainland') {
        const geoAlpha = 1 - Math.exp(-8.5 * dt);
        runtime.provincesByName.forEach((entry) => {
          const diff = entry.targetScaleY - entry.currentScaleY;
          if (Math.abs(diff) > 0.0008) {
            entry.currentScaleY += diff * geoAlpha;
            for (const m of entry.meshes) m.scale.y = entry.currentScaleY;
            const lineY = entry.currentScaleY * entry.baseDepth + 0.018;
            for (const l of entry.lines) l.position.y = lineY;
            tweenStillMoving = true;
          } else if (entry.currentScaleY !== entry.targetScaleY) {
            entry.currentScaleY = entry.targetScaleY;
            for (const m of entry.meshes) m.scale.y = entry.currentScaleY;
            const lineY = entry.currentScaleY * entry.baseDepth + 0.018;
            for (const l of entry.lines) l.position.y = lineY;
          }
        });
        for (const rv of runtime.riverRefs) {
          const d = rv.targetY - rv.line.position.y;
          if (Math.abs(d) > 0.0008) {
            rv.line.position.y += d * geoAlpha;
            tweenStillMoving = true;
          }
        }
        if (runtime.ridgeGroup) {
          const d = runtime.ridgeTargetY - runtime.ridgeGroup.position.y;
          if (Math.abs(d) > 0.0008) {
            runtime.ridgeGroup.position.y += d * geoAlpha;
            tweenStillMoving = true;
          }
        }
      }
      hasOngoingTween = tweenStillMoving;

      // 4. InstancedMesh pin elevation lerp, hover pop & gentle landmark rotation
      const pool = runtime.pinPool;
      if (pool) {
        const pinAlpha = 1 - Math.exp(-9.0 * dt);
        let regDirty = runtime.pinsRef.dirtyHover;
        let regColorDirty = runtime.pinsRef.dirtyHover;
        let landColorDirty = runtime.pinsRef.dirtyHover;
        let hitDirty = false;
        let stemDirty = false;
        let stillElevAnimating = false;

        const hoveredPin = runtime.hoveredPin;
        const wasElevDirty = runtime.pinsRef.dirtyElevation;
        const rSlots = pool.regularSlots;
        if (runtime.pinsRef.dirtyElevation || runtime.pinsRef.dirtyHover) {
          for (let i = 0; i < rSlots.length; i++) {
            const s = rSlots[i];
            const d = s.targetBaseY - s.baseY;
            const elevMoved = Math.abs(d) > 0.0008;
            const elevSnapped = !elevMoved && s.baseY !== s.targetBaseY;
            if (elevMoved) {
              s.baseY += d * pinAlpha;
              stillElevAnimating = true;
            } else if (elevSnapped) {
              s.baseY = s.targetBaseY;
            }

            const targetScale =
              hoveredPin !== null && !hoveredPin.isLandmark && hoveredPin.index === i && s.visible
                ? 1.32
                : 1;
            const scaleChanged = s.scaleFactor !== targetScale;
            if (scaleChanged) {
              s.scaleFactor = targetScale;
              regDirty = true;
            }

            if (s.visible && (elevMoved || elevSnapped || scaleChanged)) {
              tmpObj.position.set(s.x, s.baseY + s.stemH, s.z);
              tmpObj.rotation.set(0, 0, 0);
              tmpObj.scale.setScalar(s.scaleFactor);
              tmpObj.updateMatrix();
              pool.regularMesh.setMatrixAt(i, tmpObj.matrix);
              regDirty = true;

              if (elevMoved || elevSnapped) {
                tmpObj.scale.setScalar(1);
                tmpObj.updateMatrix();
                pool.regularHitMesh.setMatrixAt(i, tmpObj.matrix);
                hitDirty = true;

                tmpObj.position.set(s.x, s.baseY + s.stemH * 0.5, s.z);
                tmpObj.scale.set(1, s.stemH, 1);
                tmpObj.updateMatrix();
                pool.stemMesh.setMatrixAt(s.stemIndex, tmpObj.matrix);
                stemDirty = true;
              }
            }

            if (regColorDirty) {
              tmpColor.setHex(s.colorHex);
              if (targetScale > 1.01) tmpColor.lerp(hoverTint, 0.35);
              pool.regularMesh.setColorAt(i, tmpColor);
            }
          }
        }

        // Landmarks (~26 max): rotate gracefully around Y & gently bob
        const lSlots = pool.landmarkSlots;
        let landDirty = false;
        for (let i = 0; i < lSlots.length; i++) {
          const s = lSlots[i];
          const d = s.targetBaseY - s.baseY;
          const elevMoved = Math.abs(d) > 0.0008;
          const elevSnapped = !elevMoved && s.baseY !== s.targetBaseY;
          if (elevMoved) {
            s.baseY += d * pinAlpha;
            stillElevAnimating = true;
          } else if (elevSnapped) {
            s.baseY = s.targetBaseY;
          }

          const targetScale =
            hoveredPin !== null && hoveredPin.isLandmark && hoveredPin.index === i && s.visible
              ? 1.24
              : 1;
          if (s.scaleFactor !== targetScale) {
            s.scaleFactor = targetScale;
          }

          if (s.visible) {
            const bob = Math.sin(sec * 1.9 + s.seed) * 0.025;
            tmpObj.position.set(s.x, s.baseY + s.stemH + bob, s.z);
            tmpObj.rotation.set(0, sec * 0.85 + s.seed, 0);
            tmpObj.scale.setScalar(s.scaleFactor);
            tmpObj.updateMatrix();
            pool.landmarkMesh.setMatrixAt(i, tmpObj.matrix);
            landDirty = true;

            if (elevMoved || elevSnapped) {
              tmpObj.position.set(s.x, s.baseY + s.stemH, s.z);
              tmpObj.rotation.set(0, 0, 0);
              tmpObj.scale.setScalar(1);
              tmpObj.updateMatrix();
              pool.landmarkHitMesh.setMatrixAt(i, tmpObj.matrix);
              hitDirty = true;

              tmpObj.position.set(s.x, s.baseY + s.stemH * 0.5, s.z);
              tmpObj.scale.set(1, s.stemH, 1);
              tmpObj.updateMatrix();
              pool.stemMesh.setMatrixAt(s.stemIndex, tmpObj.matrix);
              stemDirty = true;
            }
          }

          if (landColorDirty) {
            tmpColor.setHex(s.colorHex);
            if (targetScale > 1.01) tmpColor.lerp(landmarkHoverTint, 0.3);
            pool.landmarkMesh.setColorAt(i, tmpColor);
          }
        }

        if (regDirty) pool.regularMesh.instanceMatrix.needsUpdate = true;
        if (landDirty) pool.landmarkMesh.instanceMatrix.needsUpdate = true;
        if (hitDirty) {
          pool.regularHitMesh.instanceMatrix.needsUpdate = true;
          pool.landmarkHitMesh.instanceMatrix.needsUpdate = true;
        }
        if (stemDirty) pool.stemMesh.instanceMatrix.needsUpdate = true;
        if (regColorDirty && pool.regularMesh.instanceColor) pool.regularMesh.instanceColor.needsUpdate = true;
        if (landColorDirty && pool.landmarkMesh.instanceColor) pool.landmarkMesh.instanceColor.needsUpdate = true;

        if (wasElevDirty && !stillElevAnimating) {
          pool.regularHitMesh.computeBoundingSphere();
          pool.landmarkHitMesh.computeBoundingSphere();
        }
        runtime.pinsRef.dirtyElevation = stillElevAnimating;
        runtime.pinsRef.dirtyHover = false;

        // 5. Animate cinnabar & gold-leaf pulse halo ring beneath hovered museum pin
        if (hoveredPin) {
          const slot = hoveredPin.isLandmark
            ? pool.landmarkSlots[hoveredPin.index]
            : pool.regularSlots[hoveredPin.index];
          if (slot && slot.visible) {
            runtime.halo.group.visible = true;
            runtime.halo.group.position.set(slot.x, slot.baseY + 0.026, slot.z);

            const innerBeat = 0.5 + 0.5 * Math.sin(sec * 4.2);
            runtime.halo.innerRing.scale.setScalar(0.95 + innerBeat * 0.16);
            runtime.halo.innerMat.opacity = 0.52 + innerBeat * 0.34;
            runtime.halo.coreMat.opacity = 0.22 + innerBeat * 0.16;

            const wavePhase = (sec * 0.85) % 1;
            runtime.halo.outerRing.scale.setScalar(0.86 + wavePhase * 1.18);
            runtime.halo.outerMat.opacity = (1 - wavePhase) * 0.78;
          } else {
            runtime.halo.group.visible = false;
          }
        }
      }

      prevCamPos.copy(camera.position);
      prevTarget.copy(controls.target);
      controls.update();
      const camMoved =
        camera.position.distanceToSquared(prevCamPos) > 1e-6 ||
        controls.target.distanceToSquared(prevTarget) > 1e-6;
      isDamping = !isInteracting && !runtime.flyTo.active && camMoved;
      needsFullRender = false;

      renderer.render(scene, camera);

      // 6. Project cartographic DOM labels only when camera moved or labels changed
      if (camMoved || forceLabelSync) {
        forceLabelSync = false;
        const rw = el.clientWidth || width;
        const rh = el.clientHeight || height;
        for (let i = 0; i < labelAnchors.length; i++) {
          const node = labelRefs.current[i];
          if (!node) continue;
          projVec.copy(labelAnchors[i]).project(camera);
          const last = lastLabelCoords[i];
          if (!last) continue;
          if (projVec.z > 1) {
            if (last.op !== '0') {
              node.style.opacity = '0';
              last.op = '0';
            }
            continue;
          }
          const sx = (projVec.x * 0.5 + 0.5) * rw;
          const sy = (-projVec.y * 0.5 + 0.5) * rh;
          const op = sx < 24 || sx > rw - 24 || sy < 24 || sy > rh - 24 ? '0' : '1';
          if (Math.abs(sx - last.sx) > 0.25 || Math.abs(sy - last.sy) > 0.25) {
            node.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%)`;
            last.sx = sx;
            last.sy = sy;
          }
          if (op !== last.op) {
            node.style.opacity = op;
            last.op = op;
          }
        }
      }
    };

    const syncLoop = () => {
      if (disposed) return;
      if (!isDocHidden && isInViewport && !suspendedRef.current) {
        if (rafId === 0) {
          lastFrameTime = performance.now();
          rafId = requestAnimationFrame(animate);
        }
      } else if (rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
    syncLoopFn = syncLoop;

    const onVis = () => {
      isDocHidden = document.hidden;
      if (!isDocHidden) needsFullRender = true;
      syncLoop();
    };
    document.addEventListener('visibilitychange', onVis);

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isInViewport = entry.isIntersecting;
        if (isInViewport) {
          needsFullRender = true;
          forceLabelSync = true;
        }
        syncLoop();
      },
      { threshold: 0.02 }
    );
    io.observe(el);

    syncLoop();

    return () => {
      disposed = true;
      if (rafId !== 0) cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVis);
      io.disconnect();
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.removeEventListener('end', onControlEnd);
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerleave', onLeave);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      disposePinPool(pinsGroup, runtime.pinPool);
      runtime.pinPool = null;
      for (const lm of extraLineMats) lm.dispose();
      disposeSceneResources(scene);
      controls.dispose();
      renderer.dispose();
      runtimeRef.current = null;
      setHovered(null);
      setHoveredProvince(null);
    };
  }, [sceneMode, activeGeo]);

  // Effect 2: Smooth camera fly-to lerp, label swap & province relief elevation when focus changes inside mainland
  // (never destroys or recreates the WebGLRenderer!)
  useEffect(() => {
    const rt = runtimeRef.current;
    const modeChanged = prevSceneModeRef.current !== null && prevSceneModeRef.current !== sceneMode;
    const focusChanged = prevFocusRef.current !== focus;
    prevSceneModeRef.current = sceneMode;
    prevFocusRef.current = focus;
    if (!rt) return;
    rt.setLabelAnchors(labelSpecs);
    if (isDetailInset) {
      setHoveredProvince(null);
      return;
    }
    if (!modeChanged && focusChanged) {
      rt.applyFocusState(focus, true);
    }
  }, [focus, sceneMode, activeGeo, isDetailInset, labelSpecs]);

  // Effect 3: Zero-rebuild incremental InstancedMesh refresh (<1ms) for filter, search & focus changes
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    rt.updatePinPool(museums, focus, activeCategory, gradeFilter, searchQuery);
  }, [museums, focus, activeCategory, gradeFilter, searchQuery, sceneMode, activeGeo]);

  // Effect 4: Completely suspend/resume RAF loop when drawers cover the map
  useEffect(() => {
    runtimeRef.current?.syncSuspended();
  }, [suspended]);

  const hoveredProvColor = hoveredProvince
    ? MACRO_COLORS[hoveredProvince.macro]?.hex || '#9e3d30'
    : '#9e3d30';
  const hoveredProvPigment = hoveredProvince ? MACRO_COLORS[hoveredProvince.macro]?.label || '' : '';

  const handleResetView = () => {
    runtimeRef.current?.applyFocusState(focusRef.current, true);
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />

      <div className="atlas-labels-layer" aria-hidden="true">
        {labelSpecs.map((lbl, idx) => (
          <div
            key={`${focus}-${lbl.text}`}
            ref={(el) => {
              labelRefs.current[idx] = el;
            }}
            className={`map-label kind-${lbl.kind}`}
            style={{ opacity: 0 }}
          >
            <span className="map-label-cn">{lbl.text}</span>
            <span className="map-label-en">{lbl.sub}</span>
          </div>
        ))}
      </div>

      {/* Compact Reset View + Mineral Pigment & ★ 3D Landmark Legend pill */}
      <div className={`atlas-mini-bar ${legendExpanded ? 'expanded' : ''}`}>
        <button
          type="button"
          className="atlas-reset-btn"
          onClick={handleResetView}
          title="重置当前视角"
          aria-label="重置当前视角"
        >
          ↺ 重置
        </button>
        <span className="atlas-mini-sep" aria-hidden="true" />
        <button
          type="button"
          className="atlas-legend-toggle"
          onClick={() => setLegendExpanded((v) => !v)}
          aria-expanded={legendExpanded}
        >
          {legendExpanded ? '收起图例' : '图例'}
        </button>
        <div className="atlas-legend-items">
          {!isDetailInset &&
            MACRO_LEGEND_KEYS.map((macroKey) => {
              const col = MACRO_COLORS[macroKey];
              if (!col) return null;
              const isHighlighted = focus === 'china' || focus === macroKey;
              return (
                <span
                  key={macroKey}
                  className="atlas-legend-item"
                  style={{ opacity: isHighlighted ? 1 : 0.42 }}
                  title={`${macroKey} · ${col.label}`}
                >
                  <span className="atlas-legend-dot" style={{ background: col.hex }} />
                  {macroKey}
                </span>
              );
            })}
          <span className="atlas-legend-item landmark">★ 3D地标</span>
        </div>
      </div>

      {!hovered && !isDetailInset && hoveredProvince && (
        <div
          style={{
            position: 'absolute',
            right: 20,
            bottom: 62,
            zIndex: 18,
            pointerEvents: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '7px 12px',
            background: 'rgba(252, 250, 245, 0.90)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(65, 48, 33, 0.24)',
          }}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: hoveredProvColor,
              flexShrink: 0,
            }}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <span
              style={{
                fontFamily: 'var(--font-serif-cn)',
                fontSize: 13.5,
                fontWeight: 500,
                letterSpacing: '0.12em',
                color: 'var(--ink-espresso)',
                lineHeight: 1.25,
              }}
            >
              {hoveredProvince.name}
            </span>
            <span
              style={{
                fontSize: 10.5,
                letterSpacing: '0.1em',
                color: 'var(--ink-muted)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {hoveredProvince.macro}
              {hoveredProvPigment ? ` · ${hoveredProvPigment}` : ''}
              {hoveredProvince.count > 0 ? ` · 收录 ${hoveredProvince.count} 座` : ''}
            </span>
          </div>
        </div>
      )}

      {hovered && (
        <div
          className="atlas-tooltip"
          style={{
            left: Math.min(hovered.x + 18, window.innerWidth - 295),
            top: Math.max(hovered.y - 16, 78),
          }}
        >
          <div className="atlas-tooltip-meta">
            <span
              className="region-dot"
              style={{ background: MACRO_COLORS[hovered.museum.macro_region]?.hex || '#9b3328' }}
            />
            <span>
              {hovered.museum.province || hovered.museum.region} · {hovered.museum.district}
            </span>
          </div>
          <div className="atlas-tooltip-title">{hovered.museum.name_zh}</div>
          {hovered.museum.name_en && <div className="atlas-tooltip-en">{hovered.museum.name_en}</div>}
          <div className="atlas-tooltip-foot">
            <span>
              {hovered.museum.grade ? `${hovered.museum.grade} · ` : ''}
              {hovered.museum.category}
            </span>
            <span className="tooltip-cta">
              {hovered.museum.is_replica_landmark ? '★ 旗舰3D复刻' : '查阅档案 →'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
