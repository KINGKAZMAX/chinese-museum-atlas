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

const cachedCustomTex = new Map<string, THREE.CanvasTexture>();

function getCachedCanvasTexture(key: string, builder: () => HTMLCanvasElement, repeatX = 1, repeatY = 1) {
  if (!cachedCustomTex.has(key)) {
    const tex = new THREE.CanvasTexture(builder());
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.needsUpdate = true;
    cachedCustomTex.set(key, tex);
  }
  return cachedCustomTex.get(key)!;
}

function makeGlazedTileTexture(key: string, baseHex: string, ribHex: string, darkHex: string, rx = 4, ry = 2) {
  return getCachedCanvasTexture(
    `tile-${key}`,
    () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x += 12) {
        ctx.fillStyle = ribHex;
        ctx.fillRect(x, 0, 5, 256);
        ctx.fillStyle = darkHex;
        ctx.globalAlpha = 0.28;
        ctx.fillRect(x + 9, 0, 3, 256);
        ctx.globalAlpha = 1;
      }
      for (let y = 0; y < 256; y += 28) {
        ctx.fillStyle = darkHex;
        ctx.globalAlpha = 0.22;
        ctx.fillRect(0, y, 256, 2);
        ctx.globalAlpha = 1;
      }
      return c;
    },
    rx,
    ry
  );
}

function makeCloudDragonTexture() {
  return getCachedCanvasTexture('cloud-dragon', () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 384;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#ebe6da';
    ctx.fillRect(0, 0, 256, 384);
    ctx.strokeStyle = '#9a9180';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 236, 364);
    ctx.strokeStyle = '#b3aa98';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(20, 20, 216, 344);
    // Stylized cloud scrolls and twin dragon relief motif
    ctx.strokeStyle = '#8b8170';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(64, 330);
    ctx.bezierCurveTo(185, 290, 55, 230, 185, 178);
    ctx.bezierCurveTo(210, 140, 75, 118, 128, 62);
    ctx.stroke();
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 6; i++) {
      const cy = 70 + i * 48;
      const cx = i % 2 === 0 ? 78 : 178;
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0.2, Math.PI * 1.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + (i % 2 === 0 ? 16 : -16), cy + 10, 12, 0, Math.PI * 1.5);
      ctx.stroke();
    }
    // Flaming pearl near top
    ctx.fillStyle = '#c8beaa';
    ctx.beginPath();
    ctx.arc(128, 92, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return c;
  });
}

function makePerforatedGoldLouverTexture() {
  return getCachedCanvasTexture(
    'hk-palace-louver',
    () => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 256;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#c9b182';
      ctx.fillRect(0, 0, 512, 256);
      // Horizontal curved aluminum bands mimicking 3,999 perforated gold panels
      for (let y = 0; y < 256; y += 16) {
        const g = ctx.createLinearGradient(0, y, 0, y + 16);
        g.addColorStop(0, '#d8c296');
        g.addColorStop(0.55, '#c1a673');
        g.addColorStop(1, '#8c7448');
        ctx.fillStyle = g;
        ctx.fillRect(0, y, 512, 16);
        // Subtle staggered perforation grid dots
        ctx.fillStyle = 'rgba(65, 50, 28, 0.34)';
        for (let x = ((y / 16) % 2) * 5; x < 512; x += 10) {
          const density = Math.sin((x / 512) * Math.PI) * 0.65 + 0.35;
          if (density > 0.42) {
            ctx.beginPath();
            ctx.arc(x, y + 7, 1.5 + density * 0.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.fillStyle = 'rgba(58,44,24,0.38)';
        ctx.fillRect(0, y + 15, 512, 1);
      }
      return c;
    },
    1,
    1
  );
}

function makeTaipeiFacadeTexture() {
  return getCachedCanvasTexture(
    'tw-npm-facade',
    () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 128;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#e6d9b8';
      ctx.fillRect(0, 0, 256, 128);
      // Tile coursing lines
      ctx.fillStyle = 'rgba(155, 134, 92, 0.16)';
      for (let y = 0; y < 128; y += 8) ctx.fillRect(0, y, 256, 1);
      // Fine palace vertical window rhythm
      for (let row = 0; row < 2; row++) {
        for (let x = 14; x < 246; x += 28) {
          const y = 20 + row * 56;
          ctx.fillStyle = '#5a4a38';
          ctx.fillRect(x, y, 16, 34);
          ctx.fillStyle = '#7b8c8e';
          ctx.fillRect(x + 2, y + 2, 12, 30);
          ctx.fillStyle = '#d4c19a';
          ctx.fillRect(x + 7, y + 2, 2, 30);
          ctx.fillRect(x + 2, y + 16, 12, 2);
        }
      }
      return c;
    },
    1,
    1
  );
}

function makeBrushedAlumSeamTexture() {
  return getCachedCanvasTexture(
    'mo-alum-seam',
    () => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 256;
      const ctx = c.getContext('2d')!;
      const grad = ctx.createLinearGradient(0, 0, 512, 0);
      grad.addColorStop(0, '#c0c8cd');
      grad.addColorStop(0.5, '#d7dde1');
      grad.addColorStop(1, '#b6bec4');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = 'rgba(72, 82, 90, 0.36)';
      ctx.lineWidth = 1.5;
      for (let x = 0; x < 512; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 256);
        ctx.stroke();
      }
      for (let y = 0; y < 256; y += 22) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(512, y);
        ctx.stroke();
      }
      return c;
    },
    1,
    1
  );
}

function makeLanyangScoreTexture() {
  return getCachedCanvasTexture(
    'tw-lanyang-score',
    () => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 256;
      const ctx = c.getContext('2d')!;
      // Vivaldi "Four Seasons" musical rhythm of dark wet granite, mid grey stone & cast aluminum bands
      const palette = ['#434749', '#5a5e60', '#7a7e7f', '#a6aeb2', '#393d3f', '#8e9396'];
      const widths = [12, 8, 18, 6, 22, 10, 14, 7, 16, 9, 24, 6, 12, 15, 8, 20];
      let x = 0;
      let idx = 0;
      while (x < 512) {
        const w = widths[idx % widths.length];
        ctx.fillStyle = palette[idx % palette.length];
        ctx.fillRect(x, 0, w, 256);
        // Horizontal stone joint variation
        ctx.fillStyle = 'rgba(20,24,26,0.28)';
        for (let y = (idx * 17) % 36; y < 256; y += 28 + (idx % 3) * 10) {
          ctx.fillRect(x, y, w, 2);
        }
        x += w;
        idx++;
      }
      return c;
    },
    2,
    1
  );
}

function makeSunBirdGlyphTexture() {
  return getCachedCanvasTexture('jinsha-sun-bird', () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#334849';
    ctx.fillRect(0, 0, 256, 256);
    ctx.translate(128, 128);
    ctx.strokeStyle = '#d4af52';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 104, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#d4af52';
    for (let i = 0; i < 12; i++) {
      ctx.save();
      ctx.rotate((i / 12) * Math.PI * 2);
      ctx.beginPath();
      ctx.moveTo(40, -6);
      ctx.quadraticCurveTo(64, -20, 78, -2);
      ctx.quadraticCurveTo(56, 8, 40, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    return c;
  });
}

function makeBoardwalkTexture() {
  return getCachedCanvasTexture(
    'boardwalk-wood',
    () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 128;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#9c7853';
      ctx.fillRect(0, 0, 256, 128);
      for (let y = 0; y < 128; y += 8) {
        ctx.fillStyle = y % 16 === 0 ? '#a8845e' : '#8b6845';
        ctx.fillRect(0, y, 256, 6);
        ctx.fillStyle = 'rgba(48,32,18,0.42)';
        ctx.fillRect(0, y + 6, 256, 2);
      }
      return c;
    },
    2,
    1
  );
}

/** Draws authentic Ming-Qing 和玺彩画 beam frieze across the top of a canvas */
function drawHexiFrieze(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  isEng: boolean,
  repeatCount: number
) {
  ctx.fillStyle = isEng ? '#5b6f68' : '#1b474b';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = isEng ? '#74634b' : '#203b66';
  ctx.fillRect(0, h * 0.14, w, h * 0.56);

  const cellW = w / repeatCount;
  for (let i = 0; i < repeatCount; i++) {
    const x0 = i * cellW;
    // Outer alternating green/blue panel blocks
    ctx.fillStyle = isEng
      ? i % 2 === 0
        ? '#586d67'
        : '#6e5f4d'
      : i % 2 === 0
        ? '#1f5355'
        : '#233f6c';
    ctx.fillRect(x0 + 2, h * 0.16, cellW - 4, h * 0.52);

    // Gold border framing each painted architrave bay
    ctx.strokeStyle = isEng ? '#dfbe74' : '#e0b243';
    ctx.lineWidth = Math.max(1.5, h * 0.045);
    ctx.strokeRect(x0 + 4, h * 0.18, cellW - 8, h * 0.48);

    // Stylized twin-dragon diamond scroll motif
    const cx = x0 + cellW * 0.5;
    const cy = h * 0.42;
    ctx.beginPath();
    ctx.moveTo(cx - cellW * 0.28, cy);
    ctx.lineTo(cx, cy - h * 0.15);
    ctx.lineTo(cx + cellW * 0.28, cy);
    ctx.lineTo(cx, cy + h * 0.15);
    ctx.closePath();
    ctx.strokeStyle = isEng ? '#f0d89d' : '#f0c85c';
    ctx.lineWidth = Math.max(1.2, h * 0.036);
    ctx.stroke();

    ctx.fillStyle = isEng ? '#e8c97e' : '#dfb040';
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(2, h * 0.055), 0, Math.PI * 2);
    ctx.fill();
  }

  // Crimson-vermilion lower beam soffit lip & gilded bead line
  ctx.fillStyle = isEng ? '#8e7152' : '#7f1f17';
  ctx.fillRect(0, h * 0.72, w, h * 0.28);
  ctx.fillStyle = isEng ? '#e2c47d' : '#e4b84a';
  ctx.fillRect(0, h * 0.7, w, Math.max(2, h * 0.04));
  ctx.fillRect(0, h * 0.08, w, Math.max(1.5, h * 0.035));
}

/** Draws authentic 三交六椀菱花隔扇 gilded lattice door/window panels inside one bay */
function drawSanJiaoLatticeBay(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  bw: number,
  bh: number,
  isEng: boolean,
  leaves: number,
  isGrandDoor: boolean
) {
  const padX = bw * 0.06;
  const innerX = bx + padX;
  const innerW = bw - padX * 2;
  const leafW = innerW / leaves;

  // Dark lacquered shadow cavity behind the upper latticework
  const skirtTop = isGrandDoor ? by + bh * 0.71 : by + bh * 0.67;
  ctx.fillStyle = isEng ? '#4a3827' : '#2a120e';
  ctx.fillRect(innerX, by, innerW, skirtTop - by);

  // Lower crimson skirt panels (裙板) & stone wainscot base
  ctx.fillStyle = isEng ? '#dfd1b6' : isGrandDoor ? '#7a1c14' : '#85221a';
  ctx.fillRect(innerX, skirtTop, innerW, by + bh - skirtTop);

  // Draw individual door/window leaf frames
  const frameColor = isEng ? '#4c3825' : '#dfb045';
  const railColor = isEng ? '#6a4d32' : '#8a231a';
  const gridColor = isEng ? '#f3e7c9' : '#e6bd56';

  for (let l = 0; l < leaves; l++) {
    const lx = innerX + l * leafW;
    const lw = leafW;

    // Outer stiles of each leaf
    ctx.strokeStyle = isEng ? '#3b2c20' : '#4a110c';
    ctx.lineWidth = Math.max(1.2, lw * 0.08);
    ctx.strokeRect(lx + 0.5, by + 0.5, lw - 1, bh - 1);

    // Gilded mullion perimeter inside upper lattice pane
    const paneY = by + bh * 0.04;
    const paneH = skirtTop - by - bh * 0.08;
    const paneX = lx + lw * 0.1;
    const paneW = lw * 0.8;

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(1, lw * 0.06);
    ctx.strokeRect(paneX, paneY, paneW, paneH);

    // 三交六椀菱花: repeating diamond + vertical + horizontal hexagonal lattice motif
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = Math.max(0.9, lw * 0.045);
    const rows = isGrandDoor ? 5 : 4;
    const rowH = paneH / rows;
    ctx.beginPath();
    // Vertical centerline
    ctx.moveTo(paneX + paneW * 0.5, paneY);
    ctx.lineTo(paneX + paneW * 0.5, paneY + paneH);
    for (let r = 0; r < rows; r++) {
      const y0 = paneY + r * rowH;
      const ym = y0 + rowH * 0.5;
      const y1 = y0 + rowH;
      // Horizontal cross bar
      ctx.moveTo(paneX, ym);
      ctx.lineTo(paneX + paneW, ym);
      // Diamond flower diagonals
      ctx.moveTo(paneX, ym);
      ctx.lineTo(paneX + paneW * 0.5, y0);
      ctx.lineTo(paneX + paneW, ym);
      ctx.lineTo(paneX + paneW * 0.5, y1);
      ctx.closePath();
    }
    ctx.stroke();

    // Small golden waist bar (绦环板) just below the lattice
    const waistY = skirtTop + bh * 0.02;
    const waistH = bh * 0.065;
    ctx.fillStyle = railColor;
    ctx.fillRect(paneX, waistY, paneW, waistH);
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(1, lw * 0.04);
    ctx.strokeRect(paneX, waistY, paneW, waistH);

    // Lower carved skirt frame + gilded boss/ring knocker on grand doors
    const panelY = skirtTop + bh * 0.11;
    const panelH = by + bh - panelY - bh * 0.03;
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(1, lw * 0.045);
    ctx.strokeRect(paneX, panelY, paneW, panelH);

    if (isGrandDoor && (l === Math.floor(leaves / 2) - 1 || l === Math.floor(leaves / 2))) {
      ctx.fillStyle = isEng ? '#b6904d' : '#f0ca5d';
      ctx.beginPath();
      ctx.arc(lx + lw * 0.5, skirtTop + bh * 0.052, Math.max(1.8, lw * 0.12), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Draws the iconic dark-blue gold-bordered vertical plaque 建极绥猷 */
function drawJianjiPlaque(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  isEng: boolean
) {
  // Subtle drop shadow
  ctx.fillStyle = 'rgba(20,12,8,0.42)';
  ctx.fillRect(x + 2, y + 3, w, h);

  // Dark imperial blue-lacquer body
  ctx.fillStyle = isEng ? '#2d3b4d' : '#102246';
  ctx.fillRect(x, y, w, h);

  // Double gold embossed frame
  ctx.strokeStyle = isEng ? '#e2c070' : '#f0c44f';
  ctx.lineWidth = Math.max(2.5, w * 0.065);
  ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
  ctx.strokeStyle = isEng ? '#bfa05b' : '#c69324';
  ctx.lineWidth = Math.max(1.2, w * 0.025);
  ctx.strokeRect(x + w * 0.11, y + h * 0.075, w * 0.78, h * 0.85);

  // Corner gold accents
  const cs = Math.max(4, w * 0.09);
  ctx.fillStyle = isEng ? '#e2c070' : '#f2ca58';
  for (const [cx, cy] of [
    [x + 4, y + 4],
    [x + w - cs - 4, y + 4],
    [x + 4, y + h - cs - 4],
    [x + w - cs - 4, y + h - cs - 4],
  ]) {
    ctx.fillRect(cx, cy, cs, cs);
  }

  // Vertical crisp serif glyphs: 建 极 绥 猷
  const chars = ['建', '极', '绥', '猷'];
  ctx.fillStyle = isEng ? '#f4e2b2' : '#f7d56c';
  const fontSize = Math.round(h * 0.175);
  ctx.font = `700 ${fontSize}px "Noto Serif SC", "Songti SC", "STSong", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < chars.length; i++) {
    const gy = y + h * (0.21 + i * 0.195);
    ctx.fillText(chars[i], x + w * 0.5, gy);
  }
}

function makeTaihePlaqueTexture(isEng: boolean) {
  return getCachedCanvasTexture(
    `taihe-plaque-${isEng ? 'eng' : 'mat'}`,
    () => {
      const c = document.createElement('canvas');
      c.width = 160;
      c.height = 240;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = isEng ? '#2a3747' : '#0f2042';
      ctx.fillRect(0, 0, 160, 240);
      drawJianjiPlaque(ctx, 4, 4, 152, 232, isEng);
      return c;
    },
    1,
    1
  );
}

function makeTaiheFriezeTexture(isEng: boolean) {
  return getCachedCanvasTexture(
    `taihe-frieze-${isEng ? 'eng' : 'mat'}`,
    () => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 64;
      const ctx = c.getContext('2d')!;
      drawHexiFrieze(ctx, 512, 64, isEng, 11);
      return c;
    },
    1,
    1
  );
}

function makeTaiheFacadeTexture(isEng: boolean) {
  return getCachedCanvasTexture(
    `taihe-facade-11bay-${isEng ? 'eng' : 'mat'}`,
    () => {
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 384;
      const ctx = c.getContext('2d')!;

      // Deep palace vermilion wall (or crisp ivory parchment in engraving mode)
      ctx.fillStyle = isEng ? '#efe5cf' : '#7e2219';
      ctx.fillRect(0, 0, 1024, 384);

      // Subtle vertical warm light-to-shadow gradient under the deep eaves
      const g = ctx.createLinearGradient(0, 68, 0, 384);
      g.addColorStop(0, isEng ? 'rgba(59,44,32,0.16)' : 'rgba(35,8,4,0.34)');
      g.addColorStop(0.28, 'rgba(0,0,0,0)');
      g.addColorStop(1, isEng ? 'rgba(59,44,32,0.08)' : 'rgba(40,10,6,0.18)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 68, 1024, 316);

      // Upper 和玺彩画 painted beam frieze
      drawHexiFrieze(ctx, 1024, 72, isEng, 11);

      // White marble threshold plinth strip along bottom
      ctx.fillStyle = isEng ? '#f7f1e2' : '#e6dfd0';
      ctx.fillRect(0, 356, 1024, 28);
      ctx.fillStyle = isEng ? '#a6957c' : '#c9bfa8';
      ctx.fillRect(0, 356, 1024, 4);

      // 11 authentic imperial bays separated by darker crimson pilasters
      const bays = 11;
      const bayW = 1024 / bays;
      for (let i = 0; i < bays; i++) {
        const bx = i * bayW;
        const isCenter = i === 5;
        const isInner = i >= 4 && i <= 6;
        const isEnd = i === 0 || i === 10;

        if (isEnd) {
          // Outer end bays have solid vermilion wall framing smaller high lattice window
          ctx.fillStyle = isEng ? '#e8dcc3' : '#7a2017';
          ctx.fillRect(bx, 72, bayW, 284);
          drawSanJiaoLatticeBay(ctx, bx + 6, 104, bayW - 12, 186, isEng, 2, false);
        } else {
          // Upper gilded lintel transom above doors
          ctx.fillStyle = isEng ? '#dcd0b8' : '#611610';
          ctx.fillRect(bx, 72, bayW, isCenter ? 32 : 24);
          drawSanJiaoLatticeBay(
            ctx,
            bx,
            isCenter ? 104 : 96,
            bayW,
            isCenter ? 252 : 260,
            isEng,
            isCenter ? 6 : 4,
            isInner
          );
        }
      }

      // Vertical darker crimson structural pilasters dividing all 11 bays
      for (let p = 0; p <= bays; p++) {
        const px = p * bayW - 5;
        ctx.fillStyle = isEng ? '#6b4f38' : '#581410';
        ctx.fillRect(px, 70, 10, 290);
        ctx.fillStyle = isEng ? '#9b7b59' : '#96271d';
        ctx.fillRect(px + 2, 70, 3, 290);
      }

      // Subtle central vertical dark-blue gold-bordered plaque 建极绥猷 motif
      drawJianjiPlaque(ctx, 512 - 34, 18, 68, 96, isEng);

      return c;
    },
    1,
    1
  );
}

function makeTaiheSideTexture(isEng: boolean) {
  return getCachedCanvasTexture(
    `taihe-side-5bay-${isEng ? 'eng' : 'mat'}`,
    () => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 384;
      const ctx = c.getContext('2d')!;

      ctx.fillStyle = isEng ? '#efe5cf' : '#7e2219';
      ctx.fillRect(0, 0, 512, 384);

      drawHexiFrieze(ctx, 512, 72, isEng, 5);

      // Marble base threshold strip
      ctx.fillStyle = isEng ? '#f7f1e2' : '#e6dfd0';
      ctx.fillRect(0, 356, 512, 28);
      ctx.fillStyle = isEng ? '#a6957c' : '#c9bfa8';
      ctx.fillRect(0, 356, 512, 4);

      // 5 authentic side bays with vermilion pilasters & gilded lattice windows
      const bays = 5;
      const bayW = 512 / bays;
      for (let i = 0; i < bays; i++) {
        const bx = i * bayW;
        const isSolidEnd = i === 0 || i === 4;
        if (isSolidEnd) {
          ctx.fillStyle = isEng ? '#e8dcc3' : '#7a2017';
          ctx.fillRect(bx, 72, bayW, 284);
          drawSanJiaoLatticeBay(ctx, bx + 8, 108, bayW - 16, 178, isEng, 2, false);
        } else {
          drawSanJiaoLatticeBay(ctx, bx, 98, bayW, 258, isEng, 4, i === 2);
        }
      }

      for (let p = 0; p <= bays; p++) {
        const px = p * bayW - 5;
        ctx.fillStyle = isEng ? '#6b4f38' : '#581410';
        ctx.fillRect(px, 70, 10, 290);
        ctx.fillStyle = isEng ? '#9b7b59' : '#96271d';
        ctx.fillRect(px + 2, 70, 3, 290);
      }

      return c;
    },
    1,
    1
  );
}

function makeTaiheClerestoryTexture(isEng: boolean, bays: number) {
  return getCachedCanvasTexture(
    `taihe-clerestory-${bays}-${isEng ? 'eng' : 'mat'}`,
    () => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 128;
      const ctx = c.getContext('2d')!;

      ctx.fillStyle = isEng ? '#efe5cf' : '#7e2219';
      ctx.fillRect(0, 0, 512, 128);

      drawHexiFrieze(ctx, 512, 34, isEng, bays);

      const bayW = 512 / bays;
      for (let i = 0; i < bays; i++) {
        const bx = i * bayW;
        drawSanJiaoLatticeBay(ctx, bx + 2, 40, bayW - 4, 82, isEng, bays >= 7 ? 2 : 3, false);
        ctx.fillStyle = isEng ? '#6b4f38' : '#581410';
        ctx.fillRect(bx - 3, 34, 6, 94);
      }
      ctx.fillStyle = isEng ? '#6b4f38' : '#581410';
      ctx.fillRect(506, 34, 6, 94);

      return c;
    },
    1,
    1
  );
}

function makeWaterRippleTexture(baseHex: string, rippleHex: string, key: string) {
  return getCachedCanvasTexture(
    `water-${key}`,
    () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = rippleHex;
      ctx.lineWidth = 2;
      for (let y = 12; y < 256; y += 22) {
        ctx.beginPath();
        for (let x = 0; x <= 256; x += 16) {
          const yy = y + Math.sin((x / 256) * Math.PI * 2 + y * 0.14) * 3.5;
          if (x === 0) ctx.moveTo(x, yy);
          else ctx.lineTo(x, yy);
        }
        ctx.stroke();
      }
      return c;
    },
    2,
    2
  );
}

function makeHunanWallTexture() {
  return getCachedCanvasTexture(
    'hunan-bronze-wall',
    () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 128;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#4e433a';
      ctx.fillRect(0, 0, 256, 128);
      for (let y = 0; y < 128; y += 16) {
        ctx.fillStyle = y % 32 === 0 ? 'rgba(130,104,76,0.22)' : 'rgba(28,22,18,0.26)';
        ctx.fillRect(0, y, 256, 2);
      }
      for (let x = 0; x < 256; x += 32) {
        ctx.fillStyle = 'rgba(24,20,16,0.34)';
        ctx.fillRect(x, 0, 2, 128);
      }
      return c;
    },
    2,
    1
  );
}

interface CurvedHipRoofOptions {
  ridgeRatio?: number;
  ridgeMat?: THREE.Material;
  soffitMat?: THREE.Material;
  cornerLift?: number;
  eaveFlare?: number;
  curvePower?: number;
  withChiwen?: boolean;
  beastsPerHip?: number;
  segU?: number;
  segS?: number;
}

/**
 * Adds a sculpted imperial chiwen (螭吻) dragon-owl finial at the main ridge end.
 */
function createChiwenFinial(mat: THREE.Material, side: 1 | -1, scale = 1): THREE.Mesh {
  const s = new THREE.Shape();
  s.moveTo(-0.08 * scale, 0);
  s.lineTo(0.08 * scale, 0);
  s.quadraticCurveTo(0.11 * scale, 0.14 * scale, 0.04 * scale, 0.25 * scale);
  s.quadraticCurveTo(-0.06 * scale, 0.28 * scale, -0.09 * scale, 0.18 * scale);
  s.quadraticCurveTo(-0.14 * scale, 0.1 * scale, -0.08 * scale, 0);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.08 * scale, bevelEnabled: true, bevelSize: 0.008 * scale, bevelThickness: 0.008 * scale, bevelSegments: 1 });
  geo.center();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.x = side;
  return mesh;
}

/**
 * Builds a genuine curved Chinese hip roof (反宇起翘举折庑殿顶) with concave slope,
 * upturned flying eaves at all four corners, explicit main/hip ridges, optional
 * chiwen dragon finials, and imperial ridge guardian beasts.
 */
function createCurvedHipRoof(
  w: number,
  h: number,
  d: number,
  tileMat: THREE.Material,
  options: CurvedHipRoofOptions = {}
): THREE.Group {
  const {
    ridgeRatio = 0.52,
    ridgeMat = tileMat,
    soffitMat,
    cornerLift = 0.16,
    eaveFlare = 0.14,
    curvePower = 1.48,
    withChiwen = false,
    beastsPerHip = 0,
    segU = 10,
    segS = 14,
  } = options;

  const group = new THREE.Group();
  const halfW = w / 2;
  const halfD = d / 2;
  const halfR = (w * ridgeRatio) / 2;

  const evalPoint = (
    topA: THREE.Vector3,
    topB: THREE.Vector3,
    botA: THREE.Vector3,
    botB: THREE.Vector3,
    u: number,
    s: number
  ) => {
    // u: 0 at ridge, 1 at eave; s: 0..1 along span
    const tx = topA.x + (topB.x - topA.x) * s;
    const tz = topA.z + (topB.z - topA.z) * s;
    const bx = botA.x + (botB.x - botA.x) * s;
    const bz = botA.z + (botB.z - botA.z) * s;
    const cornerParam = Math.pow(Math.abs(s * 2 - 1), 2.4);
    const flare = 1 + eaveFlare * cornerParam * Math.pow(u, 1.9);
    const px = tx + (bx - tx) * u * flare;
    const pz = tz + (bz - tz) * u * flare;
    const juzhe = Math.pow(1 - u, curvePower);
    const lift = cornerLift * cornerParam * Math.pow(u, 2.2);
    const py = h * juzhe + lift;
    return new THREE.Vector3(px, py, pz);
  };

  const buildSlopeFace = (
    topA: THREE.Vector3,
    topB: THREE.Vector3,
    botA: THREE.Vector3,
    botB: THREE.Vector3
  ) => {
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      for (let is = 0; is <= segS; is++) {
        const s = is / segS;
        const p = evalPoint(topA, topB, botA, botB, u, s);
        positions.push(p.x, p.y, p.z);
        uvs.push(s, 1 - u);
      }
    }
    const stride = segS + 1;
    for (let iu = 0; iu < segU; iu++) {
      for (let is = 0; is < segS; is++) {
        const a = iu * stride + is;
        const b = a + 1;
        const c = (iu + 1) * stride + is;
        const dIdx = c + 1;
        indices.push(a, c, b, b, c, dIdx);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    // Clone material with DoubleSide only if needed for eaves underneath
    const mesh = new THREE.Mesh(geo, tileMat);
    mesh.userData.noEdges = true;
    group.add(mesh);
  };

  const tL = new THREE.Vector3(-halfR, h, 0);
  const tR = new THREE.Vector3(halfR, h, 0);
  const bFL = new THREE.Vector3(-halfW, 0, halfD);
  const bFR = new THREE.Vector3(halfW, 0, halfD);
  const bBR = new THREE.Vector3(halfW, 0, -halfD);
  const bBL = new THREE.Vector3(-halfW, 0, -halfD);

  // Wind counter-clockwise as viewed from outside each slope
  buildSlopeFace(tL, tR, bFL, bFR); // Front (+Z)
  buildSlopeFace(tR, tL, bBR, bBL); // Back (-Z)
  buildSlopeFace(tR, tR, bFR, bBR); // Right (+X)
  buildSlopeFace(tL, tL, bBL, bFL); // Left (-X)

  // Eave underside soffit cap to give realistic thickness and deep shadow
  const soffit = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.96, 0.06, d * 0.96),
    soffitMat ?? ridgeMat
  );
  soffit.position.y = 0.03;
  group.add(soffit);

  // Curved main ridge beam (正脊)
  if (ridgeRatio > 0.02) {
    const ridgeMesh = new THREE.Mesh(
      new THREE.BoxGeometry(w * ridgeRatio + 0.08, 0.11, 0.12),
      ridgeMat
    );
    ridgeMesh.position.y = h + 0.035;
    group.add(ridgeMesh);
  }

  // Four curved hip ridges (四条垂脊)
  const corners: [THREE.Vector3, THREE.Vector3][] = [
    [tL, bFL],
    [tR, bFR],
    [tR, bBR],
    [tL, bBL],
  ];
  for (const [topP, botP] of corners) {
    const curvePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      const p = evalPoint(topP, topP, botP, botP, u, 0);
      p.y += 0.025;
      curvePts.push(p);
    }
    const hipCurve = new THREE.CatmullRomCurve3(curvePts);
    const hipTube = new THREE.Mesh(new THREE.TubeGeometry(hipCurve, 12, 0.036, 6, false), ridgeMat);
    hipTube.userData.noEdges = true;
    group.add(hipTube);

    // Optional imperial guardian beasts (脊兽) aligned along the upturned tip
    if (beastsPerHip > 0) {
      const count = Math.min(beastsPerHip, 10);
      const bGeo = new THREE.BoxGeometry(0.032, 0.052, 0.032);
      const inst = new THREE.InstancedMesh(bGeo, ridgeMat, count);
      inst.userData.noEdges = true;
      const dummy = new THREE.Object3D();
      for (let b = 0; b < count; b++) {
        const u = 0.68 + (b / Math.max(1, count)) * 0.3;
        const pos = hipCurve.getPoint(u);
        dummy.position.set(pos.x, pos.y + 0.038 + (b === count - 1 ? 0.014 : 0), pos.z);
        dummy.scale.setScalar(b === count - 1 ? 1.15 : 0.72 + (b / count) * 0.3);
        dummy.updateMatrix();
        inst.setMatrixAt(b, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      group.add(inst);
    }
  }

  // Optional sculpted chiwen finials (螭吻兽头) at both main ridge ends
  if (withChiwen && ridgeRatio > 0.08) {
    for (const side of [-1, 1] as const) {
      const chiwen = createChiwenFinial(ridgeMat, side, Math.max(0.85, w * 0.22));
      chiwen.position.set(side * (halfR + 0.03), h + 0.14, 0);
      group.add(chiwen);
    }
  }

  return group;
}

/** Builds a traditional Sumeru pedestal base (须弥座束腰台基) */
function createSumeruBase(w: number, h: number, d: number, stoneMat: THREE.Material, waistMat?: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const foot = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.3, d), stoneMat);
  foot.position.y = h * 0.15;
  const waist = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, h * 0.4, d - 0.12), waistMat ?? stoneMat);
  waist.position.y = h * 0.5;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h * 0.3, d + 0.02), stoneMat);
  cap.position.y = h * 0.85;
  g.add(foot, waist, cap);
  return g;
}

/** Adds marble balustrade railings, lotus posts (望柱), and optional drainage spouts (螭首) */
function addMarbleRailingPerimeter(
  group: THREE.Group,
  w: number,
  d: number,
  yBase: number,
  zOffset: number,
  mat: THREE.Material,
  postsX: number,
  postsZ: number,
  gapCenterX = 0.0,
  withSpouts = false
) {
  const postPositions: THREE.Vector3[] = [];
  const spoutPositions: { p: THREE.Vector3; rotY: number }[] = [];
  const hw = w / 2 - 0.06;
  const hd = d / 2 - 0.06;

  // Front & back rows
  for (let i = 0; i <= postsX; i++) {
    const x = -hw + (i / postsX) * hw * 2;
    if (gapCenterX <= 0 || Math.abs(x) > gapCenterX / 2) {
      postPositions.push(new THREE.Vector3(x, yBase + 0.075, zOffset + hd));
      if (withSpouts && i > 0 && i < postsX) {
        spoutPositions.push({ p: new THREE.Vector3(x, yBase - 0.06, zOffset + hd + 0.09), rotY: 0 });
      }
    }
    postPositions.push(new THREE.Vector3(x, yBase + 0.075, zOffset - hd));
    if (withSpouts && i > 0 && i < postsX) {
      spoutPositions.push({ p: new THREE.Vector3(x, yBase - 0.06, zOffset - hd - 0.09), rotY: Math.PI });
    }
  }
  // Left & right rows (skip corners)
  for (let j = 1; j < postsZ; j++) {
    const z = zOffset - hd + (j / postsZ) * hd * 2;
    postPositions.push(new THREE.Vector3(-hw, yBase + 0.075, z));
    postPositions.push(new THREE.Vector3(hw, yBase + 0.075, z));
    if (withSpouts) {
      spoutPositions.push({ p: new THREE.Vector3(-hw - 0.09, yBase - 0.06, z), rotY: -Math.PI / 2 });
      spoutPositions.push({ p: new THREE.Vector3(hw + 0.09, yBase - 0.06, z), rotY: Math.PI / 2 });
    }
  }

  const pGeo = new THREE.BoxGeometry(0.044, 0.14, 0.044);
  const inst = new THREE.InstancedMesh(pGeo, mat, postPositions.length);
  inst.userData.noEdges = true;
  const dummy = new THREE.Object3D();
  postPositions.forEach((pt, idx) => {
    dummy.position.copy(pt);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    inst.setMatrixAt(idx, dummy.matrix);
  });
  inst.instanceMatrix.needsUpdate = true;
  group.add(inst);

  // Thin continuous stone balustrade slabs
  const railH = 0.075;
  const railT = 0.026;
  const backRail = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, railH, railT), mat);
  backRail.position.set(0, yBase + railH / 2, zOffset - hd);
  const leftRail = new THREE.Mesh(new THREE.BoxGeometry(railT, railH, d - 0.12), mat);
  leftRail.position.set(-hw, yBase + railH / 2, zOffset);
  const rightRail = new THREE.Mesh(new THREE.BoxGeometry(railT, railH, d - 0.12), mat);
  rightRail.position.set(hw, yBase + railH / 2, zOffset);
  backRail.userData.noEdges = leftRail.userData.noEdges = rightRail.userData.noEdges = true;
  group.add(backRail, leftRail, rightRail);

  if (gapCenterX > 0) {
    const segW = (w - 0.12 - gapCenterX) / 2;
    if (segW > 0.1) {
      for (const side of [-1, 1]) {
        const fRail = new THREE.Mesh(new THREE.BoxGeometry(segW, railH, railT), mat);
        fRail.position.set(side * (gapCenterX / 2 + segW / 2), yBase + railH / 2, zOffset + hd);
        fRail.userData.noEdges = true;
        group.add(fRail);
      }
    }
  } else {
    const fRail = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, railH, railT), mat);
    fRail.position.set(0, yBase + railH / 2, zOffset + hd);
    fRail.userData.noEdges = true;
    group.add(fRail);
  }

  // Drainage dragon heads (千龙吐水)
  if (withSpouts && spoutPositions.length > 0) {
    const spGeo = new THREE.BoxGeometry(0.032, 0.032, 0.11);
    const spInst = new THREE.InstancedMesh(spGeo, mat, spoutPositions.length);
    spInst.userData.noEdges = true;
    spoutPositions.forEach((sp, idx) => {
      dummy.position.copy(sp.p);
      dummy.rotation.set(0, sp.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      spInst.setMatrixAt(idx, dummy.matrix);
    });
    spInst.instanceMatrix.needsUpdate = true;
    group.add(spInst);
  }
}

/** Builds a traditional carved marble Huabiao (华表) column */
function createHuabiao(mat: THREE.Material): THREE.Group {
  const h = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.12, 8), mat);
  base.position.y = 0.06;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.78, 12), mat);
  shaft.position.y = 0.5;
  const wing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.032), mat);
  wing.position.y = 0.76;
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.07, 0.055, 12), mat);
  plate.position.y = 0.91;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), mat);
  finial.position.y = 0.98;
  h.add(base, shaft, wing, plate, finial);
  return h;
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
        color: 0xb89668,
        roughness: 0.84,
        metalness: 0.08,
      }),
      gold: new THREE.MeshStandardMaterial({
        color: 0xd6b46c,
        roughness: 0.82,
        metalness: 0.08,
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
    bronze: new THREE.MeshStandardMaterial({ color: 0xb89658, roughness: 0.36, metalness: 0.46 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd0ac5c, roughness: 0.3, metalness: 0.5 }),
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
// 1. 香港故宫文化博物馆 — 4-tier cantilevered *ding* silhouette w/ perforated gold louvers
// ---------------------------------------------------------------------------
function buildHKPalaceMuseum(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  const isEng = p.parchment.roughness > 0.85;
  addPlinth(g, p, 6.0, 5.0);

  const graniteDark = isEng
    ? p.plinth
    : new THREE.MeshStandardMaterial({ color: 0x5a5854, roughness: 0.8, metalness: 0.08 });
  const goldPanelMat = isEng
    ? p.bronze
    : new THREE.MeshStandardMaterial({
        map: makePerforatedGoldLouverTexture(),
        color: 0xd8c399,
        roughness: 0.36,
        metalness: 0.46,
      });
  const warmGoldRim = isEng
    ? p.gold
    : new THREE.MeshStandardMaterial({ color: 0xd6b86c, roughness: 0.32, metalness: 0.5 });
  const harbourGlass = isEng
    ? p.glass
    : new THREE.MeshStandardMaterial({
        color: 0x5a767e,
        roughness: 0.16,
        metalness: 0.48,
        transparent: true,
        opacity: 0.84,
      });

  // Waterfront terraced dark granite podium
  const pod = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.36, 3.4), graniteDark);
  pod.position.y = 0.18;
  g.add(pod);

  // 4-tier progressively flaring inverted-trapezoid方鼎 silhouette (up to 14.6m real cantilever)
  const tiers: [number, number, number, number, number, number][] = [
    // [botW, topW, height, botD, topD, yBase]
    [2.65, 3.05, 0.48, 1.95, 2.15, 0.36],
    [2.95, 3.55, 0.52, 2.08, 2.38, 0.88],
    [3.38, 4.18, 0.56, 2.26, 2.66, 1.44],
    [3.92, 4.78, 0.58, 2.48, 2.92, 2.04],
  ];

  const makeFlaredTier = (botW: number, topW: number, h: number, depth: number, mat: THREE.Material) => {
    const s = new THREE.Shape();
    s.moveTo(-botW / 2, 0);
    s.lineTo(botW / 2, 0);
    s.lineTo(topW / 2, h);
    s.lineTo(-topW / 2, h);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: true,
      bevelSize: 0.02,
      bevelThickness: 0.02,
      bevelSegments: 1,
    });
    geo.translate(0, 0, -depth / 2);
    return new THREE.Mesh(geo, mat);
  };

  for (const [bw, tw, h, bd, td, yb] of tiers) {
    // Deep recessed shadow collar between stacked ding tiers
    const gap = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.94, 0.055, bd * 0.92), graniteDark);
    gap.position.y = yb;
    g.add(gap);

    const tierMesh = makeFlaredTier(bw, tw, h, td, goldPanelMat);
    tierMesh.position.y = yb;
    g.add(tierMesh);

    // Subtle crisp champagne-gold cornice lip wrapping each tier
    const lip = new THREE.Mesh(new THREE.BoxGeometry(tw + 0.06, 0.036, td + 0.06), warmGoldRim);
    lip.position.y = yb + h;
    lip.userData.noEdges = true;
    g.add(lip);
  }

  // Deeply recessed Victoria Harbour viewing glass atrium cutting through front facade
  const atriumFrame = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.92, 0.24), graniteDark);
  atriumFrame.position.set(0, 1.48, 1.38);
  g.add(atriumFrame);
  const atriumGlass = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.72, 0.14), harbourGlass);
  atriumGlass.position.set(0, 1.46, 1.32);
  g.add(atriumGlass);

  // Upper harbourfront cantilevered sky-gallery window ("顶虚")
  const skyView = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.42, 0.22), harbourGlass);
  skyView.position.set(0, 2.34, 1.45);
  g.add(skyView);

  // Warm interior glowing floor plates glimpsed behind glass
  for (const fy of [0.95, 1.5, 2.04]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.04, 0.36), warmGoldRim);
    slab.position.set(0, fy, 1.18);
    slab.userData.noEdges = true;
    g.add(slab);
  }

  // Top roof cornice and recessed courtyard skylight
  const crown = new THREE.Mesh(new THREE.BoxGeometry(4.92, 0.12, 3.04), warmGoldRim);
  crown.position.y = 2.66;
  g.add(crown);
  const skylight = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 1.2), harbourGlass);
  skylight.position.set(0, 2.74, -0.1);
  g.add(skylight);

  // Grand harborfront entry staircase
  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.07, 0.24), p.whitePanel);
    step.position.set(0, 0.05 + s * 0.08, 1.75 + (3 - s) * 0.18);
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
// 6. 澳门科学馆 — I. M. Pei's tilted oblique-cut silver cone + spiral gallery + rhomboid hall
// ---------------------------------------------------------------------------
function buildMacaoScienceCenter(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  const isEng = p.parchment.roughness > 0.85;
  addPlinth(g, p, 6.4, 5.4);

  const silverAlum = isEng
    ? p.concrete
    : new THREE.MeshStandardMaterial({
        map: makeBrushedAlumSeamTexture(),
        color: 0xcfd6da,
        roughness: 0.34,
        metalness: 0.48,
      });
  const darkGranite = isEng
    ? p.plinth
    : new THREE.MeshStandardMaterial({ color: 0x3e4246, roughness: 0.66, metalness: 0.14 });
  const sciGlass = isEng
    ? p.glass
    : new THREE.MeshStandardMaterial({ color: 0x6c90a0, roughness: 0.16, metalness: 0.46, transparent: true, opacity: 0.82 });
  const seaMat = isEng
    ? p.water
    : new THREE.MeshStandardMaterial({ color: 0x5d848b, roughness: 0.16, metalness: 0.25, transparent: true, opacity: 0.86 });

  // Sea edge pool strip
  const water = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 0.06, 40), seaMat);
  water.position.y = 0.03;
  water.userData.noEdges = true;
  g.add(water);

  // Curved dark-granite & pale stone coastal podium
  const pod = new THREE.Mesh(new THREE.CylinderGeometry(2.18, 2.24, 0.34, 36), darkGranite);
  pod.position.set(-0.25, 0.21, -0.05);
  g.add(pod);

  // Iconic tilted, obliquely sliced silver aluminum cone
  const coneH = 2.95;
  const rTop = 0.54;
  const rBot = 1.38;
  const coneGeo = new THREE.CylinderGeometry(rTop, rBot, coneH, 36, 10);
  const posAttr = coneGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vy = posAttr.getY(i);
    // Apply dramatic oblique top truncation along X
    if (vy > 0) {
      const topFrac = vy / (coneH / 2);
      posAttr.setY(i, vy + vx * 0.42 * topFrac);
    }
  }
  coneGeo.computeVertexNormals();
  const coneGroup = new THREE.Group();
  coneGroup.position.set(-0.62, 1.56, 0);
  coneGroup.rotation.z = -0.17;
  const cone = new THREE.Mesh(coneGeo, silverAlum);
  coneGroup.add(cone);

  // Oblique glazed skylight collar on top cut plane
  const skylight = new THREE.Mesh(new THREE.CylinderGeometry(rTop + 0.02, rTop + 0.02, 0.09, 32), sciGlass);
  skylight.position.set(0, coneH / 2 + 0.02, 0);
  skylight.rotation.z = Math.atan(0.42);
  coneGroup.add(skylight);

  // Spiral viewing corridor band wrapping upward around the tilted cone
  const spiralPts: THREE.Vector3[] = [];
  const turns = 1.85;
  const steps = 64;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = -Math.PI * 0.4 + t * Math.PI * 2 * turns;
    const y = -coneH / 2 + 0.4 + t * (coneH - 0.72);
    const r = rBot + (rTop - rBot) * (0.14 + t * 0.76) + 0.07;
    spiralPts.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
  }
  const spiralCurve = new THREE.CatmullRomCurve3(spiralPts);
  const spiralBand = new THREE.Mesh(new THREE.TubeGeometry(spiralCurve, 72, 0.068, 8, false), sciGlass);
  spiralBand.userData.noEdges = true;
  coneGroup.add(spiralBand);

  const spiralRim = new THREE.Mesh(new THREE.TubeGeometry(spiralCurve, 72, 0.025, 6, false), p.whitePanel);
  spiralRim.position.y = -0.065;
  spiralRim.userData.noEdges = true;
  coneGroup.add(spiralRim);
  g.add(coneGroup);

  // High-subdivision Planetarium sphere w/ recessed tilted equatorial window band
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.88, 32, 24), silverAlum);
  sphere.position.set(1.38, 1.02, 0.35);
  sphere.userData.noEdges = true;
  g.add(sphere);
  const sphereRing = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.045, 8, 36), sciGlass);
  sphereRing.position.set(1.38, 1.04, 0.35);
  sphereRing.rotation.set(Math.PI / 2 - 0.25, 0, 0.22);
  g.add(sphereRing);

  // Signature diamond/rhomboid Convention Center pavilion ("锥-球-菱")
  const rhom = new THREE.Shape();
  rhom.moveTo(-0.85, -0.45);
  rhom.lineTo(0.45, -0.68);
  rhom.lineTo(1.12, 0.42);
  rhom.lineTo(-0.22, 0.72);
  rhom.closePath();
  const rGeo = new THREE.ExtrudeGeometry(rhom, { depth: 0.62, bevelEnabled: false });
  rGeo.rotateX(-Math.PI / 2);
  const rhomHall = new THREE.Mesh(rGeo, silverAlum);
  rhomHall.position.set(1.12, 0.34, -1.08);
  g.add(rhomHall);
  const rhomCap = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.06, 0.78), darkGranite);
  rhomCap.position.set(1.18, 0.99, -1.05);
  rhomCap.rotation.y = 0.28;
  g.add(rhomCap);

  // Connecting skybridge & cantilevered lookout deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, 0.48), darkGranite);
  deck.position.set(0.42, 0.86, 0.22);
  g.add(deck);
  const lookout = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.1, 0.38), sciGlass);
  lookout.position.set(-1.62, 0.66, 0.95);
  lookout.rotation.y = 0.5;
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
// 9. 台北故宫博物院（北部院区） — Emerald glazed curved roofs (#2E6A4F) + yellow ridges (#D99E24) + twin Huabiao
// ---------------------------------------------------------------------------
function buildTWPalaceNorth(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  const isEng = p.parchment.roughness > 0.85;
  addPlinth(g, p, 6.4, 5.8);

  const emeraldTile = isEng
    ? p.roof
    : new THREE.MeshStandardMaterial({
        map: makeGlazedTileTexture('tw-emerald', '#2e6a4f', '#3c8062', '#193d2d'),
        color: 0xffffff,
        roughness: 0.3,
        metalness: 0.18,
        side: THREE.DoubleSide,
      });
  const yellowRidge = isEng
    ? p.gold
    : new THREE.MeshStandardMaterial({ color: 0xd99e24, roughness: 0.28, metalness: 0.26 });
  const creamWall = isEng
    ? p.parchment
    : new THREE.MeshStandardMaterial({
        map: makeTaipeiFacadeTexture(),
        color: 0xf4ead2,
        roughness: 0.82,
      });
  const vermilion = isEng
    ? p.terracotta
    : new THREE.MeshStandardMaterial({ color: 0x9d352b, roughness: 0.7 });
  const marble = isEng
    ? p.whitePanel
    : new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.78 });

  // Wide white marble terrace platform w/ balustrades
  const terrace = createSumeruBase(5.3, 0.42, 3.65, marble);
  terrace.position.set(0, 0, -0.15);
  g.add(terrace);
  addMarbleRailingPerimeter(g, 5.26, 3.6, 0.42, -0.15, marble, 16, 10, 1.48);

  // Grand central double staircase
  for (let s = 0; s < 5; s++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.082, 0.22), marble);
    st.position.set(0, 0.05 + s * 0.082, 1.66 + (4 - s) * 0.19);
    g.add(st);
  }
  for (const sx of [-0.74, 0.74]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.92), marble);
    rail.position.set(sx, 0.25, 2.04);
    rail.rotation.x = 0.42;
    g.add(rail);
  }

  // Twin iconic marble Huabiao columns flanking the forecourt plaza
  for (const sx of [-1.42, 1.42]) {
    const huabiao = createHuabiao(marble);
    huabiao.position.set(sx, 0, 2.38);
    g.add(huabiao);
  }

  // Flanking museum wings with warm cream tile window rhythm & green/yellow roofs
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.98, 1.88), creamWall);
    wing.position.set(side * 1.78, 0.91, -0.15);
    g.add(wing);
    const wRoof = createCurvedHipRoof(1.94, 0.56, 2.36, emeraldTile, {
      ridgeRatio: 0.48,
      ridgeMat: yellowRidge,
      soffitMat: vermilion,
      cornerLift: 0.12,
      eaveFlare: 0.1,
      beastsPerHip: 4,
    });
    wRoof.position.set(side * 1.78, 1.38, -0.15);
    g.add(wRoof);
  }

  // Central palace main hall
  const mainHall = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.24, 2.16), creamWall);
  mainHall.position.set(0, 1.04, -0.2);
  g.add(mainHall);

  // Vermilion front colonnade & dark green frieze band
  for (let c = -2; c <= 2; c++) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.18, 10), vermilion);
    col.position.set(c * 0.46, 1.01, 0.94);
    g.add(col);
  }
  const frieze = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.12, 2.24), vermilion);
  frieze.position.set(0, 1.62, -0.2);
  g.add(frieze);

  // Double-eave imperial emerald green roofs with distinct bright-yellow ridges
  const lowerEave = createCurvedHipRoof(3.18, 0.52, 2.86, emeraldTile, {
    ridgeRatio: 0.52,
    ridgeMat: yellowRidge,
    soffitMat: vermilion,
    cornerLift: 0.15,
    eaveFlare: 0.13,
    beastsPerHip: 5,
  });
  lowerEave.position.set(0, 1.64, -0.2);
  g.add(lowerEave);

  const upperTier = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.4, 1.68), creamWall);
  upperTier.position.set(0, 2.02, -0.2);
  g.add(upperTier);

  const upperEave = createCurvedHipRoof(2.74, 0.78, 2.38, emeraldTile, {
    ridgeRatio: 0.46,
    ridgeMat: yellowRidge,
    soffitMat: vermilion,
    cornerLift: 0.18,
    eaveFlare: 0.15,
    withChiwen: true,
    beastsPerHip: 7,
  });
  upperEave.position.set(0, 2.2, -0.2);
  g.add(upperEave);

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
// 11. 兰阳博物馆（宜兰） — Exact 20° / 70° right-angle cuesta triangle + Four Seasons facade + boardwalk
// ---------------------------------------------------------------------------
function buildTWLanyang(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  const isEng = p.parchment.roughness > 0.85;
  addPlinth(g, p, 6.4, 5.0);

  const scoreMat = isEng
    ? p.accent
    : new THREE.MeshStandardMaterial({
        map: makeLanyangScoreTexture(),
        roughness: 0.62,
        metalness: 0.18,
      });
  const poolMat = isEng
    ? p.water
    : new THREE.MeshStandardMaterial({ color: 0x567577, roughness: 0.14, metalness: 0.28, transparent: true, opacity: 0.86 });
  const lobbyGlass = isEng
    ? p.glass
    : new THREE.MeshStandardMaterial({ color: 0x5b7a84, roughness: 0.16, metalness: 0.46, transparent: true, opacity: 0.82 });
  const boardwalkMat = isEng
    ? p.plinth
    : new THREE.MeshStandardMaterial({ map: makeBoardwalkTexture(), roughness: 0.84 });

  // Broad Wushih Harbor wetland reflecting pool covering 92% of plinth
  const pool = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.08, 4.55), poolMat);
  pool.position.y = 0.04;
  pool.userData.noEdges = true;
  g.add(pool);

  // Strict 20° / 70° right-angle cuesta triangle (20° + 70° = 90° apex!)
  const rad20 = (20 * Math.PI) / 180;
  const L = 5.15;
  const xLeft = -2.52;
  const xRight = xLeft + L;
  const xApex = xLeft + L * Math.cos(rad20) * Math.cos(rad20);
  const yApex = L * Math.sin(rad20) * Math.cos(rad20); // ~1.655 strictly satisfying atan2 = 20° & 70°

  const shape = new THREE.Shape();
  shape.moveTo(xLeft, 0);
  shape.lineTo(xRight, 0);
  shape.lineTo(xApex, yApex);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: 1.92, bevelEnabled: false });
  geo.translate(0, 0, -0.96);
  // Assign normalized UVs so the Four Seasons striped texture runs crisply across both faces
  const uv = geo.attributes.uv;
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - xLeft) / L, pos.getY(i) / yApex);
  }
  const main = new THREE.Mesh(geo, scoreMat);
  main.position.set(0, 0.08, -0.15);
  g.add(main);

  // Crisp cast-aluminum & granite strip framing on the 20° diagonal slope
  const slopeLen = L * Math.cos(rad20);
  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.07, 1.98), isEng ? p.whitePanel : new THREE.MeshStandardMaterial({ color: 0xa8aeb0, roughness: 0.4, metalness: 0.42 }));
  roofTrim.position.set((xLeft + xApex) / 2, 0.08 + yApex / 2 + 0.03, -0.15);
  roofTrim.rotation.z = rad20;
  roofTrim.userData.noEdges = true;
  g.add(roofTrim);

  // Column-free glazed lobby atrium cutting into the front 70° side
  const glassLobby = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.92, 0.16), lobbyGlass);
  glassLobby.position.set(xApex - 0.15, 0.54, 0.85);
  g.add(glassLobby);

  const glassSide = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 1.48), lobbyGlass);
  glassSide.position.set(xRight - 0.34, 0.65, -0.15);
  glassSide.rotation.z = (20 * Math.PI) / 180;
  g.add(glassSide);

  // Lakeside wooden boardwalk spanning across the wetland to the main entrance
  const dock1 = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 0.46), boardwalkMat);
  dock1.position.set(-0.35, 0.11, 1.45);
  dock1.rotation.y = -0.18;
  g.add(dock1);
  const dock2 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.92), boardwalkMat);
  dock2.position.set(0.85, 0.11, 1.25);
  g.add(dock2);
  // Subtle boardwalk timber rail posts
  const postGeo = new THREE.BoxGeometry(0.035, 0.16, 0.035);
  const pInst = new THREE.InstancedMesh(postGeo, boardwalkMat, 10);
  pInst.userData.noEdges = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 10; i++) {
    dummy.position.set(-1.55 + i * 0.25, 0.22, 1.48 + i * 0.045);
    dummy.updateMatrix();
    pInst.setMatrixAt(i, dummy.matrix);
  }
  pInst.instanceMatrix.needsUpdate = true;
  g.add(pInst);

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
// 15. 故宫博物院（太和殿） — True 11-bay facade, open veranda depth, 建极绥猷 plaque, curved double-eave Wudian roof
// ---------------------------------------------------------------------------
function buildForbiddenCity(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  const isEng = p.parchment.roughness > 0.85;
  addPlinth(g, p, 7.2, 6.2);

  const marble = isEng
    ? p.whitePanel
    : new THREE.MeshStandardMaterial({ color: 0xefece4, roughness: 0.78 });
  const hallCapMat = isEng
    ? p.parchment
    : new THREE.MeshStandardMaterial({ color: 0x7e2219, roughness: 0.68 });
  const columnMat = isEng
    ? new THREE.MeshStandardMaterial({
        color: 0xe6d2b0,
        roughness: 0.88,
        metalness: 0.04,
      })
    : new THREE.MeshStandardMaterial({
        color: 0x8b231b,
        roughness: 0.42,
        metalness: 0.06,
      });
  const colBaseMat = isEng
    ? p.plinth
    : new THREE.MeshStandardMaterial({ color: 0xdfd8c9, roughness: 0.76 });
  const paintGreen = isEng
    ? new THREE.MeshStandardMaterial({ color: 0x526e68, roughness: 0.86, metalness: 0.04 })
    : new THREE.MeshStandardMaterial({ color: 0x1f4f52, roughness: 0.62 });
  const friezeMat = new THREE.MeshStandardMaterial({
    map: makeTaiheFriezeTexture(isEng),
    roughness: isEng ? 0.86 : 0.56,
    metalness: isEng ? 0.04 : 0.14,
  });
  const goldTrim = isEng
    ? new THREE.MeshStandardMaterial({ color: 0xd8b468, roughness: 0.78, metalness: 0.08 })
    : new THREE.MeshStandardMaterial({ color: 0xdab048, roughness: 0.32, metalness: 0.36 });
  const goldTile = isEng
    ? attachCopperplateHatchingShader(
        new THREE.MeshStandardMaterial({
          map: makeGlazedTileTexture('fc-eng-gold', '#e8cf8f', '#f4e3b2', '#9e7d44', 5, 2),
          color: 0xffffff,
          roughness: 0.86,
          metalness: 0.04,
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1,
        }),
        0x4c3518,
        0.18
      )
    : new THREE.MeshStandardMaterial({
        map: makeGlazedTileTexture('fc-imperial-gold', '#e5a928', '#f5cb58', '#a66e0c', 5, 2),
        color: 0xffffff,
        roughness: 0.3,
        metalness: 0.24,
        side: THREE.DoubleSide,
      });
  const goldRidge = isEng
    ? new THREE.MeshStandardMaterial({ color: 0xa67c3e, roughness: 0.8, metalness: 0.06 })
    : new THREE.MeshStandardMaterial({ color: 0xcc8c14, roughness: 0.28, metalness: 0.28 });
  const dragonRampMat = isEng
    ? p.whitePanel
    : new THREE.MeshStandardMaterial({ map: makeCloudDragonTexture(), roughness: 0.74 });

  // Cached procedural facade / side / clerestory / plaque textures
  const facadeMat = new THREE.MeshStandardMaterial({
    map: makeTaiheFacadeTexture(isEng),
    roughness: isEng ? 0.9 : 0.62,
    metalness: isEng ? 0.02 : 0.08,
  });
  const sideMat = new THREE.MeshStandardMaterial({
    map: makeTaiheSideTexture(isEng),
    roughness: isEng ? 0.9 : 0.62,
    metalness: isEng ? 0.02 : 0.08,
  });
  const upperFrontMat = new THREE.MeshStandardMaterial({
    map: makeTaiheClerestoryTexture(isEng, 9),
    roughness: isEng ? 0.9 : 0.62,
    metalness: isEng ? 0.02 : 0.08,
  });
  const upperSideMat = new THREE.MeshStandardMaterial({
    map: makeTaiheClerestoryTexture(isEng, 3),
    roughness: isEng ? 0.9 : 0.62,
    metalness: isEng ? 0.02 : 0.08,
  });
  const plaqueFaceMat = new THREE.MeshStandardMaterial({
    map: makeTaihePlaqueTexture(isEng),
    roughness: isEng ? 0.84 : 0.44,
    metalness: isEng ? 0.04 : 0.14,
  });

  // Triple white marble Sumeru terraces with balustrades, lotus posts & drainage spouts
  const tierSpecs: [number, number, number, number][] = [
    [5.68, 0.22, 3.85, 0.0],
    [5.18, 0.2, 3.42, 0.22],
    [4.68, 0.18, 3.0, 0.42],
  ];
  for (let i = 0; i < tierSpecs.length; i++) {
    const [tw, th, td, yb] = tierSpecs[i];
    const tMesh = createSumeruBase(tw, th, td, marble);
    tMesh.position.set(0, yb, -0.15);
    g.add(tMesh);
    addMarbleRailingPerimeter(
      g,
      tw - 0.02,
      td - 0.02,
      yb + th,
      -0.15,
      marble,
      18 - i * 2,
      10 - i,
      1.56 - i * 0.04,
      true
    );
  }

  // Three parallel imperial staircases grounded tightly from Tier 2 edge (z=1.35, y=0.60) to plinth (z=2.45, y=0.0)
  const rampLen = Math.hypot(1.1, 0.6);
  const rampAng = Math.atan2(0.6, 1.1);
  const rampSlope = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.09, rampLen), dragonRampMat);
  rampSlope.position.set(0, 0.28, 1.9);
  rampSlope.rotation.x = rampAng;
  g.add(rampSlope);
  for (const sx of [-0.52, 0.52]) {
    for (let s = 0; s < 6; s++) {
      const stepH = 0.1 + s * 0.1;
      const stepZ = 2.36 - s * 0.185;
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.32, stepH, 0.2), marble);
      step.position.set(sx, stepH / 2, stepZ);
      g.add(step);
    }
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, rampLen + 0.02), marble);
    curb.position.set(sx + (sx < 0 ? -0.18 : 0.18), 0.3, 1.9);
    curb.rotation.x = rampAng;
    g.add(curb);
  }

  // Subtle bronze sundial & grain measure (日晷 / 嘉量) ritual accents grounded on Tier 2 (y=0.60)
  for (const sx of [-1.85, 1.85]) {
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), marble);
    ped.position.set(sx, 0.67, 1.08);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.06, 12), goldTrim);
    dial.position.set(sx, 0.77, 1.08);
    g.add(ped, dial);
  }

  // Main 11-bay hall recessed to create genuine open veranda depth around all 4 sides
  // Hall width 3.66 (x: -1.83..+1.83), depth 1.56 (z: -0.96..+0.60), height 0.94 (y: 0.60..1.54)
  const hall = new THREE.Mesh(new THREE.BoxGeometry(3.66, 0.94, 1.56), [
    sideMat,
    sideMat,
    hallCapMat,
    hallCapMat,
    facadeMat,
    facadeMat,
  ]);
  hall.position.set(0, 1.07, -0.18);
  g.add(hall);

  // Perimeter vermilion-lacquered veranda colonnade (genuine depth!)
  // Front/back columns at z = +0.86 / -1.22 (0.20 clearance), side columns at x = ±2.06 (0.17 clearance)
  const colPositions: [number, number][] = [];
  for (let c = 0; c < 12; c++) {
    const x = -2.06 + (c / 11) * 4.12;
    colPositions.push([x, 0.86], [x, -1.22]);
  }
  for (let s = 1; s < 5; s++) {
    const z = -1.22 + (s / 5) * 2.08;
    colPositions.push([-2.06, z], [2.06, z]);
  }

  const colShaftGeo = new THREE.CylinderGeometry(0.052, 0.06, 0.92, 12);
  const colBaseGeo = new THREE.CylinderGeometry(0.072, 0.08, 0.05, 12);
  const colInst = new THREE.InstancedMesh(colShaftGeo, columnMat, colPositions.length);
  const baseInst = new THREE.InstancedMesh(colBaseGeo, colBaseMat, colPositions.length);
  colInst.userData.noEdges = true;
  baseInst.userData.noEdges = true;
  const dummy = new THREE.Object3D();
  colPositions.forEach(([cx, cz], i) => {
    dummy.position.set(cx, 1.06, cz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    colInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(cx, 0.625, cz);
    dummy.updateMatrix();
    baseInst.setMatrixAt(i, dummy.matrix);
  });
  colInst.instanceMatrix.needsUpdate = true;
  baseInst.instanceMatrix.needsUpdate = true;
  g.add(colInst, baseInst);

  // Subtle crimson/dark-green soffit perimeter architrave frame spanning the veranda columns
  const paintBand1 = new THREE.Mesh(new THREE.BoxGeometry(4.32, 0.13, 2.28), [
    friezeMat,
    friezeMat,
    paintGreen,
    paintGreen,
    friezeMat,
    friezeMat,
  ]);
  paintBand1.position.set(0, 1.57, -0.18);
  g.add(paintBand1);

  // Raised 3D imperial plaque 建极绥猷 framed cleanly between the central veranda columns below paintBand1
  const plaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.032), goldTrim);
  plaqueFrame.position.set(0, 1.33, 0.878);
  const plaqueInner = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.31, 0.038), [
    goldTrim,
    goldTrim,
    goldTrim,
    goldTrim,
    plaqueFaceMat,
    goldTrim,
  ]);
  plaqueInner.position.set(0, 1.33, 0.88);
  g.add(plaqueFrame, plaqueInner);

  // Golden dougong brackets rhythm protruding beneath eaves on ALL four facades (front, back, sides)
  const dgPositions: [number, number, number][] = [];
  for (let i = 0; i < 22; i++) {
    const x = -2.06 + (i / 21) * 4.12;
    dgPositions.push([x, 1.0, 0], [x, -1.36, 0]);
  }
  for (let i = 0; i < 10; i++) {
    const z = -1.12 + (i / 9) * 1.88;
    dgPositions.push([-2.2, z, Math.PI / 2], [2.2, z, Math.PI / 2]);
  }
  const dgGeo = new THREE.BoxGeometry(0.08, 0.068, 0.12);
  const dgInst = new THREE.InstancedMesh(dgGeo, goldTrim, dgPositions.length);
  dgInst.userData.noEdges = true;
  dgPositions.forEach(([dx, dz, rotY], i) => {
    dummy.position.set(dx, 1.58, dz);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    dgInst.setMatrixAt(i, dummy.matrix);
  });
  dgInst.instanceMatrix.needsUpdate = true;
  g.add(dgInst);

  // Lower curved sweeping imperial Wudian eave
  const eave1 = createCurvedHipRoof(5.16, 0.56, 2.94, goldTile, {
    ridgeRatio: 0.56,
    ridgeMat: goldRidge,
    soffitMat: paintGreen,
    cornerLift: 0.16,
    eaveFlare: 0.14,
    beastsPerHip: 5,
  });
  eave1.position.set(0, 1.62, -0.18);
  g.add(eave1);

  // Upper clerestory tier with authentic crimson/gilded clerestory windows & 和玺彩画 band
  const upper = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.4, 1.48), [
    upperSideMat,
    upperSideMat,
    hallCapMat,
    hallCapMat,
    upperFrontMat,
    upperFrontMat,
  ]);
  upper.position.set(0, 2.02, -0.18);
  g.add(upper);

  const paintBand2 = new THREE.Mesh(new THREE.BoxGeometry(3.34, 0.11, 1.58), [
    friezeMat,
    friezeMat,
    paintGreen,
    paintGreen,
    friezeMat,
    friezeMat,
  ]);
  paintBand2.position.set(0, 2.21, -0.18);
  g.add(paintBand2);

  // Upper grand curved double-eave Wudian roof w/ sculpted chiwen finials & unique 10 beasts!
  const eave2 = createCurvedHipRoof(4.36, 0.88, 2.38, goldTile, {
    ridgeRatio: 0.48,
    ridgeMat: goldRidge,
    soffitMat: paintGreen,
    cornerLift: 0.21,
    eaveFlare: 0.17,
    withChiwen: true,
    beastsPerHip: 10,
  });
  eave2.position.set(0, 2.24, -0.18);
  g.add(eave2);

  // Symmetrical flanking corner pavilions seated tightly on marble plinth sills (zero z-fighting)
  for (const side of [-1, 1]) {
    const wallSill = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 1.38), marble);
    wallSill.position.set(side * 2.96, 0.04, -1.62);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 1.32), hallCapMat);
    wall.position.set(side * 2.96, 0.29, -1.62);
    const pavSill = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.68), marble);
    pavSill.position.set(side * 2.96, 0.04, -2.32);
    const pavBody = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 0.58), [
      sideMat,
      sideMat,
      hallCapMat,
      hallCapMat,
      sideMat,
      sideMat,
    ]);
    pavBody.position.set(side * 2.96, 0.34, -2.32);
    const pavRoof = createCurvedHipRoof(0.86, 0.42, 0.86, goldTile, {
      ridgeRatio: 0,
      ridgeMat: goldRidge,
      soffitMat: paintGreen,
      cornerLift: 0.08,
      eaveFlare: 0.1,
    });
    pavRoof.position.set(side * 2.96, 0.6, -2.32);
    g.add(wallSill, wall, pavSill, pavBody, pavRoof);
  }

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
// 22. 三星堆博物馆新馆 — 3 slanted turf wedges, bronze "Eye of Ancient Shu" glass curtain & golden chandelier
// ---------------------------------------------------------------------------
function buildSanxingduiNew(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  const isEng = p.parchment.roughness > 0.85;
  addPlinth(g, p, 6.8, 4.8);

  const graniteWall = isEng
    ? p.parchment
    : new THREE.MeshStandardMaterial({ color: 0xc9b288, roughness: 0.84 });
  const turfMat = isEng
    ? p.plinth
    : new THREE.MeshStandardMaterial({ color: 0x677a52, roughness: 0.92 });
  const bronzeEyeMat = isEng
    ? p.accent
    : new THREE.MeshStandardMaterial({ color: 0x687158, roughness: 0.42, metalness: 0.46 });
  const brassTrim = isEng
    ? p.bronze
    : new THREE.MeshStandardMaterial({ color: 0x8a7550, roughness: 0.36, metalness: 0.5 });
  const shuGlass = isEng
    ? p.glass
    : new THREE.MeshStandardMaterial({
        color: 0x6f9aa3,
        roughness: 0.14,
        metalness: 0.45,
        transparent: true,
        opacity: 0.62,
      });
  const chandelierMat = isEng
    ? p.gold
    : new THREE.MeshStandardMaterial({
        color: 0xe8c468,
        emissive: 0xc7922e,
        emissiveIntensity: 0.5,
        roughness: 0.3,
        metalness: 0.48,
      });

  // Broad stepped earth plinth facing Yazi River
  const berm = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.24, 3.65), graniteWall);
  berm.position.y = 0.12;
  g.add(berm);

  // Helper for a slanted earthen-roof wedge shell ("堆列三星")
  const buildWedge = (x: number, z: number, w: number, hL: number, hR: number, d: number, rotY = 0) => {
    const wedge = new THREE.Group();
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(w / 2, hR);
    s.lineTo(-w / 2, hL);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
    geo.translate(0, 0, -d / 2);
    wedge.add(new THREE.Mesh(geo, graniteWall));

    // Turf-covered slanted roof cap
    const slopeLen = Math.hypot(w, hR - hL) + 0.24;
    const slopeAng = Math.atan2(hR - hL, w);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.12, d + 0.22), turfMat);
    roof.position.set(0, (hL + hR) / 2 + 0.06, 0);
    roof.rotation.z = slopeAng;
    wedge.add(roof);

    // Bronze edge flashing along front roof line
    const edge = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.065, 0.1), brassTrim);
    edge.position.set(0, (hL + hR) / 2 + 0.03, d / 2 + 0.09);
    edge.rotation.z = slopeAng;
    edge.userData.noEdges = true;
    wedge.add(edge);

    wedge.position.set(x, 0.24, z);
    wedge.rotation.y = rotY;
    g.add(wedge);
  };

  buildWedge(-1.98, -0.18, 2.25, 0.62, 1.38, 2.38, 0.08);
  buildWedge(0.06, -0.02, 2.55, 1.54, 1.05, 2.55, -0.05);
  buildWedge(2.08, -0.22, 2.15, 0.96, 1.48, 2.28, 0.09);

  // Curved "Eye of Ancient Shu" lens-shaped bronze-framed glass curtain walls
  const addBronzeEye = (cx: number, cy: number, cz: number, ew: number, eh: number, rotY: number) => {
    const eyeGrp = new THREE.Group();
    eyeGrp.position.set(cx, cy, cz);
    eyeGrp.rotation.y = rotY;

    const lens = new THREE.Shape();
    lens.moveTo(-ew / 2, 0);
    lens.quadraticCurveTo(0, eh * 0.92, ew / 2, 0);
    lens.quadraticCurveTo(0, -eh * 0.72, -ew / 2, 0);
    const frameGeo = new THREE.ExtrudeGeometry(lens, { depth: 0.22, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.02, bevelSegments: 1 });
    frameGeo.translate(0, 0, -0.11);
    const frame = new THREE.Mesh(frameGeo, bronzeEyeMat);
    eyeGrp.add(frame);

    // Slightly inset glowing-backed super-white glass curtain
    const gLens = new THREE.Shape();
    gLens.moveTo(-ew / 2 + 0.14, 0);
    gLens.quadraticCurveTo(0, eh * 0.72, ew / 2 - 0.14, 0);
    gLens.quadraticCurveTo(0, -eh * 0.54, -ew / 2 + 0.14, 0);
    const glassGeo = new THREE.ExtrudeGeometry(gLens, { depth: 0.26, bevelEnabled: false });
    glassGeo.translate(0, 0, -0.13);
    const glassPane = new THREE.Mesh(glassGeo, shuGlass);
    glassPane.userData.noEdges = true;
    eyeGrp.add(glassPane);

    // Fan-arranged oxidized bronze shading wing louvers
    const finCount = 11;
    const finGeo = new THREE.BoxGeometry(0.028, eh * 0.85, 0.22);
    const fins = new THREE.InstancedMesh(finGeo, brassTrim, finCount);
    fins.userData.noEdges = true;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < finCount; i++) {
      const t = i / (finCount - 1) - 0.5;
      dummy.position.set(t * (ew * 0.74), 0.02, 0.14);
      dummy.rotation.z = t * -0.24;
      dummy.scale.set(1, 1 - Math.abs(t) * 0.78, 1);
      dummy.updateMatrix();
      fins.setMatrixAt(i, dummy.matrix);
    }
    fins.instanceMatrix.needsUpdate = true;
    eyeGrp.add(fins);
    g.add(eyeGrp);
  };

  addBronzeEye(-0.08, 0.86, 1.24, 2.28, 0.92, -0.05);
  addBronzeEye(1.96, 0.82, 0.98, 1.48, 0.64, 0.1);

  // Atrium "Easter egg": golden 31m circular chandelier & spiral ramp glimpsed through glass eye
  const chandelier = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.048, 10, 28), chandelierMat);
  chandelier.rotation.x = Math.PI / 2;
  chandelier.position.set(-0.05, 1.18, 0.92);
  chandelier.userData.noEdges = true;
  g.add(chandelier);

  const rampPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const a = t * Math.PI * 2;
    rampPts.push(new THREE.Vector3(-0.05 + Math.cos(a) * 0.36, 0.3 + t * 0.72, 0.92 + Math.sin(a) * 0.2));
  }
  const ramp = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rampPts), 24, 0.028, 6, false), brassTrim);
  ramp.userData.noEdges = true;
  g.add(ramp);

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

// ---------------------------------------------------------------------------
// 29. 成都金沙遗址博物馆 — Sunken circular glass & timber Sun-Bird gallery + sacred sloped corridor
// ---------------------------------------------------------------------------
function buildChengduJinsha(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  const isEng = p.parchment.roughness > 0.85;
  addPlinth(g, p, 6.6, 5.8);

  const turf = isEng ? p.plinth : new THREE.MeshStandardMaterial({ color: 0x627550, roughness: 0.92 });
  const timber = isEng ? p.terracotta : new THREE.MeshStandardMaterial({ color: 0x8c6542, roughness: 0.76 });
  const goldAccent = isEng ? p.gold : new THREE.MeshStandardMaterial({ color: 0xd4af52, roughness: 0.32, metalness: 0.5, emissive: 0x7c5a18, emissiveIntensity: 0.25 });
  const stone = isEng ? p.concrete : new THREE.MeshStandardMaterial({ color: 0xc4bdb0, roughness: 0.84 });
  const jinshaGlass = isEng ? p.glass : new THREE.MeshStandardMaterial({ color: 0x5c8082, roughness: 0.18, metalness: 0.42, transparent: true, opacity: 0.76 });

  // Outer archeological park turf mound
  const park = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.16, 5.2), turf);
  park.position.y = 0.08;
  g.add(park);

  // Sunken circular plaza moat framing the Sun Bird hall
  const moat = new THREE.Mesh(new THREE.CylinderGeometry(2.02, 2.02, 0.08, 40), p.water);
  moat.position.set(-0.35, 0.14, 0.15);
  moat.userData.noEdges = true;
  g.add(moat);
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(2.02, 0.1, 8, 44), stone);
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.set(-0.35, 0.18, 0.15);
  g.add(rimRing);

  // Sunken circular glass & timber Sun-Bird gallery drum
  const cx = -0.35;
  const cz = 0.15;
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.56, 0.96, 36), jinshaGlass);
  drum.position.set(cx, 0.56, cz);
  g.add(drum);

  // Timber vertical slat colonnade wrapping circular drum
  const slatCount = 32;
  const slatGeo = new THREE.BoxGeometry(0.055, 1.0, 0.1);
  const slats = new THREE.InstancedMesh(slatGeo, timber, slatCount);
  slats.userData.noEdges = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < slatCount; i++) {
    const a = (i / slatCount) * Math.PI * 2;
    dummy.position.set(cx + Math.cos(a) * 1.62, 0.58, cz + Math.sin(a) * 1.62);
    dummy.rotation.set(0, -a, 0);
    dummy.updateMatrix();
    slats.setMatrixAt(i, dummy.matrix);
  }
  slats.instanceMatrix.needsUpdate = true;
  g.add(slats);

  // Sweeping saucer-like cantilevered roof ring + glazed Sun-Bird oculus medallion
  const roofRing = new THREE.Mesh(new THREE.CylinderGeometry(1.94, 1.84, 0.16, 40), stone);
  roofRing.position.set(cx, 1.12, cz);
  g.add(roofRing);
  const oculusMat = isEng
    ? p.gold
    : new THREE.MeshStandardMaterial({
        map: makeSunBirdGlyphTexture(),
        roughness: 0.26,
        metalness: 0.36,
        emissive: 0x3b2a08,
        emissiveIntensity: 0.16,
      });
  const oculus = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.18, 32), oculusMat);
  oculus.position.set(cx, 1.16, cz);
  g.add(oculus);

  // Sculpted glowing Sun-Bird ring finial crowning the oculus
  const sunRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.04, 8, 32), goldAccent);
  sunRing.rotation.x = Math.PI / 2;
  sunRing.position.set(cx, 1.275, cz);
  g.add(sunRing);

  // Outer sacred sloped ritual corridor & steel-arch relic shelter (遗迹馆)
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.09, 1.08), timber);
  bridge.position.set(cx, 0.25, 2.04);
  g.add(bridge);
  for (const bx of [-0.34, 0.34]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.12, 1.06), timber);
    rail.position.set(cx + bx, 0.33, 2.04);
    rail.userData.noEdges = true;
    g.add(rail);
  }

  const rampPts = [
    new THREE.Vector3(1.15, 0.72, 1.85),
    new THREE.Vector3(2.15, 0.86, 0.85),
    new THREE.Vector3(2.25, 0.98, -0.75),
    new THREE.Vector3(1.05, 1.02, -1.78),
    new THREE.Vector3(-0.95, 0.88, -1.92),
  ];
  const corridorCurve = new THREE.CatmullRomCurve3(rampPts);
  const corridorRoof = new THREE.Mesh(new THREE.TubeGeometry(corridorCurve, 32, 0.2, 8, false), timber);
  corridorRoof.scale.set(1, 0.32, 1);
  const roofLift = 0.62;
  corridorRoof.position.y = roofLift;
  corridorRoof.userData.noEdges = true;
  g.add(corridorRoof);

  // Relic hall columns meeting the scaled curved corridor roof seamlessly
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const pt = corridorCurve.getPoint(t);
    const roofY = roofLift + pt.y * 0.32;
    const pH = Math.max(0.2, roofY - 0.14);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, pH, 8), timber);
    pillar.position.set(pt.x, 0.14 + pH / 2, pt.z);
    pillar.userData.noEdges = true;
    g.add(pillar);
  }
  const shelterMat = isEng
    ? p.whitePanel
    : new THREE.MeshStandardMaterial({ color: 0xb9c0ba, roughness: 0.45, metalness: 0.32 });
  const relicGroup = new THREE.Group();
  relicGroup.position.set(1.52, 0.56, -1.18);
  relicGroup.rotation.y = -0.35;
  relicGroup.rotation.z = 0.08;
  const relicShelter = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.72, 1.38), shelterMat);
  const relicSkylight = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.42), jinshaGlass);
  relicSkylight.position.y = 0.38;
  const relicRibs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.04, 0.06, 1.44), timber, 7);
  relicRibs.userData.noEdges = true;
  for (let r = 0; r < 7; r++) {
    dummy.position.set(-0.96 + (r / 6) * 1.92, 0.38, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    relicRibs.setMatrixAt(r, dummy.matrix);
  }
  relicRibs.instanceMatrix.needsUpdate = true;
  relicGroup.add(relicShelter, relicSkylight, relicRibs);
  g.add(relicGroup);

  return g;
}

// ---------------------------------------------------------------------------
// 30. 湖南省博物馆 — Arata Isozaki's floating white "鼎盖" canopy & dark bronze louvered base
// ---------------------------------------------------------------------------
function buildHunanMuseum(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  const isEng = p.parchment.roughness > 0.85;
  addPlinth(g, p, 6.4, 5.8);

  const darkBronze = isEng
    ? p.accent
    : new THREE.MeshStandardMaterial({
        map: makeHunanWallTexture(),
        roughness: 0.52,
        metalness: 0.42,
      });
  const warmBronze = isEng ? p.bronze : new THREE.MeshStandardMaterial({ color: 0x735c45, roughness: 0.42, metalness: 0.46 });
  const pureWhite = isEng ? p.whitePanel : new THREE.MeshStandardMaterial({ color: 0xf4f2ed, roughness: 0.42, metalness: 0.06 });
  const greyStone = isEng ? p.plinth : new THREE.MeshStandardMaterial({ color: 0xb8b4ac, roughness: 0.84 });
  const atriumGlass = isEng ? p.glass : new THREE.MeshStandardMaterial({ color: 0x5b757d, roughness: 0.16, metalness: 0.44, transparent: true, opacity: 0.8 });

  // Broad stepped stone plaza + reflecting water strip
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 4.8), greyStone);
  plaza.position.y = 0.09;
  g.add(plaza);
  const pool = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.06, 0.72), p.water);
  pool.position.set(0, 0.19, 1.98);
  pool.userData.noEdges = true;
  g.add(pool);

  // Lower grounded dark bronze louvered base ("鼎腹")
  const baseBody = new THREE.Mesh(new THREE.BoxGeometry(3.85, 1.05, 2.75), darkBronze);
  baseBody.position.set(0, 0.7, -0.18);
  g.add(baseBody);

  // Recessed glazed entrance portal facing south
  const entryGlass = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.72, 0.12), atriumGlass);
  entryGlass.position.set(0, 0.54, 1.18);
  g.add(entryGlass);

  // Dense vertical bronze louvers wrapping ALL four facades (front, back, left & right sides)
  const lGeo = new THREE.BoxGeometry(0.055, 1.02, 0.09);
  const fCount = 24;
  const sCount = 16;
  const fInst = new THREE.InstancedMesh(lGeo, warmBronze, fCount * 2 + sCount * 2);
  fInst.userData.noEdges = true;
  const dummy = new THREE.Object3D();
  let idx = 0;
  for (let i = 0; i < fCount; i++) {
    const x = -1.82 + (i / (fCount - 1)) * 3.64;
    // Front (+Z) except central entrance portal
    const inPortal = Math.abs(x) < 0.65;
    dummy.position.set(x, inPortal ? 1.04 : 0.7, 1.24);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, inPortal ? 0.35 : 1, 1);
    dummy.updateMatrix();
    fInst.setMatrixAt(idx++, dummy.matrix);
    // Back (-Z)
    dummy.position.set(x, 0.7, -1.6);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    fInst.setMatrixAt(idx++, dummy.matrix);
  }
  for (let j = 0; j < sCount; j++) {
    const z = -1.48 + (j / (sCount - 1)) * 2.6;
    for (const side of [-1, 1]) {
      dummy.position.set(side * 1.97, 0.7, z);
      dummy.rotation.set(0, Math.PI / 2, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      fInst.setMatrixAt(idx++, dummy.matrix);
    }
  }
  fInst.instanceMatrix.needsUpdate = true;
  g.add(fInst);

  // Recessed glazed clerestory neck creating dramatic "floating lid" illusion
  const neckGlass = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.48, 2.38), atriumGlass);
  neckGlass.position.set(0, 1.46, -0.18);
  g.add(neckGlass);

  // Slender twin diagonal V-truss struts supporting the vast overhanging roof
  for (const [cx, cz] of [
    [-1.65, 0.95],
    [1.65, 0.95],
    [-1.65, -1.32],
    [1.65, -1.32],
  ]) {
    for (const s of [-1, 1]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.05, 0.62, 8), pureWhite);
      strut.position.set(cx + s * 0.08, 1.48, cz);
      strut.rotation.z = s * -0.26;
      g.add(strut);
    }
  }

  // Iconic floating pure-white monumental overhanging "鼎盖" canopy
  const lidSlab = new THREE.Mesh(new THREE.BoxGeometry(5.52, 0.34, 4.18), pureWhite);
  lidSlab.position.set(0, 1.88, -0.18);
  g.add(lidSlab);
  const lidCrown = new THREE.Mesh(new THREE.CylinderGeometry(2.38, 2.74, 0.28, 4), pureWhite);
  lidCrown.rotation.y = Math.PI / 4;
  lidCrown.scale.set(1.38, 1, 1.02);
  lidCrown.position.set(0, 2.18, -0.18);
  g.add(lidCrown);

  // Luminous recessed skylight atrium cutting through the white canopy center
  const roofLight = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 1.45), atriumGlass);
  roofLight.position.set(0, 2.32, -0.18);
  g.add(roofLight);

  return g;
}

// ---------------------------------------------------------------------------
// 31. 国家海洋博物馆（天津） — 4 soaring origami-whale silver-white cantilever wings over Bohai Bay
// ---------------------------------------------------------------------------
function buildTianjinMaritime(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  const isEng = p.parchment.roughness > 0.85;
  addPlinth(g, p, 6.8, 5.4);

  const seaMat = isEng
    ? p.water
    : new THREE.MeshStandardMaterial({
        map: makeWaterRippleTexture('#466e7c', 'rgba(182,216,226,0.28)', 'bohai'),
        roughness: 0.16,
        metalness: 0.28,
        transparent: true,
        opacity: 0.9,
      });
  const alumWing = isEng
    ? p.whitePanel
    : new THREE.MeshStandardMaterial({ color: 0xdce2e6, roughness: 0.3, metalness: 0.44 });
  const wingRib = isEng
    ? p.concrete
    : new THREE.MeshStandardMaterial({ color: 0x9aa6b0, roughness: 0.38, metalness: 0.36 });
  const bowGlass = isEng
    ? p.glass
    : new THREE.MeshStandardMaterial({ color: 0x4b6d7e, roughness: 0.14, metalness: 0.5, transparent: true, opacity: 0.84 });
  const quay = isEng ? p.plinth : new THREE.MeshStandardMaterial({ color: 0xc9c2b6, roughness: 0.84 });

  // Bohai Bay expanse & western land embankment
  const bay = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.08, 4.9), seaMat);
  bay.position.y = 0.04;
  bay.userData.noEdges = true;
  g.add(bay);
  const shore = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 4.9), quay);
  shore.position.set(-2.05, 0.11, 0);
  g.add(shore);

  // Central glazed spine atrium uniting the "X" jumping-fish / whale wings
  const spine = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.72, 2.35), bowGlass);
  spine.position.set(-0.65, 0.54, 0);
  g.add(spine);
  const spineRoof = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.12, 2.48), alumWing);
  spineRoof.position.set(-0.65, 0.94, 0);
  g.add(spineRoof);

  // Builder for each dramatic cantilevered origami whale / wave fin wing
  const addWhaleWing = (x: number, z: number, len: number, h: number, w: number, rotY: number, tiltUp: number) => {
    const wg = new THREE.Group();
    const s = new THREE.Shape();
    s.moveTo(-len * 0.42, 0);
    s.lineTo(len * 0.52, tiltUp);
    s.lineTo(len * 0.62, tiltUp + h * 0.48);
    s.quadraticCurveTo(len * 0.1, h * 1.12, -len * 0.34, h * 0.58);
    s.closePath();

    const geo = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 1 });
    geo.translate(0, 0, -w / 2);
    const body = new THREE.Mesh(geo, alumWing);
    wg.add(body);

    // Crisp parallel wave-seam ribs arching along each wing shell
    for (const rOff of [-w * 0.28, 0, w * 0.28]) {
      const ribPts = [
        new THREE.Vector3(-len * 0.3, h * 0.52, rOff),
        new THREE.Vector3(len * 0.08, h * 0.8 + tiltUp * 0.18, rOff),
        new THREE.Vector3(len * 0.48, tiltUp + h * 0.44, rOff),
      ];
      const ribMesh = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 16, 0.018, 6, false),
        wingRib
      );
      ribMesh.userData.noEdges = true;
      wg.add(ribMesh);
    }

    // Marine concrete pier grounding the cantilevered belly into Bohai Bay
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, 0.36, 8), quay);
    pier.position.set(len * 0.12, 0.08, 0);
    wg.add(pier);

    const noseGlass = new THREE.Mesh(new THREE.BoxGeometry(0.16, h * 0.42, w * 0.84), bowGlass);
    noseGlass.position.set(len * 0.53, tiltUp + h * 0.24, 0);
    noseGlass.rotation.z = -0.22;
    wg.add(noseGlass);

    wg.position.set(x, 0.16, z);
    wg.rotation.y = rotY;
    g.add(wg);
  };

  // Four staggered cantilevered flying wings leaping seaward from the shore (staying well inside bay!)
  addWhaleWing(0.5, -1.28, 3.0, 0.96, 0.72, -0.32, 0.42);
  addWhaleWing(0.83, -0.38, 3.45, 1.18, 0.82, -0.09, 0.52);
  addWhaleWing(0.78, 0.58, 3.25, 1.08, 0.78, 0.14, 0.46);
  addWhaleWing(0.42, 1.48, 2.7, 0.88, 0.68, 0.36, 0.36);

  return g;
}

// ---------------------------------------------------------------------------
// 32. 浙江省博物馆（之江馆区） — Minimalist Song-dynasty symmetrical elevated courtyard & colonnade
// ---------------------------------------------------------------------------
function buildZhejiangZhijiang(p: ModelPalette): THREE.Group {
  const g = new THREE.Group();
  const isEng = p.parchment.roughness > 0.85;
  addPlinth(g, p, 6.6, 6.2);

  const ashlarLight = isEng ? p.whitePanel : new THREE.MeshStandardMaterial({ color: 0xdad6ce, roughness: 0.82 });
  const stoneMid = isEng ? p.plinth : new THREE.MeshStandardMaterial({ color: 0xc2bdb4, roughness: 0.86 });
  const songRoof = isEng ? p.roof : new THREE.MeshStandardMaterial({ color: 0x4c565e, roughness: 0.58, metalness: 0.12, side: THREE.DoubleSide });
  const courtWater = isEng
    ? p.water
    : new THREE.MeshStandardMaterial({
        map: makeWaterRippleTexture('#567877', 'rgba(202,224,220,0.24)', 'zhijiang'),
        roughness: 0.14,
        metalness: 0.24,
        transparent: true,
        opacity: 0.88,
      });
  const glass = isEng ? p.glass : new THREE.MeshStandardMaterial({ color: 0x677e84, roughness: 0.16, metalness: 0.42, transparent: true, opacity: 0.78 });

  // Elevated symmetrical Song-rhythm stone terrace
  const podium = createSumeruBase(5.8, 0.38, 4.9, stoneMid);
  podium.position.y = 0;
  g.add(podium);

  // Broad axial southern stairs descending cleanly OUTSIDE podium edge (z=2.45 -> z=2.95)
  for (let s = 0; s < 4; s++) {
    const stepH = 0.095 + s * 0.09;
    const stepZ = 2.86 - s * 0.14;
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.9, stepH, 0.18), ashlarLight);
    step.position.set(0, stepH / 2, stepZ);
    g.add(step);
  }

  // Serene rectangular central reflecting courtyard pond with stone coping border
  const pond = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.05, 1.95), courtWater);
  pond.position.set(0, 0.39, 0.35);
  pond.userData.noEdges = true;
  g.add(pond);
  const coping = new THREE.Mesh(new THREE.BoxGeometry(3.01, 0.04, 2.11), ashlarLight);
  coping.position.set(0, 0.38, 0.35);
  g.add(coping);
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.07, 2.08), ashlarLight);
  bridge.position.set(0, 0.42, 0.35);
  g.add(bridge);

  // Symmetrical north flagship pavilion ("远看如群山")
  const northHall = new THREE.Mesh(new THREE.BoxGeometry(4.95, 1.18, 1.38), ashlarLight);
  northHall.position.set(0, 0.97, -1.42);
  g.add(northHall);
  const nGlass = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.82, 0.12), glass);
  nGlass.position.set(0, 0.86, -0.71);
  g.add(nGlass);
  const mGeo = new THREE.BoxGeometry(0.05, 0.82, 0.14);
  const mInst = new THREE.InstancedMesh(mGeo, stoneMid, 7);
  mInst.userData.noEdges = true;
  const mDummy = new THREE.Object3D();
  for (let i = 0; i < 7; i++) {
    mDummy.position.set(-1.5 + (i / 6) * 3.0, 0.86, -0.7);
    mDummy.updateMatrix();
    mInst.setMatrixAt(i, mDummy.matrix);
  }
  mInst.instanceMatrix.needsUpdate = true;
  g.add(mInst);
  const nRoof1 = createCurvedHipRoof(5.45, 0.34, 1.82, songRoof, {
    ridgeRatio: 0.68,
    ridgeMat: stoneMid,
    soffitMat: ashlarLight,
    cornerLift: 0.06,
    eaveFlare: 0.05,
    curvePower: 1.25,
  });
  nRoof1.position.set(0, 1.54, -1.42);
  g.add(nRoof1);

  // Raised central Song-style second story overlooking Qiantang River courtyard
  const crownHall = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.56, 1.02), ashlarLight);
  crownHall.position.set(0, 1.98, -1.42);
  g.add(crownHall);
  const nRoof2 = createCurvedHipRoof(3.25, 0.42, 1.42, songRoof, {
    ridgeRatio: 0.62,
    ridgeMat: stoneMid,
    soffitMat: ashlarLight,
    cornerLift: 0.08,
    eaveFlare: 0.06,
    curvePower: 1.3,
  });
  nRoof2.position.set(0, 2.24, -1.42);
  g.add(nRoof2);

  // Symmetrical east & west stone colonnade wings
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.82, 2.85), ashlarLight);
    wing.position.set(side * 2.15, 0.79, 0.42);
    g.add(wing);
    const wRoof = createCurvedHipRoof(1.26, 0.24, 3.16, songRoof, {
      ridgeRatio: 0.68,
      ridgeMat: stoneMid,
      soffitMat: ashlarLight,
      cornerLift: 0.04,
      eaveFlare: 0.04,
      curvePower: 1.2,
    });
    wRoof.position.set(side * 2.15, 1.18, 0.42);
    g.add(wRoof);

    // Tall slender courtyard stone colonnade pillars
    const pGeo = new THREE.BoxGeometry(0.085, 0.82, 0.085);
    const pInst = new THREE.InstancedMesh(pGeo, stoneMid, 7);
    pInst.userData.noEdges = true;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 7; i++) {
      dummy.position.set(side * 1.56, 0.79, -0.78 + (i / 6) * 2.4);
      dummy.updateMatrix();
      pInst.setMatrixAt(i, dummy.matrix);
    }
    pInst.instanceMatrix.needsUpdate = true;
    g.add(pInst);
  }

  // Minimalist Jiangnan front portal colonnade beams grounded firmly on stone piers (zero floating!)
  const southLeft = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.14, 0.36), stoneMid);
  southLeft.position.set(-1.35, 1.16, 1.88);
  const southRight = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.14, 0.36), stoneMid);
  southRight.position.set(1.35, 1.16, 1.88);
  g.add(southLeft, southRight);
  for (const px of [-1.52, -0.58, 0.58, 1.52]) {
    const portalPier = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.74, 0.11), stoneMid);
    portalPier.position.set(px, 0.74, 1.88);
    g.add(portalPier);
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
  if (key.includes('jinsha')) return 'cn-chengdu-jinsha';
  if (key === 'hunan-museum' || key.includes('hunan-provincial') || key.includes('hunan-museum'))
    return 'cn-hunan-museum';
  if (key.includes('national-maritime') || key.includes('tianjin-maritime'))
    return 'cn-tianjin-maritime';
  if (key.includes('zhejiang-museum-zhijiang') || key.includes('zhijiang'))
    return 'cn-zhejiang-zhijiang';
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
  'cn-hunan-museum',
  'cn-shanghai-museum',
  'cn-suzhou-museum',
  'cn-nanjing-museum',
  'cn-zhejiang-zhijiang',
  'cn-liangzhu-museum',
  'cn-jingdezhen-kiln',
  'cn-guangdong-museum',
  'cn-tianjin-maritime',
  'cn-sanxingdui-new',
  'cn-chengdu-jinsha',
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
    case 'cn-chengdu-jinsha':
      group = buildChengduJinsha(palette);
      break;
    case 'cn-hunan-museum':
      group = buildHunanMuseum(palette);
      break;
    case 'cn-tianjin-maritime':
      group = buildTianjinMaritime(palette);
      break;
    case 'cn-zhejiang-zhijiang':
      group = buildZhejiangZhijiang(palette);
      break;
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
