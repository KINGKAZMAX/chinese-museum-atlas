import * as THREE from 'three';
import { ModelRenderStyle } from './MuseumModels';
import { createParchmentCanvasTexture } from '../utils/etchingTexture';

export type ArtifactPreset =
  | 'bronze-ding'
  | 'jade-bi'
  | 'blue-white-vase'
  | 'st-pauls-facade'
  | 'ammonite-fossil';

export interface ArtifactMeta {
  id: ArtifactPreset;
  name: string;
  era: string;
  museum: string;
  regionLabel: string;
  description: string;
}

export const ARTIFACT_CATALOG: ArtifactMeta[] = [
  {
    id: 'bronze-ding',
    name: '西周铜鼎（毛公鼎型制）',
    era: '西周晚期 · 约前 9 世纪',
    museum: '台北故宫博物院 / 香港故宫文化博物馆藏系',
    regionLabel: '台北 · 香港',
    description: '立耳蹄足深腹青铜重器，器型沉稳庄重。本模型复刻经典半球腹三足双耳礼器比例，供铜版线稿与青铜锈色双态赏析。',
  },
  {
    id: 'blue-white-vase',
    name: '明清青花梅瓶',
    era: '明永乐—清乾隆',
    museum: '香港艺术馆 · 澳门艺术博物馆 · 台北故宫',
    regionLabel: '港澳台三地',
    description: '小口短颈丰肩收足，海上丝路外销与宫廷陈设最具代表性的器形。展示釉里钴蓝缠枝轮廓与宣纸铜版描线。',
  },
  {
    id: 'st-pauls-facade',
    name: '大三巴圣保禄教堂立面',
    era: '1602—1640 年 · 巴洛克叠柱式',
    museum: '澳门天主教艺术博物馆与墓室',
    regionLabel: '澳门',
    description: '澳门世界遗产核心地标，花岗岩四层叠柱与三角山花融合欧洲文艺复兴与东方吉祥纹饰。',
  },
  {
    id: 'jade-bi',
    name: '良渚/汉代谷纹玉璧',
    era: '新石器晚期—汉代',
    museum: '台湾史前馆 · 香港中文大学文物馆 · 故宫体系',
    regionLabel: '台湾 · 香港',
    description: '“苍璧礼天”，温润青玉琢成圆环璧体，周缘浮雕礼制纹带，置于旋转底座之上细察弧面光线。',
  },
  {
    id: 'ammonite-fossil',
    name: '古海洋菊石螺旋化石',
    era: '侏罗纪—白垩纪',
    museum: '台湾国立自然科学博物馆 · 香港科学馆 · 澎湖化石馆',
    regionLabel: '台湾 · 香港',
    description: '以对数螺线参数化雕塑的古海洋头足类菊石标本，展现海峡与东亚浅海数千万年地质年轮。',
  },
];

function applyEdges(group: THREE.Group, color: number, opacity: number) {
  const lineMat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && !obj.userData.noEdges) {
      const e = new THREE.EdgesGeometry(obj.geometry, 20);
      obj.add(new THREE.LineSegments(e, lineMat));
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

export function buildArtifactModel(preset: ArtifactPreset, style: ModelRenderStyle): THREE.Group {
  const g = new THREE.Group();
  const eng = style === 'engraving';
  const paperTex = new THREE.CanvasTexture(
    createParchmentCanvasTexture('#faf5e8', 'rgba(65,48,32,0.14)', 512, true)
  );
  paperTex.colorSpace = THREE.SRGBColorSpace;

  // Subtle museum display plinth
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.88, 0.24, 32),
    new THREE.MeshStandardMaterial({
      color: eng ? 0xefe5ce : 0x3b332b,
      map: eng ? paperTex : undefined,
      roughness: eng ? 0.94 : 0.65,
    })
  );
  plinth.position.y = -0.12;
  g.add(plinth);

  if (preset === 'bronze-ding') {
    const mat = new THREE.MeshStandardMaterial({
      color: eng ? 0xf5ecd6 : 0x5c6f5f,
      map: eng ? paperTex : undefined,
      roughness: eng ? 0.9 : 0.42,
      metalness: eng ? 0.04 : 0.65,
    });
    const bowlPts = [
      new THREE.Vector2(0.01, 0.72),
      new THREE.Vector2(0.55, 0.74),
      new THREE.Vector2(1.08, 1.05),
      new THREE.Vector2(1.22, 1.48),
      new THREE.Vector2(1.16, 1.88),
      new THREE.Vector2(1.3, 1.98),
      new THREE.Vector2(1.16, 2.02),
      new THREE.Vector2(1.04, 1.92),
      new THREE.Vector2(1.02, 1.4),
      new THREE.Vector2(0.01, 0.95),
    ];
    const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 32), mat);
    g.add(bowl);

    // Three arched tripod legs
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.98, 14), mat);
      leg.position.set(Math.cos(a) * 0.8, 0.48, Math.sin(a) * 0.8);
      leg.rotation.z = -Math.cos(a) * 0.16;
      leg.rotation.x = Math.sin(a) * 0.16;
      g.add(leg);
    }

    // Two vertical loop handles (er)
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.065, 10, 20, Math.PI), mat);
      ear.position.set(side * 1.15, 2.0, 0);
      ear.rotation.z = side === -1 ? 0.15 : -0.15;
      g.add(ear);
    }

    // Engraved taotie collar band
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(1.19, 0.035, 8, 36),
      new THREE.MeshStandardMaterial({
        color: eng ? 0x9e3d30 : 0xa3854c,
        roughness: 0.55,
        metalness: eng ? 0 : 0.6,
      })
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = 1.72;
    g.add(band);
  } else if (preset === 'blue-white-vase') {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: eng ? 0xfaf7ef : 0xf4f2ec,
      map: eng ? paperTex : undefined,
      roughness: eng ? 0.88 : 0.22,
      metalness: eng ? 0 : 0.08,
    });
    const cobaltMat = new THREE.MeshStandardMaterial({
      color: eng ? 0x4b6e6a : 0x2c4a76,
      roughness: eng ? 0.85 : 0.24,
    });
    const pts = [
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(0.55, 0.0),
      new THREE.Vector2(0.62, 0.45),
      new THREE.Vector2(0.84, 1.15),
      new THREE.Vector2(1.06, 1.78),
      new THREE.Vector2(0.95, 2.18),
      new THREE.Vector2(0.32, 2.42),
      new THREE.Vector2(0.34, 2.66),
      new THREE.Vector2(0.42, 2.74),
      new THREE.Vector2(0.28, 2.74),
    ];
    const vase = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), bodyMat);
    g.add(vase);

    // Three cobalt blue decorative rings
    for (const [y, r] of [
      [0.32, 0.59],
      [1.76, 1.065],
      [2.16, 0.94],
      [2.52, 0.33],
    ]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.032, 8, 36), cobaltMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      g.add(ring);
    }
  } else if (preset === 'st-pauls-facade') {
    const stone = new THREE.MeshStandardMaterial({
      color: eng ? 0xf3e8d0 : 0xcfb996,
      map: eng ? paperTex : undefined,
      roughness: 0.92,
    });
    const dark = new THREE.MeshStandardMaterial({
      color: eng ? 0x6f6253 : 0x4b3f35,
      roughness: 0.85,
    });
    // Wide base tier + steps
    const tier1 = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.05, 0.32), stone);
    tier1.position.y = 0.52;
    g.add(tier1);
    const tier2 = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.9, 0.28), stone);
    tier2.position.y = 1.5;
    g.add(tier2);
    const tier3 = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.82, 0.26), stone);
    tier3.position.y = 2.36;
    g.add(tier3);

    // Pediment triangle + cross finial
    const ped = new THREE.Shape();
    ped.moveTo(-0.92, 0);
    ped.lineTo(0.92, 0);
    ped.lineTo(0, 0.62);
    ped.closePath();
    const pedGeo = new THREE.ExtrudeGeometry(ped, { depth: 0.24, bevelEnabled: false });
    pedGeo.center();
    const pedMesh = new THREE.Mesh(pedGeo, stone);
    pedMesh.position.y = 3.06;
    g.add(pedMesh);

    // Arched doorways (dark hollow openings)
    for (const dx of [-0.88, 0, 0.88]) {
      const w = dx === 0 ? 0.52 : 0.34;
      const door = new THREE.Mesh(new THREE.BoxGeometry(w, 0.62, 0.36), dark);
      door.position.set(dx, 0.32, 0);
      g.add(door);
    }
    // Paired pilasters
    for (let i = -3; i <= 3; i += 1.5) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 1.9, 10), stone);
      col.position.set(i * 0.38, 1.0, 0.17);
      g.add(col);
    }
    // Volute scrolls on 3rd tier
    for (const side of [-1, 1]) {
      const scroll = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 8, 18, Math.PI), stone);
      scroll.position.set(side * 1.05, 2.08, 0);
      scroll.rotation.z = side === -1 ? 0.5 : -0.5;
      g.add(scroll);
    }
  } else if (preset === 'jade-bi') {
    const jadeMat = new THREE.MeshStandardMaterial({
      color: eng ? 0xe7eee4 : 0x5c856d,
      map: eng ? paperTex : undefined,
      roughness: eng ? 0.88 : 0.24,
      metalness: eng ? 0 : 0.08,
    });
    const standMat = new THREE.MeshStandardMaterial({
      color: eng ? 0x6f6253 : 0x3b281c,
      roughness: 0.72,
    });
    const bi = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.28, 22, 48), jadeMat);
    bi.scale.set(1, 1, 0.32);
    bi.position.y = 1.48;
    g.add(bi);

    // Subtle carved inner grain ring
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.025, 8, 48), standMat);
    ring.position.set(0, 1.48, 0.1);
    g.add(ring);

    // Wooden scholar's easel stand
    const stand = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.42), standMat);
    stand.position.y = 0.14;
    g.add(stand);
    for (const sx of [-0.55, 0.55]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.65, 0.26), standMat);
      arm.position.set(sx, 0.5, 0);
      arm.rotation.z = sx < 0 ? -0.18 : 0.18;
      g.add(arm);
    }
  } else if (preset === 'ammonite-fossil') {
    const mat = new THREE.MeshStandardMaterial({
      color: eng ? 0xefe3c8 : 0xa58e6d,
      map: eng ? paperTex : undefined,
      roughness: 0.82,
    });
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      const angle = t * Math.PI * 5.2;
      const radius = 0.06 + t * 1.12;
      pts.push(new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius + 1.42, 0));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    // Tapered chamber segments along the spiral
    for (let s = 0; s < 38; s++) {
      const t = s / 37;
      const pos = curve.getPoint(t);
      const r = 0.06 + t * 0.28;
      const seg = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
      seg.scale.set(0.95, 1.0, 0.65 + t * 0.45);
      seg.position.copy(pos);
      g.add(seg);
    }
    // Display brass rod
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 1.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x8b6c3e, metalness: 0.5, roughness: 0.4 })
    );
    rod.position.set(0, 0.55, 0);
    g.add(rod);
  }

  applyEdges(g, eng ? 0x3b2c20 : 0x2c221a, eng ? 0.65 : 0.18);
  return g;
}
