import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Eye, EyeOff, Feather, Heart, Music, Square, X } from 'lucide-react';
import {
  SpatialNote,
  createNote,
  fetchNotes,
  getLocalPenName,
  likeNote,
  setLocalPenName,
} from '../utils/api';
import { PENTATONIC_HZ, atlasAudio } from '../utils/audio';

interface SpatialGuestbookLayerProps {
  currentView: string;
  currentFocus: string;
  activeMuseumId?: string | null;
  activeMuseumName?: string | null;
  drawerOpen?: boolean;
  onProgressUpdate?: () => void;
}

interface InkRipple {
  id: number;
  xPct: number;
  yPct: number;
  color: string;
}

const INK_OPTIONS = [
  { label: '朱砂', color: '#9e3d30' },
  { label: '石青', color: '#4b6e6a' },
  { label: '赭石', color: '#ae7d47' },
  { label: '黛绿', color: '#566e4f' },
  { label: '松墨', color: '#2b2118' },
];

// 宫商角徵羽 frequency mapping by mineral ink color
function getInkPentatonicFreq(color: string): number {
  const c = (color || '').toLowerCase();
  if (c === '#9e3d30' || c === '#9b3328' || c === '#8c3b32') return PENTATONIC_HZ[5]; // 朱砂 → 高宫 C5
  if (c === '#ae7d47' || c === '#b58952') return PENTATONIC_HZ[6]; // 赭石 → 高商 D5
  if (c === '#4b6e6a' || c === '#537473') return PENTATONIC_HZ[2]; // 石青 → 角 E4
  if (c === '#566e4f') return PENTATONIC_HZ[3]; // 黛绿 → 徵 G4
  if (c === '#2b2118') return PENTATONIC_HZ[4]; // 松墨 → 羽 A4
  return PENTATONIC_HZ[0];
}

function getSealChar(penName: string): string {
  const clean = (penName || '').trim().replace(/[·\s]/g, '');
  if (!clean) return '印';
  return clean.slice(0, 1);
}

function isAgedNote(createdAt: string): boolean {
  const ts = Date.parse(createdAt);
  if (Number.isNaN(ts)) return false;
  return Date.now() - ts > 30 * 24 * 3600 * 1000;
}

function normalizeSeedNote(note: SpatialNote): SpatialNote {
  if (note.id === 'seed-note-1') {
    const needsPos =
      (note.x_pct === 23 && note.y_pct === 40) || (note.x_pct === 83 && note.y_pct === 26);
    const needsCopy = note.content.includes('点击右下「随处题跋」');
    if (needsPos || needsCopy) {
      return {
        ...note,
        ...(needsPos ? { x_pct: 86, y_pct: 18 } : {}),
        ...(needsCopy
          ? { content: note.content.replace('点击右下「随处题跋」', '点击右上「随处题跋」') }
          : {}),
      };
    }
  }
  if (note.id === 'seed-note-2' && note.x_pct === 66 && note.y_pct === 44) {
    return { ...note, x_pct: 86, y_pct: 64 };
  }
  if (note.id === 'seed-note-3') {
    const needsPos = note.x_pct === 70 && note.y_pct === 32;
    const needsCopy = note.content.includes('22 座地标均附本地高清实景对照');
    if (needsPos || needsCopy) {
      return {
        ...note,
        ...(needsPos ? { x_pct: 93, y_pct: 18 } : {}),
        ...(needsCopy
          ? { content: note.content.replace('22 座地标均附本地高清实景对照', '32 座地标均附本地高清实景对照') }
          : {}),
      };
    }
  }
  return note;
}

export const SpatialGuestbookLayer: React.FC<SpatialGuestbookLayerProps> = ({
  currentView,
  currentFocus,
  activeMuseumId,
  activeMuseumName,
  drawerOpen = false,
  onProgressUpdate,
}) => {
  const [notes, setNotes] = useState<SpatialNote[]>([]);
  const [headerSlot, setHeaderSlot] = useState<HTMLElement | null>(null);
  const [showPins, setShowPins] = useState(true);
  const [pinMode, setPinMode] = useState(false);
  const [openNote, setOpenNote] = useState<SpatialNote | null>(null);
  const [draftPos, setDraftPos] = useState<{ x: number; y: number } | null>(null);
  const [penName, setPenName] = useState(getLocalPenName());
  const [ink, setInk] = useState('#9e3d30');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [ripples, setRipples] = useState<InkRipple[]>([]);
  const [touring, setTouring] = useState(false);
  const [tourIdx, setTourIdx] = useState(0);

  const rippleIdRef = useRef(1);
  const timersRef = useRef<number[]>([]);
  const tourTimerRef = useRef<number | null>(null);

  const spawnRipple = useCallback((xPct: number, yPct: number, color: string) => {
    const id = rippleIdRef.current++;
    setRipples((prev) => [...prev, { id, xPct, yPct, color }]);
    const t = window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 520);
    timersRef.current.push(t);
  }, []);

  const showToast = useCallback((msg: string, ms = 2800) => {
    setToast(msg);
    const t = window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, ms);
    timersRef.current.push(t);
  }, []);

  const stopTour = useCallback(() => {
    if (tourTimerRef.current !== null) {
      window.clearTimeout(tourTimerRef.current);
      tourTimerRef.current = null;
    }
    setTouring(false);
  }, []);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
      timersRef.current = [];
      if (tourTimerRef.current !== null) {
        window.clearTimeout(tourTimerRef.current);
      }
    };
  }, []);

  useLayoutEffect(() => {
    if (currentView === 'portal') {
      setHeaderSlot(null);
      return;
    }
    setHeaderSlot(document.getElementById('guestbook-header-slot'));
  }, [currentView]);

  const loadNotes = useCallback(async () => {
    const list = await fetchNotes({
      view: currentView,
      focus: currentView === 'atlas' ? currentFocus : undefined,
      museum_id: activeMuseumId || undefined,
    });
    setNotes(list.map(normalizeSeedNote));
  }, [currentView, currentFocus, activeMuseumId]);

  useEffect(() => {
    stopTour();
    void loadNotes();
    setOpenNote(null);
  }, [loadNotes, stopTour]);

  // Spatial order from left to right so 「题跋弦歌」 plays across the scroll horizontally
  const orderedNotes = useMemo(
    () => [...notes].sort((a, b) => a.x_pct - b.x_pct || a.y_pct - b.y_pct),
    [notes]
  );

  // 「题跋弦歌」 auto-play sequence (2.2s per epigraph)
  useEffect(() => {
    if (!touring) return;
    if (orderedNotes.length === 0) {
      setTouring(false);
      return;
    }
    const current = orderedNotes[tourIdx % orderedNotes.length];
    if (current) {
      setShowPins(true);
      setOpenNote(current);
      spawnRipple(current.x_pct, current.y_pct, current.ink_color);
      const pan = (current.x_pct / 100) * 1.5 - 0.75;
      atlasAudio.playGuqinHarmonic(getInkPentatonicFreq(current.ink_color), 0.11, pan);
    }

    tourTimerRef.current = window.setTimeout(() => {
      setTourIdx((prev) => (prev + 1) % orderedNotes.length);
    }, 2200);

    return () => {
      if (tourTimerRef.current !== null) {
        window.clearTimeout(tourTimerRef.current);
        tourTimerRef.current = null;
      }
    };
  }, [touring, tourIdx, orderedNotes, spawnRipple]);

  const toggleTour = () => {
    if (touring) {
      stopTour();
      showToast('已止息「题跋弦歌」', 1800);
      return;
    }
    if (orderedNotes.length === 0) {
      showToast('当前页面暂无题跋可串听', 2000);
      return;
    }
    setShowPins(true);
    setTourIdx(0);
    setTouring(true);
    if (!atlasAudio.isEnabled()) {
      showToast('已开启「题跋弦歌」巡游（开启右上声景可闻五声琴音）', 3200);
    } else {
      showToast(`「题跋弦歌」启奏 · 共 ${orderedNotes.length} 则题跋`, 2200);
    }
  };

  const handlePlaceClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!pinMode) return;
    const xPct = (e.clientX / window.innerWidth) * 100;
    const yPct = (e.clientY / window.innerHeight) * 100;
    setDraftPos({ x: Math.max(5, Math.min(92, xPct)), y: Math.max(10, Math.min(86, yPct)) });
    setPinMode(false);
    atlasAudio.playPaperBrush('open');
  };

  const handleSealClick = (n: SpatialNote) => {
    if (touring) stopTour();
    const nextOpen = openNote?.id === n.id ? null : n;
    setOpenNote(nextOpen);
    if (nextOpen) {
      spawnRipple(n.x_pct, n.y_pct, n.ink_color);
      const pan = (n.x_pct / 100) * 1.5 - 0.75;
      atlasAudio.playGuqinHarmonic(getInkPentatonicFreq(n.ink_color), 0.09, pan);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !draftPos || submitting) return;
    setSubmitting(true);
    const name = penName.trim() || '无名行客';
    setLocalPenName(name);
    const res = await createNote({
      pen_name: name,
      view: currentView,
      focus: currentFocus,
      museum_id: activeMuseumId || undefined,
      museum_name: activeMuseumName || undefined,
      x_pct: draftPos.x,
      y_pct: draftPos.y,
      ink_color: ink,
      content: content.trim(),
    });
    setSubmitting(false);
    if (res?.note) {
      spawnRipple(res.note.x_pct, res.note.y_pct, res.note.ink_color);
      atlasAudio.playSealStamp();
      setNotes((prev) => [res.note, ...prev]);
      setDraftPos(null);
      setContent('');
      setOpenNote(res.note);
      showToast('题跋已落印留存于后台！', 2800);
      onProgressUpdate?.();
    } else {
      showToast('后台服务暂未连接，请确认服务已启动', 3000);
    }
  };

  const handleLike = async (note: SpatialNote) => {
    const res = await likeNote(note.id);
    if (res?.note) {
      setNotes((prev) => prev.map((n) => (n.id === note.id ? res.note : n)));
      if (openNote?.id === note.id) setOpenNote(res.note);
      atlasAudio.playChime(662.24, 0.05, 'jade');
    }
  };

  const isPortal = currentView === 'portal';
  const inHeader = !isPortal && Boolean(headerSlot);

  const controlsNode = (
    <div
      className={[
        'guestbook-fab-group',
        isPortal ? 'is-portal' : inHeader ? 'in-header' : 'is-fallback',
        drawerOpen && !inHeader ? 'is-hidden-by-drawer' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <button
        className={`gb-fab-tour ${touring ? 'active' : ''}`}
        onClick={toggleTour}
        disabled={notes.length === 0}
        title={touring ? '停止串听题跋弦歌' : '按墨色五声音阶依次串听当前页题跋'}
        aria-label={touring ? '停止题跋弦歌' : '题跋弦歌'}
      >
        {touring ? <Square size={11} strokeWidth={1.6} /> : <Music size={12} strokeWidth={1.5} />}
        <span className="gb-btn-text">
          {touring ? `止弦 ${((tourIdx % Math.max(1, orderedNotes.length)) + 1)}/${orderedNotes.length}` : '题跋弦歌'}
        </span>
      </button>
      <button
        className="gb-fab-mini"
        onClick={() => {
          if (showPins && touring) stopTour();
          setShowPins((v) => !v);
        }}
        title={showPins ? '隐藏当前页题跋方印' : '显示当前页题跋方印'}
        aria-label={showPins ? `隐藏题跋方印（当前 ${notes.length} 则）` : `显示题跋方印（当前 ${notes.length} 则）`}
      >
        {showPins ? <Eye size={13} strokeWidth={1.4} /> : <EyeOff size={13} strokeWidth={1.4} />}
        <span className="gb-count-text">{notes.length}</span>
      </button>
      <button
        className={`gb-fab ${pinMode ? 'active' : ''}`}
        onClick={() => {
          if (touring) stopTour();
          setPinMode((v) => !v);
        }}
        title="点击画面任意位置留下题跋方印"
        aria-label="随处题跋"
      >
        <Feather size={13} strokeWidth={1.4} />
        <span className="gb-btn-text">随处题跋</span>
      </button>
    </div>
  );

  return (
    <>
      {/* Fullscreen placement reticle when user clicks "随处落笔" */}
      {pinMode && (
        <div className="guestbook-place-overlay" onClick={handlePlaceClick}>
          <div className="place-banner">
            <Feather size={14} strokeWidth={1.4} /> 点击画面任意位置落下您的题跋方印
            <button
              onClick={(e) => {
                e.stopPropagation();
                setPinMode(false);
              }}
            >
              取消
            </button>
          </div>
        </div>
      )}

      {/* Expanding ink-wash ripples for placement, opening, and 「题跋弦歌」 */}
      {ripples.map((r) => (
        <span
          key={r.id}
          className="spatial-ink-ripple"
          style={{
            left: `${r.xPct}%`,
            top: `${r.yPct}%`,
            borderColor: r.color,
            boxShadow: `0 0 18px ${r.color}55`,
          }}
          aria-hidden="true"
        />
      ))}

      {/* Breathing Square Seal Epigraphy Markers */}
      {showPins &&
        notes.map((n, idx) => {
          const active = openNote?.id === n.id;
          const aged = isAgedNote(n.created_at);
          return (
            <button
              key={n.id}
              className={`spatial-pin seal-pin ${active ? 'active' : ''} ${touring && active ? 'touring' : ''} ${aged ? 'aged' : ''}`}
              style={
                {
                  left: `${n.x_pct}%`,
                  top: `${n.y_pct}%`,
                  borderColor: n.ink_color,
                  color: n.ink_color,
                  '--seal-ink': n.ink_color,
                  animationDelay: `${(idx % 5) * 0.45}s`,
                } as React.CSSProperties
              }
              onClick={() => handleSealClick(n)}
              onMouseEnter={() => {
                const pan = (n.x_pct / 100) * 1.4 - 0.7;
                atlasAudio.playGuqinHarmonic(getInkPentatonicFreq(n.ink_color), 0.032, pan);
              }}
              title={`${n.pen_name}：${n.content}`}
              aria-label={`题跋方印：${n.pen_name}`}
            >
              <span className="spatial-seal-aura" style={{ borderColor: n.ink_color }} aria-hidden="true" />
              <span className="spatial-seal-char">{getSealChar(n.pen_name)}</span>
            </button>
          );
        })}

      {/* Active note reader popover */}
      {openNote && (
        <div
          className={`spatial-popover ${touring ? 'touring' : ''}`}
          style={{
            left: `clamp(12px, ${openNote.x_pct}%, max(12px, calc(100vw - 296px)))`,
            top: `clamp(72px, ${openNote.y_pct + 2.5}%, calc(100vh - 220px))`,
            borderTopColor: openNote.ink_color,
          }}
        >
          <div className="sp-head">
            <span className="sp-author-wrap">
              <span
                className="sp-mini-seal"
                style={{ borderColor: openNote.ink_color, color: openNote.ink_color }}
              >
                {getSealChar(openNote.pen_name)}
              </span>
              <span className="sp-author" style={{ color: openNote.ink_color }}>
                {openNote.pen_name}
              </span>
            </span>
            <button
              onClick={() => {
                if (touring) stopTour();
                setOpenNote(null);
              }}
              aria-label="关闭"
            >
              <X size={13} />
            </button>
          </div>
          {openNote.museum_name && <div className="sp-target">题于 · {openNote.museum_name}</div>}
          <p className="sp-text">{openNote.content}</p>
          <div className="sp-foot">
            <span className="sp-time">
              {touring && (
                <span className="sp-tour-badge">
                  弦歌 {(tourIdx % Math.max(1, orderedNotes.length)) + 1}/{orderedNotes.length}
                </span>
              )}
              {openNote.created_at.slice(0, 16).replace('T', ' ')}
            </span>
            <button className="sp-like" onClick={() => handleLike(openNote)}>
              <Heart size={12} strokeWidth={1.5} /> 同赏 {openNote.likes}
            </button>
          </div>
        </div>
      )}

      {/* Note composer modal */}
      {draftPos && (
        <div className="note-composer-backdrop" onClick={() => setDraftPos(null)}>
          <form className="note-composer" onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()}>
            <div className="nc-head">
              <div>
                <div className="tracked-label">MARGINALIA · 随处题跋</div>
                <h4>落下您的边注方印</h4>
              </div>
              <button type="button" onClick={() => setDraftPos(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="nc-meta">
              位置：{activeMuseumName || currentView} · ({Math.round(draftPos.x)}%, {Math.round(draftPos.y)}%)
            </div>
            <input
              type="text"
              placeholder="署名 / 笔名（如：松风客）"
              value={penName}
              maxLength={24}
              onChange={(e) => setPenName(e.target.value)}
            />
            <textarea
              placeholder="写下一段对这座馆舍、建筑或展品的感受、故事或疑问……"
              value={content}
              maxLength={220}
              rows={4}
              autoFocus
              required
              onChange={(e) => setContent(e.target.value)}
            />
            <div className="nc-inks">
              <span>墨色：</span>
              {INK_OPTIONS.map((opt) => (
                <button
                  type="button"
                  key={opt.color}
                  className={`ink-swatch ${ink === opt.color ? 'active' : ''}`}
                  style={{ background: opt.color }}
                  onClick={() => {
                    setInk(opt.color);
                    atlasAudio.playGuqinHarmonic(getInkPentatonicFreq(opt.color), 0.06, 0);
                  }}
                  title={opt.label}
                />
              ))}
            </div>
            <div className="nc-actions">
              <span className="nc-hint">留言将真实保存至 SQLite 后台</span>
              <button type="submit" className="ink-button active" disabled={submitting}>
                <Feather size={13} /> {submitting ? '落印中...' : '落印留存'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Portal: serene top-right corner. Interior views: mounted inline in top-nav header slot. */}
      {inHeader && headerSlot ? createPortal(controlsNode, headerSlot) : controlsNode}

      {toast && (
        <div className="atlas-toast">
          <Check size={13} /> {toast}
        </div>
      )}
    </>
  );
};
