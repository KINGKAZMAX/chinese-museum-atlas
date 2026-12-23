import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, ArrowUpRight } from 'lucide-react';
import { AtlasDataset, AtlasFocusMode, MuseumRecord } from '../types/museum';
import { drawCopperplatePlate } from '../utils/etchingTexture';
import { MACRO_COLORS } from '../utils/geo';
import { resolveAssetUrl } from '../utils/assetUrl';

interface ChaptersViewProps {
  dataset: AtlasDataset | null;
  onJumpAtlas: (focus: AtlasFocusMode) => void;
  onSelectMuseum: (museum: MuseumRecord) => void;
}

interface ChapterDef {
  id: string;
  anchorLabel: string;
  roman: string;
  eyebrow: string;
  title: string;
  body: string;
  macros: string[];
  jumpFocus: AtlasFocusMode;
  jumpLabel: string;
  plateSeed: number;
  plateTint: 'hk' | 'mo' | 'tw' | 'warm';
  plateLabel: string;
  accentHex: string;
  featuredIds: string[];
}

const CHAPTER_DEFS: ChapterDef[] = [
  {
    id: 'chapter-1',
    anchorLabel: '卷一 北地',
    roman: 'CHAPITRE I',
    eyebrow: 'CHAPITRE I · 华北 · 东北',
    title: '北地宫阙与黑土工业：中轴礼制到边疆铁脉',
    body: '以北京故宫博物院与中国国家博物馆为中枢，北连天津国家海洋博物馆、山西青铜与云冈石窟、内蒙古草原青铜文明，东贯沈阳故宫、辽宁省博、伪满皇宫与哈尔滨工业遗址——铺展出一条雄浑厚重的北方建筑与国史长卷。',
    macros: ['华北', '东北'],
    jumpFocus: '华北',
    jumpLabel: '潜入华北三维舆图',
    plateSeed: 1420,
    plateTint: 'mo',
    plateLabel: '卷一 · 宫墙朱与松烟青',
    accentHex: MACRO_COLORS['华北'].hex,
    featuredIds: ['bj-palace-museum', 'ln-shenyang-palace-museum'],
  },
  {
    id: 'chapter-2',
    anchorLabel: '卷二 江河',
    roman: 'CHAPITRE II',
    eyebrow: 'CHAPITRE II · 华东 · 华中',
    title: '江南秘色与中原礼器：从商周殷墟到瓷都窑拱',
    body: '中原河南博物院与安阳殷墟新馆守望华夏文明原点，长江中游湖南马王堆与湖北编钟交相辉映；顺流而下至南京博物院、苏州博物馆粉墙黛瓦、上海博物馆天圆地方及东馆、浙江良渚与景德镇双曲红砖御窑——构筑中国博物馆密度最高的江河文化走廊。',
    macros: ['华东', '华中'],
    jumpFocus: '华东',
    jumpLabel: '潜入华东三维舆图',
    plateSeed: 1936,
    plateTint: 'hk',
    plateLabel: '卷二 · 天青釉与中原赭',
    accentHex: MACRO_COLORS['华东'].hex,
    featuredIds: ['js-suzhou-museum', 'henan-yinxu-museum-new'],
  },
  {
    id: 'chapter-3',
    anchorLabel: '卷三 西域',
    roman: 'CHAPITRE III',
    eyebrow: 'CHAPITRE III · 西南 · 西北',
    title: '巴蜀青铜与丝路大漠：从雪域高原到秦汉敦煌',
    body: '三星堆新馆的青铜之眼与金沙太阳神鸟唤醒古蜀奇想，重庆三峡与西藏博物馆新馆绵延西南山河；向西北穿过秦岭，陕西历史博物馆秦汉馆、兵马俑、甘肃简牍、敦煌莫高窟数字展示中心、西夏陵与新疆博物馆串联起绵延万里的丝绸之路。',
    macros: ['西南', '西北'],
    jumpFocus: '西南',
    jumpLabel: '潜入西南三维舆图',
    plateSeed: 1974,
    plateTint: 'warm',
    plateLabel: '卷三 · 青铜翠与敦煌沙',
    accentHex: MACRO_COLORS['西北'].hex,
    featuredIds: ['sc-sanxingdui-museum', 'gs-dunhuang-academy-mogao'],
  },
  {
    id: 'chapter-4',
    anchorLabel: '卷四 海潮',
    roman: 'CHAPITRE IV',
    eyebrow: 'CHAPITRE IV · 华南 · 港澳台',
    title: '岭南海洋与海峡群岛：珠江口世遗至蓬莱双院',
    body: '自广州白鹅潭与「月光宝盒」广东省博物馆出发，跨海抵达南海博物馆、香港西九文化区（M+、香港故宫）与澳门大炮台及保利美高梅博物馆，再随黑潮北上台湾全岛二十二县市与澎湖金门马祖——呈现中华文化面向太平洋与世界的最活跃窗口。',
    macros: ['华南', '港澳台'],
    jumpFocus: 'hong_kong',
    jumpLabel: '潜入港澳台精细海图',
    plateSeed: 2022,
    plateTint: 'tw',
    plateLabel: '卷四 · 维港青与蓬莱黛',
    accentHex: MACRO_COLORS['华南'].hex,
    featuredIds: ['gd-provincial-museum', 'hk-palace-museum'],
  },
];

const NAV_ANCHORS = [
  ...CHAPTER_DEFS.map((c) => ({ id: c.id, label: c.anchorLabel, color: c.accentHex })),
  { id: 'chapter-stats', label: '统计图谱', color: '#9e3d30' },
];

const MINERAL_LEGEND = ['华北', '东北', '华东', '华中', '华南', '西南', '西北', '港澳台'];

const ChapterPlate: React.FC<{ seed: number; tint: 'hk' | 'mo' | 'tw' | 'warm'; label: string }> = ({
  seed,
  tint,
  label,
}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const draw = () => {
      if (!ref.current) return;
      const rect = ref.current.parentElement?.getBoundingClientRect();
      drawCopperplatePlate(ref.current, rect?.width || 300, rect?.height || 400, seed, tint);
    };
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [seed, tint]);

  return (
    <div className="chapter-plate">
      <canvas ref={ref} />
      <div className="chapter-plate-label">{label}</div>
    </div>
  );
};

const shortMuseumName = (name: string) => {
  const paren = name.indexOf('（');
  return paren > 4 ? name.slice(0, paren) : name;
};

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
  return (
    <svg
      viewBox="0 0 180 68"
      width="118"
      height="44"
      aria-hidden="true"
      style={{ display: 'block', overflow: 'visible' }}
    >
      <line x1="12" y1="58" x2="168" y2="58" stroke={hex} strokeOpacity="0.28" strokeWidth="0.9" />
      {variant === 'coastal' && (
        <g stroke={hex} strokeOpacity="0.52" strokeWidth="1.05" fill={hex} fillOpacity="0.09">
          <path d="M24 58 L24 41 Q58 21 90 36 T156 32 L156 58 Z" />
          <path d="M36 44 Q64 31 92 42 T146 39" fill="none" strokeOpacity="0.34" strokeWidth="0.8" />
          <line x1="118" y1="14" x2="118" y2="36" strokeWidth="1" />
          <path d="M118 14 L132 25 L118 29" fill={hex} fillOpacity="0.14" />
          <path d="M26 63 Q48 60 70 63 T114 63 T154 63" fill="none" strokeOpacity="0.25" strokeWidth="0.8" />
        </g>
      )}
      {variant === 'colonial' && (
        <g stroke={hex} strokeOpacity="0.52" strokeWidth="1.05" fill={hex} fillOpacity="0.08">
          <polygon points="44,30 90,12 136,30" />
          <rect x="34" y="30" width="112" height="28" />
          <path d="M52 58 L52 44 A6 6 0 0 1 64 44 L64 58 M84 58 L84 42 A6 6 0 0 1 96 42 L96 58 M116 58 L116 44 A6 6 0 0 1 128 44 L128 58" fill="none" />
          <line x1="44" y1="36" x2="136" y2="36" strokeOpacity="0.3" strokeWidth="0.8" />
        </g>
      )}
      {variant === 'industrial' && (
        <g stroke={hex} strokeOpacity="0.52" strokeWidth="1.05" fill={hex} fillOpacity="0.08">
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
        <g stroke={hex} strokeOpacity="0.52" strokeWidth="1.05" fill={hex} fillOpacity="0.08">
          <rect x="28" y="38" width="124" height="20" />
          <rect x="66" y="28" width="48" height="10" />
          <path d="M70 28 A20 20 0 0 1 110 28 Z" />
          <line x1="90" y1="4" x2="90" y2="8" />
          <line x1="90" y1="8" x2="90" y2="28" strokeOpacity="0.3" strokeWidth="0.7" />
          <path d="M40 58 L40 44 M52 58 L52 44 M78 58 L78 44 M90 58 L90 44 M102 58 L102 44 M128 58 L128 44 M140 58 L140 44" fill="none" strokeOpacity="0.4" strokeWidth="0.85" />
        </g>
      )}
      {variant === 'modern' && (
        <g stroke={hex} strokeOpacity="0.52" strokeWidth="1.05" fill={hex} fillOpacity="0.08">
          <rect x="30" y="34" width="66" height="24" />
          <rect x="68" y="18" width="80" height="20" />
          <rect x="112" y="38" width="32" height="20" />
          <line x1="42" y1="34" x2="42" y2="58" strokeOpacity="0.3" strokeWidth="0.8" />
          <line x1="80" y1="24" x2="138" y2="24" strokeOpacity="0.32" strokeWidth="0.8" />
          <line x1="80" y1="30" x2="138" y2="30" strokeOpacity="0.32" strokeWidth="0.8" />
        </g>
      )}
      {variant === 'pavilion' && (
        <g stroke={hex} strokeOpacity="0.52" strokeWidth="1.05" fill={hex} fillOpacity="0.08">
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

export const ChaptersView: React.FC<ChaptersViewProps> = ({
  dataset,
  onJumpAtlas,
  onSelectMuseum,
}) => {
  const museums = dataset?.museums ?? [];
  const [activeAnchor, setActiveAnchor] = useState<string>('chapter-1');
  const [expandedProvince, setExpandedProvince] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Set<string>>(() => new Set());

  const markImageBroken = (id: string) => {
    setBrokenImages((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  // Track active chapter while scrolling
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const ids = NAV_ANCHORS.map((a) => a.id);
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveAnchor(visible[0].target.id);
        }
      },
      {
        rootMargin: '-120px 0px -48% 0px',
        threshold: [0.1, 0.35, 0.6],
      }
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    setActiveAnchor(id);
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };

  // Pick featured double-matted real museum photos per chapter
  const chapterMedia = useMemo(() => {
    const map: Record<string, { photos: MuseumRecord[]; chips: MuseumRecord[] }> = {};
    CHAPTER_DEFS.forEach((ch) => {
      const pool = museums.filter((m) => ch.macros.includes(m.macro_region));
      const picked: MuseumRecord[] = [];
      ch.featuredIds.forEach((fid) => {
        const found = pool.find((m) => m.id === fid && m.image_url);
        if (found) picked.push(found);
      });
      if (picked.length < 2) {
        const fallback = pool.filter(
          (m) => m.image_url && !picked.some((p) => p.id === m.id)
        );
        picked.push(...fallback.slice(0, 2 - picked.length));
      }
      const chips = [...pool]
        .sort((a, b) => {
          const score = (m: MuseumRecord) =>
            (m.is_replica_landmark ? 4 : 0) +
            (m.grade === '国家一级' ? 2 : 0) +
            (m.image_url ? 1 : 0);
          return score(b) - score(a);
        })
        .slice(0, 6);
      map[ch.id] = { photos: picked.slice(0, 2), chips };
    });
    return map;
  }, [museums]);

  // Founding decade histogram
  const decadeBuckets = useMemo(() => {
    const buckets = [
      { label: '1950前', count: 0 },
      { label: '1950s–70s', count: 0 },
      { label: '1980s', count: 0 },
      { label: '1990s', count: 0 },
      { label: '2000s', count: 0 },
      { label: '2010s', count: 0 },
      { label: '2020s', count: 0 },
    ];
    museums.forEach((m) => {
      const match = String(m.founded_year || '').match(/\d{4}/);
      if (!match) return;
      const y = parseInt(match[0], 10);
      if (y < 1950) buckets[0].count++;
      else if (y < 1980) buckets[1].count++;
      else if (y < 1990) buckets[2].count++;
      else if (y < 2000) buckets[3].count++;
      else if (y < 2010) buckets[4].count++;
      else if (y < 2020) buckets[5].count++;
      else buckets[6].count++;
    });
    return buckets;
  }, [museums]);

  const maxDecade = Math.max(1, ...decadeBuckets.map((b) => b.count));

  // 34-province museum density stats
  const provinceStats = useMemo(() => {
    const grouped = new Map<string, { province: string; macro: string; count: number; items: MuseumRecord[] }>();
    museums.forEach((m) => {
      const p = m.province || m.district || '未标注';
      if (!grouped.has(p)) {
        grouped.set(p, {
          province: p,
          macro: m.macro_region || '华北',
          count: 0,
          items: [],
        });
      }
      const entry = grouped.get(p)!;
      entry.count += 1;
      entry.items.push(m);
    });
    return Array.from(grouped.values()).sort((a, b) => b.count - a.count || a.province.localeCompare(b.province, 'zh-CN'));
  }, [museums]);

  const maxProvCount = Math.max(1, ...provinceStats.map((p) => p.count));
  const totalMuseums = Math.max(1, museums.length);

  const getRepresentativeMuseums = (items: MuseumRecord[]) => {
    return [...items]
      .sort((a, b) => {
        const score = (m: MuseumRecord) =>
          (m.is_replica_landmark ? 6 : 0) +
          (m.image_url ? 3 : 0) +
          (m.grade === '国家一级' ? 2 : 0) +
          (m.featured ? 1 : 0);
        return score(b) - score(a);
      })
      .slice(0, 6);
  };

  const getAtlasFocusForMacro = (macro: string, province: string): AtlasFocusMode => {
    if (province.includes('香港')) return 'hong_kong';
    if (province.includes('澳门')) return 'macau';
    if (province.includes('台湾')) return 'taiwan';
    const valid: AtlasFocusMode[] = ['华北', '东北', '华东', '华中', '华南', '西南', '西北'];
    return valid.includes(macro as AtlasFocusMode) ? (macro as AtlasFocusMode) : 'china';
  };

  return (
    <div className="chapters-page">
      {/* Sticky Exhibition Handscroll Anchor Navigation */}
      <nav className="chapters-sticky-nav" aria-label="卷册章节锚点">
        <div className="chapters-sticky-inner">
          {NAV_ANCHORS.map((anchor, idx) => (
            <React.Fragment key={anchor.id}>
              <button
                type="button"
                className={`chapter-anchor-btn ${activeAnchor === anchor.id ? 'active' : ''}`}
                onClick={() => scrollToSection(anchor.id)}
              >
                <span className="anchor-dot" style={{ background: anchor.color }} />
                <span>{anchor.label}</span>
              </button>
              {idx < NAV_ANCHORS.length - 1 && (
                <span className="chapter-anchor-sep" aria-hidden="true">
                  ·
                </span>
              )}
            </React.Fragment>
          ))}
        </div>
      </nav>

      <header className="chapters-hero">
        <div className="tracked-label">MONOGRAPH · TERROIR CULTUREL DE CHINE</div>
        <h2 className="chapters-main-title">华夏文脉卷册</h2>
        <p className="chapters-lead">
          效法十五世纪风土舆图「以山川地质述说人文」的叙事方法，本志将全中国三十四个省级行政区的数百座真实博物馆编织为四大矿物色彩卷册——自宫墙朱与松烟青，行至天青釉、敦煌沙与维港石青。
        </p>
      </header>

      {/* Four Curated Chapters with Copperplate + Double-Matted Passe-Partout Real Photos */}
      {CHAPTER_DEFS.map((ch, idx) => {
        const isReverse = idx % 2 === 1;
        const { photos, chips } = chapterMedia[ch.id] ?? { photos: [], chips: [] };
        return (
          <article
            key={ch.id}
            id={ch.id}
            className={`chapter-band chapter-scroll-target ${isReverse ? 'reverse' : ''}`}
          >
            <div className="chapter-media-stage">
              <ChapterPlate seed={ch.plateSeed} tint={ch.plateTint} label={ch.plateLabel} />

              {photos.length > 0 && (
                <div className="chapter-photo-column" aria-label={`${ch.anchorLabel}实景馆舍装裱图版`}>
                  {photos.map((m, pIdx) => (
                    <figure
                      key={m.id}
                      className={`chapter-photo-mat ${pIdx === 0 ? 'is-primary' : 'is-companion'}`}
                      onClick={() => onSelectMuseum(m)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectMuseum(m);
                        }
                      }}
                    >
                      <span className="mat-corner tl" aria-hidden="true" />
                      <span className="mat-corner tr" aria-hidden="true" />
                      <span className="mat-corner bl" aria-hidden="true" />
                      <span className="mat-corner br" aria-hidden="true" />
                      <div className="mat-outer">
                        <div className="mat-inner">
                          <img
                            src={resolveAssetUrl(m.image_url)}
                            alt={m.name_zh}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      </div>
                      <figcaption className="mat-caption">
                        <div className="mat-cap-left">
                          <span className="mat-pl-no">
                            PL.{String(idx * 2 + pIdx + 1).padStart(2, '0')}
                          </span>
                          <span className="mat-cap-name">{shortMuseumName(m.name_zh)}</span>
                        </div>
                        <span className="mat-cap-cta">
                          {m.province} <ArrowUpRight size={11} strokeWidth={1.4} />
                        </span>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              )}
            </div>

            <div className="chapter-copy">
              <div className="tracked-label">{ch.eyebrow}</div>
              <h3>{ch.title}</h3>
              <p>{ch.body}</p>
              <div className="chapter-stat-line">
                {ch.macros.map((mc) => (
                  <span key={mc} className="chapter-stat-pair">
                    <span
                      className="region-dot"
                      style={{ background: MACRO_COLORS[mc]?.hex || '#9e3d30' }}
                    />
                    {mc}：<strong>{dataset?.stats.by_macro?.[mc] ?? 0}</strong> 座
                  </span>
                ))}
              </div>
              <div className="chapter-chips">
                {chips.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className="chapter-chip"
                    onClick={() => onSelectMuseum(m)}
                  >
                    {m.name_zh}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="cinnabar-link"
                onClick={() => onJumpAtlas(ch.jumpFocus)}
              >
                {ch.jumpLabel} <ArrowRight size={13} style={{ verticalAlign: 'middle' }} />
              </button>
            </div>
          </article>
        );
      })}

      {/* Statistical Monograph Section: Chronology Histogram + 34-Province Mineral Bar Chart */}
      <section id="chapter-stats" className="chapter-stats-section chapter-scroll-target">
        {/* Founding Decade Histogram */}
        <article className="chapter-histogram">
          <div className="tracked-label">CHRONOLOGIE · 1905 — 2026</div>
          <h3>全中国收录博物馆建馆年代分布</h3>
          <div className="hist-bars">
            {decadeBuckets.map((b) => (
              <div key={b.label} className="hist-col">
                <div className="hist-count">{b.count}</div>
                <div className="hist-bar-track">
                  <div
                    className="hist-bar-fill"
                    style={{ height: `${Math.max(4, (b.count / maxDecade) * 100)}%` }}
                  />
                </div>
                <div className="hist-label">{b.label}</div>
              </div>
            ))}
          </div>
        </article>

        {/* 34-Province Mineral Watercolor Horizontal Bar Chart */}
        <article className="province-density-card">
          <div className="province-density-head">
            <div>
              <div className="tracked-label">DENSITÉ PROVINCIALE · 34 RÉGIONS</div>
              <h3>全中国 34 省区博物馆密度图谱</h3>
              <p className="province-density-sub">
                以七色矿物颜料映射八大片区馆舍分布；点击任意省区行，即可展开该省代表性馆舍与直达档案。
              </p>
            </div>
            <div className="mineral-legend" aria-label="七色矿彩图例">
              {MINERAL_LEGEND.map((mc) => (
                <span key={mc} className="mineral-legend-item">
                  <span
                    className="region-dot"
                    style={{ background: MACRO_COLORS[mc]?.hex || '#9e3d30' }}
                  />
                  <span>{mc}</span>
                  <span className="ml-pigment">{MACRO_COLORS[mc]?.label}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="province-bar-list">
            {provinceStats.map((ps, rank) => {
              const colorHex = MACRO_COLORS[ps.macro]?.hex || '#9e3d30';
              const widthPct = Math.max(2, (ps.count / maxProvCount) * 100);
              const sharePct = ((ps.count / totalMuseums) * 100).toFixed(1);
              const isExpanded = expandedProvince === ps.province;
              const reps = isExpanded ? getRepresentativeMuseums(ps.items) : [];

              return (
                <div
                  key={ps.province}
                  className={`province-bar-item ${isExpanded ? 'is-expanded' : ''}`}
                >
                  <button
                    type="button"
                    className="province-bar-row"
                    onClick={() =>
                      setExpandedProvince((prev) => (prev === ps.province ? null : ps.province))
                    }
                    aria-expanded={isExpanded}
                  >
                    <span className="pb-rank">{String(rank + 1).padStart(2, '0')}</span>
                    <span className="pb-name">
                      <span className="region-dot" style={{ background: colorHex }} />
                      <span>{ps.province}</span>
                    </span>
                    <span className="pb-macro">{ps.macro}</span>
                    <span className="pb-track" aria-hidden="true">
                      <span
                        className="pb-fill"
                        style={{
                          width: `${widthPct}%`,
                          background: `linear-gradient(90deg, ${colorHex}2e 0%, ${colorHex}cc 100%)`,
                          borderRight: `2px solid ${colorHex}`,
                        }}
                      />
                    </span>
                    <span className="pb-count">{ps.count}</span>
                    <span className="pb-share">{sharePct}%</span>
                    <span className="pb-chevron" aria-hidden="true">
                      {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    </span>
                  </button>

                  {isExpanded && (
                    <div className="province-drawer" style={{ borderLeftColor: colorHex }}>
                      <div className="province-drawer-top">
                        <span className="pd-title">
                          {ps.province}代表馆舍（精选 {reps.length} / 收录 {ps.count} 座）
                        </span>
                        <button
                          type="button"
                          className="cinnabar-link pd-jump"
                          onClick={() => onJumpAtlas(getAtlasFocusForMacro(ps.macro, ps.province))}
                        >
                          在舆图中浏览 <ArrowRight size={12} style={{ verticalAlign: 'middle' }} />
                        </button>
                      </div>
                      <div className="province-rep-grid" style={{ alignItems: 'stretch' }}>
                        {reps.map((m) => {
                          const hasPhoto = Boolean(m.image_url) && !brokenImages.has(m.id);
                          const macroColor = MACRO_COLORS[m.macro_region] || {
                            hex: '#9e3d30',
                            wash: '#efe4d8',
                            label: '印泥朱',
                          };
                          return (
                            <button
                              key={m.id}
                              type="button"
                              className="province-rep-card"
                              style={{
                                display: 'flex',
                                flexDirection: 'column',
                                height: '100%',
                                boxSizing: 'border-box',
                              }}
                              onClick={() => onSelectMuseum(m)}
                            >
                              {hasPhoto ? (
                                <div className="rep-thumb">
                                  <img
                                    src={resolveAssetUrl(m.image_url)}
                                    alt={m.name_zh}
                                    loading="lazy"
                                    referrerPolicy="no-referrer"
                                    onError={() => markImageBroken(m.id)}
                                  />
                                </div>
                              ) : (
                                <div
                                  className="rep-thumb"
                                  aria-label={`${m.name_zh} 馆藏型制图版`}
                                  style={{
                                    position: 'relative',
                                    boxSizing: 'border-box',
                                    background: `linear-gradient(155deg, #fcfaf4 0%, ${macroColor.wash} 100%)`,
                                    border: `1px solid ${macroColor.hex}38`,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between',
                                    padding: '8px 10px 6px',
                                  }}
                                >
                                  <span
                                    aria-hidden="true"
                                    style={{
                                      position: 'absolute',
                                      inset: 3.5,
                                      border: '1px solid var(--ink-hairline)',
                                      pointerEvents: 'none',
                                    }}
                                  />
                                  <span
                                    aria-hidden="true"
                                    style={{
                                      position: 'absolute',
                                      right: 9,
                                      bottom: 18,
                                      fontFamily: 'var(--font-serif-cn)',
                                      fontSize: 32,
                                      lineHeight: 1,
                                      color: macroColor.hex,
                                      opacity: 0.14,
                                      fontWeight: 500,
                                      pointerEvents: 'none',
                                      userSelect: 'none',
                                    }}
                                  >
                                    {getProvinceSeal(m)}
                                  </span>
                                  <div
                                    style={{
                                      position: 'relative',
                                      zIndex: 1,
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center',
                                      gap: 6,
                                    }}
                                  >
                                    <span
                                      style={{
                                        fontSize: 8.5,
                                        letterSpacing: '0.14em',
                                        color: macroColor.hex,
                                        opacity: 0.86,
                                      }}
                                    >
                                      {getShortProvinceLabel(m)}
                                    </span>
                                    {m.is_replica_landmark ? (
                                      <span
                                        className="landmark-star"
                                        style={{
                                          fontSize: 8.5,
                                          padding: '0 4px',
                                          border: `1px solid ${macroColor.hex}44`,
                                          background: 'rgba(252, 250, 244, 0.82)',
                                        }}
                                      >
                                        ★ 3D
                                      </span>
                                    ) : (
                                      <span
                                        style={{
                                          fontSize: 8,
                                          letterSpacing: '0.1em',
                                          color: 'var(--ink-muted)',
                                          opacity: 0.72,
                                        }}
                                      >
                                        {macroColor.label}
                                      </span>
                                    )}
                                  </div>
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
                                  <div
                                    style={{
                                      position: 'relative',
                                      zIndex: 1,
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'baseline',
                                      borderTop: '1px dashed var(--ink-hairline)',
                                      paddingTop: 3,
                                      fontSize: 9,
                                      color: 'var(--ink-muted)',
                                    }}
                                  >
                                    <span
                                      style={{
                                        fontFamily: 'var(--font-serif-cn)',
                                        letterSpacing: '0.05em',
                                      }}
                                    >
                                      {m.founded_year ? `建于 ${m.founded_year}` : '年代待考'}
                                    </span>
                                    <span
                                      style={{
                                        fontSize: 8.5,
                                        color: m.grade === '国家一级' ? 'var(--cinnabar)' : 'var(--ink-muted)',
                                        opacity: m.grade === '国家一级' ? 0.88 : 0.72,
                                      }}
                                    >
                                      {m.grade === '国家一级' ? '国家一级' : m.category}
                                    </span>
                                  </div>
                                </div>
                              )}
                              <div
                                className="rep-meta"
                                style={{
                                  width: '100%',
                                  flex: 1,
                                  display: 'flex',
                                  flexDirection: 'column',
                                  justifyContent: 'flex-start',
                                }}
                              >
                                <strong>{shortMuseumName(m.name_zh)}</strong>
                                <span>
                                  {m.category}
                                  {m.grade === '国家一级' ? ' · 国家一级' : ''}
                                  {m.is_replica_landmark ? ' · ★ 3D' : ''}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </article>
      </section>
    </div>
  );
};
