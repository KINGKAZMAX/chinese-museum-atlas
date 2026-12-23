import React, { useEffect, useRef, useState } from 'react';
import { Download, Eraser, Heart, PenTool, Plus, Sparkles, Stamp, Users } from 'lucide-react';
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
import { atlasAudio } from '../utils/audio';

interface CoCreateViewProps {
  museums: MuseumRecord[];
  onProgressUpdate: () => void;
}

const BRUSHES = [
  { label: '松墨', color: '#2b2118' },
  { label: '朱砂', color: '#9e3d30' },
  { label: '石青', color: '#4b6e6a' },
  { label: '赭石', color: '#ae7d47' },
  { label: '黛绿', color: '#566e4f' },
  { label: '留白', color: '#f5ecd6' },
];

export const CoCreateView: React.FC<CoCreateViewProps> = ({ museums, onProgressUpdate }) => {
  const [mode, setMode] = useState<'scroll' | 'solo'>('scroll');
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

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);

  // Sync museum photo stamps dynamically for all-China flagship images
  const photoMuseums = museums.filter((m) => m.image_url && m.image_url.startsWith('/assets/images/') && m.is_replica_landmark).slice(0, 16);

  const initCanvas = (w: number, h: number, tint: string) => {
    const c = canvasRef.current;
    if (!c) return;
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, w, h);

    // Delicate copperplate border frame
    ctx.strokeStyle = 'rgba(72, 54, 36, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.lineWidth = 0.7;
    ctx.strokeRect(15, 15, w - 30, h - 30);

    // Faint paper hatch guide
    ctx.strokeStyle = 'rgba(130, 108, 80, 0.08)';
    for (let x = -h; x < w + h; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h * 0.3, h);
      ctx.stroke();
    }
  };

  useEffect(() => {
    if (mode === 'scroll') initCanvas(480, 360, '#f5ecd6');
    else initCanvas(560, 380, '#faf5e8');
  }, [mode]);

  useEffect(() => {
    void fetchCreations().then(setCreations);
    void fetchScrollTiles().then(setScrollTiles);
  }, []);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const rect = c.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * c.width,
      y: ((e.clientY - rect.top) / rect.height) * c.height,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    drawingRef.current = true;
    lastPtRef.current = getPos(e);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPtRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const pt = getPos(e);
    const speed = Math.hypot(pt.x - lastPtRef.current.x, pt.y - lastPtRef.current.y) * 0.08;
    ctx.strokeStyle = brushColor;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    atlasAudio.playBrushStroke(pt.y / canvasRef.current.height, speed);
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
    const x = c.width - 78 - Math.random() * 40;
    const y = 38 + Math.random() * 28;
    ctx.save();
    ctx.strokeStyle = '#9e3d30';
    ctx.fillStyle = 'rgba(158, 61, 48, 0.1)';
    ctx.lineWidth = 2;
    ctx.fillRect(x, y, 48, 48);
    ctx.strokeRect(x, y, 48, 48);
    ctx.fillStyle = '#9e3d30';
    ctx.font = 'bold 16px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.slice(0, 2), x + 24, y + 16);
    ctx.fillText(text.slice(2, 4) || '之印', x + 24, y + 34);
    ctx.restore();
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
        atlasAudio.playSealStamp();
        setScrollTiles((prev) => [...prev, res.tile]);
        setTitle('');
        setCaption('');
        initCanvas(480, 360, '#f5ecd6');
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
        atlasAudio.playSealStamp();
        setCreations((prev) => [res.creation, ...prev]);
        setTitle('');
        setCaption('');
        initCanvas(560, 380, '#faf5e8');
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

  return (
    <div className="cocreate-page">
      <header className="cocreate-header">
        <div>
          <div className="tracked-label">ATELIER DE CO-CRÉATION · 共创画坊</div>
          <h2 className="archive-title">共笔长卷与个人藏书票工坊</h2>
          <p className="archive-sub">
            借鉴 Tate Draw 与 Europeana 众包记忆墙，每位观览者既可独立创作带真实馆影的铜版藏书票，也可在「港澳台百人共创长卷」上接龙续绘，作品真实留存于 SQLite 后台。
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

      {/* Shared Horizontal Collaborative Scroll Preview */}
      {mode === 'scroll' && (
        <section className="scroll-exhibit-band">
          <div className="scroll-band-head">
            <span className="tracked-cn">当前长卷 · 已接龙 {scrollTiles.length} 段（向右滑动展卷）</span>
          </div>
          <div className="scroll-ribbon">
            {scrollTiles.map((tile) => (
              <figure key={tile.id} className={`scroll-tile pigment-${tile.region_pigment}`}>
                <img src={tile.image_data} alt={tile.title} />
                <figcaption>
                  <div className="st-top">
                    <span className="st-seq">第 {String(tile.seq).padStart(2, '0')} 段</span>
                    <span className="st-author">{tile.pen_name}</span>
                  </div>
                  <div className="st-title">{tile.title}</div>
                  {tile.inscription && <div className="st-insc">{tile.inscription}</div>}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* Interactive Drawing Studio */}
      <section className="studio-grid">
        <div className="studio-canvas-card">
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
            <button
              className="stage-btn"
              onClick={() => initCanvas(mode === 'scroll' ? 480 : 560, mode === 'scroll' ? 360 : 380, mode === 'scroll' ? '#f5ecd6' : '#faf5e8')}
            >
              <Eraser size={12} /> 清空重绘
            </button>
          </div>

          <canvas
            ref={canvasRef}
            className="studio-canvas"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerUp}
          />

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

          <div className="stamp-strip photo-stamps">
            <span className="tracked-cn">
              <Sparkles size={12} style={{ verticalAlign: 'middle' }} /> 贴真实馆影：
            </span>
            <div className="photo-stamp-scroll">
              {photoMuseums.map((m) => (
                <button key={m.id} className="photo-stamp-btn" onClick={() => stampMuseumPhoto(m)}>
                  {m.name_zh}
                </button>
              ))}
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
