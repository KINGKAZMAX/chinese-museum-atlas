import React, { useEffect, useState } from 'react';
import { Feather, Eye, EyeOff, Heart, X, Check } from 'lucide-react';
import {
  SpatialNote,
  createNote,
  fetchNotes,
  getLocalPenName,
  likeNote,
  setLocalPenName,
} from '../utils/api';
import { atlasAudio } from '../utils/audio';

interface SpatialGuestbookLayerProps {
  currentView: string;
  currentFocus: string;
  activeMuseumId?: string | null;
  activeMuseumName?: string | null;
  onProgressUpdate?: () => void;
}

const INK_OPTIONS = [
  { label: '朱砂', color: '#9e3d30' },
  { label: '石青', color: '#4b6e6a' },
  { label: '赭石', color: '#ae7d47' },
  { label: '黛绿', color: '#566e4f' },
  { label: '松墨', color: '#2b2118' },
];

export const SpatialGuestbookLayer: React.FC<SpatialGuestbookLayerProps> = ({
  currentView,
  currentFocus,
  activeMuseumId,
  activeMuseumName,
  onProgressUpdate,
}) => {
  const [notes, setNotes] = useState<SpatialNote[]>([]);
  const [showPins, setShowPins] = useState(true);
  const [pinMode, setPinMode] = useState(false);
  const [openNote, setOpenNote] = useState<SpatialNote | null>(null);
  const [draftPos, setDraftPos] = useState<{ x: number; y: number } | null>(null);
  const [penName, setPenName] = useState(getLocalPenName());
  const [ink, setInk] = useState('#9e3d30');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadNotes = async () => {
    const list = await fetchNotes({
      view: currentView,
      focus: currentView === 'atlas' ? currentFocus : undefined,
      museum_id: activeMuseumId || undefined,
    });
    setNotes(list);
  };

  useEffect(() => {
    void loadNotes();
    setOpenNote(null);
  }, [currentView, currentFocus, activeMuseumId]);

  const handlePlaceClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!pinMode) return;
    const xPct = (e.clientX / window.innerWidth) * 100;
    const yPct = (e.clientY / window.innerHeight) * 100;
    setDraftPos({ x: Math.max(5, Math.min(92, xPct)), y: Math.max(10, Math.min(86, yPct)) });
    setPinMode(false);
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
      atlasAudio.playSealStamp();
      setNotes((prev) => [res.note, ...prev]);
      setDraftPos(null);
      setContent('');
      setOpenNote(res.note);
      setToast('题跋已落印留存于后台！');
      onProgressUpdate?.();
      setTimeout(() => setToast(null), 2800);
    } else {
      setToast('后台服务暂未连接，请确认服务已启动');
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleLike = async (note: SpatialNote) => {
    const res = await likeNote(note.id);
    if (res?.note) {
      setNotes((prev) => prev.map((n) => (n.id === note.id ? res.note : n)));
      if (openNote?.id === note.id) setOpenNote(res.note);
    }
  };

  return (
    <>
      {/* Fullscreen placement reticle when user clicks "随处落笔" */}
      {pinMode && (
        <div className="guestbook-place-overlay" onClick={handlePlaceClick}>
          <div className="place-banner">
            <Feather size={14} strokeWidth={1.4} /> 点击画面任意位置落下您的题跋签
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

      {/* Pinned spatial wax-seal margin markers */}
      {showPins &&
        notes.map((n) => (
          <button
            key={n.id}
            className={`spatial-pin ${openNote?.id === n.id ? 'active' : ''}`}
            style={{ left: `${n.x_pct}%`, top: `${n.y_pct}%`, borderColor: n.ink_color }}
            onClick={() => setOpenNote(openNote?.id === n.id ? null : n)}
            title={`${n.pen_name}：${n.content}`}
          >
            <span className="spatial-pin-core" style={{ background: n.ink_color }} />
          </button>
        ))}

      {/* Active note reader popover */}
      {openNote && (
        <div
          className="spatial-popover"
          style={{
            left: `min(${openNote.x_pct}%, calc(100vw - 300px))`,
            top: `min(${openNote.y_pct + 2}%, calc(100vh - 220px))`,
          }}
        >
          <div className="sp-head">
            <span className="sp-author" style={{ color: openNote.ink_color }}>
              {openNote.pen_name}
            </span>
            <button onClick={() => setOpenNote(null)} aria-label="关闭">
              <X size={13} />
            </button>
          </div>
          {openNote.museum_name && <div className="sp-target">题于 · {openNote.museum_name}</div>}
          <p className="sp-text">{openNote.content}</p>
          <div className="sp-foot">
            <span className="sp-time">{openNote.created_at.slice(0, 16).replace('T', ' ')}</span>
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
                <h4>落下您的边注留言</h4>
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
                  onClick={() => setInk(opt.color)}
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

      {/* Floating minimalist corner controls */}
      <div className="guestbook-fab-group">
        <button
          className="gb-fab-mini"
          onClick={() => setShowPins((v) => !v)}
          title={showPins ? '隐藏当前页题跋图钉' : '显示当前页题跋图钉'}
        >
          {showPins ? <Eye size={13} strokeWidth={1.4} /> : <EyeOff size={13} strokeWidth={1.4} />}
          <span>{notes.length}</span>
        </button>
        <button
          className={`gb-fab ${pinMode ? 'active' : ''}`}
          onClick={() => setPinMode((v) => !v)}
        >
          <Feather size={13} strokeWidth={1.4} />
          <span>随处题跋</span>
        </button>
      </div>

      {toast && (
        <div className="atlas-toast">
          <Check size={13} /> {toast}
        </div>
      )}
    </>
  );
};
