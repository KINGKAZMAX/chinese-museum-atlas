import React, { useEffect, useState } from 'react';
import { X, ExternalLink, Compass, Clock, Ticket, Landmark, Layers, RotateCw, BookOpen } from 'lucide-react';
import { MuseumRecord } from '../types/museum';
import { ModelViewer3D } from './ModelViewer3D';
import { ModelRenderStyle, resolveMuseumModelPreset } from '../three/MuseumModels';
import { formatCoords } from '../utils/geo';
import { resolveAssetUrl } from '../utils/assetUrl';

interface MuseumDossierDrawerProps {
  museum: MuseumRecord | null;
  onClose: () => void;
  onLocateOnAtlas?: (museum: MuseumRecord) => void;
  onStyleToggle?: (style: ModelRenderStyle, museum: MuseumRecord) => void;
}

export const MuseumDossierDrawer: React.FC<MuseumDossierDrawerProps> = ({
  museum,
  onClose,
  onLocateOnAtlas,
  onStyleToggle,
}) => {
  const [style, setStyle] = useState<ModelRenderStyle>('engraving');
  const [autoRotate, setAutoRotate] = useState(true);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [museum?.id]);

  useEffect(() => {
    if (!museum) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [museum, onClose]);

  if (!museum) return null;

  const regionName = museum.province || (
    museum.region === 'hong_kong'
      ? '香港特别行政区'
      : museum.region === 'macau'
      ? '澳门特别行政区'
      : '中国台湾地区'
  );

  const preset =
    museum.model_preset || resolveMuseumModelPreset(museum.id, museum.building_style, museum.category);

  const isLandmark = Boolean(museum.is_replica_landmark);

  return (
    <div className="dossier-backdrop" onClick={onClose}>
      <aside className="dossier-sheet" onClick={(e) => e.stopPropagation()} aria-label={museum.name_zh}>
        <div className="dossier-header">
          <div className="dossier-header-meta">
            <span className={`region-dot ${museum.region}`} />
            <span className="tracked-cn">
              {regionName} · {museum.district}
            </span>
            {museum.status && (
              <span className={`status-pill ${museum.status === '开放中' ? 'open' : 'other'}`}>
                {museum.status}
              </span>
            )}
          </div>
          <button className="dossier-close" onClick={onClose} aria-label="关闭档案">
            <X size={18} strokeWidth={1.3} />
          </button>
        </div>

        <div className="dossier-scroll">
          {/* Interactive 3D Architectural Replica Stage */}
          <div className="dossier-3d-stage">
            <ModelViewer3D
              mode="building"
              preset={preset}
              region={museum.region}
              renderStyle={style}
              autoRotate={autoRotate}
              height={320}
              compact
            />
            <div className="stage-badge-top">
              <span className="stage-kicker">
                {isLandmark ? '★ 地标建筑 1:1 轮廓复刻' : '建筑型制三维图版'}
              </span>
              {museum.coordinates && (
                <span className="stage-coords">
                  {formatCoords(museum.coordinates.lat, museum.coordinates.lng)}
                </span>
              )}
            </div>
            <div className="stage-controls">
              <button
                className={`stage-btn ${style === 'engraving' ? 'active' : ''}`}
                onClick={() => {
                  setStyle('engraving');
                  onStyleToggle?.('engraving', museum);
                }}
              >
                <Layers size={12} strokeWidth={1.4} /> 铜版蚀刻
              </button>
              <button
                className={`stage-btn ${style === 'material' ? 'active' : ''}`}
                onClick={() => {
                  setStyle('material');
                  onStyleToggle?.('material', museum);
                }}
              >
                实景材质
              </button>
              <button
                className={`stage-btn ${autoRotate ? 'active' : ''}`}
                onClick={() => setAutoRotate((v) => !v)}
                title="切换自动旋转"
              >
                <RotateCw size={12} strokeWidth={1.4} />
              </button>
            </div>
          </div>

          <div className="dossier-body">
            {/* Title Block */}
            <div className="dossier-title-block">
              <div className="dossier-category-line">
                <span>{museum.category}</span>
                {museum.grade && <span>· {museum.grade}</span>}
                {museum.founded_year && <span>· 创馆于 {museum.founded_year}</span>}
              </div>
              <h2 className="dossier-title">{museum.name_zh}</h2>
              {(museum.name_original || museum.name_en) && (
                <div className="dossier-subnames">
                  {museum.name_original && museum.name_original !== museum.name_zh && (
                    <span>{museum.name_original}</span>
                  )}
                  {museum.name_en && <span className="en-italic">{museum.name_en}</span>}
                </div>
              )}
            </div>

            {/* Verified Photo Plate (if available) */}
            {museum.image_url && !imgFailed && (
              <figure className="dossier-photo-plate">
                <img
                  src={resolveAssetUrl(museum.image_url)}
                  alt={museum.name_zh}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                />
                <figcaption>
                  <span>实景影像档案 · {museum.name_zh}</span>
                  {museum.image_license && <span>{museum.image_license}</span>}
                </figcaption>
              </figure>
            )}

            {/* Archival Summary */}
            <section className="dossier-section">
              <h3 className="section-eyebrow">馆史与空间概述</h3>
              <p className="dossier-summary">{museum.summary}</p>
            </section>

            {/* Architectural & Practical Ledger */}
            <section className="dossier-section dossier-meta-grid">
              <div className="meta-row">
                <span className="meta-key">
                  <Landmark size={13} strokeWidth={1.3} /> 主管机构
                </span>
                <span className="meta-val">{museum.operator || '—'}</span>
              </div>
              <div className="meta-row">
                <span className="meta-key">
                  <Compass size={13} strokeWidth={1.3} /> 馆址
                </span>
                <span className="meta-val">{museum.address || '—'}</span>
              </div>
              <div className="meta-row">
                <span className="meta-key">
                  <Clock size={13} strokeWidth={1.3} /> 开放时间
                </span>
                <span className="meta-val">{museum.opening_hours || '请参见官方网站最新公告'}</span>
              </div>
              <div className="meta-row">
                <span className="meta-key">
                  <Ticket size={13} strokeWidth={1.3} /> 门票政策
                </span>
                <span className="meta-val">{museum.admission || '请参见官方网站'}</span>
              </div>
              {(museum.architect || museum.building_style) && (
                <div className="meta-row">
                  <span className="meta-key">建筑与形制</span>
                  <span className="meta-val">
                    {[museum.architect, museum.building_style].filter(Boolean).join(' · ')}
                  </span>
                </div>
              )}
            </section>

            {/* Signature Collections / Highlights */}
            {museum.highlights && museum.highlights.length > 0 && (
              <section className="dossier-section">
                <h3 className="section-eyebrow">镇馆典藏与核心展厅</h3>
                <ul className="highlights-list">
                  {museum.highlights.map((h, i) => (
                    <li key={i} className="highlight-item">
                      <div className="hl-index">{String(i + 1).padStart(2, '0')}</div>
                      <div>
                        <div className="hl-title">
                          {h.name}
                          {h.year && <span className="hl-year">（{h.year}）</span>}
                        </div>
                        <p className="hl-desc">{h.description}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Actions */}
            <div className="dossier-actions">
              {onLocateOnAtlas && (
                <button className="ink-button active" onClick={() => onLocateOnAtlas(museum)}>
                  <Compass size={13} strokeWidth={1.4} /> 在三维舆图中定位
                </button>
              )}
              {museum.official_url && (
                <a
                  href={museum.official_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ink-button"
                >
                  访问官方网站 <ExternalLink size={12} strokeWidth={1.4} />
                </a>
              )}
            </div>

            {/* Verified Citation Sources */}
            {museum.sources && museum.sources.length > 0 && (
              <section className="dossier-sources">
                <div className="sources-head">
                  <BookOpen size={12} strokeWidth={1.3} /> 资料来源与考证链接
                </div>
                <div className="sources-links">
                  {museum.sources.slice(0, 6).map((url, idx) => {
                    let host = url;
                    try {
                      host = new URL(url).hostname.replace(/^www\./, '');
                    } catch {
                      /* noop */
                    }
                    return (
                      <a key={idx} href={url} target="_blank" rel="noopener noreferrer">
                        [{idx + 1}] {host}
                      </a>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};
