import * as THREE from 'three';
import { ModelRenderStyle } from './MuseumModels';
import { createParchmentCanvasTexture } from '../utils/etchingTexture';

export type ArtifactPreset =
  | 'bronze-ding'
  | 'jade-bi'
  | 'blue-white-vase'
  | 'st-pauls-facade'
  | 'ammonite-fossil'
  | 'sun-bird-gold'
  | 'horse-treading-swallow'
  | 'zenghouyi-bianzhong';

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
  {
    id: 'sun-bird-gold',
    name: '商周太阳神鸟金饰',
    era: '商周时期 · 约前 12—11 世纪',
    museum: '成都金沙遗址博物馆镇馆之宝',
    regionLabel: '四川成都',
    description: '中国文化遗产标志原型。内层十二道逆时针旋转的弧形太阳光芒，外环四只首尾相接、翱翔逐日的太阳神鸟，通体捶揲镂空，轻盈如羽。',
  },
  {
    id: 'horse-treading-swallow',
    name: '东汉铜奔马（马踏飞燕）',
    era: '东汉 · 约 2 世纪',
    museum: '甘肃省博物馆镇馆之宝',
    regionLabel: '甘肃兰州',
    description: '中国旅游标志原型。三足腾空、右后蹄轻踏飞燕背脊之上，以绝妙重心平衡凝固奔马嘶鸣御风的东汉青铜流线美学巅峰。',
  },
  {
    id: 'zenghouyi-bianzhong',
    name: '战国曾侯乙青铜编钟架',
    era: '战国早期 · 约前 433 年',
    museum: '湖北省博物馆镇馆之宝',
    regionLabel: '湖北武汉',
    description: '改写世界音乐史的地下礼乐重器。朱漆绘金铜构三层钟架稳托合瓦形青铜钮钟与甬钟，大小递减悬列，展现“一钟双音”的楚地金石之声。',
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
      metalness: eng ? 0.04 : 0.52,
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
        metalness: eng ? 0 : 0.48,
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
  } else if (preset === 'sun-bird-gold') {
    // 商周太阳神鸟金饰 — openwork rotating gold disk with 12 curved sun rays & 4 soaring birds
    const goldMat = new THREE.MeshStandardMaterial({
      color: eng ? 0xf2e3ba : 0xdfb244,
      map: eng ? paperTex : undefined,
      roughness: eng ? 0.86 : 0.26,
      metalness: eng ? 0.06 : 0.5,
      emissive: eng ? 0x000000 : 0x4b3306,
      emissiveIntensity: eng ? 0 : 0.18,
    });
    const standMat = new THREE.MeshStandardMaterial({
      color: eng ? 0x5c4b3a : 0x3b2d22,
      roughness: 0.65,
      metalness: eng ? 0 : 0.35,
    });
    const brassPinMat = new THREE.MeshStandardMaterial({
      color: eng ? 0x8a7048 : 0xb89348,
      roughness: 0.35,
      metalness: 0.48,
    });

    // Display stand holding the delicate openwork gold relic upright
    const cradleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.16, 20), standMat);
    cradleBase.position.y = 0.08;
    g.add(cradleBase);
    for (const side of [-1, 1]) {
      const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.312, 8), brassPinMat);
      prong.position.set(side * 0.32, 0.26, 0);
      prong.rotation.z = side * -0.695;
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.095), brassPinMat);
      clasp.position.set(side * 0.42, 0.375, 0);
      g.add(prong, clasp);
    }

    const diskGrp = new THREE.Group();
    diskGrp.position.set(0, 1.56, 0);

    const makeRing = (rOut: number, rIn: number, depth: number) => {
      const s = new THREE.Shape();
      s.absarc(0, 0, rOut, 0, Math.PI * 2, false);
      const hole = new THREE.Path();
      hole.absarc(0, 0, rIn, 0, Math.PI * 2, true);
      s.holes.push(hole);
      const geo = new THREE.ExtrudeGeometry(s, {
        depth,
        bevelEnabled: true,
        bevelSize: 0.008,
        bevelThickness: 0.008,
        bevelSegments: 1,
        curveSegments: 48,
      });
      geo.translate(0, 0, -depth / 2);
      return new THREE.Mesh(geo, goldMat);
    };

    // Outer frame ring & hollow sun core ring
    diskGrp.add(makeRing(1.26, 1.15, 0.055));
    diskGrp.add(makeRing(0.44, 0.33, 0.055));
    // Subtle inner dividing bridge ring tying rays & birds cleanly
    diskGrp.add(makeRing(0.84, 0.79, 0.036));

    // 12 counterclockwise curved flame sun rays
    const rayShape = new THREE.Shape();
    rayShape.moveTo(0.4, -0.052);
    rayShape.quadraticCurveTo(0.62, -0.14, 0.82, 0.065);
    rayShape.quadraticCurveTo(0.6, 0.015, 0.41, 0.052);
    rayShape.closePath();
    const rayGeo = new THREE.ExtrudeGeometry(rayShape, { depth: 0.048, bevelEnabled: false });
    rayGeo.translate(0, 0, -0.024);

    for (let i = 0; i < 12; i++) {
      const ray = new THREE.Mesh(rayGeo, goldMat);
      ray.rotation.z = (i / 12) * Math.PI * 2;
      ray.userData.noEdges = eng ? false : true;
      diskGrp.add(ray);
    }

    // 4 stylized soaring sun-birds flying head-to-tail counterclockwise around outer halo
    const birdShape = new THREE.Shape();
    birdShape.moveTo(-0.46, 0.9); // tail tip
    birdShape.quadraticCurveTo(-0.24, 1.11, -0.02, 1.08); // upper sweeping wing
    birdShape.quadraticCurveTo(0.24, 1.15, 0.44, 0.98); // neck & crest
    birdShape.quadraticCurveTo(0.52, 0.91, 0.41, 0.86); // beak
    birdShape.quadraticCurveTo(0.18, 0.93, 0.04, 0.83); // breast bridging to inner ring
    birdShape.quadraticCurveTo(-0.14, 0.82, -0.26, 0.92); // folded leg line
    birdShape.quadraticCurveTo(-0.36, 0.86, -0.46, 0.9);
    birdShape.closePath();
    const birdGeo = new THREE.ExtrudeGeometry(birdShape, {
      depth: 0.052,
      bevelEnabled: true,
      bevelSize: 0.006,
      bevelThickness: 0.006,
      bevelSegments: 1,
    });
    birdGeo.translate(0, 0, -0.026);

    for (let b = 0; b < 4; b++) {
      const bird = new THREE.Mesh(birdGeo, goldMat);
      bird.rotation.z = (b / 4) * Math.PI * 2 + 0.12;
      diskGrp.add(bird);
    }

    g.add(diskGrp);
  } else if (preset === 'horse-treading-swallow') {
    // 东汉铜奔马（马踏飞燕） — museum-grade antique Eastern Han verdigris bronze patina,
    // sculpted via continuous variable-radius lofted curves with torsion-free XY frames
    const bronzeMat = new THREE.MeshStandardMaterial({
      color: eng ? 0xebe0c7 : 0x4b7061,
      map: eng ? paperTex : undefined,
      emissive: eng ? 0x000000 : 0x16241e,
      emissiveIntensity: eng ? 0 : 0.14,
      roughness: eng ? 0.88 : 0.44,
      metalness: eng ? 0.06 : 0.42,
    });
    const rodMat = new THREE.MeshStandardMaterial({
      color: eng ? 0x6f5b42 : 0xa88446,
      roughness: 0.38,
      metalness: 0.48,
    });

    type LoftStop = readonly [number, number, number, number]; // [u, rUp, rDown, rZ]

    const sampleLoftStops = (stops: readonly LoftStop[], u: number): [number, number, number] => {
      if (u <= stops[0][0]) return [stops[0][1], stops[0][2], stops[0][3]];
      for (let i = 0; i < stops.length - 1; i++) {
        const a = stops[i];
        const b = stops[i + 1];
        if (u <= b[0]) {
          const t = (u - a[0]) / Math.max(1e-6, b[0] - a[0]);
          // Smoothstep interpolation avoids ringing/pinching between anatomical landmarks
          const s = t * t * (3 - 2 * t);
          return [
            a[1] + (b[1] - a[1]) * s,
            a[2] + (b[2] - a[2]) * s,
            a[3] + (b[3] - a[3]) * s,
          ];
        }
      }
      const last = stops[stops.length - 1];
      return [last[1], last[2], last[3]];
    };

    const createLoftedCurveGeometry = (
      curve: THREE.CatmullRomCurve3,
      stops: readonly LoftStop[],
      tubularSegments: number,
      radialSegments: number,
      crestSharpness = 0.0,
      lateralBinormal = new THREE.Vector3(0, 0, 1)
    ): THREE.BufferGeometry => {
      const positions: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];
      const upRef = new THREE.Vector3();
      const tangent = new THREE.Vector3();
      const binormal = new THREE.Vector3();
      const center = new THREE.Vector3();
      const vert = new THREE.Vector3();

      for (let i = 0; i <= tubularSegments; i++) {
        const u = i / tubularSegments;
        curve.getPointAt(u, center);
        curve.getTangentAt(u, tangent).normalize();

        // Torsion-free frame anchored to lateral Z axis so dorsal/ventral profiles never twist
        upRef.crossVectors(lateralBinormal, tangent);
        if (upRef.lengthSq() < 1e-5) {
          upRef.set(0, 1, 0);
        } else {
          upRef.normalize();
        }
        binormal.crossVectors(tangent, upRef).normalize();

        const [rUp, rDown, rZ] = sampleLoftStops(stops, u);

        for (let j = 0; j <= radialSegments; j++) {
          const v = j / radialSegments;
          const theta = v * Math.PI * 2;
          const cosT = Math.cos(theta);
          const sinT = Math.sin(theta);

          const rVert = cosT >= 0 ? rUp : rDown;
          // Slightly pinch the dorsal ridge (crest/spine) so torso & neck feel sculpted, not tubular
          const crestPinch = cosT > 0 ? 1 - crestSharpness * cosT * cosT : 1;

          vert.copy(center)
            .addScaledVector(upRef, cosT * rVert)
            .addScaledVector(binormal, sinT * rZ * crestPinch);

          positions.push(vert.x, vert.y, vert.z);
          uvs.push(u, v);
        }
      }

      const stride = radialSegments + 1;
      for (let i = 0; i < tubularSegments; i++) {
        for (let j = 0; j < radialSegments; j++) {
          const a = i * stride + j;
          const b = (i + 1) * stride + j;
          const c = (i + 1) * stride + (j + 1);
          const d = i * stride + (j + 1);
          // Outward CCW winding: (d - a) x (b - a) = (+binormal) x (+tangent) = +upRef
          indices.push(a, d, b, b, d, c);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();

      // Weld normals across the theta = 0 / 2pi seam so no specular crease appears along spine
      const normAttr = geo.attributes.normal as THREE.BufferAttribute;
      for (let i = 0; i <= tubularSegments; i++) {
        const i0 = i * stride;
        const i1 = i * stride + radialSegments;
        const nx = normAttr.getX(i0) + normAttr.getX(i1);
        const ny = normAttr.getY(i0) + normAttr.getY(i1);
        const nz = normAttr.getZ(i0) + normAttr.getZ(i1);
        const len = Math.hypot(nx, ny, nz) || 1;
        normAttr.setXYZ(i0, nx / len, ny / len, nz / len);
        normAttr.setXYZ(i1, nx / len, ny / len, nz / len);
      }
      normAttr.needsUpdate = true;
      return geo;
    };

    // Slender antique brass museum mount rod & plinth base collar
    const mountX = -0.1;
    const rodCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.072, 0.036, 16), rodMat);
    rodCollar.position.set(mountX, 0.018, 0);
    g.add(rodCollar);

    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.6, 12), rodMat);
    rod.position.set(mountX, 0.3, 0);
    g.add(rod);

    // Flying swallow (飞燕底座) oriented forward along +X
    const swallowGrp = new THREE.Group();
    swallowGrp.position.set(mountX, 0.62, 0);

    const swBodyCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.28, 0.01, 0),
      new THREE.Vector3(-0.08, 0.0, 0),
      new THREE.Vector3(0.14, 0.015, 0),
      new THREE.Vector3(0.28, 0.045, 0),
      new THREE.Vector3(0.36, 0.055, 0),
    ]);
    const swBodyStops: LoftStop[] = [
      [0.0, 0.001, 0.001, 0.001],
      [0.18, 0.046, 0.038, 0.058],
      [0.48, 0.058, 0.056, 0.095],
      [0.74, 0.056, 0.046, 0.068],
      [0.9, 0.032, 0.024, 0.032],
      [1.0, 0.001, 0.001, 0.001],
    ];
    const swBody = new THREE.Mesh(createLoftedCurveGeometry(swBodyCurve, swBodyStops, 24, 14, 0.06), bronzeMat);
    swBody.userData.noEdges = true;
    swallowGrp.add(swBody);

    // Swept crescent wings with delicate dihedral
    const makeWingHalf = (side: 1 | -1) => {
      const ws = new THREE.Shape();
      ws.moveTo(0.12, 0);
      ws.quadraticCurveTo(0.08, 0.34, -0.34, 0.68);
      ws.quadraticCurveTo(-0.22, 0.34, -0.14, 0.14);
      ws.quadraticCurveTo(-0.18, 0.04, -0.14, 0);
      ws.closePath();
      const wg = new THREE.ExtrudeGeometry(ws, {
        depth: 0.028,
        bevelEnabled: true,
        bevelSize: 0.008,
        bevelThickness: 0.008,
        bevelSegments: 2,
      });
      wg.rotateX(Math.PI / 2);
      if (side === -1) wg.scale(1, 1, -1);
      const mesh = new THREE.Mesh(wg, bronzeMat);
      mesh.position.set(0.02, 0.022, side * 0.025);
      mesh.rotation.x = side * -0.09; // gentle upward gliding dihedral
      mesh.userData.noEdges = true;
      return mesh;
    };
    swallowGrp.add(makeWingHalf(1), makeWingHalf(-1));

    // Forked curved swallow tail feathers
    const tailShape = new THREE.Shape();
    tailShape.moveTo(-0.18, 0.02);
    tailShape.quadraticCurveTo(-0.34, 0.08, -0.52, 0.21);
    tailShape.quadraticCurveTo(-0.38, 0.05, -0.26, 0.0);
    tailShape.quadraticCurveTo(-0.38, -0.05, -0.52, -0.21);
    tailShape.quadraticCurveTo(-0.34, -0.08, -0.18, -0.02);
    tailShape.closePath();
    const swTailGeo = new THREE.ExtrudeGeometry(tailShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelSize: 0.004,
      bevelThickness: 0.004,
      bevelSegments: 1,
    });
    swTailGeo.rotateX(Math.PI / 2);
    const swTail = new THREE.Mesh(swTailGeo, bronzeMat);
    swTail.position.set(0, 0.022, 0);
    swTail.userData.noEdges = true;
    swallowGrp.add(swTail);

    g.add(swallowGrp);

    // Galloping Eastern Han bronze horse (facing +X, right hind hoof poised on swallow back at mountX)
    const horseGrp = new THREE.Group();

    // 1. Continuous sculpted spine + barrel + withers + arched muscular neck + poll
    const spineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.96, 1.56, 0), // rounded croup rear
      new THREE.Vector3(-0.64, 1.66, 0), // high muscular hindquarters (croup)
      new THREE.Vector3(-0.24, 1.58, 0), // sleek athletic dipped loin
      new THREE.Vector3(0.16, 1.57, 0),  // ribcage / mid barrel
      new THREE.Vector3(0.49, 1.68, 0),  // deep chest & shoulder base
      new THREE.Vector3(0.72, 1.9, 0),   // sweeping base of arched neck
      new THREE.Vector3(0.84, 2.22, 0),  // proud curved mid-neck crest
      new THREE.Vector3(0.89, 2.48, 0),  // poll behind ears
    ]);
    const spineStops: LoftStop[] = [
      [0.0, 0.001, 0.001, 0.001],  // closed rear cap
      [0.04, 0.135, 0.155, 0.125], // rounding haunch
      [0.14, 0.215, 0.255, 0.21],  // full sculpted croup / thigh blend
      [0.27, 0.175, 0.185, 0.172], // subtle athletic flank tuck
      [0.42, 0.19, 0.245, 0.198],  // sprung ribcage
      [0.55, 0.228, 0.295, 0.212], // deep powerful brisket & shoulder
      [0.66, 0.205, 0.21, 0.155],  // withers tapering cleanly into neck
      [0.79, 0.152, 0.138, 0.112], // muscular arched crest
      [0.91, 0.118, 0.102, 0.09],  // refined throat-latch
      [0.975, 0.088, 0.078, 0.08], // poll
      [1.0, 0.001, 0.001, 0.001],  // closed cap inside skull
    ];
    const bodyMesh = new THREE.Mesh(
      createLoftedCurveGeometry(spineCurve, spineStops, 56, 24, 0.16),
      bronzeMat
    );
    bodyMesh.userData.noEdges = true;
    horseGrp.add(bodyMesh);

    // 2. Flowing sculpted bronze mane crest anchored seamlessly along the dorsal neck edge
    const maneShape = new THREE.Shape();
    maneShape.moveTo(0.45, 1.84);
    maneShape.quadraticCurveTo(0.6, 2.02, 0.68, 2.24);
    maneShape.quadraticCurveTo(0.75, 2.43, 0.85, 2.58);
    maneShape.lineTo(0.93, 2.5);
    maneShape.quadraticCurveTo(0.84, 2.22, 0.66, 1.86);
    maneShape.closePath();
    const maneGeo = new THREE.ExtrudeGeometry(maneShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelSize: 0.01,
      bevelThickness: 0.01,
      bevelSegments: 2,
    });
    maneGeo.translate(0, 0, -0.018);
    const maneMesh = new THREE.Mesh(maneGeo, bronzeMat);
    maneMesh.userData.noEdges = true;
    horseGrp.add(maneMesh);

    // 3. Sculpted equine head (proud cheek/jowl, tapering nasal bridge, open neighing muzzle)
    const headCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.84, 2.46, 0),
      new THREE.Vector3(0.98, 2.45, 0),
      new THREE.Vector3(1.15, 2.34, 0),
      new THREE.Vector3(1.31, 2.22, 0),
    ]);
    const headStops: LoftStop[] = [
      [0.0, 0.001, 0.001, 0.001],
      [0.16, 0.102, 0.148, 0.094], // sculpted jowl & cranium
      [0.44, 0.092, 0.122, 0.08],  // tapered cheek
      [0.74, 0.064, 0.06, 0.058],  // sleek nasal bridge
      [0.94, 0.05, 0.04, 0.048],   // flared muzzle & nostrils
      [1.0, 0.001, 0.001, 0.001],
    ];
    const headMesh = new THREE.Mesh(
      createLoftedCurveGeometry(headCurve, headStops, 24, 18, 0.12),
      bronzeMat
    );
    headMesh.userData.noEdges = true;
    horseGrp.add(headMesh);

    // Lower jaw forming spirited open whinny mouth
    const jawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.01, 2.36, 0),
      new THREE.Vector3(1.14, 2.25, 0),
      new THREE.Vector3(1.25, 2.15, 0),
    ]);
    const jawStops: LoftStop[] = [
      [0.0, 0.001, 0.001, 0.001],
      [0.24, 0.046, 0.044, 0.052],
      [0.78, 0.03, 0.028, 0.036],
      [1.0, 0.001, 0.001, 0.001],
    ];
    const jawMesh = new THREE.Mesh(
      createLoftedCurveGeometry(jawCurve, jawStops, 14, 12, 0.0),
      bronzeMat
    );
    jawMesh.userData.noEdges = true;
    horseGrp.add(jawMesh);

    // Alert swept ears pointing forward-up & subtle sculpted brow ridges
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.027, 0.135, 8), bronzeMat);
      ear.scale.set(0.75, 1, 1.08);
      ear.position.set(0.9, 2.57, side * 0.052);
      ear.rotation.z = -0.18;
      ear.rotation.x = side * 0.14;
      horseGrp.add(ear);

      const brow = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), bronzeMat);
      brow.scale.set(1.3, 0.85, 0.72);
      brow.position.set(1.04, 2.43, side * 0.072);
      brow.userData.noEdges = true;
      horseGrp.add(brow);
    }

    // 4. Windswept S-curve ribbon tail flowing from inside the rear croup
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.91, 1.61, 0),
      new THREE.Vector3(-1.16, 1.72, 0),
      new THREE.Vector3(-1.39, 1.59, 0),
      new THREE.Vector3(-1.59, 1.66, 0),
      new THREE.Vector3(-1.73, 1.75, 0),
    ]);
    const tailStops: LoftStop[] = [
      [0.0, 0.001, 0.001, 0.001],
      [0.08, 0.058, 0.062, 0.048],
      [0.32, 0.072, 0.078, 0.042],
      [0.64, 0.052, 0.056, 0.03],
      [0.88, 0.03, 0.032, 0.018],
      [1.0, 0.001, 0.001, 0.001],
    ];
    const tailMesh = new THREE.Mesh(
      createLoftedCurveGeometry(tailCurve, tailStops, 28, 12, 0.15),
      bronzeMat
    );
    tailMesh.userData.noEdges = true;
    horseGrp.add(tailMesh);

    // 5. Tapered articulated bronze legs with muscular thighs/shoulders, hocks/knees & flared hooves
    const addTaperedLeg = (pts: [number, number, number][], isHind: boolean, hoofAngleZ = 0) => {
      const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      const legStops: LoftStop[] = isHind
        ? [
            [0.0, 0.001, 0.001, 0.001],
            [0.06, 0.142, 0.148, 0.118], // seamless thigh/haunch blend
            [0.26, 0.092, 0.098, 0.078], // muscular gaskin
            [0.5, 0.058, 0.056, 0.048],  // sculpted hock joint
            [0.78, 0.038, 0.038, 0.034], // slender cannon bone
            [0.94, 0.04, 0.04, 0.036],   // fetlock
            [1.0, 0.033, 0.033, 0.032],  // pastern into hoof
          ]
        : [
            [0.0, 0.001, 0.001, 0.001],
            [0.06, 0.128, 0.132, 0.106], // seamless shoulder blend
            [0.25, 0.082, 0.084, 0.068], // athletic forearm
            [0.5, 0.052, 0.054, 0.045],  // knee contour
            [0.78, 0.036, 0.036, 0.032], // delicate cannon
            [0.94, 0.039, 0.039, 0.035], // fetlock
            [1.0, 0.032, 0.032, 0.031],  // pastern into hoof
          ];
      const legMesh = new THREE.Mesh(
        createLoftedCurveGeometry(curve, legStops, 24, 14, 0.04),
        bronzeMat
      );
      legMesh.userData.noEdges = true;
      horseGrp.add(legMesh);

      const [hx, hy, hz] = pts[pts.length - 1];
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.05, 0.072, 10), bronzeMat);
      hoof.position.set(hx, hy, hz);
      hoof.rotation.z = hoofAngleZ;
      hoof.userData.noEdges = true;
      horseGrp.add(hoof);
    };

    // Right hind leg — sweeping gracefully downward, hoof planted cleanly on swallow back (mountX, 0.675, 0)
    addTaperedLeg(
      [
        [-0.64, 1.56, -0.08],
        [-0.58, 1.26, -0.065],
        [-0.44, 1.03, -0.04],
        [-0.24, 0.85, -0.015],
        [mountX, 0.695, 0],
      ],
      true,
      0.08
    );
    // Left hind leg — kicked dynamically back & trailing in full gallop
    addTaperedLeg(
      [
        [-0.68, 1.58, 0.095],
        [-0.92, 1.32, 0.1],
        [-1.18, 1.12, 0.092],
        [-1.4, 0.96, 0.08],
      ],
      true,
      -0.92
    );
    // Right foreleg — bent sharply high at the knee in dynamic mid-stride
    addTaperedLeg(
      [
        [0.44, 1.5, -0.095],
        [0.67, 1.26, -0.102],
        [0.57, 1.02, -0.095],
        [0.39, 0.92, -0.085],
      ],
      false,
      0.95
    );
    // Left foreleg — flung boldly forward into the wind
    addTaperedLeg(
      [
        [0.46, 1.52, 0.095],
        [0.8, 1.37, 0.095],
        [1.13, 1.25, 0.082],
        [1.37, 1.13, 0.06],
      ],
      false,
      0.98
    );

    g.add(horseGrp);
  } else if (preset === 'zenghouyi-bianzhong') {
    // 战国曾侯乙青铜编钟架 — vermilion lacquer 3-tier rack + graduated almond-section bronze bells
    const lacquerMat = new THREE.MeshStandardMaterial({
      color: eng ? 0xd9cdb2 : 0x8a2620,
      map: eng ? paperTex : undefined,
      roughness: eng ? 0.88 : 0.48,
      metalness: eng ? 0.04 : 0.08,
    });
    const bronzeBellMat = new THREE.MeshStandardMaterial({
      color: eng ? 0xe7dec6 : 0x5d7261,
      map: eng ? paperTex : undefined,
      roughness: eng ? 0.88 : 0.38,
      metalness: eng ? 0.08 : 0.5,
    });
    const giltMat = new THREE.MeshStandardMaterial({
      color: eng ? 0x9b7f50 : 0xc69f4f,
      roughness: 0.34,
      metalness: 0.52,
    });

    // 4 upright lacquered columns with bronze warrior/drum bases
    const colXs = [-1.42, -0.48, 0.48, 1.42];
    for (const x of colXs) {
      const baseDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.24, 12), bronzeBellMat);
      baseDrum.position.set(x, 0.12, 0);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.34, 10), giltMat);
      collar.position.set(x, 0.38, 0);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 2.22, 10), lacquerMat);
      shaft.position.set(x, 1.54, 0);
      g.add(baseDrum, collar, shaft);
    }

    // 3 horizontal vermilion lacquer beams w/ gilded bronze dragon-sleeve ends (梁端铜套)
    const beamYs = [1.14, 1.9, 2.54];
    for (const by of beamYs) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(3.04, 0.095, 0.12), lacquerMat);
      beam.position.set(0, by, 0);
      g.add(beam);
      for (const side of [-1, 1]) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 0.15), giltMat);
        cap.position.set(side * 1.54, by, 0);
        g.add(cap);
      }
    }

    // Almond-section (合瓦形) bronze bell builder
    const makeBellMesh = (w: number, h: number, d: number, isYong: boolean) => {
      const bGrp = new THREE.Group();
      const s = new THREE.Shape();
      s.moveTo(-w * 0.5, 0);
      s.quadraticCurveTo(0, d * 0.65, w * 0.5, 0);
      s.quadraticCurveTo(0, -d * 0.65, -w * 0.5, 0);
      const geo = new THREE.ExtrudeGeometry(s, {
        depth: h,
        bevelEnabled: true,
        bevelSize: 0.006,
        bevelThickness: 0.006,
        bevelSegments: 1,
      });
      geo.rotateX(Math.PI / 2);
      // Slight downward flare from shoulder to mouth
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vy = pos.getY(i);
        const flare = 0.86 + (-vy / h) * 0.24;
        pos.setX(i, pos.getX(i) * flare);
        pos.setZ(i, pos.getZ(i) * flare);
      }
      geo.computeVertexNormals();
      const body = new THREE.Mesh(geo, bronzeBellMat);
      body.userData.noEdges = eng ? false : true;
      bGrp.add(body);

      // Subtle gilded inscription / boss ring band
      const band = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, h * 0.1, d * 0.72), giltMat);
      band.position.set(0, -h * 0.42, 0);
      band.userData.noEdges = true;
      bGrp.add(band);

      if (isYong) {
        // Angled suspension shank (甬)
        const shank = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.13, w * 0.16, h * 0.3, 8), bronzeBellMat);
        shank.position.set(0, h * 0.12, 0);
        shank.userData.noEdges = true;
        bGrp.add(shank);
      } else {
        // Small suspension loop (钮)
        const loop = new THREE.Mesh(new THREE.TorusGeometry(w * 0.16, w * 0.045, 6, 12, Math.PI), giltMat);
        loop.position.set(0, 0.01, 0);
        loop.userData.noEdges = true;
        bGrp.add(loop);
      }
      return bGrp;
    };

    const hangBay = (
      xPositions: number[],
      beamY: number,
      hStart: number,
      hEnd: number,
      tilt: number,
      isYong: boolean
    ) => {
      const total = xPositions.length;
      for (let i = 0; i < total; i++) {
        const t = total > 1 ? i / (total - 1) : 0;
        const x = xPositions[i];
        const h = hStart + (hEnd - hStart) * t;
        const w = h * 0.48;
        const d = h * 0.32;
        const hookLen = isYong ? 0.14 : 0.08;
        const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, hookLen, 6), giltMat);
        hook.position.set(x, beamY - hookLen / 2 - 0.03, 0);
        hook.userData.noEdges = true;
        g.add(hook);

        const bell = makeBellMesh(w, h, d, isYong);
        bell.position.set(x, beamY - hookLen - (isYong ? h * 0.24 : 0.02), 0);
        bell.rotation.x = tilt;
        g.add(bell);
      }
    };

    // Place bells strictly inside the 3 bays between columns [-1.42, -0.48, 0.48, 1.42]
    // Bottom massive bass yongzhong (2+2+2 = 6), middle medium yongzhong (3+3+3 = 9), top crisp niuzhong (4+4+4 = 12)
    hangBay([-1.16, -0.74, -0.22, 0.22, 0.74, 1.16], beamYs[0], 0.72, 0.48, 0.22, true);
    hangBay([-1.2, -0.95, -0.7, -0.26, 0, 0.26, 0.7, 0.95, 1.2], beamYs[1], 0.44, 0.3, 0.18, true);
    hangBay([-1.24, -1.04, -0.84, -0.64, -0.29, -0.1, 0.1, 0.29, 0.64, 0.84, 1.04, 1.24], beamYs[2], 0.3, 0.2, 0.05, false);
  }

  applyEdges(g, eng ? 0x3b2c20 : 0x2c221a, eng ? 0.65 : 0.18);
  return g;
}
