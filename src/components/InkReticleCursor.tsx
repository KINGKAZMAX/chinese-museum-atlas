import React, { useEffect, useRef } from 'react';

/**
 * Editorial magnetic compass reticle cursor (fine-pointer desktop only; hidden on touch & reduced motion).
 * Runs purely via requestAnimationFrame lerp transform — zero React frame re-renders.
 */
export const InkReticleCursor: React.FC = () => {
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const fine = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!fine || reduced) return;

    document.documentElement.classList.add('has-ink-cursor');
    let tx = window.innerWidth / 2;
    let ty = window.innerHeight / 2;
    let cx = tx;
    let cy = ty;
    let activeText = '';
    let isHover = false;
    let isDown = false;
    let rafId = 0;

    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      const target = (e.target as HTMLElement | null)?.closest('a, button, [role="button"], input, textarea, select, canvas');
      if (target) {
        const tag = target.tagName.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select') {
          isHover = false;
          activeText = '';
        } else if (tag === 'canvas' && target.closest('.atlas-stage')) {
          isHover = true;
          activeText = '观图';
        } else if (tag === 'canvas' && (target.closest('.dossier-3d-stage') || target.closest('.pavilions-canvas-wrap'))) {
          isHover = true;
          activeText = '旋转';
        } else if (tag === 'canvas' && target.closest('.studio-canvas-card')) {
          isHover = true;
          activeText = '落笔';
        } else {
          isHover = true;
          activeText = (target as HTMLElement).dataset.cursor || '';
        }
      } else {
        isHover = false;
        activeText = '';
      }
      if (ringRef.current) {
        ringRef.current.classList.toggle('is-hover', isHover);
        ringRef.current.classList.toggle('has-label', Boolean(activeText));
      }
      if (labelRef.current) labelRef.current.textContent = activeText;
    };

    const onDown = () => {
      isDown = true;
      ringRef.current?.classList.add('is-down');
    };
    const onUp = () => {
      isDown = false;
      ringRef.current?.classList.remove('is-down');
    };

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      cx += (tx - cx) * 0.16;
      cy += (ty - cy) * 0.16;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%)`;
      }
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${tx}px, ${ty}px, 0) translate(-50%, -50%)`;
        dotRef.current.style.opacity = isDown ? '0.4' : '1';
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      document.documentElement.classList.remove('has-ink-cursor');
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  return (
    <div className="ink-cursor-root" aria-hidden="true">
      <div ref={ringRef} className="ink-cursor-ring">
        <span ref={labelRef} className="ink-cursor-label" />
      </div>
      <div ref={dotRef} className="ink-cursor-dot" />
    </div>
  );
};
