import React, { useEffect, useState } from 'react';

/**
 * Twin-panel宣纸 opening curtain inspired by luxury museum exhibition doorways.
 * Never blocks LCP: DOM renders immediately beneath; plays once per session with click-to-skip.
 */
export const EntranceCurtain: React.FC = () => {
  const [phase, setPhase] = useState<'closed' | 'opening' | 'gone'>(() => {
    if (typeof window === 'undefined') return 'gone';
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 'gone';
    return sessionStorage.getItem('atlas_curtain_seen') ? 'gone' : 'closed';
  });

  useEffect(() => {
    if (phase !== 'closed') return;
    sessionStorage.setItem('atlas_curtain_seen', '1');
    const minPause = new Promise((r) => setTimeout(r, 760));
    const maxCap = new Promise((r) => setTimeout(r, 1550));
    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();

    let cancelled = false;
    Promise.race([Promise.all([minPause, fontsReady]), maxCap]).then(() => {
      if (!cancelled) setPhase('opening');
    });
    return () => {
      cancelled = true;
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== 'opening') return;
    const t = setTimeout(() => setPhase('gone'), 1050);
    return () => clearTimeout(t);
  }, [phase]);

  if (phase === 'gone') return null;

  return (
    <div
      className={`ink-curtain ${phase === 'opening' ? 'is-opening' : ''}`}
      onClick={() => setPhase('opening')}
      role="presentation"
    >
      <div className="curtain-panel left" />
      <div className="curtain-panel right" />
      <div className="curtain-seal">
        <span className="curtain-eyebrow">ATLAS DES MUSÉES DE CHINE</span>
        <span className="curtain-title">中国博物舆图志</span>
        <span className="curtain-chop">展卷</span>
      </div>
    </div>
  );
};
