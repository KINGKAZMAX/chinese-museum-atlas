import React, { useEffect, useMemo, useRef } from 'react';
import { drawCopperplatePlate } from '../utils/etchingTexture';
import { AtlasDataset, AppView, AtlasFocusMode } from '../types/museum';
import { MACRO_COLORS } from '../utils/geo';

interface PortalViewProps {
  dataset: AtlasDataset | null;
  onEnter: (view?: AppView, focus?: AtlasFocusMode) => void;
}

const MACRO_KEYS: { key: AtlasFocusMode; label: string; colorKey: string }[] = [
  { key: '华北', label: '华北', colorKey: '华北' },
  { key: '东北', label: '东北', colorKey: '东北' },
  { key: '华东', label: '华东', colorKey: '华东' },
  { key: '华中', label: '华中', colorKey: '华中' },
  { key: '华南', label: '华南', colorKey: '华南' },
  { key: '西南', label: '西南', colorKey: '西南' },
  { key: '西北', label: '西北', colorKey: '西北' },
  { key: 'hong_kong', label: '香港', colorKey: '港澳台' },
  { key: 'macau', label: '澳门', colorKey: '港澳台' },
  { key: 'taiwan', label: '台湾', colorKey: '港澳台' },
];

const NauticalCompassRose: React.FC = () => {
  const ticks = useMemo(() => {
    const items: { x1: number; y1: number; x2: number; y2: number; major: boolean; mid: boolean }[] = [];
    for (let deg = 0; deg < 360; deg += 5) {
      const rad = (deg * Math.PI) / 180;
      const major = deg % 90 === 0;
      const mid = deg % 30 === 0;
      const outer = 166;
      const inner = major ? 148 : mid ? 155 : 160;
      items.push({
        x1: 200 + Math.cos(rad) * inner,
        y1: 200 + Math.sin(rad) * inner,
        x2: 200 + Math.cos(rad) * outer,
        y2: 200 + Math.sin(rad) * outer,
        major,
        mid,
      });
    }
    return items;
  }, []);

  const rhumbLines = useMemo(() => {
    const lines: { x1: number; y1: number; x2: number; y2: number; cardinal: boolean }[] = [];
    for (let i = 0; i < 16; i++) {
      const rad = ((i * 22.5 - 90) * Math.PI) / 180;
      const cardinal = i % 4 === 0;
      lines.push({
        x1: 200 + Math.cos(rad) * 34,
        y1: 200 + Math.sin(rad) * 34,
        x2: 200 + Math.cos(rad) * (cardinal ? 186 : 154),
        y2: 200 + Math.sin(rad) * (cardinal ? 186 : 154),
        cardinal,
      });
    }
    return lines;
  }, []);

  return (
    <div className="portal-compass-wrap" aria-hidden="true">
      <svg className="portal-compass-rose" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Outer fine chart rings */}
        <circle cx="200" cy="200" r="176" stroke="#5b432c" strokeWidth="0.6" strokeDasharray="2 4" opacity="0.55" />
        <circle cx="200" cy="200" r="166" stroke="#4f3a25" strokeWidth="0.9" opacity="0.7" />
        <circle cx="200" cy="200" r="154" stroke="#6c5238" strokeWidth="0.55" opacity="0.6" />
        <circle cx="200" cy="200" r="126" stroke="#7d6143" strokeWidth="0.5" strokeDasharray="3 3" opacity="0.5" />
        <circle cx="200" cy="200" r="68" stroke="#5e462f" strokeWidth="0.6" opacity="0.65" />
        <circle cx="200" cy="200" r="34" stroke="#5e462f" strokeWidth="0.7" opacity="0.72" />

        {/* Degree ticks */}
        {ticks.map((t, i) => (
          <line
            key={i}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke={t.major ? '#9e3d30' : '#4e3924'}
            strokeWidth={t.major ? '1.15' : t.mid ? '0.8' : '0.45'}
            opacity={t.major ? 0.78 : t.mid ? 0.6 : 0.4}
          />
        ))}

        {/* 16-wind rhumb lines */}
        {rhumbLines.map((l, i) => (
          <line
            key={i}
            x1={l.x1}
            y1={l.y1}
            x2={l.x2}
            y2={l.y2}
            stroke={l.cardinal ? '#523b26' : '#7b6044'}
            strokeWidth={l.cardinal ? '0.65' : '0.4'}
            opacity={l.cardinal ? 0.48 : 0.28}
          />
        ))}

        {/* Secondary intercardinal 4-point star (rotated 45°) */}
        <g transform="rotate(45 200 200)">
          <polygon points="200,90 211,189 200,200" fill="#6b5137" fillOpacity="0.34" stroke="#4f3a25" strokeWidth="0.6" />
          <polygon points="200,90 189,189 200,200" fill="#e8dcc1" fillOpacity="0.4" stroke="#4f3a25" strokeWidth="0.6" />
          <polygon points="310,200 211,211 200,200" fill="#6b5137" fillOpacity="0.34" stroke="#4f3a25" strokeWidth="0.6" />
          <polygon points="310,200 211,189 200,200" fill="#e8dcc1" fillOpacity="0.4" stroke="#4f3a25" strokeWidth="0.6" />
          <polygon points="200,310 189,211 200,200" fill="#6b5137" fillOpacity="0.34" stroke="#4f3a25" strokeWidth="0.6" />
          <polygon points="200,310 211,211 200,200" fill="#e8dcc1" fillOpacity="0.4" stroke="#4f3a25" strokeWidth="0.6" />
          <polygon points="90,200 189,189 200,200" fill="#6b5137" fillOpacity="0.34" stroke="#4f3a25" strokeWidth="0.6" />
          <polygon points="90,200 189,211 200,200" fill="#e8dcc1" fillOpacity="0.4" stroke="#4f3a25" strokeWidth="0.6" />
        </g>

        {/* Primary cardinal 4-point star with delicate cinnabar north blade */}
        <g>
          {/* North */}
          <polygon points="200,56 216,184 200,200" fill="#9e3d30" fillOpacity="0.62" stroke="#7c2b20" strokeWidth="0.65" />
          <polygon points="200,56 184,184 200,200" fill="#f5ecd6" fillOpacity="0.52" stroke="#7c2b20" strokeWidth="0.65" />
          {/* East */}
          <polygon points="344,200 216,216 200,200" fill="#523b26" fillOpacity="0.42" stroke="#3f2d1c" strokeWidth="0.6" />
          <polygon points="344,200 216,184 200,200" fill="#f5ecd6" fillOpacity="0.45" stroke="#3f2d1c" strokeWidth="0.6" />
          {/* South */}
          <polygon points="200,344 184,216 200,200" fill="#523b26" fillOpacity="0.42" stroke="#3f2d1c" strokeWidth="0.6" />
          <polygon points="200,344 216,216 200,200" fill="#f5ecd6" fillOpacity="0.45" stroke="#3f2d1c" strokeWidth="0.6" />
          {/* West */}
          <polygon points="56,200 184,184 200,200" fill="#523b26" fillOpacity="0.42" stroke="#3f2d1c" strokeWidth="0.6" />
          <polygon points="56,200 184,216 200,200" fill="#f5ecd6" fillOpacity="0.45" stroke="#3f2d1c" strokeWidth="0.6" />
        </g>

        {/* Inner fleur-de-lis north pointer diamond */}
        <path d="M200 36 L205 49 L200 54 L195 49 Z" fill="#9e3d30" fillOpacity="0.72" />

        {/* Center jewel eye */}
        <circle cx="200" cy="200" r="10" fill="#f5ecd6" fillOpacity="0.72" stroke="#523b26" strokeWidth="0.75" />
        <circle cx="200" cy="200" r="3.4" fill="#9e3d30" fillOpacity="0.78" />

        {/* Subtle antique cardinal inscriptions */}
        <text x="200" y="25" textAnchor="middle" fill="#9e3d30" fontSize="13" fontFamily="Cinzel, Cormorant Garamond, Georgia, serif" letterSpacing="2">
          N
        </text>
        <text x="379" y="204" textAnchor="middle" fill="#56412d" fontSize="11" fontFamily="Cinzel, Cormorant Garamond, Georgia, serif" letterSpacing="1.5">
          E
        </text>
        <text x="200" y="384" textAnchor="middle" fill="#56412d" fontSize="11" fontFamily="Cinzel, Cormorant Garamond, Georgia, serif" letterSpacing="1.5">
          S
        </text>
        <text x="21" y="204" textAnchor="middle" fill="#56412d" fontSize="11" fontFamily="Cinzel, Cormorant Garamond, Georgia, serif" letterSpacing="1.5">
          W
        </text>
      </svg>
    </div>
  );
};

export const PortalView: React.FC<PortalViewProps> = ({ dataset, onEnter }) => {
  const plateRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const draw = () => {
      const c = plateRef.current;
      if (!c) return;
      const rect = c.parentElement?.getBoundingClientRect();
      drawCopperplatePlate(
        c,
        rect?.width || window.innerWidth * 0.36,
        rect?.height || window.innerHeight,
        1368,
        'warm'
      );
    };
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, []);

  const total = dataset?.stats.total ?? 0;
  const provCount = dataset?.stats.provinces_covered ?? 34;
  const firstGrade = dataset?.stats.national_first_grade ?? 0;
  const landmarks = dataset?.stats.landmark_models ?? 22;

  const getRegionCount = (key: AtlasFocusMode): number => {
    if (!dataset) return 0;
    if (key === 'hong_kong') return dataset.stats.by_region.hong_kong ?? 0;
    if (key === 'macau') return dataset.stats.by_region.macau ?? 0;
    if (key === 'taiwan') return dataset.stats.by_region.taiwan ?? 0;
    return dataset.stats.by_macro?.[key] ?? 0;
  };

  return (
    <section className="portal-shell fine-press portal-serene">
      {/* Left 36% engraved parchment plate with ultra-slow rotating antique compass rose */}
      <div className="portal-etching-plate" aria-hidden="true">
        <canvas ref={plateRef} />
        <NauticalCompassRose />
        <div className="portal-vertical-colophon">
          <span>华夏博物总谱 · 三十四省区</span>
        </div>
        <div className="portal-plate-caption">
          <div className="plate-coord">N 18°09′ — 53°33′</div>
          <div className="plate-coord">E 73°33′ — 135°05′</div>
          <div className="plate-rule" />
          <div className="plate-note">帕米尔 · 黄河长江 · 珠江黑潮</div>
        </div>
      </div>

      {/* Right 64% luminous museum cotton-rag ivory stage (>=50% pure breathing whitespace) */}
      <div className="portal-ivory-stage portal-ivory-serene">
        <div className="portal-inner-frame" aria-hidden="true" />

        {/* Quiet top balance spacer to keep the ceremonial axis centered optically */}
        <div className="portal-air-top" aria-hidden="true" />

        {/* Pure central ceremonial axis */}
        <div className="portal-centerpiece reveal">
          <div className="crest-eyebrow portal-eyebrow-calm">ATLAS DES MUSÉES DE CHINE</div>
          <h1 className="crest-title portal-title-monument">中国博物舆图志</h1>
          <div className="portal-italic-motto">Terre, Mer &amp; Mémoire</div>
          <p className="portal-epigraph">
            以铜版舆图与七色矿彩，展阅华夏三十四省区博物长卷。
          </p>
          <div className="portal-enter-wrap portal-enter-serene">
            <button className="portal-enter-btn" onClick={() => onEnter('atlas', 'china')}>
              展卷 · Entrer
            </button>
            <span className="hairline-vertical portal-enter-rule" />
          </div>
        </div>

        {/* Settled bottom colophon index bar — restrained, hairline-ruled, zero clutter */}
        <footer
          className="portal-colophon-index reveal"
          style={{ animationDelay: '0.18s' }}
          aria-label="卷首索引栏"
        >
          <div className="colophon-top-row">
            {dataset && (
              <div className="colophon-metrics" aria-label="馆藏规模">
                <span>
                  <strong>{total}</strong> 馆舍
                </span>
                <span className="colophon-sep">·</span>
                <span>
                  <strong>{provCount}</strong> 省区
                </span>
                <span className="colophon-sep">·</span>
                <span>
                  <strong>{firstGrade}</strong> 国家一级
                </span>
                <span className="colophon-sep">·</span>
                <span>
                  <strong>{landmarks}</strong> 3D复刻
                </span>
              </div>
            )}

            <nav className="colophon-views" aria-label="分卷直达">
              <button onClick={() => onEnter('pavilions')}>造像图室</button>
              <span className="dot-sep">·</span>
              <button onClick={() => onEnter('archive')}>博物总录</button>
              <span className="dot-sep">·</span>
              <button onClick={() => onEnter('chapters')}>华夏卷册</button>
              <span className="dot-sep">·</span>
              <button onClick={() => onEnter('cocreate')}>共创画坊</button>
              <span className="dot-sep">·</span>
              <button onClick={() => onEnter('admin')}>观览志略</button>
            </nav>
          </div>

          <div className="colophon-regions" aria-label="八大片区快速入口">
            {MACRO_KEYS.map((mk) => (
              <button
                key={mk.key}
                className="colophon-region-link"
                onClick={() => onEnter('atlas', mk.key)}
              >
                <span
                  className="region-dot colophon-dot"
                  style={{ background: MACRO_COLORS[mk.colorKey]?.hex || '#9e3d30' }}
                />
                <span>{mk.label}</span>
                {dataset && <span className="colophon-reg-num">{getRegionCount(mk.key)}</span>}
              </button>
            ))}
          </div>
        </footer>
      </div>
    </section>
  );
};
