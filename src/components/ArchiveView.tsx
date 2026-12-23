import React, { useMemo, useState } from 'react';
import { Search, List, LayoutGrid, Clock, ExternalLink, Award } from 'lucide-react';
import { AtlasDataset, MuseumRecord } from '../types/museum';
import { MACRO_COLORS } from '../utils/geo';
import { resolveAssetUrl } from '../utils/assetUrl';

interface ArchiveViewProps {
  dataset: AtlasDataset | null;
  onSelectMuseum: (museum: MuseumRecord) => void;
}

const MACRO_TABS = ['全部', '华北', '东北', '华东', '华中', '华南', '西南', '西北', '港澳台'];

function parseYear(y: number | string | null | undefined): number {
  if (!y) return 9999;
  const m = String(y).match(/\d{4}/);
  return m ? parseInt(m[0], 10) : 9999;
}

export const ArchiveView: React.FC<ArchiveViewProps> = ({ dataset, onSelectMuseum }) => {
  const [macro, setMacro] = useState('全部');
  const [province, setProvince] = useState('全部');
  const [grade, setGrade] = useState('全部');
  const [category, setCategory] = useState('全部');
  const [statusFilter, setStatusFilter] = useState('全部');
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'index' | 'plates' | 'timeline'>('index');
  const [limit, setLimit] = useState(90);

  const museums = dataset?.museums ?? [];

  const provinces = useMemo(() => {
    const s = new Set<string>();
    museums.forEach((m) => {
      if (macro === '全部' || m.macro_region === macro) {
        if (m.province) s.add(m.province);
      }
    });
    return ['全部', ...Array.from(s).sort()];
  }, [museums, macro]);

  const categories = useMemo(() => {
    const s = new Set<string>();
    museums.forEach((m) => s.add(m.category));
    return ['全部', ...Array.from(s).sort()];
  }, [museums]);

  const statuses = useMemo(() => {
    const s = new Set<string>();
    museums.forEach((m) => {
      if (m.status) s.add(m.status);
    });
    return ['全部', ...Array.from(s)];
  }, [museums]);

  const filtered = useMemo(() => {
    return museums.filter((m) => {
      if (macro !== '全部' && m.macro_region !== macro) return false;
      if (province !== '全部' && m.province !== province) return false;
      if (grade === '国家一级' && m.grade !== '国家一级') return false;
      if (grade === '3D地标复刻' && !m.is_replica_landmark) return false;
      if (category !== '全部' && m.category !== category) return false;
      if (statusFilter !== '全部' && m.status !== statusFilter) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          m.name_zh.toLowerCase().includes(q) ||
          (m.name_original || '').toLowerCase().includes(q) ||
          (m.name_en || '').toLowerCase().includes(q) ||
          (m.province || '').toLowerCase().includes(q) ||
          m.district.toLowerCase().includes(q) ||
          m.summary.toLowerCase().includes(q) ||
          (m.highlights || []).some((h) => h.name.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [museums, macro, province, grade, category, statusFilter, query]);

  const visibleList = useMemo(() => {
    const base =
      viewMode === 'timeline'
        ? [...filtered].sort((a, b) => parseYear(a.founded_year) - parseYear(b.founded_year))
        : filtered;
    return base.slice(0, limit);
  }, [filtered, viewMode, limit]);

  return (
    <div className="archive-page">
      <header className="archive-header">
        <div>
          <div className="tracked-label">CATALOGUE RAISONNÉ DE CHINE · 全国博物馆总录</div>
          <h2 className="archive-title">中国三十四省区博物馆总录</h2>
          <p className="archive-sub">
            共收录并核验 <strong>{museums.length}</strong> 座真实博物馆（覆盖{' '}
            <strong>{dataset?.stats.provinces_covered ?? 34}</strong> 个省级行政区，含国家一级馆{' '}
            <strong>{dataset?.stats.national_first_grade ?? 0}</strong> 座与{' '}
            <strong>{dataset?.stats.landmark_models ?? 22}</strong> 座 3D 地标复刻）。当前筛选：
            <strong>{filtered.length}</strong> 座。
          </p>
        </div>

        <div className="archive-search-box">
          <Search size={14} strokeWidth={1.3} />
          <input
            type="text"
            placeholder="检索馆名、省份、城市、文物或建筑师..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(90);
            }}
          />
        </div>
      </header>

      <div className="archive-toolbar">
        <div className="toolbar-group">
          {MACRO_TABS.map((mt) => (
            <button
              key={mt}
              className={`filter-pill ${macro === mt ? 'active' : ''}`}
              onClick={() => {
                setMacro(mt);
                setProvince('全部');
                setLimit(90);
              }}
            >
              {mt !== '全部' && (
                <span
                  className="region-dot"
                  style={{ background: MACRO_COLORS[mt]?.hex || '#9b3328' }}
                />
              )}
              {mt}
            </button>
          ))}
        </div>

        <div className="toolbar-right">
          <select
            className="editorial-select"
            value={province}
            onChange={(e) => {
              setProvince(e.target.value);
              setLimit(90);
            }}
            aria-label="按省份筛选"
          >
            {provinces.map((p) => (
              <option key={p} value={p}>
                省区：{p}
              </option>
            ))}
          </select>

          <select
            className="editorial-select"
            value={grade}
            onChange={(e) => {
              setGrade(e.target.value);
              setLimit(90);
            }}
            aria-label="按等级筛选"
          >
            <option value="全部">等级：全部</option>
            <option value="国家一级">国家一级博物馆</option>
            <option value="3D地标复刻">★ 3D 地标复刻</option>
          </select>

          <select
            className="editorial-select"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setLimit(90);
            }}
            aria-label="按类型筛选"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                类型：{c}
              </option>
            ))}
          </select>

          <select
            className="editorial-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setLimit(90);
            }}
            aria-label="按状态筛选"
          >
            {statuses.map((st) => (
              <option key={st} value={st}>
                状态：{st}
              </option>
            ))}
          </select>

          <div className="view-switcher">
            <button
              className={viewMode === 'index' ? 'active' : ''}
              onClick={() => setViewMode('index')}
              title="铜版名录"
            >
              <List size={14} strokeWidth={1.4} />
            </button>
            <button
              className={viewMode === 'plates' ? 'active' : ''}
              onClick={() => setViewMode('plates')}
              title="图版画卷"
            >
              <LayoutGrid size={14} strokeWidth={1.4} />
            </button>
            <button
              className={viewMode === 'timeline' ? 'active' : ''}
              onClick={() => setViewMode('timeline')}
              title="建馆年表"
            >
              <Clock size={14} strokeWidth={1.4} />
            </button>
          </div>
        </div>
      </div>

      {/* VIEW 1: Fine-press Index Ledger */}
      {viewMode === 'index' && (
        <div className="archive-table-wrap">
          <table className="archive-table">
            <thead>
              <tr>
                <th>编号</th>
                <th>馆名 / 原名</th>
                <th>省区 / 分区</th>
                <th>类型与等级</th>
                <th>建馆年份</th>
                <th>状态</th>
                <th>档案</th>
              </tr>
            </thead>
            <tbody>
              {visibleList.map((m, idx) => (
                <tr key={m.id} onClick={() => onSelectMuseum(m)}>
                  <td className="mono-cell">{String(idx + 1).padStart(3, '0')}</td>
                  <td>
                    <div className="tbl-name-row">
                      <span className="tbl-name">{m.name_zh}</span>
                      {m.is_replica_landmark && <span className="landmark-star">★ 3D地标</span>}
                    </div>
                    {m.name_en && <div className="tbl-en">{m.name_en}</div>}
                  </td>
                  <td>
                    <div className="tbl-region">
                      <span
                        className="region-dot"
                        style={{ background: MACRO_COLORS[m.macro_region]?.hex || '#9b3328' }}
                      />
                      <span>{m.province || m.district}</span>
                    </div>
                  </td>
                  <td>
                    <div>{m.category}</div>
                    {m.grade === '国家一级' && (
                      <div className="grade-mini">
                        <Award size={10} /> 国家一级
                      </div>
                    )}
                  </td>
                  <td className="mono-cell">{m.founded_year || '—'}</td>
                  <td>
                    <span className={`status-pill ${m.status === '开放中' ? 'open' : 'other'}`}>
                      {m.status}
                    </span>
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <div className="tbl-actions">
                      <button className="cinnabar-mini" onClick={() => onSelectMuseum(m)}>
                        档案 · 3D
                      </button>
                      {m.official_url && (
                        <a
                          href={m.official_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="tbl-ext"
                          title="访问官网"
                        >
                          <ExternalLink size={12} strokeWidth={1.3} />
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* VIEW 2: Editorial Plates Grid (Passe-Partout photo plates + honest typographic slips) */}
      {viewMode === 'plates' && (
        <div className="plates-grid">
          {visibleList.map((m, idx) => (
            <article key={m.id} className={`plate-card ${m.image_url ? 'has-photo' : 'is-typographic'}`} onClick={() => onSelectMuseum(m)}>
              {m.image_url ? (
                <div className="plate-passe-partout">
                  <img
                    src={resolveAssetUrl(m.image_url)}
                    alt={m.name_zh}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                  <div className="plate-thumb-overlay">
                    <span>PL.{String(idx + 1).padStart(3, '0')} · {m.province}</span>
                    {m.is_replica_landmark && <span className="landmark-star">★ 3D复刻</span>}
                  </div>
                </div>
              ) : (
                <div className="plate-typo-head">
                  <span className="pt-no">PL.{String(idx + 1).padStart(3, '0')}</span>
                  <span className="pt-year">{m.founded_year || '—'}</span>
                </div>
              )}
              <div className="plate-card-body">
                <div className="plate-card-meta">
                  <span
                    className="region-dot"
                    style={{ background: MACRO_COLORS[m.macro_region]?.hex || '#9b3328' }}
                  />
                  <span>{m.district || m.province}</span>
                  <span>·</span>
                  <span>{m.category}</span>
                </div>
                <h3 className="plate-card-title">{m.name_zh}</h3>
                <p className="plate-card-desc">{m.summary}</p>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* VIEW 3: Chronology Timeline */}
      {viewMode === 'timeline' && (
        <div className="timeline-list">
          {visibleList.map((m) => (
            <div key={m.id} className="timeline-row" onClick={() => onSelectMuseum(m)}>
              <div className="timeline-year">{m.founded_year || '年代待考'}</div>
              <div className="timeline-axis">
                <span
                  className="region-dot"
                  style={{ background: MACRO_COLORS[m.macro_region]?.hex || '#9b3328' }}
                />
              </div>
              <div className="timeline-content">
                <div className="timeline-head">
                  <strong>{m.name_zh}</strong>
                  <span className="timeline-dist">
                    {m.province} · {m.category}
                    {m.grade === '国家一级' ? ' · 国家一级' : ''}
                  </span>
                </div>
                <p>{m.summary}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {filtered.length > limit && (
        <div className="load-more-wrap">
          <button className="ink-button" onClick={() => setLimit((n) => n + 90)}>
            继续展开档案（已显示 {visibleList.length} / {filtered.length} 座）
          </button>
        </div>
      )}

      {dataset?.stats.official_notes && (
        <footer className="archive-notes">
          <div className="tracked-label">METHODOLOGY &amp; OFFICIAL CONTEXT</div>
          <div className="notes-grid">
            {Object.entries(dataset.stats.official_notes).map(([k, v]) => (
              <div key={k} className="note-card">
                <h4>{k}</h4>
                <p>{v}</p>
              </div>
            ))}
          </div>
        </footer>
      )}
    </div>
  );
};
