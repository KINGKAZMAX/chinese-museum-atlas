import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Compass, Sparkles, Stamp, X } from 'lucide-react';
import {
  CURATED_TRAILS,
  QUEST_CATALOG,
  STORY_CHAPTERS,
} from '../data/questsAndStory';
import {
  QuestProgress,
  VisitorProfile,
  claimStamp,
  initVisitor,
  setLocalPenName,
  submitStoryChoice,
} from '../utils/api';
import { AtlasFocusMode, MuseumRecord } from '../types/museum';
import { atlasAudio } from '../utils/audio';

interface QuestStoryDrawerProps {
  open: boolean;
  onClose: () => void;
  visitor: VisitorProfile | null;
  progress: QuestProgress | null;
  museums: MuseumRecord[];
  onVisitorUpdate: (v: VisitorProfile, p: QuestProgress) => void;
  onJumpRegion: (region: AtlasFocusMode) => void;
  onOpenMuseum: (museum: MuseumRecord) => void;
  onGoCoCreate: () => void;
}

const CHARACTER_SEALS: Record<string, { char: string; color: string; tone: number; tilt: string }> = {
  ch1: { char: '林', color: '#8c3b32', tone: 261.63, tilt: '-2deg' },
  ch2: { char: '陈', color: '#4b6e6a', tone: 331.12, tilt: '1.8deg' },
  ch3: { char: '方', color: '#ae7d47', tone: 294.33, tilt: '-1.5deg' },
  ch4: { char: '浪', color: '#566e4f', tone: 392.44, tilt: '2.2deg' },
};

const HOLD_DURATION_MS = 450;

interface HoldStampButtonProps {
  onComplete: () => void;
}

/** Tactile 0.45s press-and-hold cinnabar stamping control with animated border trace */
const HoldStampButton: React.FC<HoldStampButtonProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0); // 0..1
  const [pressing, setPressing] = useState(false);
  const [charged, setCharged] = useState(false);
  const [hint, setHint] = useState<string | null>(null);

  const rafRef = useRef<number | null>(null);
  const startAtRef = useRef<number>(0);
  const chargedRef = useRef(false);
  const hintTimerRef = useRef<number | null>(null);

  const cancelFrame = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cancelFrame();
      if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
    };
  }, [cancelFrame]);

  const flashHint = useCallback((text: string) => {
    setHint(text);
    if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHint(null), 1900);
  }, []);

  const beginHold = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    cancelFrame();
    setHint(null);
    setPressing(true);
    setCharged(false);
    chargedRef.current = false;
    startAtRef.current = performance.now();

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* ignore capture errors */
    }

    const tick = (now: number) => {
      const ratio = Math.min(1, (now - startAtRef.current) / HOLD_DURATION_MS);
      setProgress(ratio);
      if (ratio >= 1) {
        chargedRef.current = true;
        setCharged(true);
        rafRef.current = null;
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const endHold = () => {
    if (!pressing) return;
    cancelFrame();
    setPressing(false);

    if (chargedRef.current) {
      chargedRef.current = false;
      setCharged(false);
      setProgress(0);
      atlasAudio.playSealStamp();
      onComplete();
    } else {
      setProgress(0);
      flashHint('请长按 0.45s 蓄力落印');
    }
  };

  const cancelHold = () => {
    cancelFrame();
    setPressing(false);
    setCharged(false);
    chargedRef.current = false;
    setProgress(0);
  };

  // SVG perimeter rect progress (normalized via pathLength="100")
  const dashOffset = Math.max(0, 100 - progress * 100);

  return (
    <div className="hold-stamp-wrap">
      <button
        type="button"
        className={`hold-stamp-btn ${pressing ? 'charging' : ''} ${charged ? 'charged' : ''}`}
        onPointerDown={beginHold}
        onPointerUp={endHold}
        onPointerCancel={cancelHold}
        onContextMenu={(e) => e.preventDefault()}
        title="长按 0.45s 蓄力，松手落印领取"
      >
        <svg className="hold-stamp-svg" viewBox="0 0 120 36" preserveAspectRatio="none" aria-hidden="true">
          <rect
            className="hs-track"
            x="1.5"
            y="1.5"
            width="117"
            height="33"
            rx="1"
            pathLength={100}
          />
          <rect
            className="hs-progress"
            x="1.5"
            y="1.5"
            width="117"
            height="33"
            rx="1"
            pathLength={100}
            style={{ strokeDashoffset: dashOffset }}
          />
        </svg>
        <span className="hs-fill" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />
        <span className="hs-label">
          <Stamp size={12} strokeWidth={1.6} />
          {charged ? '松手落印' : pressing ? '蓄力压印中…' : '长按 0.45s 盖印'}
        </span>
      </button>
      {hint && <span className="hold-hint">{hint}</span>}
    </div>
  );
};

export const QuestStoryDrawer: React.FC<QuestStoryDrawerProps> = ({
  open,
  onClose,
  visitor,
  progress,
  museums,
  onVisitorUpdate,
  onJumpRegion,
  onOpenMuseum,
  onGoCoCreate,
}) => {
  const [tab, setTab] = useState<'story' | 'quests' | 'trails'>('story');
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(visitor?.pen_name || '');
  const [trailCursor, setTrailCursor] = useState<Record<string, number>>({});
  const [justStampedId, setJustStampedId] = useState<string | null>(null);
  const stampAnimTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (stampAnimTimerRef.current !== null) window.clearTimeout(stampAnimTimerRef.current);
    };
  }, []);

  if (!open) return null;

  const stamps = progress?.stamps ?? [];
  const visitedRegions = progress?.visited_regions ?? [];
  const viewedMuseums = progress?.viewed_museums ?? [];
  const storyChoices = progress?.story_choices ?? {};

  const isQuestReadyToClaim = (checkMode: string) => {
    if (checkMode === 'regions') return ['hong_kong', 'macau', 'taiwan'].every((r) => visitedRegions.includes(r));
    if (checkMode === 'museums') return viewedMuseums.length >= 3;
    if (checkMode === 'material3d') return Boolean(progress?.toggled_3d_material);
    if (checkMode === 'story') return Object.keys(storyChoices).length >= STORY_CHAPTERS.length;
    if (checkMode === 'note') return stamps.includes('seal-note');
    if (checkMode === 'cocreate') return stamps.includes('seal-cocreate');
    return false;
  };

  const handleSaveName = async () => {
    const clean = nameInput.trim();
    if (!clean) return;
    setLocalPenName(clean);
    const res = await initVisitor(clean);
    if (res) onVisitorUpdate(res.visitor, res.progress);
    setEditingName(false);
  };

  const handleChoice = async (chapterId: string, choiceId: string, archetype: string) => {
    const badge = CHARACTER_SEALS[chapterId];
    if (badge) {
      atlasAudio.playGuqinHarmonic(badge.tone, 0.08, 0);
    }
    const res = await submitStoryChoice(chapterId, choiceId, archetype);
    if (res) {
      onVisitorUpdate(res.visitor, res.progress);
    }
  };

  const handleClaim = async (stampId: string) => {
    setJustStampedId(stampId);
    if (stampAnimTimerRef.current !== null) window.clearTimeout(stampAnimTimerRef.current);
    stampAnimTimerRef.current = window.setTimeout(() => setJustStampedId(null), 650);

    const res = await claimStamp(stampId);
    if (res && visitor) {
      onVisitorUpdate(visitor, res.progress);
    }
  };

  const launchTrailStop = (trailId: string, stopIndex: number) => {
    const trail = CURATED_TRAILS.find((t) => t.id === trailId);
    if (!trail) return;
    const stop = trail.stops[stopIndex];
    setTrailCursor((prev) => ({ ...prev, [trailId]: stopIndex }));
    const match = museums.find((m) =>
      stop.matchKeywords.some((kw) => m.name_zh.includes(kw) || (m.name_en || '').includes(kw))
    );
    const targetRegion: AtlasFocusMode =
      ['hong_kong', 'macau', 'taiwan'].includes(stop.region)
        ? (stop.region as AtlasFocusMode)
        : ((match?.macro_region as AtlasFocusMode) || 'china');
    atlasAudio.playBianzhong(261.63 + stopIndex * 32, 'sui', 0.075);
    onJumpRegion(targetRegion);
    if (match) {
      onOpenMuseum(match);
    }
    onClose();
  };

  return (
    <div className="dossier-backdrop" onClick={onClose}>
      <aside className="dossier-sheet quest-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="dossier-header">
          <div className="dossier-header-meta">
            <Sparkles size={14} strokeWidth={1.3} color="#9e3d30" />
            <span className="tracked-cn">博物通关文牒 · 剧情与探索</span>
          </div>
          <button className="dossier-close" onClick={onClose} aria-label="关闭">
            <X size={18} strokeWidth={1.3} />
          </button>
        </div>

        {/* Visitor identity strip */}
        <div className="quest-identity">
          <div>
            <div className="qi-row">
              {editingName ? (
                <div className="qi-edit">
                  <input
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="输入您的笔名"
                    maxLength={24}
                  />
                  <button className="cinnabar-mini" onClick={handleSaveName}>保存</button>
                </div>
              ) : (
                <>
                  <strong>{visitor?.pen_name || '无名行客'}</strong>
                  <button
                    className="qi-rename"
                    onClick={() => {
                      setNameInput(visitor?.pen_name || '');
                      setEditingName(true);
                    }}
                  >
                    改笔名
                  </button>
                </>
              )}
              {visitor?.archetype && <span className="archetype-badge">{visitor.archetype}</span>}
            </div>
            <div className="qi-sub">
              已获朱砂印信 <strong>{stamps.length}</strong> / {QUEST_CATALOG.length} · 已访地区{' '}
              {visitedRegions.length}/3 · 披览馆舍 {viewedMuseums.length} 座
            </div>
          </div>
        </div>

        <div className="quest-tabs">
          <button className={tab === 'story' ? 'active' : ''} onClick={() => setTab('story')}>
            <BookOpen size={13} strokeWidth={1.4} /> 剧情《山海修复师》
          </button>
          <button className={tab === 'quests' ? 'active' : ''} onClick={() => setTab('quests')}>
            <Stamp size={13} strokeWidth={1.4} /> 探索印谱 ({stamps.length}/{QUEST_CATALOG.length})
          </button>
          <button className={tab === 'trails' ? 'active' : ''} onClick={() => setTab('trails')}>
            <Compass size={13} strokeWidth={1.4} /> 导览路线 ({CURATED_TRAILS.length})
          </button>
        </div>

        <div className="dossier-scroll quest-body">
          {/* TAB 1: Interactive Branching Storyline with Character Seal Badges */}
          {tab === 'story' && (
            <div className="story-list">
              {STORY_CHAPTERS.map((ch) => {
                const chosenId = storyChoices[ch.id];
                const chosenObj = ch.choices.find((c) => c.id === chosenId);
                const seal = CHARACTER_SEALS[ch.id] || {
                  char: ch.character.slice(0, 1),
                  color: '#9e3d30',
                  tone: 331.12,
                  tilt: '-1deg',
                };
                return (
                  <article key={ch.id} className="story-card xuan-folio-card">
                    <div className="story-head-row">
                      <button
                        type="button"
                        className="story-char-seal"
                        style={{
                          borderColor: seal.color,
                          color: seal.color,
                          transform: `rotate(${seal.tilt})`,
                        }}
                        onClick={() => atlasAudio.playGuqinHarmonic(seal.tone, 0.085, 0)}
                        title={`轻击试听「${ch.character}」古琴音`}
                      >
                        <span className="story-char-seal-inner" style={{ borderColor: `${seal.color}66` }}>
                          {seal.char}
                        </span>
                      </button>
                      <div className="story-head-meta">
                        <div className="story-meta">
                          <span className="story-no">{ch.chapterNo}</span>
                          <span>{ch.character} · {ch.role}</span>
                        </div>
                        <h4>{ch.title}</h4>
                      </div>
                    </div>
                    <p className="story-text">{ch.narrative}</p>
                    <div className="story-choices">
                      {ch.choices.map((c) => (
                        <button
                          key={c.id}
                          className={`story-choice-btn ${chosenId === c.id ? 'selected' : ''}`}
                          onClick={() => handleChoice(ch.id, c.id, c.archetype)}
                        >
                          <span>{c.label}</span>
                          <span className="choice-tag">{c.archetype}</span>
                        </button>
                      ))}
                    </div>
                    {chosenObj && (
                      <div className="story-response">
                        <strong>回响：</strong>
                        {chosenObj.response}
                      </div>
                    )}
                    <div className="story-jump">
                      <button
                        className="cinnabar-mini"
                        onClick={() => {
                          if (ch.id === 'ch4') onGoCoCreate();
                          else onJumpRegion(ch.regionHint);
                          onClose();
                        }}
                      >
                        {ch.id === 'ch4' ? '前往共创画坊续绘 →' : '潜入对应地区舆图 →'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* TAB 2: Living Cinnabar Seal Passport */}
          {tab === 'quests' && (
            <div className="quest-grid">
              {QUEST_CATALOG.map((q) => {
                const unlocked = stamps.includes(q.id);
                const ready = isQuestReadyToClaim(q.checkMode);
                const justStamped = justStampedId === q.id;
                return (
                  <div
                    key={q.id}
                    className={`quest-card ${unlocked ? 'done' : ready ? 'ready' : ''} ${justStamped ? 'stamping-now' : ''}`}
                  >
                    <div className="wax-seal-stage">
                      <div className={`wax-seal-box ${unlocked ? 'stamped' : ''} ${justStamped ? 'just-stamped' : ''}`}>
                        <span>{q.sealTitle}</span>
                      </div>
                      {justStamped && <span className="wax-seal-ripple" aria-hidden="true" />}
                    </div>
                    <div className="quest-info">
                      <h4>
                        {q.title}
                        {unlocked && <CheckCircle2 size={13} color="#9e3d30" style={{ marginLeft: 6 }} />}
                      </h4>
                      <p>{q.description}</p>
                      <div className="quest-status-row">
                        <span className="quest-reward">{q.rewardNote}</span>
                        {!unlocked && ready && (
                          <HoldStampButton onComplete={() => void handleClaim(q.id)} />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 3: Curated Guided Tours */}
          {tab === 'trails' && (
            <div className="trails-list">
              {CURATED_TRAILS.map((trail) => {
                const cur = trailCursor[trail.id] ?? 0;
                return (
                  <article key={trail.id} className="trail-card" style={{ borderLeftColor: trail.themeColor }}>
                    <div className="tracked-label">{trail.subtitle}</div>
                    <h4>{trail.title}</h4>
                    <p>{trail.description}</p>
                    <ol className="trail-stops">
                      {trail.stops.map((st, idx) => (
                        <li key={st.label} className={cur === idx ? 'current' : ''}>
                          <button onClick={() => launchTrailStop(trail.id, idx)}>
                            <span className="stop-idx">{String(idx + 1).padStart(2, '0')}</span>
                            <span className="stop-main">
                              <strong>{st.label}</strong>
                              <small>{st.storyNote}</small>
                            </span>
                            <ArrowRight size={12} />
                          </button>
                        </li>
                      ))}
                    </ol>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
