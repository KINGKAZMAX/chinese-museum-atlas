import React, { useEffect, useState } from 'react';
import { X, ZoomIn, ZoomOut } from 'lucide-react';

interface SpotlightLightboxProps {
  src: string | null;
  title: string;
  subtitle?: string;
  license?: string | null;
  onClose: () => void;
}

/**
 * Pitch pine-soot (#16120E) gallery spotlight room for inspecting museum photography closely.
 */
export const SpotlightLightbox: React.FC<SpotlightLightboxProps> = ({
  src,
  title,
  subtitle,
  license,
  onClose,
}) => {
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    setZoomed(false);
    if (!src) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [src, onClose]);

  if (!src) return null;

  return (
    <div className="spotlight-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className="spotlight-top" onClick={(e) => e.stopPropagation()}>
        <div className="spotlight-tombstone">
          <strong>{title}</strong>
          {subtitle && <span>{subtitle}</span>}
        </div>
        <div className="spotlight-tools">
          <button onClick={() => setZoomed((v) => !v)} aria-label="缩放图像">
            {zoomed ? <ZoomOut size={16} strokeWidth={1.3} /> : <ZoomIn size={16} strokeWidth={1.3} />}
          </button>
          <button onClick={onClose} aria-label="退出灯箱">
            <X size={18} strokeWidth={1.3} />
          </button>
        </div>
      </div>

      <div className={`spotlight-stage ${zoomed ? 'is-zoomed' : ''}`} onClick={(e) => e.stopPropagation()}>
        <img
          src={src}
          alt={title}
          onClick={() => setZoomed((v) => !v)}
          referrerPolicy="no-referrer"
        />
      </div>

      <div className="spotlight-foot" onClick={(e) => e.stopPropagation()}>
        <span>{license || 'Wikimedia Commons 开放许可影像'}</span>
        <span>点击图像放大 / 按 Esc 退出展灯</span>
      </div>
    </div>
  );
};
