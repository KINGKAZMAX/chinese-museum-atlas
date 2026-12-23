import React, { useEffect, useRef } from 'react';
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

export const PortalView: React.FC<PortalViewProps> = ({ dataset, onEnter }) => {
  const plateRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const draw = () => {
      const c = plateRef.current;
      if (!c) return;
      const rect = c.parentElement?.getBoundingClientRect();
      drawCopperplatePlate(c, rect?.width || window.innerWidth * 0.36, rect?.height || window.innerHeight, 1368, 'warm');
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
    <section className="portal-shell fine-press">
      {/* Left 36% engraved parchment plate with vertical Chinese archival seal strip */}
      <div className="portal-etching-plate" aria-hidden="true">
        <canvas ref={plateRef} />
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

      {/* Right 64% luminous museum cotton-rag ivory stage */}
      <div className="portal-ivory-stage">
        <div className="portal-inner-frame" aria-hidden="true" />

        <header className="portal-crest reveal">
          <div className="crest-eyebrow">ATLAS DES MUSÉES DE CHINE · ÉDITION 2026</div>
          <h1 className="crest-title">中国博物舆图志</h1>
          <div className="crest-script-row">
            <span className="crest-side">三十四省区</span>
            <span className="crest-script">Terre, Mer &amp; Mémoire</span>
            <span className="crest-side">全景典藏</span>
          </div>
        </header>

        <div className="portal-statement reveal" style={{ animationDelay: '0.12s' }}>
          <p className="portal-declaration">
            以十五世纪铜版舆图与七色矿物水彩
            <br />
            重绘全中国三十四省区真实博物馆
            <br />
            建筑地标、千年文脉与观览共创长卷
          </p>

          {dataset && (
            <div className="portal-headline-metrics">
              <div className="hm-item">
                <strong>{total}</strong>
                <span>座核验馆舍</span>
              </div>
              <span className="ledger-sep" />
              <div className="hm-item">
                <strong>{provCount}</strong>
                <span>省区市全覆盖</span>
              </div>
              <span className="ledger-sep" />
              <div className="hm-item">
                <strong>{firstGrade}</strong>
                <span>国家一级馆</span>
              </div>
              <span className="ledger-sep" />
              <div className="hm-item">
                <strong>{landmarks}</strong>
                <span>座 3D 地标复刻</span>
              </div>
            </div>
          )}

          <div className="portal-enter-wrap">
            <button className="portal-enter-btn" onClick={() => onEnter('atlas', 'china')}>
              展卷 · Entrer
            </button>
            <span className="hairline-vertical portal-enter-rule" />
          </div>

          {/* Macro-region quick jump matrix */}
          <div className="portal-macro-grid">
            {MACRO_KEYS.map((mk) => (
              <button
                key={mk.key}
                className="macro-jump-pill"
                onClick={() => onEnter('atlas', mk.key)}
              >
                <span
                  className="region-dot"
                  style={{ background: MACRO_COLORS[mk.colorKey]?.hex || '#9b3328' }}
                />
                <span className="mj-lbl">{mk.label}</span>
                <span className="mj-num">{getRegionCount(mk.key)}</span>
              </button>
            ))}
          </div>

          <div className="portal-secondary-links">
            <button className="tracked-cn portal-sub-link" onClick={() => onEnter('pavilions')}>
              三维建筑模型室
            </button>
            <span className="dot-sep">·</span>
            <button className="tracked-cn portal-sub-link" onClick={() => onEnter('archive')}>
              全国博物馆总录
            </button>
            <span className="dot-sep">·</span>
            <button className="tracked-cn portal-sub-link" onClick={() => onEnter('cocreate')}>
              共创画坊
            </button>
            <span className="dot-sep">·</span>
            <button className="tracked-cn portal-sub-link" onClick={() => onEnter('chapters')}>
              华夏文脉卷册
            </button>
            <span className="dot-sep">·</span>
            <button className="tracked-cn portal-sub-link" onClick={() => onEnter('admin')}>
              足迹后台
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
