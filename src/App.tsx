import React, { useEffect, useMemo, useState } from 'react';
import { Volume2, VolumeX, Search, Menu, X, Sparkles } from 'lucide-react';
import {
  AppView,
  AtlasDataset,
  AtlasFocusMode,
  AtlasGeoJSON,
  ChinaAtlasGeoJSON,
  MuseumRecord,
  OpenAsset3DModel,
} from './types/museum';
import { PortalView } from './components/PortalView';
import { CartographicAtlas3D } from './components/CartographicAtlas3D';
import { PavilionsView } from './components/PavilionsView';
import { ArchiveView } from './components/ArchiveView';
import { ChaptersView } from './components/ChaptersView';
import { CoCreateView } from './components/CoCreateView';
import { AdminTraceView } from './components/AdminTraceView';
import { MuseumDossierDrawer } from './components/MuseumDossierDrawer';
import { QuestStoryDrawer } from './components/QuestStoryDrawer';
import { SpatialGuestbookLayer } from './components/SpatialGuestbookLayer';
import { EntranceCurtain } from './components/EntranceCurtain';
import { InkReticleCursor } from './components/InkReticleCursor';
import { atlasAudio } from './utils/audio';
import { MACRO_COLORS } from './utils/geo';
import { QuestProgress, VisitorProfile, initVisitor, logTrace } from './utils/api';
import { resolveAssetUrl } from './utils/assetUrl';

export const App: React.FC = () => {
  const [view, setView] = useState<AppView>('portal');
  const [focus, setFocus] = useState<AtlasFocusMode>('china');
  const [dataset, setDataset] = useState<AtlasDataset | null>(null);
  const [chinaGeo, setChinaGeo] = useState<ChinaAtlasGeoJSON | null>(null);
  const [detailGeo, setDetailGeo] = useState<AtlasGeoJSON | null>(null);
  const [openModels, setOpenModels] = useState<OpenAsset3DModel[]>([]);
  const [selectedMuseum, setSelectedMuseum] = useState<MuseumRecord | null>(null);
  const [activeCategory, setActiveCategory] = useState('全部');
  const [gradeFilter, setGradeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [audioOn, setAudioOn] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [questDrawerOpen, setQuestDrawerOpen] = useState(false);
  const [visitor, setVisitor] = useState<VisitorProfile | null>(null);
  const [progress, setProgress] = useState<QuestProgress | null>(null);

  const refreshVisitor = async () => {
    const res = await initVisitor();
    if (res) {
      setVisitor(res.visitor);
      setProgress(res.progress);
    }
  };

  useEffect(() => {
    void refreshVisitor();
    Promise.all([
      fetch(resolveAssetUrl('/data/museums_master.json')).then((r) => (r.ok ? r.json() : null)),
      fetch(resolveAssetUrl('/data/china_geo.json')).then((r) => (r.ok ? r.json() : null)),
      fetch(resolveAssetUrl('/data/atlas_geo.json')).then((r) => (r.ok ? r.json() : null)),
      fetch(resolveAssetUrl('/data/open_models.json')).then((r) => (r.ok ? r.json() : [])).catch(() => []),
    ])
      .then(([ds, cg, dg, om]) => {
        if (ds) setDataset(ds);
        if (cg) setChinaGeo(cg);
        if (dg) setDetailGeo(dg);
        if (Array.isArray(om)) setOpenModels(om);
      })
      .catch((err) => console.error('Failed to load atlas data:', err));
  }, []);

  // Reset scroll position and close mobile navigation drawer whenever view switches
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    setDrawerOpen(false);
  }, [view]);

  // Automatic backend view trace logging
  useEffect(() => {
    void logTrace({ event_type: 'page_view', view, region: view === 'atlas' ? focus : undefined }).then((r) => {
      if (r?.progress) setProgress(r.progress);
    });
  }, [view]);

  const openMuseumDossier = (m: MuseumRecord) => {
    setSelectedMuseum(m);
    void logTrace({
      event_type: 'museum_open',
      view,
      region: m.region,
      museum_id: m.id,
      museum_name: m.name_zh,
    }).then((r) => {
      if (r?.progress) setProgress(r.progress);
    });
  };

  const handleFocusChange = (next: AtlasFocusMode) => {
    atlasAudio.playPaperBrush();
    setFocus(next);
    if (next !== 'china') {
      void logTrace({ event_type: 'region_dive', view: 'atlas', region: next }).then((r) => {
        if (r?.progress) setProgress(r.progress);
      });
    }
  };

  const handleModelStyleToggle = (style: 'engraving' | 'material', targetName: string) => {
    void logTrace({
      event_type: 'model_style_toggle',
      view,
      museum_name: targetName,
      detail: style,
    }).then((r) => {
      if (r?.progress) setProgress(r.progress);
    });
  };

  const museums = dataset?.museums ?? [];

  const categories = useMemo(() => {
    const s = new Set<string>();
    museums.forEach((m) => s.add(m.category));
    return ['全部', ...Array.from(s).sort()];
  }, [museums]);

  const isDetailInset = focus === 'hong_kong' || focus === 'macau' || focus === 'taiwan';

  const atlasCounts = useMemo(() => {
    const matched = museums.filter((m) => {
      if (isDetailInset) {
        if (m.region !== focus) return false;
      } else if (focus !== 'china') {
        if (m.macro_region !== focus) return false;
      }
      if (activeCategory !== '全部' && m.category !== activeCategory) return false;
      if (gradeFilter === 'landmark' && !m.is_replica_landmark) return false;
      if (gradeFilter === 'first_grade' && m.grade !== '国家一级') return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          m.name_zh.toLowerCase().includes(q) ||
          (m.name_en || '').toLowerCase().includes(q) ||
          (m.province || '').toLowerCase().includes(q) ||
          m.district.toLowerCase().includes(q)
        );
      }
      return true;
    });
    return {
      total: matched.length,
      pinned: matched.filter((m) => Boolean(m.coordinates)).length,
    };
  }, [museums, focus, isDetailInset, activeCategory, gradeFilter, searchQuery]);

  const landmarkQuickList = useMemo(() => {
    const list = museums.filter((m) => m.is_replica_landmark);
    if (focus === 'china') return list;
    if (isDetailInset) return list.filter((m) => m.region === focus);
    return list.filter((m) => m.macro_region === focus);
  }, [museums, focus, isDetailInset]);

  const handleEnter = (targetView: AppView = 'atlas', targetRegion?: AtlasFocusMode) => {
    atlasAudio.playPaperBrush();
    setView(targetView);
    if (targetRegion) setFocus(targetRegion);
  };

  const handleToggleAudio = () => {
    const state = atlasAudio.toggle();
    setAudioOn(state);
  };

  const handleLocateOnAtlas = (m: MuseumRecord) => {
    setSelectedMuseum(null);
    setView('atlas');
    if (['hong_kong', 'macau', 'taiwan'].includes(m.region)) setFocus(m.region as AtlasFocusMode);
    else setFocus((m.macro_region as AtlasFocusMode) || 'china');
    atlasAudio.playPaperBrush();
  };

  const focusLabel =
    focus === 'china'
      ? '全中国三十四省区 · 舆图总览'
      : focus === 'hong_kong'
      ? '香港特别行政区 · 精细海图'
      : focus === 'macau'
      ? '澳门特别行政区 · 精细海图'
      : focus === 'taiwan'
      ? '中国台湾省 · 精细海图'
      : `${focus}地区 · 矿物分区`;

  return (
    <div className="app-root">
      {/* Opening宣纸 twin-panel exhibition curtain (once per session, click-to-skip) */}
      <EntranceCurtain />
      {/* Editorial magnetic compass reticle cursor (desktop fine pointer only) */}
      <InkReticleCursor />
      {/* Global subtle paper-fiber grain overlay */}
      <div className="paper-grain" aria-hidden="true" />

      {/* Persistent minimalist top navigation (hidden on Portal entry so entry matches Chartogne-Taillet cleanly) */}
      {view !== 'portal' && (
        <header className="top-nav">
          <button
            className="nav-brand"
            onClick={() => {
              setView('portal');
              setDrawerOpen(false);
              atlasAudio.playPaperBrush();
            }}
          >
            <span className="nav-brand-cn">博物舆图志</span>
            <span className="nav-brand-script">Atlas</span>
          </button>

          <nav className={`nav-links ${drawerOpen ? 'mobile-open' : ''}`}>
            <button
              className={view === 'atlas' ? 'active' : ''}
              onClick={() => {
                setView('atlas');
                setDrawerOpen(false);
              }}
            >
              舆图
            </button>
            <button
              className={view === 'pavilions' ? 'active' : ''}
              onClick={() => {
                setView('pavilions');
                setDrawerOpen(false);
              }}
            >
              造像
            </button>
            <button
              className={view === 'archive' ? 'active' : ''}
              onClick={() => {
                setView('archive');
                setDrawerOpen(false);
              }}
            >
              总录
              {dataset && <span className="nav-count">{dataset.stats.total}</span>}
            </button>
            <button
              className={view === 'chapters' ? 'active' : ''}
              onClick={() => {
                setView('chapters');
                setDrawerOpen(false);
              }}
            >
              卷册
            </button>
            <button
              className={view === 'cocreate' ? 'active' : ''}
              onClick={() => {
                setView('cocreate');
                setDrawerOpen(false);
              }}
            >
              画坊
            </button>
          </nav>

          <div className="nav-right">
            <div id="guestbook-header-slot" className="gb-header-slot" />
            <button
              className="quest-nav-btn"
              onClick={() => {
                setDrawerOpen(false);
                setQuestDrawerOpen(true);
              }}
              title="打开《山海图谱修复师》剧情、探索印谱与导览路线"
              aria-label={`探索·剧情 (${progress?.stamps.length ?? 0}/6)`}
            >
              <Sparkles size={13} strokeWidth={1.3} />
              <span className="quest-label-text">探索·剧情</span>
              <span className="quest-count-text">({progress?.stamps.length ?? 0}/6)</span>
            </button>
            <button
              className={`audio-toggle ${audioOn ? 'on' : ''}`}
              onClick={handleToggleAudio}
              title={audioOn ? '关闭环境声景' : '开启环境声景'}
            >
              {audioOn ? <Volume2 size={14} strokeWidth={1.3} /> : <VolumeX size={14} strokeWidth={1.3} />}
              <span className="audio-label">{audioOn ? '声景开' : '静音'}</span>
            </button>
            <button
              className="mobile-menu-btn"
              onClick={() => setDrawerOpen((v) => !v)}
              aria-label={drawerOpen ? '关闭菜单' : '展开菜单'}
              aria-expanded={drawerOpen}
            >
              {drawerOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </header>
      )}

      {/* Main View Stage */}
      <main className={`main-stage ${view === 'portal' ? 'portal-mode' : 'app-mode'}`}>
        {view === 'portal' && <PortalView dataset={dataset} onEnter={handleEnter} />}

        {view === 'atlas' && (
          <section className="atlas-stage">
            <CartographicAtlas3D
              chinaGeo={chinaGeo}
              detailGeo={detailGeo}
              museums={museums}
              focus={focus}
              onFocusChange={handleFocusChange}
              onSelectMuseum={openMuseumDossier}
              activeCategory={activeCategory}
              gradeFilter={gradeFilter}
              searchQuery={searchQuery}
              suspended={Boolean(selectedMuseum || questDrawerOpen)}
            />

            {/* Floating top-left parchment title & national region diving controls */}
            <div className="atlas-hud-tl china-hud">
              <div className="tracked-label">CARTE INTERACTIVE DE CHINE · 3D</div>
              <h2 className="atlas-hud-title">{focusLabel}</h2>
              <div className="atlas-hud-sub">
                坐标定位 <strong>{atlasCounts.pinned}</strong> / 收录 <strong>{atlasCounts.total}</strong> 座 · 拖拽旋转 / 滚轮缩放 / 点击地标潜入档案
              </div>
              <div className="atlas-region-pills">
                {(
                  [
                    ['china', '全国'],
                    ['华北', '华北'],
                    ['东北', '东北'],
                    ['华东', '华东'],
                    ['华中', '华中'],
                    ['华南', '华南'],
                    ['西南', '西南'],
                    ['西北', '西北'],
                    ['hong_kong', '香港'],
                    ['macau', '澳门'],
                    ['taiwan', '台湾'],
                  ] as [AtlasFocusMode, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    className={`atlas-pill ${focus === key ? 'active' : ''}`}
                    onClick={() => handleFocusChange(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Floating top-right compact search, grade & category filters */}
            <div className="atlas-hud-tr atlas-filter-stack">
              <div className="atlas-search">
                <Search size={13} strokeWidth={1.3} />
                <input
                  type="text"
                  placeholder="检索全国博物馆..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="atlas-filter-row">
                <select
                  className="editorial-select compact"
                  value={gradeFilter}
                  onChange={(e) => setGradeFilter(e.target.value)}
                  aria-label="筛选馆舍等级"
                >
                  <option value="all">全部等级</option>
                  <option value="first_grade">国家一级</option>
                  <option value="landmark">★ 3D 地标复刻</option>
                </select>
                <select
                  className="editorial-select compact"
                  value={activeCategory}
                  onChange={(e) => setActiveCategory(e.target.value)}
                  aria-label="筛选馆舍类型"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Floating bottom landmark quick-jump strip */}
            {landmarkQuickList.length > 0 && (
              <div className="atlas-landmark-strip">
                <span className="strip-label">★ 3D 地标复刻：</span>
                <div className="strip-scroll">
                  {landmarkQuickList.map((lm) => (
                    <button
                      key={lm.id}
                      className="strip-chip"
                      onClick={() => {
                        atlasAudio.playChime(587.33, 0.06);
                        openMuseumDossier(lm);
                      }}
                    >
                      <span
                        className="region-dot"
                        style={{ background: MACRO_COLORS[lm.macro_region]?.hex || '#9b3328' }}
                      />
                      {lm.name_zh}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {view === 'pavilions' && (
          <PavilionsView
            museums={museums}
            openModels={openModels}
            onSelectMuseum={openMuseumDossier}
            onStyleToggle={handleModelStyleToggle}
          />
        )}

        {view === 'archive' && (
          <ArchiveView dataset={dataset} onSelectMuseum={openMuseumDossier} />
        )}

        {view === 'chapters' && (
          <ChaptersView
            dataset={dataset}
            onJumpAtlas={(target) => {
              handleFocusChange(target);
              setView('atlas');
            }}
            onSelectMuseum={openMuseumDossier}
          />
        )}

        {view === 'cocreate' && (
          <CoCreateView museums={museums} onProgressUpdate={refreshVisitor} />
        )}

        {view === 'admin' && <AdminTraceView />}
      </main>

      {/* Chartogne-Taillet inspired persistent hairline bottom ledger bar */}
      <footer className="bottom-bar">
        <div className="bottom-left">
          <button
            className={view === 'atlas' && focus === 'china' ? 'active' : ''}
            onClick={() => handleEnter('atlas', 'china')}
          >
            全国 34 省
          </button>
          <button
            className={view === 'atlas' && focus === '华北' ? 'active' : ''}
            onClick={() => handleEnter('atlas', '华北')}
          >
            华北
          </button>
          <button
            className={view === 'atlas' && focus === '华东' ? 'active' : ''}
            onClick={() => handleEnter('atlas', '华东')}
          >
            华东
          </button>
          <button
            className={view === 'atlas' && focus === '西南' ? 'active' : ''}
            onClick={() => handleEnter('atlas', '西南')}
          >
            西南
          </button>
          <button
            className={view === 'atlas' && focus === '西北' ? 'active' : ''}
            onClick={() => handleEnter('atlas', '西北')}
          >
            西北
          </button>
          <button
            className={view === 'atlas' && focus === 'hong_kong' ? 'active' : ''}
            onClick={() => handleEnter('atlas', 'hong_kong')}
          >
            港澳台
          </button>
          <span className="bar-sep">|</span>
          <button
            className={view === 'pavilions' ? 'active' : ''}
            onClick={() => handleEnter('pavilions')}
          >
            模型室 3D
          </button>
          <button
            className={view === 'archive' ? 'active' : ''}
            onClick={() => handleEnter('archive')}
          >
            总录
          </button>
          <button
            className={view === 'cocreate' ? 'active' : ''}
            onClick={() => handleEnter('cocreate')}
          >
            共创画坊
          </button>
          <button
            className={view === 'admin' ? 'active' : ''}
            onClick={() => handleEnter('admin')}
          >
            观览志略
          </button>
        </div>

        <div
          className="bottom-center"
          title="数据来源：国家文物局一级名录 · 故宫/各省博物院 · 香港康文署 · 澳门文化局 · 台湾文化部 · Wikimedia Commons · DataV GeoAtlas"
        >
          <span>国家文物局 · 各省博物院 · Wikimedia · DataV</span>
        </div>

        <div className="bottom-right">
          {view === 'portal' && (
            <button className="bar-audio-btn" onClick={handleToggleAudio}>
              {audioOn ? '声景：开' : '声景：关'}
            </button>
          )}
          <span className="bar-edition">ÉDITION 2026</span>
        </div>
      </footer>

      {/* Museum Dossier & 3D Architectural Replica Drawer */}
      <MuseumDossierDrawer
        museum={selectedMuseum}
        allMuseums={museums}
        onClose={() => setSelectedMuseum(null)}
        onLocateOnAtlas={handleLocateOnAtlas}
        onSelectRelated={openMuseumDossier}
        onStyleToggle={(st, m) => handleModelStyleToggle(st, m.name_zh)}
      />

      {/* Interactive Quests, Storyline & Curated Tours Drawer */}
      <QuestStoryDrawer
        open={questDrawerOpen}
        onClose={() => setQuestDrawerOpen(false)}
        visitor={visitor}
        progress={progress}
        museums={museums}
        onVisitorUpdate={(v, p) => {
          setVisitor(v);
          setProgress(p);
        }}
        onJumpRegion={(region) => {
          handleFocusChange(region);
          setView('atlas');
        }}
        onOpenMuseum={openMuseumDossier}
        onGoCoCreate={() => setView('cocreate')}
      />

      {/* Global Spatial Guestbook ("随处题跋") pinned anywhere on any view */}
      <SpatialGuestbookLayer
        currentView={view}
        currentFocus={focus}
        activeMuseumId={selectedMuseum?.id}
        activeMuseumName={selectedMuseum?.name_zh}
        drawerOpen={Boolean(selectedMuseum || questDrawerOpen)}
        onProgressUpdate={refreshVisitor}
      />
    </div>
  );
};

export default App;
