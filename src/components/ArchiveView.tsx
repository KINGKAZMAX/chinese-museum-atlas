import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  List,
  LayoutGrid,
  Clock,
  ExternalLink,
  Award,
  Bookmark,
  BookmarkCheck,
  RotateCcw,
  Copy,
  Check,
  X,
  Trash2,
  MapPin,
} from 'lucide-react';
import { AtlasDataset, MuseumRecord } from '../types/museum';
import { MACRO_COLORS } from '../utils/geo';
import { resolveAssetUrl } from '../utils/assetUrl';

interface ArchiveViewProps {
  dataset: AtlasDataset | null;
  onSelectMuseum: (museum: MuseumRecord) => void;
}

const MACRO_TABS = ['全部', '华北', '东北', '华东', '华中', '华南', '西南', '西北', '港澳台'];
const VISIT_LIST_STORAGE_KEY = 'china_museum_atlas_visit_list_v1';
const STATUS_BUCKET_ORDER = ['全部', '开放中', '整修·临闭', '筹备·未开', '待核实', '已停运'] as const;

const PROVINCE_SEAL_MAP: Array<[string, string]> = [
  ['北京', '京'],
  ['天津', '津'],
  ['河北', '冀'],
  ['山西', '晋'],
  ['内蒙古', '蒙'],
  ['辽宁', '辽'],
  ['吉林', '吉'],
  ['黑龙江', '黑'],
  ['上海', '沪'],
  ['江苏', '苏'],
  ['浙江', '浙'],
  ['安徽', '皖'],
  ['福建', '闽'],
  ['江西', '赣'],
  ['山东', '鲁'],
  ['河南', '豫'],
  ['湖北', '鄂'],
  ['湖南', '湘'],
  ['广东', '粤'],
  ['广西', '桂'],
  ['海南', '琼'],
  ['重庆', '渝'],
  ['四川', '川'],
  ['贵州', '黔'],
  ['云南', '滇'],
  ['西藏', '藏'],
  ['陕西', '陕'],
  ['甘肃', '甘'],
  ['青海', '青'],
  ['宁夏', '宁'],
  ['新疆', '新'],
  ['台湾', '台'],
  ['香港', '港'],
  ['澳门', '澳'],
];

function normalizeStatusBucket(raw?: string | null): string {
  const s = (raw || '').trim();
  if (!s) return '待核实';
  if (/维修工程后已.*重开|翻新重开/.test(s)) return '开放中';
  if (
    /永久闭馆|已闭馆|关闭|停运|拆除|已撤/.test(s) &&
    !/临时闭馆|修缮闭馆|维修|翻新|阶段性关闭|闭馆扩建/.test(s)
  ) {
    return '已停运';
  }
  if (/修缮|维修|改造|闭馆|暂停|暂闭|装修|维护|翻新/.test(s)) return '整修·临闭';
  if (/筹备|筹建|未开|在建|试运行|试运营|建设中|待开/.test(s)) return '筹备·未开';
  if (/待核实|未标注|不详|未知|核实|调整/.test(s)) return '待核实';
  return '开放中';
}

function getStatusPillStyle(bucket: string): React.CSSProperties | undefined {
  switch (bucket) {
    case '整修·临闭':
      return {
        background: '#f5ebd8',
        color: '#8c5a2b',
        borderColor: 'rgba(140, 90, 43, 0.28)',
      };
    case '筹备·未开':
      return {
        background: '#e4ecef',
        color: '#3f5f6b',
        borderColor: 'rgba(63, 95, 107, 0.28)',
      };
    case '待核实':
      return {
        background: '#eeebe3',
        color: '#6b6052',
        borderColor: 'rgba(107, 96, 82, 0.26)',
      };
    case '已停运':
      return {
        background: '#f2e1dc',
        color: '#8a392d',
        borderColor: 'rgba(138, 57, 45, 0.28)',
      };
    default:
      return undefined;
  }
}

function getProvinceSeal(m: MuseumRecord): string {
  const source = m.province || m.district || '';
  for (const [prefix, glyph] of PROVINCE_SEAL_MAP) {
    if (source.startsWith(prefix)) return glyph;
  }
  return source.charAt(0) || '博';
}

function getShortProvinceLabel(m: MuseumRecord): string {
  const raw = m.province || m.district || '';
  return raw.replace(/(?:特别行政区|维吾尔自治区|回族自治区|壮族自治区|自治区|省|市)$/, '') || '博物';
}

function getTypologyVariant(
  m: MuseumRecord
): 'coastal' | 'colonial' | 'industrial' | 'dome' | 'modern' | 'pavilion' {
  const preset = m.model_preset || '';
  if (preset === 'typology-coastal-wave' || m.category === '海事交通') return 'coastal';
  if (
    preset === 'typology-colonial-brick' ||
    m.category === '宗教文物' ||
    m.category === '文学档案' ||
    m.category === '革命纪念' ||
    m.category === '纪念馆'
  ) {
    return 'colonial';
  }
  if (
    preset === 'typology-industrial-loft' ||
    m.category === '工业遗产' ||
    m.category === '科技科普' ||
    m.category === '自然科技' ||
    m.category === '自然科学'
  ) {
    return 'industrial';
  }
  if (
    preset === 'typology-japanese-dome' ||
    m.category === '遗址专题' ||
    m.category === '石窟艺术'
  ) {
    return 'dome';
  }
  if (m.category === '艺术美术' || m.category === '大学馆藏' || m.category === '赛事体育') {
    return 'modern';
  }
  return 'pavilion';
}

function renderTypologySilhouette(m: MuseumRecord, hex: string): React.ReactNode {
  const variant = getTypologyVariant(m);
  const stroke = hex;
  const fill = hex;
  return (
    <svg
      viewBox="0 0 180 68"
      width="156"
      height="58"
      aria-hidden="true"
      style={{ display: 'block', overflow: 'visible' }}
    >
      <line x1="12" y1="58" x2="168" y2="58" stroke={stroke} strokeOpacity="0.28" strokeWidth="0.9" />
      {variant === 'coastal' && (
        <g stroke={stroke} strokeOpacity="0.52" strokeWidth="1.05" fill={fill} fillOpacity="0.09">
          <path d="M24 58 L24 41 Q58 21 90 36 T156 32 L156 58 Z" />
          <path d="M36 44 Q64 31 92 42 T146 39" fill="none" strokeOpacity="0.34" strokeWidth="0.8" />
          <line x1="118" y1="14" x2="118" y2="36" strokeWidth="1" />
          <path d="M118 14 L132 25 L118 29" fill={fill} fillOpacity="0.14" />
          <path d="M26 63 Q48 60 70 63 T114 63 T154 63" fill="none" strokeOpacity="0.25" strokeWidth="0.8" />
        </g>
      )}
      {variant === 'colonial' && (
        <g stroke={stroke} strokeOpacity="0.52" strokeWidth="1.05" fill={fill} fillOpacity="0.08">
          <polygon points="44,30 90,12 136,30" />
          <rect x="34" y="30" width="112" height="28" />
          <path d="M52 58 L52 44 A6 6 0 0 1 64 44 L64 58 M84 58 L84 42 A6 6 0 0 1 96 42 L96 58 M116 58 L116 44 A6 6 0 0 1 128 44 L128 58" fill="none" />
          <line x1="44" y1="36" x2="136" y2="36" strokeOpacity="0.3" strokeWidth="0.8" />
        </g>
      )}
      {variant === 'industrial' && (
        <g stroke={stroke} strokeOpacity="0.52" strokeWidth="1.05" fill={fill} fillOpacity="0.08">
          <rect x="130" y="10" width="10" height="48" />
          <line x1="128" y1="10" x2="142" y2="10" />
          <polygon points="30,58 30,36 52,24 52,36 74,24 74,36 96,24 96,36 118,24 118,58" />
          <line x1="44" y1="42" x2="44" y2="58" strokeOpacity="0.35" strokeWidth="0.8" />
          <line x1="66" y1="42" x2="66" y2="58" strokeOpacity="0.35" strokeWidth="0.8" />
          <line x1="88" y1="42" x2="88" y2="58" strokeOpacity="0.35" strokeWidth="0.8" />
          <line x1="30" y1="42" x2="118" y2="42" strokeOpacity="0.35" strokeWidth="0.8" />
        </g>
      )}
      {variant === 'dome' && (
        <g stroke={stroke} strokeOpacity="0.52" strokeWidth="1.05" fill={fill} fillOpacity="0.08">
          <rect x="28" y="38" width="124" height="20" />
          <rect x="66" y="28" width="48" height="10" />
          <path d="M70 28 A20 20 0 0 1 110 28 Z" />
          <line x1="90" y1="4" x2="90" y2="8" />
          <line x1="90" y1="8" x2="90" y2="28" strokeOpacity="0.3" strokeWidth="0.7" />
          <path d="M40 58 L40 44 M52 58 L52 44 M78 58 L78 44 M90 58 L90 44 M102 58 L102 44 M128 58 L128 44 M140 58 L140 44" fill="none" strokeOpacity="0.4" strokeWidth="0.85" />
        </g>
      )}
      {variant === 'modern' && (
        <g stroke={stroke} strokeOpacity="0.52" strokeWidth="1.05" fill={fill} fillOpacity="0.08">
          <rect x="30" y="34" width="66" height="24" />
          <rect x="68" y="18" width="80" height="20" />
          <rect x="112" y="38" width="32" height="20" />
          <line x1="42" y1="34" x2="42" y2="58" strokeOpacity="0.3" strokeWidth="0.8" />
          <line x1="80" y1="24" x2="138" y2="24" strokeOpacity="0.32" strokeWidth="0.8" />
          <line x1="80" y1="30" x2="138" y2="30" strokeOpacity="0.32" strokeWidth="0.8" />
        </g>
      )}
      {variant === 'pavilion' && (
        <g stroke={stroke} strokeOpacity="0.52" strokeWidth="1.05" fill={fill} fillOpacity="0.08">
          <rect x="30" y="52" width="120" height="6" />
          <rect x="44" y="36" width="92" height="16" />
          <path d="M26 36 Q52 34 62 24 L118 24 Q128 34 154 36 Z" />
          {m.is_replica_landmark ? (
            <path d="M46 21 Q66 19 74 10 L106 10 Q114 19 134 21 Z" />
          ) : (
            <line x1="68" y1="21" x2="112" y2="21" strokeOpacity="0.4" strokeWidth="0.9" />
          )}
          <path d="M58 52 L58 38 M74 52 L74 38 M90 52 L90 38 M106 52 L106 38 M122 52 L122 38" fill="none" strokeOpacity="0.4" strokeWidth="0.85" />
        </g>
      )}
    </svg>
  );
}

function parseYear(y: number | string | null | undefined): number {
  if (!y) return 9999;
  const m = String(y).match(/\d{4}/);
  return m ? parseInt(m[0], 10) : 9999;
}

function loadSavedVisitIds(): string[] {
  try {
    const raw = localStorage.getItem(VISIT_LIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function formatItineraryText(items: MuseumRecord[]): string {
  const dateStr = new Date().toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const byProv = new Map<string, MuseumRecord[]>();
  items.forEach((m) => {
    const key = `${m.macro_region} · ${m.province || m.district || '未标注'}`;
    if (!byProv.has(key)) byProv.set(key, []);
    byProv.get(key)!.push(m);
  });

  const lines: string[] = [
    '════════════════════════════════════════',
    '  中国博物舆图志 · 案头参访行程单',
    `  整理日期：${dateStr}`,
    `  合计馆舍：${items.length} 座（覆盖 ${byProv.size} 个省区）`,
    '════════════════════════════════════════',
    '',
  ];

  let idx = 1;
  byProv.forEach((group, label) => {
    lines.push(`【${label}】（${group.length} 座）`);
    group.forEach((m) => {
      const tags = [
        m.category,
        m.grade === '国家一级' ? '国家一级' : '',
        m.is_replica_landmark ? '3D地标复刻' : '',
        m.founded_year ? `建于${m.founded_year}` : '',
      ]
        .filter(Boolean)
        .join(' · ');
      lines.push(`  ${String(idx).padStart(2, '0')}. ${m.name_zh}${m.name_en ? ` (${m.name_en})` : ''}`);
      lines.push(`      规制：${tags}`);
      if (m.address) lines.push(`      地址：${m.address}`);
      if (m.opening_hours) lines.push(`      开放：${m.opening_hours}`);
      if (m.admission) lines.push(`      门票：${m.admission}`);
      if (m.official_url) lines.push(`      官网：${m.official_url}`);
      lines.push('');
      idx += 1;
    });
  });

  lines.push('── 摘自《中国博物舆图志》ATLAS DES MUSÉES DE CHINE ──');
  return lines.join('\n');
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

  // Visit List ("案头参访单") persisted in localStorage
  const [visitIds, setVisitIds] = useState<string[]>(() => loadSavedVisitIds());
  const [visitDrawerOpen, setVisitDrawerOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  // Floating thumbnail preview for index ledger hover
  const [hoveredInfo, setHoveredInfo] = useState<{
    museum: MuseumRecord;
    index: number;
    x: number;
    y: number;
  } | null>(null);
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    try {
      localStorage.setItem(VISIT_LIST_STORAGE_KEY, JSON.stringify(visitIds));
    } catch {
      // ignore storage quota errors gracefully
    }
  }, [visitIds]);

  useEffect(() => {
    if (!visitDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setVisitDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visitDrawerOpen]);

  const museums = dataset?.museums ?? [];

  const museumById = useMemo(() => {
    const map = new Map<string, MuseumRecord>();
    museums.forEach((m) => map.set(m.id, m));
    return map;
  }, [museums]);

  const visitMuseums = useMemo(() => {
    return visitIds.map((id) => museumById.get(id)).filter((m): m is MuseumRecord => Boolean(m));
  }, [visitIds, museumById]);

  const visitSet = useMemo(() => new Set(visitIds), [visitIds]);

  const toggleVisit = (id: string) => {
    setVisitIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const clearVisitList = () => {
    setVisitIds([]);
  };

  const handleCopyItinerary = async () => {
    if (visitMuseums.length === 0) return;
    const text = formatItineraryText(visitMuseums);
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        ok = true;
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    }
  };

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
    const counts = new Set<string>();
    museums.forEach((m) => {
      counts.add(normalizeStatusBucket(m.status));
    });
    return STATUS_BUCKET_ORDER.filter((b) => b === '全部' || counts.has(b));
  }, [museums]);

  const hasActiveFilters =
    macro !== '全部' ||
    province !== '全部' ||
    grade !== '全部' ||
    category !== '全部' ||
    statusFilter !== '全部' ||
    query.trim().length > 0;

  const resetAllFilters = () => {
    setMacro('全部');
    setProvince('全部');
    setGrade('全部');
    setCategory('全部');
    setStatusFilter('全部');
    setQuery('');
    setLimit(90);
  };

  const filtered = useMemo(() => {
    return museums.filter((m) => {
      if (macro !== '全部' && m.macro_region !== macro) return false;
      if (province !== '全部' && m.province !== province) return false;
      if (grade === '国家一级' && m.grade !== '国家一级') return false;
      if (grade === '3D地标复刻' && !m.is_replica_landmark) return false;
      if (category !== '全部' && m.category !== category) return false;
      if (statusFilter !== '全部' && normalizeStatusBucket(m.status) !== statusFilter) return false;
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

  const visitProvinceCount = useMemo(() => {
    return new Set(visitMuseums.map((m) => m.province || m.district)).size;
  }, [visitMuseums]);

  const visitFirstGradeCount = useMemo(() => {
    return visitMuseums.filter((m) => m.grade === '国家一级').length;
  }, [visitMuseums]);

  const handleRowPointer = (m: MuseumRecord, idx: number, e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return;
    if (typeof window === 'undefined' || window.innerWidth < 900) return;
    setHoveredRowId(m.id);
    if (!m.image_url || brokenImages.has(m.id)) {
      setHoveredInfo(null);
      return;
    }
    const previewW = 280;
    const previewH = 290;
    const offset = 24;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let x = e.clientX + offset;
    if (x + previewW > vw - 18) {
      x = e.clientX - previewW - offset;
    }
    if (x < 12) x = 12;
    let y = e.clientY - 72;
    if (y + previewH > vh - 58) y = vh - previewH - 58;
    if (y < 84) y = 84;
    setHoveredInfo({ museum: m, index: idx, x, y });
  };

  const handleTableLeave = () => {
    setHoveredRowId(null);
    setHoveredInfo(null);
  };

  const markImageBroken = (id: string) => {
    setBrokenImages((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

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
            <strong>{dataset?.stats.landmark_models ?? 32}</strong> 座 3D 地标复刻）。
          </p>
        </div>

        <div className="archive-header-actions">
          <div className="archive-search-box">
            <Search size={14} strokeWidth={1.3} />
            <input
              type="text"
              placeholder="循馆名、省邑、器物或建筑师寻访..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setLimit(90);
              }}
            />
          </div>
          <button
            type="button"
            className={`visit-list-trigger ${visitMuseums.length > 0 ? 'has-items' : ''}`}
            onClick={() => {
              handleTableLeave();
              setVisitDrawerOpen(true);
            }}
            title="打开个人案头参访单"
          >
            <Bookmark size={13} strokeWidth={1.4} />
            <span>案头参访单</span>
            <span className="visit-count-pill">{visitMuseums.length}</span>
          </button>
        </div>
      </header>

      <div className="archive-toolbar">
        <div className="toolbar-group">
          {MACRO_TABS.map((mt) => (
            <button
              key={mt}
              type="button"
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
                  style={{ background: MACRO_COLORS[mt]?.hex || '#9e3d30' }}
                />
              )}
              {mt}
            </button>
          ))}
        </div>

        <div className="toolbar-right">
          <span
            className={`archive-count-badge ${hasActiveFilters ? 'is-filtered' : ''}`}
            aria-live="polite"
          >
            共 <strong>{museums.length}</strong> · 呈献 <strong>{filtered.length}</strong> 处
          </span>

          <button
            type="button"
            className="archive-reset-btn"
            onClick={resetAllFilters}
            disabled={!hasActiveFilters}
            title="清除所有筛选与检索词"
          >
            <RotateCcw size={12} strokeWidth={1.5} />
            <span>一键重置筛选</span>
          </button>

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
              type="button"
              className={viewMode === 'index' ? 'active' : ''}
              onClick={() => {
                handleTableLeave();
                setViewMode('index');
              }}
              title="铜版名录"
            >
              <List size={14} strokeWidth={1.4} />
            </button>
            <button
              type="button"
              className={viewMode === 'plates' ? 'active' : ''}
              onClick={() => {
                handleTableLeave();
                setViewMode('plates');
              }}
              title="图版画卷"
            >
              <LayoutGrid size={14} strokeWidth={1.4} />
            </button>
            <button
              type="button"
              className={viewMode === 'timeline' ? 'active' : ''}
              onClick={() => {
                handleTableLeave();
                setViewMode('timeline');
              }}
              title="建馆年表"
            >
              <Clock size={14} strokeWidth={1.4} />
            </button>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="archive-empty-state">
          <div className="tracked-label">NO RECORD FOUND</div>
          <p>此卷未载所寻之处，不妨移步邻省或另择门类。</p>
          <button type="button" className="ink-button" onClick={resetAllFilters}>
            <RotateCcw size={13} strokeWidth={1.4} />
            <span>一键重置筛选</span>
          </button>
        </div>
      ) : (
        <>
          {/* VIEW 1: Fine-press Index Ledger with ink-bleed focus & floating thumbnail slip */}
          {viewMode === 'index' && (
            <div className="archive-table-wrap">
              <table
                className={`archive-table ${hoveredRowId ? 'has-hover' : ''}`}
                onMouseLeave={handleTableLeave}
                onPointerLeave={handleTableLeave}
              >
                <thead>
                  <tr>
                    <th>编号</th>
                    <th>馆名 / 原名</th>
                    <th>省区 / 分区</th>
                    <th>类型与等级</th>
                    <th>建馆年份</th>
                    <th>状态</th>
                    <th>案头 / 档案</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleList.map((m, idx) => {
                    const saved = visitSet.has(m.id);
                    const isHovered = hoveredRowId === m.id;
                    const statusBucket = normalizeStatusBucket(m.status);
                    const rawStatus = (m.status || '').trim();
                    const hasExtendedNote = Boolean(rawStatus && rawStatus !== statusBucket);
                    return (
                      <tr
                        key={m.id}
                        className={isHovered ? 'is-hovered' : ''}
                        onClick={() => {
                          handleTableLeave();
                          onSelectMuseum(m);
                        }}
                        onPointerEnter={(e) => handleRowPointer(m, idx, e)}
                        onPointerMove={(e) => handleRowPointer(m, idx, e)}
                      >
                        <td className="mono-cell">{String(idx + 1).padStart(3, '0')}</td>
                        <td>
                          <div className="tbl-name-row">
                            <span className="tbl-name">{m.name_zh}</span>
                            {m.is_replica_landmark && (
                              <span className="landmark-star">★ 3D地标</span>
                            )}
                            {m.image_url && <span className="has-photo-dot" title="含核验实景图" />}
                          </div>
                          {m.name_en && <div className="tbl-en">{m.name_en}</div>}
                        </td>
                        <td>
                          <div className="tbl-region">
                            <span
                              className="region-dot"
                              style={{ background: MACRO_COLORS[m.macro_region]?.hex || '#9e3d30' }}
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
                        <td className="mono-cell">{m.founded_year || '年代待考'}</td>
                        <td>
                          <span
                            className={`status-pill ${statusBucket === '开放中' ? 'open' : 'other'}`}
                            title={rawStatus || '待核实'}
                            style={{
                              ...getStatusPillStyle(statusBucket),
                              cursor: hasExtendedNote ? 'help' : undefined,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {statusBucket}
                            {hasExtendedNote && (
                              <span
                                aria-hidden="true"
                                style={{
                                  marginLeft: 2,
                                  color: 'var(--cinnabar)',
                                  opacity: 0.78,
                                  fontWeight: 600,
                                  verticalAlign: 'super',
                                  fontSize: '0.78em',
                                  lineHeight: 0,
                                }}
                              >
                                *
                              </span>
                            )}
                          </span>
                        </td>
                        <td onClick={(e) => e.stopPropagation()}>
                          <div className="tbl-actions">
                            <button
                              type="button"
                              className={`visit-mini-btn ${saved ? 'saved' : ''}`}
                              onClick={() => toggleVisit(m.id)}
                              title={saved ? '移出案头参访单' : '收入案头参访单'}
                            >
                              {saved ? (
                                <>
                                  <BookmarkCheck size={12} strokeWidth={1.6} />
                                  <span>已收</span>
                                </>
                              ) : (
                                <>
                                  <Bookmark size={12} strokeWidth={1.4} />
                                  <span>收案头</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              className="cinnabar-mini"
                              onClick={() => onSelectMuseum(m)}
                            >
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
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* VIEW 2: Editorial Plates Grid (Uniform 172px Passe-Partout gallery wall) */}
          {viewMode === 'plates' && (
            <div className="plates-grid" style={{ alignItems: 'stretch' }}>
              {visibleList.map((m, idx) => {
                const saved = visitSet.has(m.id);
                const hasPhoto = Boolean(m.image_url) && !brokenImages.has(m.id);
                const macroColor = MACRO_COLORS[m.macro_region] || {
                  hex: '#9e3d30',
                  wash: '#efe4d8',
                };
                const plateNo = `PL.${String(idx + 1).padStart(3, '0')}`;
                return (
                  <article
                    key={m.id}
                    className={`plate-card ${hasPhoto ? 'has-photo' : 'is-typographic'}`}
                    style={{ display: 'flex', flexDirection: 'column', height: '100%' }}
                    onClick={() => onSelectMuseum(m)}
                  >
                    <div className="plate-passe-partout">
                      {hasPhoto ? (
                        <>
                          <img
                            src={resolveAssetUrl(m.image_url!)}
                            alt={m.name_zh}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            style={{ width: '100%', height: 172, objectFit: 'cover' }}
                            onError={() => markImageBroken(m.id)}
                          />
                          <div className="plate-thumb-overlay">
                            <span>
                              {plateNo} · {m.province}
                            </span>
                            {m.is_replica_landmark && (
                              <span className="landmark-star">★ 3D复刻</span>
                            )}
                          </div>
                        </>
                      ) : (
                        <div
                          aria-label={`${m.name_zh} 馆藏型制图版`}
                          style={{
                            position: 'relative',
                            height: 172,
                            width: '100%',
                            boxSizing: 'border-box',
                            overflow: 'hidden',
                            background: `linear-gradient(155deg, #fcfaf4 0%, ${macroColor.wash} 100%)`,
                            border: `1px solid ${macroColor.hex}38`,
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            padding: '13px 14px 11px',
                          }}
                        >
                          {/* Double hairline inner framing */}
                          <span
                            aria-hidden="true"
                            style={{
                              position: 'absolute',
                              inset: 5,
                              border: '1px solid var(--ink-hairline)',
                              pointerEvents: 'none',
                            }}
                          />
                          {/* Quiet serif province seal watermark */}
                          <span
                            aria-hidden="true"
                            style={{
                              position: 'absolute',
                              right: 12,
                              bottom: 24,
                              fontFamily: 'var(--font-serif-cn)',
                              fontSize: 42,
                              lineHeight: 1,
                              color: macroColor.hex,
                              opacity: 0.13,
                              fontWeight: 500,
                              pointerEvents: 'none',
                              userSelect: 'none',
                            }}
                          >
                            {getProvinceSeal(m)}
                          </span>
                          {/* Top catalog tag row */}
                          <div
                            style={{
                              position: 'relative',
                              zIndex: 1,
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 8,
                            }}
                          >
                            <span
                              style={{
                                fontFamily: 'var(--font-mono)',
                                fontSize: 9.5,
                                letterSpacing: '0.14em',
                                color: 'var(--cinnabar)',
                              }}
                            >
                              {plateNo}
                            </span>
                            {m.is_replica_landmark ? (
                              <span
                                className="landmark-star"
                                style={{
                                  fontSize: 9.5,
                                  padding: '1px 5px',
                                  border: `1px solid ${macroColor.hex}44`,
                                  background: 'rgba(252, 250, 244, 0.8)',
                                }}
                              >
                                ★ 3D
                              </span>
                            ) : (
                              <span
                                style={{
                                  fontSize: 9.5,
                                  letterSpacing: '0.14em',
                                  color: macroColor.hex,
                                  opacity: 0.78,
                                }}
                              >
                                {getShortProvinceLabel(m)}
                              </span>
                            )}
                          </div>
                          {/* Center architectural typology elevation SVG */}
                          <div
                            style={{
                              position: 'relative',
                              zIndex: 1,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flex: 1,
                            }}
                          >
                            {renderTypologySilhouette(m, macroColor.hex)}
                          </div>
                          {/* Footer founded year / grade rule */}
                          <div
                            style={{
                              position: 'relative',
                              zIndex: 1,
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'baseline',
                              borderTop: '1px dashed var(--ink-hairline)',
                              paddingTop: 5,
                              fontSize: 10.5,
                              color: 'var(--ink-muted)',
                            }}
                          >
                            <span
                              style={{
                                fontFamily: 'var(--font-serif-cn)',
                                fontSize: 10.5,
                                letterSpacing: '0.06em',
                              }}
                            >
                              {m.founded_year ? `建于 ${m.founded_year}` : '年代待考'}
                            </span>
                            <span
                              style={{
                                fontSize: 9.5,
                                letterSpacing: '0.08em',
                                color: m.grade === '国家一级' ? 'var(--cinnabar)' : 'var(--ink-muted)',
                                opacity: m.grade === '国家一级' ? 0.88 : 0.72,
                              }}
                            >
                              {m.grade === '国家一级' ? '国家一级' : m.category}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                    <div
                      className="plate-card-body"
                      style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
                    >
                      <div className="plate-card-meta-row">
                        <div className="plate-card-meta">
                          <span
                            className="region-dot"
                            style={{ background: MACRO_COLORS[m.macro_region]?.hex || '#9e3d30' }}
                          />
                          <span>{m.district || m.province}</span>
                          <span>·</span>
                          <span>{m.category}</span>
                        </div>
                        <button
                          type="button"
                          className={`visit-card-btn ${saved ? 'saved' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleVisit(m.id);
                          }}
                          title={saved ? '移出案头参访单' : '收入案头参访单'}
                          aria-label={saved ? `将${m.name_zh}移出参访单` : `将${m.name_zh}收入参访单`}
                        >
                          {saved ? (
                            <BookmarkCheck size={13} strokeWidth={1.6} />
                          ) : (
                            <Bookmark size={13} strokeWidth={1.4} />
                          )}
                        </button>
                      </div>
                      <h3 className="plate-card-title">{m.name_zh}</h3>
                      <p className="plate-card-desc">{m.summary}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* VIEW 3: Chronology Timeline */}
          {viewMode === 'timeline' && (
            <div className="timeline-list">
              {visibleList.map((m) => {
                const saved = visitSet.has(m.id);
                return (
                  <div key={m.id} className="timeline-row" onClick={() => onSelectMuseum(m)}>
                    <div className="timeline-year">{m.founded_year || '年代待考'}</div>
                    <div className="timeline-axis">
                      <span
                        className="region-dot"
                        style={{ background: MACRO_COLORS[m.macro_region]?.hex || '#9e3d30' }}
                      />
                    </div>
                    <div className="timeline-content">
                      <div className="timeline-head-row">
                        <div className="timeline-head">
                          <strong>{m.name_zh}</strong>
                          <span className="timeline-dist">
                            {m.province} · {m.category}
                            {m.grade === '国家一级' ? ' · 国家一级' : ''}
                          </span>
                        </div>
                        <button
                          type="button"
                          className={`visit-mini-btn ${saved ? 'saved' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleVisit(m.id);
                          }}
                        >
                          {saved ? (
                            <>
                              <BookmarkCheck size={12} strokeWidth={1.6} />
                              <span>已收</span>
                            </>
                          ) : (
                            <>
                              <Bookmark size={12} strokeWidth={1.4} />
                              <span>收案头</span>
                            </>
                          )}
                        </button>
                      </div>
                      <p>{m.summary}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {filtered.length > limit && (
        <div className="load-more-wrap">
          <button type="button" className="ink-button" onClick={() => setLimit((n) => n + 90)}>
            续展下卷（已显示 {visibleList.length} / {filtered.length} 座）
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

      {/* Floating Passe-Partout Hover Preview Slip (Index Ledger, desktop >= 900px non-touch) */}
      {hoveredInfo && hoveredInfo.museum.image_url && (
        <aside
          className="archive-hover-preview"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            zIndex: 620,
            pointerEvents: 'none',
            transform: `translate3d(${hoveredInfo.x}px, ${hoveredInfo.y}px, 0)`,
          }}
          aria-hidden="true"
        >
          <div className="ahp-mat">
            <img
              src={resolveAssetUrl(hoveredInfo.museum.image_url)}
              alt=""
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="ahp-body">
            <div className="ahp-meta">
              <span>PL.{String(hoveredInfo.index + 1).padStart(3, '0')}</span>
              <span>·</span>
              <span>{hoveredInfo.museum.province || hoveredInfo.museum.district}</span>
            </div>
            <div className="ahp-title">{hoveredInfo.museum.name_zh}</div>
            <p className="ahp-summary">{hoveredInfo.museum.summary}</p>
          </div>
        </aside>
      )}

      {/* Visit List Slide-over Drawer ("案头参访单") */}
      {visitDrawerOpen && (
        <div
          className="visit-drawer-backdrop"
          onClick={() => setVisitDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="案头参访单"
        >
          <aside className="visit-drawer" onClick={(e) => e.stopPropagation()}>
            <header className="visit-drawer-head">
              <div>
                <div className="tracked-label">ITINÉRAIRE PERSONNEL · 私人行程</div>
                <h3>案头参访单</h3>
                <p className="visit-drawer-stats">
                  已暂存 <strong>{visitMuseums.length}</strong> 座 · 跨{' '}
                  <strong>{visitProvinceCount}</strong> 省区
                  {visitFirstGradeCount > 0 && (
                    <>
                      {' '}
                      · 国家一级 <strong>{visitFirstGradeCount}</strong> 座
                    </>
                  )}
                </p>
              </div>
              <button
                type="button"
                className="visit-close-btn"
                onClick={() => setVisitDrawerOpen(false)}
                aria-label="合上参访单"
              >
                <X size={18} strokeWidth={1.3} />
              </button>
            </header>

            <div className="visit-drawer-actions">
              <button
                type="button"
                className={`visit-copy-btn ${copied ? 'is-copied' : ''}`}
                disabled={visitMuseums.length === 0}
                onClick={handleCopyItinerary}
              >
                {copied ? <Check size={14} strokeWidth={1.8} /> : <Copy size={14} strokeWidth={1.4} />}
                <span>{copied ? '已复制排版行程单' : '一键复制参访行程单'}</span>
              </button>
              {visitMuseums.length > 0 && (
                <button
                  type="button"
                  className="visit-clear-btn"
                  onClick={clearVisitList}
                >
                  <Trash2 size={12} strokeWidth={1.4} />
                  <span>清空</span>
                </button>
              )}
            </div>

            <div className="visit-drawer-list">
              {visitMuseums.length === 0 ? (
                <div className="visit-empty">
                  <Bookmark size={22} strokeWidth={1.1} />
                  <p>案头尚无收藏馆舍。</p>
                  <span>
                    在名录、画卷或年表中轻点「收案头」，即可将心仪馆舍收拢于此，生成可复制的参访行程单。
                  </span>
                </div>
              ) : (
                visitMuseums.map((m, idx) => (
                  <div key={m.id} className="visit-item">
                    <button
                      type="button"
                      className="visit-item-main"
                      onClick={() => {
                        setVisitDrawerOpen(false);
                        onSelectMuseum(m);
                      }}
                    >
                      {m.image_url ? (
                        <div className="visit-item-thumb">
                          <img
                            src={resolveAssetUrl(m.image_url)}
                            alt={m.name_zh}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      ) : (
                        <div className="visit-item-thumb is-no">
                          <span>{String(idx + 1).padStart(2, '0')}</span>
                        </div>
                      )}
                      <div className="visit-item-info">
                        <div className="visit-item-meta">
                          <span
                            className="region-dot"
                            style={{ background: MACRO_COLORS[m.macro_region]?.hex || '#9e3d30' }}
                          />
                          <span>{m.province || m.district}</span>
                          <span>·</span>
                          <span>{m.category}</span>
                        </div>
                        <strong>{m.name_zh}</strong>
                        <div className="visit-item-sub">
                          <span>{m.founded_year || '年代待考'}</span>
                          {m.grade === '国家一级' && <span> · 国家一级</span>}
                          {m.opening_hours && (
                            <span className="visit-item-addr">
                              <MapPin size={10} /> {m.opening_hours.slice(0, 26)}
                              {m.opening_hours.length > 26 ? '…' : ''}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      className="visit-remove-btn"
                      onClick={() => toggleVisit(m.id)}
                      title="移出参访单"
                      aria-label={`移出${m.name_zh}`}
                    >
                      <X size={14} strokeWidth={1.4} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
