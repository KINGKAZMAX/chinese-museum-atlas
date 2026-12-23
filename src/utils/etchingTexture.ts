// Procedural copperplate cross-hatching & 15th-century parchment plate generator.
// Directly echoes the left vertical etching plate seen on chartogne-taillet.com/fr.

function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Draws overlapping engraved architectural / geological cross-hatch strips onto a Canvas.
 */
export function drawCopperplatePlate(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  seed = 1683,
  tint: 'warm' | 'hk' | 'mo' | 'tw' = 'warm'
) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.floor(width * dpr));
  canvas.height = Math.max(1, Math.floor(height * dpr));
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const rand = seededRandom(seed);

  // Base aged cotton-parchment wash
  const baseGrad = ctx.createLinearGradient(0, 0, width, height);
  if (tint === 'hk') {
    baseGrad.addColorStop(0, '#eef1eb');
    baseGrad.addColorStop(0.55, '#e8ece3');
    baseGrad.addColorStop(1, '#f4efe2');
  } else if (tint === 'mo') {
    baseGrad.addColorStop(0, '#f5ead6');
    baseGrad.addColorStop(0.55, '#efe0c5');
    baseGrad.addColorStop(1, '#f7f1e3');
  } else if (tint === 'tw') {
    baseGrad.addColorStop(0, '#edf0e6');
    baseGrad.addColorStop(0.55, '#e6ebdd');
    baseGrad.addColorStop(1, '#f4efe2');
  } else {
    baseGrad.addColorStop(0, '#f7efd9');
    baseGrad.addColorStop(0.5, '#f4ead0');
    baseGrad.addColorStop(1, '#f7f0df');
  }
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  const inkRGB =
    tint === 'hk'
      ? '62, 86, 83'
      : tint === 'mo'
      ? '138, 96, 54'
      : tint === 'tw'
      ? '74, 92, 68'
      : '154, 128, 92';

  // Overlapping hand-ruled geological & parcel hatch blocks (mimicking Chartogne-Taillet's left plate!)
  const patchCount = Math.max(24, Math.floor((width * height) / 9000));
  for (let i = 0; i < patchCount; i++) {
    const cx = rand() * width;
    const cy = rand() * height;
    const pw = 45 + rand() * 145;
    const ph = 35 + rand() * 115;
    const angle = (rand() - 0.5) * Math.PI * 0.9;
    const spacing = 4.2 + rand() * 6.5;
    const alpha = 0.08 + rand() * 0.14;
    const isCross = rand() > 0.62;
    const isPaper = rand() > 0.58;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    if (isPaper) {
      ctx.fillStyle = `rgba(252, 248, 238, ${0.18 + rand() * 0.25})`;
      ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
    }

    ctx.beginPath();
    ctx.rect(-pw / 2, -ph / 2, pw, ph);
    ctx.clip();

    ctx.strokeStyle = `rgba(${inkRGB}, ${alpha})`;
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    for (let x = -pw; x <= pw; x += spacing) {
      const wobble = (rand() - 0.5) * 1.1;
      ctx.moveTo(x + wobble, -ph / 2);
      ctx.lineTo(x - wobble, ph / 2);
    }
    if (isCross) {
      for (let y = -ph; y <= ph; y += spacing * 1.35) {
        const wobble = (rand() - 0.5) * 0.9;
        ctx.moveTo(-pw / 2, y + wobble);
        ctx.lineTo(pw / 2, y - wobble);
      }
    }
    ctx.stroke();

    // Very light cut-edge border
    ctx.strokeStyle = `rgba(${inkRGB}, ${alpha * 0.7})`;
    ctx.lineWidth = 0.5;
    ctx.strokeRect(-pw / 2 + 0.5, -ph / 2 + 0.5, pw - 1, ph - 1);

    ctx.restore();
  }

  // Subtle topographic contour rings reminiscent of coastal maps
  const contourCenters = 3;
  for (let c = 0; c < contourCenters; c++) {
    const cx = width * (0.15 + rand() * 0.7);
    const cy = height * (0.15 + rand() * 0.7);
    ctx.strokeStyle = `rgba(${inkRGB}, 0.14)`;
    ctx.lineWidth = 0.7;
    for (let r = 18; r < 140; r += 13 + rand() * 5) {
      ctx.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.08; a += 0.18) {
        const noise =
          Math.sin(a * 3 + c * 2.1 + r * 0.04) * 8 +
          Math.cos(a * 5 - r * 0.03) * 4;
        const px = cx + Math.cos(a) * (r + noise);
        const py = cy + Math.sin(a) * (r * 0.78 + noise * 0.8);
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  }

  // Fine antique foxing specks
  for (let s = 0; s < 140; s++) {
    ctx.fillStyle = `rgba(${inkRGB}, ${0.03 + rand() * 0.06})`;
    ctx.beginPath();
    ctx.arc(rand() * width, rand() * height, 0.4 + rand() * 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Generates a tileable parchment paper noise canvas texture for Three.js materials.
 */
export function createParchmentCanvasTexture(
  baseHex = '#f5eedb',
  hatchColor = 'rgba(78, 59, 41, 0.12)',
  size = 512,
  withHatch = true
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  const rand = seededRandom(4219);

  // Watercolor wash blooms
  for (let i = 0; i < 28; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 40 + rand() * 140;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const tone = rand() > 0.5 ? 'rgba(190, 168, 128, 0.07)' : 'rgba(255, 252, 245, 0.12)';
    g.addColorStop(0, tone);
    g.addColorStop(1, 'rgba(255, 252, 245, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Engraved copperplate hatch lines
  if (withHatch) {
    ctx.strokeStyle = hatchColor;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let i = -size; i < size * 2; i += 8) {
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size * 0.45, size);
    }
    ctx.stroke();

    ctx.strokeStyle = hatchColor;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    for (let i = -size; i < size * 2; i += 14) {
      ctx.moveTo(i + size * 0.35, 0);
      ctx.lineTo(i - size * 0.25, size);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Paper fibers
  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(85, 65, 45, 0.045)' : 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(rand() * size, rand() * size, 1.5, 1.5);
  }

  return c;
}

/**
 * Generates an antique nautical ocean chart texture with rhumb lines, graticule & gentle waves.
 */
export function createSeaChartCanvasTexture(size = 1024): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  // Pale mineral celadon-parchment ocean wash
  const g = ctx.createRadialGradient(size * 0.5, size * 0.48, 40, size * 0.5, size * 0.5, size * 0.72);
  g.addColorStop(0, '#eae6d6');
  g.addColorStop(0.6, '#e2dfd0');
  g.addColorStop(1, '#d7d3c1');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const rand = seededRandom(8848);

  // Subtle watercolor sea blooms
  for (let i = 0; i < 36; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 70 + rand() * 190;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    const col = rand() > 0.4 ? 'rgba(92, 122, 118, 0.045)' : 'rgba(176, 152, 112, 0.04)';
    rg.addColorStop(0, col);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine graticule grid
  ctx.strokeStyle = 'rgba(72, 58, 44, 0.11)';
  ctx.lineWidth = 0.8;
  const step = size / 12;
  ctx.beginPath();
  for (let i = 0; i <= size; i += step) {
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
  }
  ctx.stroke();

  // Classic 15th-century rhumb lines radiating from two compass points
  const roses = [
    [size * 0.34, size * 0.62],
    [size * 0.72, size * 0.32],
  ];
  for (const [rx, ry] of roses) {
    ctx.strokeStyle = 'rgba(98, 72, 52, 0.11)';
    ctx.lineWidth = 0.65;
    for (let a = 0; a < 16; a++) {
      const ang = (a / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + Math.cos(ang) * size, ry + Math.sin(ang) * size);
      ctx.stroke();
    }

    // Engraved compass rose rings
    ctx.strokeStyle = 'rgba(158, 61, 48, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(rx, ry, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, ry, 22, 0, Math.PI * 2);
    ctx.stroke();

    // 8-point star
    ctx.fillStyle = 'rgba(43, 33, 24, 0.22)';
    for (let p = 0; p < 8; p++) {
      const ang = (p / 8) * Math.PI * 2 - Math.PI / 2;
      const len = p % 2 === 0 ? 28 : 16;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + Math.cos(ang - 0.14) * 6, ry + Math.sin(ang - 0.14) * 6);
      ctx.lineTo(rx + Math.cos(ang) * len, ry + Math.sin(ang) * len);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(158, 61, 48, 0.45)';
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 3.5, ry - 5);
    ctx.lineTo(rx, ry - 32);
    ctx.lineTo(rx + 3.5, ry - 5);
    ctx.closePath();
    ctx.fill();
  }

  // Hand-drawn tiny sea wave strokes
  ctx.strokeStyle = 'rgba(84, 102, 98, 0.16)';
  ctx.lineWidth = 0.85;
  for (let w = 0; w < 210; w++) {
    const x = rand() * size;
    const y = rand() * size;
    const l = 10 + rand() * 20;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + l * 0.25, y - 3, x + l * 0.5, y);
    ctx.quadraticCurveTo(x + l * 0.75, y + 2, x + l, y);
    ctx.stroke();
  }

  return c;
}
