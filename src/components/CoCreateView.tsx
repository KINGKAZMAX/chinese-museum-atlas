import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  Droplets,
  Eraser,
  FlipHorizontal2,
  Heart,
  Mountain,
  PenTool,
  Plus,
  Sparkles,
  Stamp,
  Undo2,
  Users,
} from 'lucide-react';
import { MuseumRecord } from '../types/museum';
import {
  ScrollTile,
  SoloCreation,
  appendScrollTile,
  fetchCreations,
  fetchScrollTiles,
  getLocalPenName,
  likeCreation,
  publishCreation,
  setLocalPenName,
} from '../utils/api';
import { resolveAssetUrl } from '../utils/assetUrl';
import { PENTATONIC_HZ, atlasAudio } from '../utils/audio';

interface CoCreateViewProps {
  museums: MuseumRecord[];
  onProgressUpdate: () => void;
}

type BrushMode = 'ink' | 'mirror' | 'wash' | 'landscape';

interface SealRipple {
  id: number;
  xPct: number;
  yPct: number;
}

const MAX_UNDO_STEPS = 15;

const BRUSHES = [
  { label: '松墨', color: '#2b2118' },
  { label: '朱砂', color: '#9e3d30' },
  { label: '石青', color: '#4b6e6a' },
  { label: '赭石', color: '#ae7d47' },
  { label: '黛绿', color: '#566e4f' },
  { label: '留白', color: '#f5ecd6' },
];

const BRUSH_MODES: { id: BrushMode; label: string; hint: string; icon: React.ReactNode }[] = [
  { id: 'ink', label: '自由水墨', hint: '提按圆锋 · 随笔生音', icon: <PenTool size={12} strokeWidth={1.5} /> },
  { id: 'mirror', label: '青铜镜像', hint: '左右对称 · 双声泛音', icon: <FlipHorizontal2 size={12} strokeWidth={1.5} /> },
  { id: 'wash', label: '水墨泼彩', hint: '轻触晕染 · 矿彩颗粒', icon: <Droplets size={12} strokeWidth={1.5} /> },
  { id: 'landscape', label: '一笔山水', hint: '拖笔成峰 · 淡墨远山', icon: <Mountain size={12} strokeWidth={1.5} /> },
];

const PIGMENT_LABELS: Record<string, string> = {
  hong_kong: '维港石青',
  macau: '濠镜赭石',
  taiwan: '蓬莱黛绿',
  cinnabar: '印泥朱红',
};

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return { r: 43, g: 33, b: 24 };
  const num = parseInt(clean, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const CoCreateView: React.FC<CoCreateViewProps> = ({ museums, onProgressUpdate }) => {
  const [mode, setMode] = useState<'scroll' | 'solo'>('scroll');
  const [brushMode, setBrushMode] = useState<BrushMode>('ink');
  const [penName, setPenName] = useState(getLocalPenName() || '');
  const [brushColor, setBrushColor] = useState('#2b2118');
  const [brushSize, setBrushSize] = useState(4);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [pigment, setPigment] = useState<'hong_kong' | 'macau' | 'taiwan' | 'cinnabar'>('taiwan');
  const [selectedMuseumId, setSelectedMuseumId] = useState('');
  const [creations, setCreations] = useState<SoloCreation[]>([]);
  const [scrollTiles, setScrollTiles] = useState<ScrollTile[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [historyCount, setHistoryCount] = useState(0);
  const [ripples, setRipples] = useState<SealRipple[]>([]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const studioCardRef = useRef<HTMLDivElement>(null);
  const photoScrollRef = useRef<HTMLDivElement>(null);
  const [photoCanScrollRight, setPhotoCanScrollRight] = useState(false);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const lastMirrorAudioAtRef = useRef(0);
  const lastWashAtRef = useRef(0);
  const historyRef = useRef<ImageData[]>([]);
  const rippleIdRef = useRef(1);
  const rippleTimersRef = useRef<number[]>([]);

  // Sync museum photo stamps dynamically for all-China flagship images
  const photoMuseums = museums
    .filter((m) => m.image_url && m.image_url.startsWith('/assets/images/') && m.is_replica_landmark)
    .slice(0, 16);

  const updatePhotoScrollCue = useCallback(() => {
    const el = photoScrollRef.current;
    if (!el) return;
    setPhotoCanScrollRight(el.scrollWidth - el.clientWidth - el.scrollLeft > 4);
  }, []);

  useEffect(() => {
    updatePhotoScrollCue();
    window.addEventListener('resize', updatePhotoScrollCue);
    return () => window.removeEventListener('resize', updatePhotoScrollCue);
  }, [photoMuseums.length, updatePhotoScrollCue]);

  const triggerSealRipple = useCallback((xPct: number, yPct: number) => {
    const id = rippleIdRef.current++;
    setRipples((prev) => [...prev, { id, xPct, yPct }]);
    const t = window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 450);
    rippleTimersRef.current.push(t);
  }, []);

  useEffect(() => {
    return () => {
      rippleTimersRef.current.forEach((t) => window.clearTimeout(t));
      rippleTimersRef.current = [];
    };
  }, []);

  const pushHistory = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    try {
      const snap = ctx.getImageData(0, 0, c.width, c.height);
      historyRef.current.push(snap);
      if (historyRef.current.length > MAX_UNDO_STEPS) {
        historyRef.current.shift();
      }
      setHistoryCount(historyRef.current.length);
    } catch {
      /* ignore tainted canvas readback errors */
    }
  }, []);

  const handleUndo = useCallback(() => {
    const c = canvasRef.current;
    if (!c || historyRef.current.length === 0) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const prev = historyRef.current.pop()!;
    ctx.putImageData(prev, 0, 0);
    setHistoryCount(historyRef.current.length);
    atlasAudio.playPaperBrush('close');
  }, []);

  const initCanvas = useCallback((w: number, h: number, tint: string, recordUndo = false) => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    if (recordUndo && c.width === w && c.height === h) {
      pushHistory();
    } else {
      historyRef.current = [];
      setHistoryCount(0);
    }

    c.width = w;
    c.height = h;
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, w, h);

    // Subtle Xuan paper warm vignette
    const vignette = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vignette.addColorStop(0, 'rgba(255, 253, 247, 0.22)');
    vignette.addColorStop(1, 'rgba(130, 108, 80, 0.08)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    // Delicate copperplate border frame
    ctx.strokeStyle = 'rgba(72, 54, 36, 0.34)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.lineWidth = 0.7;
    ctx.strokeRect(15, 15, w - 30, h - 30);

    // Faint paper hatch guide
    ctx.strokeStyle = 'rgba(130, 108, 80, 0.065)';
    for (let x = -h; x < w + h; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h * 0.3, h);
      ctx.stroke();
    }
  }, [pushHistory]);

  useEffect(() => {
    if (mode === 'scroll') initCanvas(480, 360, '#f5ecd6', false);
    else initCanvas(560, 380, '#faf5e8', false);
  }, [mode, initCanvas]);

  useEffect(() => {
    void fetchCreations().then(setCreations);
    void fetchScrollTiles().then(setScrollTiles);
  }, []);

  // Ctrl+Z / Cmd+Z shortcut for Undo
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        if (historyRef.current.length > 0) {
          e.preventDefault();
          handleUndo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo]);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const rect = c.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * c.width,
      y: ((e.clientY - rect.top) / rect.height) * c.height,
    };
  };

  const clipInsideFrame = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.beginPath();
    ctx.rect(16, 16, w - 32, h - 32);
    ctx.clip();
  };

  const drawWatercolorBlossom = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    color: string,
    size: number,
    w: number,
    h: number
  ) => {
    const baseRadius = Math.max(12, size * 4.2 + 8);
    ctx.save();
    clipInsideFrame(ctx, w, h);

    // 4 soft overlapping translucent radial pigment petals
    const layers = 4;
    for (let i = 0; i < layers; i++) {
      const angle = (Math.PI * 2 * i) / layers + Math.random() * 0.9;
      const offset = baseRadius * (0.18 + Math.random() * 0.28);
      const cx = x + Math.cos(angle) * offset;
      const cy = y + Math.sin(angle) * offset;
      const r = baseRadius * (0.68 + Math.random() * 0.55);
      const grad = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
      grad.addColorStop(0, rgba(color, 0.16));
      grad.addColorStop(0.55, rgba(color, 0.08));
      grad.addColorStop(0.86, rgba(color, 0.05));
      grad.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Core wet pigment pool with faint mineral grain edge
    const core = ctx.createRadialGradient(x, y, 0, x, y, baseRadius * 0.56);
    core.addColorStop(0, rgba(color, 0.2));
    core.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(x, y, baseRadius * 0.56, 0, Math.PI * 2);
    ctx.fill();

    // Mineral flecks / ink splatter particles
    const specks = Math.min(12, 4 + Math.floor(size * 0.6));
    for (let s = 0; s < specks; s++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = baseRadius * (0.35 + Math.random() * 0.95);
      const sr = 0.6 + Math.random() * 1.9;
      ctx.fillStyle = rgba(color, 0.16 + Math.random() * 0.26);
      ctx.beginPath();
      ctx.arc(x + Math.cos(ang) * dist, y + Math.sin(ang) * dist, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  };

  const drawShanshuiSegment = (
    ctx: CanvasRenderingContext2D,
    from: { x: number; y: number },
    to: { x: number; y: number },
    color: string,
    size: number,
    w: number,
    h: number
  ) => {
    const baseDepthFar = Math.min(h - 18, Math.max(from.y, to.y) + 128);
    const baseDepthMid = Math.min(h - 18, Math.max(from.y, to.y) + 74);

    ctx.save();
    clipInsideFrame(ctx, w, h);

    // Distant pale ink wash descending below ridge
    const farGrad = ctx.createLinearGradient(0, Math.min(from.y, to.y), 0, baseDepthFar);
    farGrad.addColorStop(0, rgba(color, 0.14));
    farGrad.addColorStop(0.5, rgba(color, 0.065));
    farGrad.addColorStop(1, rgba(color, 0.004));
    ctx.fillStyle = farGrad;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y + 2);
    ctx.lineTo(to.x, to.y + 2);
    ctx.lineTo(to.x, baseDepthFar);
    ctx.lineTo(from.x, baseDepthFar);
    ctx.closePath();
    ctx.fill();

    // Closer misty mid-layer mountain shadow
    const midGrad = ctx.createLinearGradient(0, Math.min(from.y, to.y) + 10, 0, baseDepthMid);
    midGrad.addColorStop(0, rgba(color, 0.18));
    midGrad.addColorStop(0.62, rgba(color, 0.05));
    midGrad.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = midGrad;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y + 10);
    ctx.lineTo(to.x, to.y + 10);
    ctx.lineTo(to.x, baseDepthMid);
    ctx.lineTo(from.x, baseDepthMid);
    ctx.closePath();
    ctx.fill();

    // Faint mist band cutting diagonally beneath ridge
    ctx.strokeStyle = 'rgba(245, 236, 214, 0.24)';
    ctx.lineWidth = Math.max(2, size * 0.7);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(from.x, from.y + 28);
    ctx.lineTo(to.x, to.y + 30);
    ctx.stroke();

    // Main mountain ridge contour stroke
    ctx.strokeStyle = rgba(color, 0.92);
    ctx.lineWidth = Math.max(1.8, size * 0.9);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();

    ctx.restore();
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    if (!c) return;
    pushHistory();
    drawingRef.current = true;
    const pt = getPos(e);
    lastPtRef.current = pt;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* ignore capture issues */
    }

    const ctx = c.getContext('2d');
    if (!ctx) return;

    if (brushMode === 'wash') {
      drawWatercolorBlossom(ctx, pt.x, pt.y, brushColor, brushSize, c.width, c.height);
      const yNorm = Math.max(0, Math.min(1, pt.y / c.height));
      const idx = Math.max(0, Math.min(PENTATONIC_HZ.length - 1, Math.floor((1 - yNorm) * PENTATONIC_HZ.length)));
      atlasAudio.playGuqinHarmonic(PENTATONIC_HZ[idx], 0.06, (pt.x / c.width - 0.5) * 1.2);
      lastWashAtRef.current = performance.now();
    } else if (brushMode === 'mirror') {
      ctx.save();
      clipInsideFrame(ctx, c.width, c.height);
      ctx.fillStyle = brushColor;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, brushSize * 0.5, 0, Math.PI * 2);
      ctx.arc(c.width - pt.x, pt.y, brushSize * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPtRef.current || !canvasRef.current) return;
    const c = canvasRef.current;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const pt = getPos(e);
    const prev = lastPtRef.current;
    const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
    const speed = dist * 0.08;
    const yNorm = Math.max(0, Math.min(1, pt.y / c.height));

    if (brushMode === 'wash') {
      const nowMs = performance.now();
      if (dist > 6 || nowMs - lastWashAtRef.current > 95) {
        drawWatercolorBlossom(ctx, pt.x, pt.y, brushColor, brushSize, c.width, c.height);
        lastWashAtRef.current = nowMs;
        atlasAudio.playBrushStroke(yNorm, speed);
      }
      lastPtRef.current = pt;
      return;
    }

    if (brushMode === 'landscape') {
      if (dist >= 1.5) {
        drawShanshuiSegment(ctx, prev, pt, brushColor, brushSize, c.width, c.height);
        atlasAudio.playBrushStroke(yNorm, speed);
        lastPtRef.current = pt;
      }
      return;
    }

    ctx.save();
    clipInsideFrame(ctx, c.width, c.height);
    // Subtle organic pressure tapering with stroke velocity
    const dynamicWidth = Math.max(1.2, brushSize * (1.12 - Math.min(0.45, dist * 0.012)));
    ctx.strokeStyle = brushColor;
    ctx.lineWidth = dynamicWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();

    if (brushMode === 'mirror') {
      // Symmetrical bronze-vessel dual stroke
      ctx.beginPath();
      ctx.moveTo(c.width - prev.x, prev.y);
      ctx.lineTo(c.width - pt.x, pt.y);
      ctx.stroke();
      ctx.restore();

      const nowMs = performance.now();
      if (nowMs - lastMirrorAudioAtRef.current >= 220) {
        lastMirrorAudioAtRef.current = nowMs;
        const baseIdx = Math.max(0, Math.min(PENTATONIC_HZ.length - 1, Math.floor((1 - yNorm) * PENTATONIC_HZ.length)));
        const harmonyIdx = Math.min(
          PENTATONIC_HZ.length - 1,
          baseIdx + (Math.abs(pt.x - c.width / 2) > c.width * 0.2 ? 1 : 0)
        );
        // Simultaneous dual-channel pentatonic guqin harmonics
        atlasAudio.playGuqinHarmonic(PENTATONIC_HZ[baseIdx], 0.052, -0.74);
        atlasAudio.playGuqinHarmonic(PENTATONIC_HZ[harmonyIdx], 0.052, 0.74);
      }
      lastPtRef.current = pt;
      return;
    }

    ctx.restore();
    atlasAudio.playBrushStroke(yNorm, speed);
    lastPtRef.current = pt;
  };

  const onPointerUp = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
  };

  const stampSeal = (text: string) => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    pushHistory();

    const x = c.width - 78 - Math.random() * 44;
    const y = 34 + Math.random() * 34;
    ctx.save();
    ctx.translate(x + 24, y + 24);
    ctx.rotate((Math.random() - 0.5) * 0.07);
    ctx.strokeStyle = '#9e3d30';
    ctx.fillStyle = 'rgba(158, 61, 48, 0.1)';
    ctx.lineWidth = 2;
    ctx.fillRect(-24, -24, 48, 48);
    ctx.strokeRect(-24, -24, 48, 48);
    ctx.lineWidth = 0.8;
    ctx.strokeRect(-20, -20, 40, 40);
    ctx.fillStyle = '#9e3d30';
    ctx.font = 'bold 16px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.slice(0, 2), 0, -8);
    ctx.fillText(text.slice(2, 4) || '之印', 0, 10);
    ctx.restore();

    triggerSealRipple(((x + 24) / c.width) * 100, ((y + 24) / c.height) * 100);
    atlasAudio.playSealStamp();
  };

  const stampMuseumPhoto = (museum: MuseumRecord) => {
    if (!museum.image_url || !canvasRef.current) return;
    const c = canvasRef.current;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      pushHistory();
      const w = 180;
      const h = 122;
      const x = 32 + Math.random() * (c.width - w - 64);
      const y = 34 + Math.random() * (c.height - h - 84);
      ctx.save();
      ctx.fillStyle = '#fcfaf5';
      ctx.fillRect(x - 6, y - 6, w + 12, h + 30);
      ctx.strokeStyle = 'rgba(65,48,33,0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 6, y - 6, w + 12, h + 30);
      ctx.filter = 'sepia(0.28) contrast(0.96)';
      ctx.drawImage(img, x, y, w, h);
      ctx.filter = 'none';
      ctx.fillStyle = '#2b2118';
      ctx.font = '12px "Noto Serif SC", serif';
      ctx.textAlign = 'center';
      ctx.fillText(museum.name_zh.slice(0, 12), x + w / 2, y + h + 15);
      ctx.restore();
      setSelectedMuseumId(museum.id);
      atlasAudio.playPaperBrush('open');
    };
    img.src = resolveAssetUrl(museum.image_url);
  };

  const handleDownload = () => {
    const c = canvasRef.current;
    if (!c) return;
    const link = document.createElement('a');
    link.download = `${title || '博物藏书票'}.png`;
    link.href = c.toDataURL('image/png');
    link.click();
  };

  const handlePublish = async () => {
    const c = canvasRef.current;
    if (!c || publishing) return;
    setPublishing(true);
    const author = penName.trim() || '无名行客';
    setLocalPenName(author);
    const dataUrl = c.toDataURL('image/png', 0.9);
    const matched = museums.find((m) => m.id === selectedMuseumId);

    if (mode === 'scroll') {
      const res = await appendScrollTile({
        pen_name: author,
        title: title.trim() || `卷段 · ${new Date().toLocaleDateString()}`,
        inscription: caption.trim(),
        region_pigment: pigment,
        image_data: dataUrl,
      });
      if (res?.tile) {
        triggerSealRipple(82, 24);
        atlasAudio.playSealStamp();
        setScrollTiles((prev) => [...prev, res.tile]);
        setTitle('');
        setCaption('');
        initCanvas(480, 360, '#f5ecd6', false);
        setStatusMsg(`已接龙至第 #${res.tile.seq} 卷段，永久保存于后台！`);
        onProgressUpdate();
      } else {
        setStatusMsg('发布失败，请检查后台服务状态');
      }
    } else {
      const res = await publishCreation({
        pen_name: author,
        title: title.trim() || '无题铜版藏书票',
        museum_name: matched?.name_zh,
        region: matched?.region || (pigment === 'cinnabar' ? 'taiwan' : pigment),
        caption: caption.trim(),
        image_data: dataUrl,
      });
      if (res?.creation) {
        triggerSealRipple(82, 24);
        atlasAudio.playSealStamp();
        setCreations((prev) => [res.creation, ...prev]);
        setTitle('');
        setCaption('');
        initCanvas(560, 380, '#faf5e8', false);
        setStatusMsg('藏书票已发布至展廊，并盖下「共笔长卷」朱砂印！');
        onProgressUpdate();
      } else {
        setStatusMsg('发布失败，请检查后台服务状态');
      }
    }
    setPublishing(false);
    setTimeout(() => setStatusMsg(null), 3500);
  };

  const handleLikeCreation = async (id: string) => {
    const res = await likeCreation(id);
    if (res?.creation) {
      setCreations((prev) => prev.map((c) => (c.id === id ? res.creation : c)));
    }
  };

  const focusCanvas = () => {
    studioCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    atlasAudio.playPaperBrush('open');
  };

  const activeBrushMeta = BRUSH_MODES.find((b) => b.id === brushMode)!;

  return (
    <div className="cocreate-page">
      <header className="cocreate-header">
        <div>
          <div className="tracked-label">ATELIER DE CO-CRÉATION · 共创画坊</div>
          <h2 className="archive-title">共笔长卷与个人藏书票工坊</h2>
          <p className="archive-sub">
            借鉴传统宋锦手卷裱褙与 Tate Draw 艺术装置，提供「自由水墨 / 青铜镜像 / 水墨泼彩 / 一笔山水」四种五声联觉笔法，每位观览者可续绘百人共创长卷或制作馆影藏书票。
          </p>
        </div>
        <div className="cocreate-mode-tabs">
          <button className={mode === 'scroll' ? 'active' : ''} onClick={() => setMode('scroll')}>
            <Users size={13} strokeWidth={1.4} /> 多人共创长卷 ({scrollTiles.length})
          </button>
          <button className={mode === 'solo' ? 'active' : ''} onClick={() => setMode('solo')}>
            <PenTool size={13} strokeWidth={1.4} /> 个体藏书票创作 ({creations.length})
          </button>
        </div>
      </header>

      {/* Shared Horizontal Collaborative Handscroll with Traditional Mounting */}
      {mode === 'scroll' && (
        <section className="scroll-exhibit-band">
          <div className="scroll-band-head">
            <span className="tracked-cn">
              传统裱褙手卷 · 引首至拖尾已接龙 <strong>{scrollTiles.length}</strong> 段（向右展卷观览）
            </span>
          </div>
          <div className="scroll-ribbon-mounting">
            <div className="scroll-ribbon">
              {/* 锦缎引首 */}
              <aside className="scroll-mounting-head" aria-label="锦缎引首">
                <div className="smh-inner">
                  <span className="smh-eyebrow">引首</span>
                  <h3 className="smh-title">山海共笔长卷</h3>
                  <span className="smh-seal">宋锦<br />题签</span>
                </div>
              </aside>

              {/* 隔水绫接缝 (首段前) */}
              <div className="scroll-silk-divider" aria-hidden="true">
                <span className="ssd-core" />
              </div>

              {scrollTiles.map((tile) => (
                <React.Fragment key={tile.id}>
                  <figure className={`scroll-tile pigment-${tile.region_pigment}`}>
                    <div className="st-silk-rim" />
                    <img src={tile.image_data} alt={tile.title} />
                    <figcaption>
                      <div className="st-top">
                        <span className="st-seq">第 {String(tile.seq).padStart(2, '0')} 段</span>
                        <span className="st-pigment-tag">{PIGMENT_LABELS[tile.region_pigment] || '宣纸'}</span>
                        <span className="st-author">{tile.pen_name}</span>
                      </div>
                      <div className="st-title">{tile.title}</div>
                      {tile.inscription && <div className="st-insc">{tile.inscription}</div>}
                    </figcaption>
                  </figure>
                  {/* 隔水绫接缝 (每段之间及卷尾前) */}
                  <div className="scroll-silk-divider" aria-hidden="true">
                    <span className="ssd-core" />
                  </div>
                </React.Fragment>
              ))}

              {/* 拖尾跋文 */}
              <aside className="scroll-mounting-tail" aria-label="拖尾跋文">
                <div className="smt-colophon">
                  <span className="smt-label">拖尾跋文 · COLOPHON</span>
                  <div className="smt-count">
                    已接龙 <strong>{scrollTiles.length}</strong> 段
                  </div>
                  <p className="smt-invite">
                    山海未竟，素绫留白。诚邀后来行客提笔续绘，以墨色与朱印记下今日所见。
                  </p>
                  <button className="smt-cta" onClick={focusCanvas}>
                    <PenTool size={11} strokeWidth={1.5} /> 执笔续卷
                  </button>
                </div>
                <div className="smt-seal">待续</div>
              </aside>
            </div>
          </div>
        </section>
      )}

      {/* Interactive Drawing Studio */}
      <section className="studio-grid">
        <div className="studio-canvas-card" ref={studioCardRef}>
          {/* 4 Brush Mode Switcher */}
          <div className="brush-mode-bar" role="tablist" aria-label="创作笔法模式">
            {BRUSH_MODES.map((bm) => (
              <button
                key={bm.id}
                role="tab"
                aria-selected={brushMode === bm.id}
                className={`brush-mode-btn ${brushMode === bm.id ? 'active' : ''}`}
                onClick={() => {
                  setBrushMode(bm.id);
                  atlasAudio.playChime(bm.id === 'mirror' ? 523.25 : bm.id === 'wash' ? 441.49 : bm.id === 'landscape' ? 392.44 : 331.12, 0.045, 'jade');
                }}
              >
                {bm.icon}
                <span>{bm.label}</span>
              </button>
            ))}
            <span className="brush-mode-hint">{activeBrushMeta.hint}</span>
          </div>

          <div className="studio-toolbar">
            <div className="brush-colors">
              {BRUSHES.map((b) => (
                <button
                  key={b.color}
                  className={`brush-dot ${brushColor === b.color ? 'active' : ''}`}
                  style={{ background: b.color }}
                  onClick={() => setBrushColor(b.color)}
                  title={b.label}
                />
              ))}
            </div>
            <label className="brush-size">
              笔锋 {brushSize}px
              <input
                type="range"
                min={2}
                max={20}
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
              />
            </label>
            <div className="studio-tool-btns">
              <button
                className="stage-btn"
                onClick={handleUndo}
                disabled={historyCount === 0}
                title="撤销上一步 (Ctrl/Cmd + Z)"
              >
                <Undo2 size={12} /> 撤销{historyCount > 0 ? ` (${historyCount})` : ''}
              </button>
              <button
                className="stage-btn"
                onClick={() =>
                  initCanvas(
                    mode === 'scroll' ? 480 : 560,
                    mode === 'scroll' ? 360 : 380,
                    mode === 'scroll' ? '#f5ecd6' : '#faf5e8',
                    true
                  )
                }
              >
                <Eraser size={12} /> 清空重绘
              </button>
            </div>
          </div>

          {/* Canvas Frame with non-destructive mirror guide & cinnabar seal ripple overlay */}
          <div className="studio-canvas-frame">
            <canvas
              ref={canvasRef}
              className={`studio-canvas mode-${brushMode}`}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onPointerLeave={onPointerUp}
            />
            {brushMode === 'mirror' && <div className="mirror-axis-guide" aria-hidden="true" />}
            {ripples.map((r) => (
              <span
                key={r.id}
                className="cinnabar-ink-ripple"
                style={{ left: `${r.xPct}%`, top: `${r.yPct}%` }}
                aria-hidden="true"
              />
            ))}
          </div>

          <div className="stamp-strip">
            <span className="tracked-cn">
              <Stamp size={12} style={{ verticalAlign: 'middle' }} /> 盖朱砂印：
            </span>
            {['博物志印', '维港石青', '濠镜赭石', '蓬莱黛绿', '游记留痕'].map((s) => (
              <button key={s} className="stamp-chip" onClick={() => stampSeal(s)}>
                {s}
              </button>
            ))}
          </div>

          <div
            className="stamp-strip photo-stamps"
            style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <span className="tracked-cn">
                <Sparkles size={12} style={{ verticalAlign: 'middle' }} /> 贴真实馆影：
              </span>
              {photoMuseums.length > 0 && (
                <span
                  style={{
                    fontSize: 10.5,
                    color: 'var(--ink-muted)',
                    letterSpacing: '0.08em',
                    opacity: 0.85,
                  }}
                >
                  ← 左右滑动查看更多馆影（{photoMuseums.length} 处）→
                </span>
              )}
            </div>
            <div style={{ position: 'relative', width: '100%' }}>
              <div
                ref={photoScrollRef}
                className="photo-stamp-scroll"
                onScroll={updatePhotoScrollCue}
                style={{ overflowX: 'auto', paddingRight: 44 }}
              >
                {photoMuseums.map((m) => (
                  <button key={m.id} className="photo-stamp-btn" onClick={() => stampMuseumPhoto(m)}>
                    {m.name_zh}
                  </button>
                ))}
              </div>
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  bottom: 4,
                  width: 48,
                  pointerEvents: 'none',
                  opacity: photoCanScrollRight ? 1 : 0,
                  transition: 'opacity 0.2s ease',
                  background: 'linear-gradient(90deg, rgba(250, 246, 236, 0) 0%, #faf6ec 90%)',
                }}
              />
            </div>
          </div>
        </div>

        <aside className="studio-meta-card">
          <div className="tracked-label">
            {mode === 'scroll' ? 'APPEND TO SCROLL' : 'PUBLISH EX-LIBRIS'}
          </div>
          <h3>{mode === 'scroll' ? '续绘下一卷段' : '落款发布藏书票'}</h3>
          <label>
            笔名
            <input
              type="text"
              placeholder="如：云水客"
              value={penName}
              maxLength={24}
              onChange={(e) => setPenName(e.target.value)}
            />
          </label>
          <label>
            作品题名
            <input
              type="text"
              placeholder={mode === 'scroll' ? '如：蓬莱晓雾' : '如：记香港故宫观展'}
              value={title}
              maxLength={40}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label>
            区域墨韵
            <select
              className="editorial-select"
              value={pigment}
              onChange={(e) => setPigment(e.target.value as typeof pigment)}
            >
              <option value="hong_kong">香港 · 维港石青</option>
              <option value="macau">澳门 · 濠镜赭石</option>
              <option value="taiwan">台湾 · 蓬莱黛绿</option>
              <option value="cinnabar">印泥朱红</option>
            </select>
          </label>
          <label>
            题跋短句
            <textarea
              rows={3}
              placeholder="记录一段观展灵感或想对后来者说的话..."
              value={caption}
              maxLength={140}
              onChange={(e) => setCaption(e.target.value)}
            />
          </label>

          <div className="studio-actions">
            <button className="ink-button active" onClick={handlePublish} disabled={publishing}>
              <Plus size={13} /> {publishing ? '写入后台中...' : mode === 'scroll' ? '拼接到共创长卷' : '发布至藏书票展廊'}
            </button>
            <button className="ink-button" onClick={handleDownload}>
              <Download size={13} /> 导出 PNG
            </button>
          </div>
          {statusMsg && <div className="studio-status">{statusMsg}</div>}
        </aside>
      </section>

      {/* Solo Creation Gallery */}
      {creations.length > 0 && (
        <section className="solo-gallery">
          <div className="section-eyebrow">观览者藏书票展廊（共 {creations.length} 幅）</div>
          <div className="solo-grid">
            {creations.map((item) => (
              <article key={item.id} className="solo-card">
                <img src={item.image_data} alt={item.title} />
                <div className="solo-body">
                  <h4>{item.title}</h4>
                  <div className="solo-meta">
                    <span>{item.pen_name}</span>
                    <button onClick={() => handleLikeCreation(item.id)}>
                      <Heart size={12} /> {item.likes}
                    </button>
                  </div>
                  {item.caption && <p>{item.caption}</p>}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
