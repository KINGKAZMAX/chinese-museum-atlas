import React, { useEffect, useRef, useState } from 'react';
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
import { createShanShuiMistPlane, disposeSceneResources } from '../three/InkShaders';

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
}

interface HoveredTip {
  museum: MuseumRecord;
  x: number;
  y: number;
}

interface PinEntry {
  museum: MuseumRecord;
  hitMesh: THREE.Mesh;
  markerGroup: THREE.Group;
  isLandmark: boolean;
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

/** Delicate sculpted low-poly mountains echoing Chartogne-Taillet's etched topography */
function addSculptedMountains(
  parent: THREE.Group,
  peaks: [number, number, number, number][],
  projectFn: (lng: number, lat: number) => [number, number],
  mat: THREE.Material,
  edgeColor: number,
  baseY: number
) {
  const eMat = new THREE.LineBasicMaterial({ color: edgeColor, transparent: true, opacity: 0.3 });
  for (const [lng, lat, r, h] of peaks) {
    const [x, z] = projectFn(lng, lat);
    const geo = new THREE.ConeGeometry(r, h, 5);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, baseY + h / 2, z);
    m.rotation.y = lng * 0.7 + lat;
    m.scale.set(1.2, 1, 0.85);
    m.receiveShadow = true;
    parent.add(m);
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 16), eMat));
  }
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
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [hovered, setHovered] = useState<HoveredTip | null>(null);
  const onSelectRef = useRef(onSelectMuseum);
  const onFocusRef = useRef(onFocusChange);
  onSelectRef.current = onSelectMuseum;
  onFocusRef.current = onFocusChange;

  const isDetailInset = focus === 'hong_kong' || focus === 'macau' || focus === 'taiwan';

  const filteredMuseums = museums.filter((m) => {
    if (isDetailInset) {
      if (m.region !== focus) return false;
    } else if (focus !== 'china') {
      if (m.macro_region !== focus) return false;
    }
    if (activeCategory !== '全部' && m.category !== activeCategory) return false;
    if (gradeFilter === 'landmark' && !m.is_replica_landmark) return false;
    if (gradeFilter === 'first_grade' && m.grade !== '国家一级') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return (
        m.name_zh.toLowerCase().includes(q) ||
        (m.name_en || '').toLowerCase().includes(q) ||
        (m.province || '').toLowerCase().includes(q) ||
        m.district.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const labelSpecs = isDetailInset
    ? focus === 'hong_kong'
      ? [
          { text: '维多利亚港', sub: 'VICTORIA HARBOUR', lng: 114.17, lat: 22.29, kind: 'sea' },
          { text: '九龙半岛', sub: 'KOWLOON', lng: 114.18, lat: 22.34, kind: 'coast' },
          { text: '香港岛', sub: 'HK ISLAND', lng: 114.18, lat: 22.25, kind: 'coast' },
          { text: '大屿山', sub: 'LANTAU', lng: 113.94, lat: 22.26, kind: 'city' },
          { text: '新界', sub: 'NEW TERRITORIES', lng: 114.15, lat: 22.44, kind: 'coast' },
        ]
      : focus === 'macau'
      ? [
          { text: '澳门半岛', sub: 'MACAU PENINSULA', lng: 113.545, lat: 22.198, kind: 'region' },
          { text: '氹仔', sub: 'TAIPA', lng: 113.558, lat: 22.155, kind: 'coast' },
          { text: '路氹', sub: 'COTAI', lng: 113.562, lat: 22.14, kind: 'city' },
          { text: '路环', sub: 'COLOANE', lng: 113.562, lat: 22.122, kind: 'coast' },
        ]
      : [
          { text: '台北', sub: 'TAIPEI', lng: 121.56, lat: 25.08, kind: 'region' },
          { text: '宜兰', sub: 'YILAN', lng: 121.77, lat: 24.75, kind: 'city' },
          { text: '台中', sub: 'TAICHUNG', lng: 120.67, lat: 24.16, kind: 'city' },
          { text: '台南', sub: 'TAINAN', lng: 120.21, lat: 23.0, kind: 'city' },
          { text: '高雄', sub: 'KAOHSIUNG', lng: 120.31, lat: 22.63, kind: 'city' },
          { text: '台东', sub: 'TAITUNG', lng: 121.15, lat: 22.76, kind: 'city' },
          { text: '花莲', sub: 'HUALIEN', lng: 121.6, lat: 23.98, kind: 'city' },
          { text: '澎湖', sub: 'PENGHU', lng: 119.58, lat: 23.56, kind: 'city' },
          { text: '金门', sub: 'KINMEN', lng: 118.38, lat: 24.44, kind: 'city' },
        ]
    : [
        { text: '华北', sub: 'NORTH', lng: 115.2, lat: 40.3, kind: 'region' },
        { text: '东北', sub: 'NORTHEAST', lng: 125.5, lat: 44.5, kind: 'region' },
        { text: '华东', sub: 'EAST', lng: 119.6, lat: 31.2, kind: 'region' },
        { text: '华中', sub: 'CENTRAL', lng: 112.9, lat: 31.2, kind: 'region' },
        { text: '华南', sub: 'SOUTH', lng: 112.2, lat: 23.0, kind: 'region' },
        { text: '西南', sub: 'SOUTHWEST', lng: 97.5, lat: 29.8, kind: 'region' },
        { text: '西北', sub: 'NORTHWEST', lng: 94.0, lat: 39.2, kind: 'region' },
        { text: '北京', sub: 'BEIJING', lng: 116.4, lat: 39.9, kind: 'city' },
        { text: '西安', sub: 'XI’AN', lng: 108.9, lat: 34.3, kind: 'city' },
        { text: '上海', sub: 'SHANGHAI', lng: 121.5, lat: 31.2, kind: 'city' },
        { text: '成都', sub: 'CHENGDU', lng: 104.1, lat: 30.6, kind: 'city' },
        { text: '广州', sub: 'GUANGZHOU', lng: 113.3, lat: 23.1, kind: 'city' },
        { text: '拉萨', sub: 'LHASA', lng: 91.1, lat: 29.6, kind: 'city' },
        { text: '敦煌', sub: 'DUNHUANG', lng: 94.7, lat: 40.1, kind: 'city' },
        { text: '东海', sub: 'EAST CHINA SEA', lng: 125.2, lat: 29.2, kind: 'sea' },
        { text: '南海', sub: 'SOUTH CHINA SEA', lng: 116.0, lat: 15.8, kind: 'sea' },
        { text: '台湾', sub: 'TAIWAN', lng: 121.0, lat: 23.7, kind: 'city' },
        { text: '港澳', sub: 'HK · MO', lng: 114.2, lat: 21.8, kind: 'city' },
      ];

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    if (!isDetailInset && !chinaGeo) return;
    if (isDetailInset && !detailGeo) return;

    const width = el.clientWidth || window.innerWidth;
    const height = el.clientHeight || window.innerHeight - 108;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe6e1d1);
    scene.fog = new THREE.FogExp2(0xe6e1d1, isDetailInset ? 0.014 : 0.0075);

    const camPreset = CHINA_CAMERA_PRESETS[focus] || CHINA_CAMERA_PRESETS.china;
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 240);
    camera.position.set(...camPreset.pos);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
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
    sun.shadow.mapSize.set(2048, 2048);
    const sd = isDetailInset ? 22 : 34;
    sun.shadow.camera.left = -sd;
    sun.shadow.camera.right = sd;
    sun.shadow.camera.top = sd;
    sun.shadow.camera.bottom = -sd;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 96;
    sun.shadow.bias = -0.0006;
    scene.add(sun);

    // Antique nautical parchment base plane
    const seaTex = new THREE.CanvasTexture(createSeaChartCanvasTexture(1024));
    seaTex.colorSpace = THREE.SRGBColorSpace;
    const seaSize = isDetailInset ? 110 : 150;
    const seaMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(seaSize, seaSize),
      new THREE.MeshStandardMaterial({ map: seaTex, roughness: 0.96, metalness: 0.0 })
    );
    seaMesh.rotation.x = -Math.PI / 2;
    seaMesh.position.y = -0.01;
    seaMesh.receiveShadow = true;
    scene.add(seaMesh);

    const terrainGroup = new THREE.Group();
    scene.add(terrainGroup);

    const projectFn = (lng: number, lat: number) =>
      isDetailInset ? projectDistrictScaled(lng, lat, focus) : chinaLngLatToWorld(lng, lat);

    if (!isDetailInset && chinaGeo) {
      // Cache one parchment texture per macro-region mineral wash
      const topMats = new Map<string, THREE.MeshStandardMaterial>();
      const dimTopMats = new Map<string, THREE.MeshStandardMaterial>();
      const sideMats = new Map<string, THREE.MeshStandardMaterial>();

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
      });

      const mutedSide = new THREE.MeshStandardMaterial({ color: 0xc8bfa9, roughness: 0.96 });

      for (const prov of chinaGeo.provinces) {
        const isActive = focus === 'china' || prov.macro === focus;
        const depth = isActive ? (focus === 'china' ? 0.42 : 0.72) : 0.2;
        const topMat = isActive
          ? topMats.get(prov.macro) || topMats.get('华东')!
          : dimTopMats.get(prov.macro) || dimTopMats.get('华东')!;
        const sideMat = isActive
          ? sideMats.get(prov.macro) || mutedSide
          : mutedSide;
        const edgeCol = isActive ? MACRO_COLORS[prov.macro]?.num ?? 0x4b3b2c : 0x8e806e;
        const edgeOpacity = isActive ? 0.65 : 0.24;

        const shapes = buildShapes(
          prov.polygons,
          projectFn,
          prov.name.includes('香港') || prov.name.includes('澳门') ? 0 : 0.002
        );
        const lMat = new THREE.LineBasicMaterial({ color: edgeCol, transparent: true, opacity: edgeOpacity });
        for (const shape of shapes) {
          const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
          geo.rotateX(-Math.PI / 2);
          const mesh = new THREE.Mesh(geo, [topMat, sideMat]);
          mesh.receiveShadow = true;
          mesh.castShadow = isActive;
          mesh.userData.macroRegion = prov.macro;
          terrainGroup.add(mesh);

          const pts = shape.getPoints(Math.min(shape.curves.length * 2, 120));
          const linePts = pts.map((p) => new THREE.Vector3(p.x, depth + 0.015, -p.y));
          if (linePts.length > 2) {
            linePts.push(linePts[0].clone());
            terrainGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(linePts), lMat));
          }
        }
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
      for (const [ptsArr, mat] of [
        [yangtze, riverMat],
        [yellow, yellowMat],
      ] as [[number, number][], THREE.LineBasicMaterial][]) {
        const curve = new THREE.CatmullRomCurve3(
          ptsArr.map(([lng, lat]) => {
            const [x, z] = projectFn(lng, lat);
            return new THREE.Vector3(x, focus === 'china' ? 0.45 : 0.25, z);
          })
        );
        terrainGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(48)), mat));
      }

      // Sculpted iconic Chinese topography (Himalayas/Qinghai-Tibet, Qinling, Tianshan, Taiwan ridge)
      const ridgeMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.94 });
      addSculptedMountains(
        terrainGroup,
        [
          [86.9, 28.0, 1.35, 1.45], [89.5, 29.0, 1.2, 1.25], [93.2, 29.8, 1.1, 1.05],
          [97.0, 30.8, 1.0, 0.95], [102.0, 31.2, 0.9, 0.85], [108.0, 33.9, 0.72, 0.56],
          [84.0, 42.6, 1.05, 0.82], [121.0, 23.6, 0.52, 0.48],
        ],
        projectFn,
        ridgeMat,
        0x5a4c3d,
        focus === 'china' ? 0.41 : 0.22
      );
    } else if (detailGeo) {
      const topTex = new THREE.CanvasTexture(
        createParchmentCanvasTexture(
          focus === 'hong_kong' ? '#e3eae5' : focus === 'macau' ? '#f0e1c6' : '#e3e9dc',
          'rgba(72,58,44,0.14)',
          512,
          true
        )
      );
      topTex.colorSpace = THREE.SRGBColorSpace;
      const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.9 });
      const sideMat = new THREE.MeshStandardMaterial({
        color: focus === 'hong_kong' ? 0x62807c : focus === 'macau' ? 0xb68955 : 0x667c5e,
        roughness: 0.9,
      });
      const feats =
        focus === 'hong_kong'
          ? detailGeo.hong_kong
          : focus === 'macau'
          ? detailGeo.macau
          : detailGeo.taiwan;
      addDetailExtrusion(terrainGroup, feats, projectFn, 0.42, topMat, sideMat, 0x3f3227, 0.65);
      if (focus === 'taiwan') {
        addSculptedMountains(
          terrainGroup,
          [
            [121.48, 24.75, 0.82, 0.72],
            [121.32, 24.38, 0.95, 1.08],
            [121.18, 23.95, 1.05, 1.32],
            [121.02, 23.48, 1.12, 1.52],
            [120.92, 23.02, 0.95, 1.18],
            [120.78, 22.58, 0.78, 0.86],
          ],
          projectFn,
          topMat,
          0x3d4e38,
          0.42
        );
      }
    }

    // Museum pins with deterministic Fibonacci spiral separation for urban clusters
    const pinsGroup = new THREE.Group();
    scene.add(pinsGroup);
    const pinEntries: PinEntry[] = [];
    const hitMeshes: THREE.Mesh[] = [];
    const bucketCounts = new Map<string, number>();

    const baseElevation = isDetailInset ? 0.44 : focus === 'china' ? 0.44 : 0.74;
    const pinGeo = new THREE.SphereGeometry(isDetailInset ? 0.16 : 0.125, 10, 10);
    const landmarkGeo = new THREE.OctahedronGeometry(isDetailInset ? 0.28 : 0.24, 0);
    const hitGeo = new THREE.SphereGeometry(isDetailInset ? 0.46 : 0.36, 8, 8);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const cinnabarMat = new THREE.MeshStandardMaterial({ color: 0x9b3328, roughness: 0.45 });
    const stemMat = new THREE.LineBasicMaterial({ color: 0x4e3c2c, transparent: true, opacity: 0.42 });

    filteredMuseums.forEach((m) => {
      if (!m.coordinates) return;
      const [rawX, rawZ] = projectFn(m.coordinates.lng, m.coordinates.lat);
      const cellKey = `${Math.round(rawX * 2.5)}_${Math.round(rawZ * 2.5)}`;
      const idx = bucketCounts.get(cellKey) || 0;
      bucketCounts.set(cellKey, idx + 1);

      let x = rawX;
      let z = rawZ;
      if (idx > 0) {
        const ring = Math.sqrt(idx);
        const angle = idx * 2.39996;
        const spread = isDetailInset ? (focus === 'macau' ? 0.54 : 0.32) : 0.24;
        x += Math.cos(angle) * ring * spread;
        z += Math.sin(angle) * ring * spread;
      }

      const isLandmark = Boolean(m.is_replica_landmark);
      const stemH = isLandmark ? (isDetailInset ? 1.45 : 1.15) : isDetailInset ? 0.72 : 0.38;

      const markerGroup = new THREE.Group();
      markerGroup.position.set(x, baseElevation, z);

      markerGroup.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(0, stemH, 0),
          ]),
          stemMat
        )
      );

      const macroCol = MACRO_COLORS[m.macro_region]?.num ?? 0x566e4f;
      const head = new THREE.Mesh(
        isLandmark ? landmarkGeo : pinGeo,
        isLandmark ? cinnabarMat : new THREE.MeshStandardMaterial({ color: macroCol, roughness: 0.58 })
      );
      head.position.y = stemH;
      head.castShadow = isLandmark;
      markerGroup.add(head);

      const hit = new THREE.Mesh(hitGeo, hitMat);
      hit.position.y = stemH;
      hit.userData.museumId = m.id;
      markerGroup.add(hit);
      hitMeshes.push(hit);

      pinsGroup.add(markerGroup);
      pinEntries.push({ museum: m, hitMesh: hit, markerGroup, isLandmark });
    });

    // Subtle floating ink-dust atmosphere + lightweight shan-shui drifting clouds
    const mist1 = createShanShuiMistPlane(isDetailInset ? 22 : 34, isDetailInset ? 14 : 20, 0xf8f3e6);
    mist1.mesh.position.set(isDetailInset ? 0 : -6.5, isDetailInset ? 1.9 : 1.75, isDetailInset ? -1.2 : 1.2);
    scene.add(mist1.mesh);

    const mist2 = createShanShuiMistPlane(isDetailInset ? 18 : 28, isDetailInset ? 12 : 16, 0xf5ecd6);
    mist2.mesh.position.set(isDetailInset ? 2.5 : 7.5, isDetailInset ? 1.65 : 1.45, isDetailInset ? 2.2 : 6.2);
    scene.add(mist2.mesh);

    const dustCount = 150;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * (isDetailInset ? 36 : 56);
      dustPos[i * 3 + 1] = 1.2 + Math.random() * 8;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * (isDetailInset ? 32 : 44);
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustPoints = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({ color: 0x8e7d63, size: 0.14, transparent: true, opacity: 0.24 })
    );
    scene.add(dustPoints);

    // Raycasting
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const intersectPins = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      return raycaster.intersectObjects(hitMeshes, false);
    };

    const onMove = (e: PointerEvent) => {
      const hits = intersectPins(e);
      if (hits.length > 0) {
        const mid = hits[0].object.userData.museumId as string;
        const entry = pinEntries.find((p) => p.museum.id === mid);
        if (entry) {
          renderer.domElement.style.cursor = 'pointer';
          setHovered({ museum: entry.museum, x: e.clientX, y: e.clientY });
          return;
        }
      }
      renderer.domElement.style.cursor = 'grab';
      setHovered(null);
    };

    const onDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };

    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
      const hits = intersectPins(e);
      if (hits.length > 0) {
        const mid = hits[0].object.userData.museumId as string;
        const entry = pinEntries.find((p) => p.museum.id === mid);
        if (entry) {
          atlasAudio.playChime(entry.isLandmark ? 587.33 : 493.88, 0.08);
          onSelectRef.current(entry.museum);
        }
      }
    };

    renderer.domElement.addEventListener('pointermove', onMove);
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);

    const ro = new ResizeObserver(() => {
      if (!el) return;
      const w = el.clientWidth || window.innerWidth;
      const h = el.clientHeight || window.innerHeight - 108;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(el);

    const labelAnchors = labelSpecs.map((l) => {
      const [lx, lz] = projectFn(l.lng, l.lat);
      return new THREE.Vector3(lx, l.kind === 'region' ? 1.35 : 0.72, lz);
    });
    const projVec = new THREE.Vector3();

    let rafId = 0;
    let paused = false;
    const onVis = () => {
      paused = document.hidden;
    };
    document.addEventListener('visibilitychange', onVis);

    const animate = (t: number) => {
      rafId = requestAnimationFrame(animate);
      if (paused) return;
      const sec = t * 0.001;
      mist1.material.uniforms.uTime.value = sec;
      mist2.material.uniforms.uTime.value = sec * 0.72 + 12.0;
      dustPoints.rotation.y = sec * 0.006;
      for (let i = 0; i < pinEntries.length; i++) {
        const p = pinEntries[i];
        if (p.isLandmark) {
          const head = p.markerGroup.children[1];
          if (head) head.rotation.y = sec * 0.85 + i;
        }
      }
      controls.update();
      renderer.render(scene, camera);

      const rw = el.clientWidth || width;
      const rh = el.clientHeight || height;
      for (let i = 0; i < labelAnchors.length; i++) {
        const node = labelRefs.current[i];
        if (!node) continue;
        projVec.copy(labelAnchors[i]).project(camera);
        if (projVec.z > 1) {
          node.style.opacity = '0';
          continue;
        }
        const sx = (projVec.x * 0.5 + 0.5) * rw;
        const sy = (-projVec.y * 0.5 + 0.5) * rh;
        node.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%)`;
        node.style.opacity = sx < 24 || sx > rw - 24 || sy < 24 || sy > rh - 24 ? '0' : '1';
      }
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVis);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      disposeSceneResources(scene);
      controls.dispose();
      renderer.dispose();
    };
  }, [chinaGeo, detailGeo, focus, activeCategory, gradeFilter, searchQuery, museums]);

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
          >
            <span className="map-label-cn">{lbl.text}</span>
            <span className="map-label-en">{lbl.sub}</span>
          </div>
        ))}
      </div>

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
