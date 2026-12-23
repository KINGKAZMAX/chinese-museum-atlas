import React, { useState } from 'react';
import { X, Stamp, BookOpen, Compass, CheckCircle2, Sparkles, ArrowRight } from 'lucide-react';
import {
  CURATED_TRAILS,
  QUEST_CATALOG,
  STORY_CHAPTERS,
} from '../data/questsAndStory';
import { QuestProgress, VisitorProfile, claimStamp, initVisitor, setLocalPenName, submitStoryChoice } from '../utils/api';
import { AtlasFocusMode, MuseumRecord } from '../types/museum';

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
    const res = await submitStoryChoice(chapterId, choiceId, archetype);
    if (res) {
      onVisitorUpdate(res.visitor, res.progress);
    }
  };

  const handleClaim = async (stampId: string) => {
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
          {/* TAB 1: Interactive Branching Storyline */}
          {tab === 'story' && (
            <div className="story-list">
              {STORY_CHAPTERS.map((ch) => {
                const chosenId = storyChoices[ch.id];
                const chosenObj = ch.choices.find((c) => c.id === chosenId);
                return (
                  <article key={ch.id} className="story-card">
                    <div className="story-meta">
                      <span className="story-no">{ch.chapterNo}</span>
                      <span>{ch.character} · {ch.role}</span>
                    </div>
                    <h4>{ch.title}</h4>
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

          {/* TAB 2: Quests & Wax Seal Passport */}
          {tab === 'quests' && (
            <div className="quest-grid">
              {QUEST_CATALOG.map((q) => {
                const unlocked = stamps.includes(q.id);
                const ready = isQuestReadyToClaim(q.checkMode);
                return (
                  <div key={q.id} className={`quest-card ${unlocked ? 'done' : ready ? 'ready' : ''}`}>
                    <div className={`wax-seal-box ${unlocked ? 'stamped' : ''}`}>
                      <span>{q.sealTitle}</span>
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
                          <button className="ink-button active" onClick={() => handleClaim(q.id)}>
                            盖印领取
                          </button>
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
