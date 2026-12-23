// Dual-mode persistence SDK for 中国博物舆图志:
//   1. When Node 24 SQLite backend (`/api/*`) is running locally (`npm start`), persists directly to SQLite.
//   2. On static hosts such as GitHub Pages, transparently falls back to browser localStorage
//      (seeded with the same curator demo notes & 2 collaborative scroll starter tiles)
//      so quests, story choices, spatial notes, solo creations, collaborative scroll, and trace export
//      all work smoothly online!

export interface VisitorProfile {
  id: string;
  pen_name: string;
  archetype?: string | null;
  visit_count?: number;
  created_at?: string;
  last_seen_at?: string;
}

export interface QuestProgress {
  visitor_id: string;
  stamps: string[];
  story_choices: Record<string, string>;
  visited_regions: string[];
  viewed_museums: string[];
  toggled_3d_material: boolean;
  updated_at?: string;
}

export interface SpatialNote {
  id: string;
  visitor_id: string;
  pen_name: string;
  view: string;
  focus?: string | null;
  museum_id?: string | null;
  museum_name?: string | null;
  x_pct: number;
  y_pct: number;
  ink_color: string;
  content: string;
  likes: number;
  is_seed?: number;
  created_at: string;
}

export interface SoloCreation {
  id: string;
  visitor_id: string;
  pen_name: string;
  title: string;
  museum_name?: string | null;
  region: string;
  caption?: string | null;
  image_data: string;
  likes: number;
  created_at: string;
}

export interface ScrollTile {
  id: string;
  seq: number;
  visitor_id: string;
  pen_name: string;
  title: string;
  inscription?: string | null;
  region_pigment: string;
  image_data: string;
  is_seed?: number;
  created_at: string;
}

export interface TraceRow {
  id: number;
  visitor_id: string;
  pen_name: string;
  event_type: string;
  view: string | null;
  region: string | null;
  museum_id?: string | null;
  museum_name: string | null;
  detail: string | null;
  created_at: string;
}

export interface AdminOverviewData {
  db_engine: string;
  kpis: {
    visitors: number;
    traces: number;
    notes: number;
    creations: number;
    scroll_tiles: number;
    total_stamps: number;
  };
  topMuseums: { museum_name: string; region: string; count: number }[];
  eventBreakdown: { event_type: string; count: number }[];
  archetypes: { archetype: string; count: number }[];
  recentTraces: TraceRow[];
  visitors: {
    id: string;
    pen_name: string;
    archetype: string | null;
    visit_count: number;
    created_at: string;
    last_seen_at: string;
    stamps_count: number;
    regions_visited: string[];
    story_chapters_done: number;
  }[];
  notes: SpatialNote[];
  creations: Omit<SoloCreation, 'image_data'>[];
}

const VISITOR_KEY = 'museum_atlas_visitor_id';
const PEN_NAME_KEY = 'museum_atlas_pen_name';
const LOCAL_STORE_KEY = 'museum_atlas_local_db_v1';

// Detect once if we're hosted on a static domain (*.github.io) to avoid needless 404 console noise
let backendMode: 'unknown' | 'sqlite' | 'local' =
  typeof window !== 'undefined' && window.location.hostname.endsWith('.github.io') ? 'local' : 'unknown';
let backendProbePromise: Promise<'sqlite' | 'local'> | null = null;

export function getBackendMode() {
  return backendMode;
}

export function getLocalVisitorId(): string {
  let vid = localStorage.getItem(VISITOR_KEY);
  if (!vid) {
    vid = `v_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
    localStorage.setItem(VISITOR_KEY, vid);
  }
  return vid;
}

export function getLocalPenName(): string {
  return localStorage.getItem(PEN_NAME_KEY) || '';
}

export function setLocalPenName(name: string) {
  localStorage.setItem(PEN_NAME_KEY, name.trim());
}

interface LocalDB {
  visitors: VisitorProfile[];
  traces: TraceRow[];
  notes: SpatialNote[];
  progress: Record<string, QuestProgress>;
  creations: SoloCreation[];
  scroll_tiles: ScrollTile[];
  nextTraceId: number;
}

function makeSeedLocalDB(): LocalDB {
  const now = new Date().toISOString();
  const svgTile1 = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240"><rect width="320" height="240" fill="#f5ecd6"/><path d="M0 165 Q80 120 155 155 T320 142 L320 240 L0 240 Z" fill="#dce5e0" stroke="#486a66" stroke-width="1.2"/><path d="M40 165 L68 95 L98 165 Z" fill="#486a66" fill-opacity="0.22" stroke="#2b2118" stroke-width="1"/><rect x="195" y="102" width="52" height="58" fill="#ede0c4" stroke="#2b2118" stroke-width="1"/><rect x="180" y="92" width="82" height="12" fill="#486a66" fill-opacity="0.4" stroke="#2b2118" stroke-width="1"/><circle cx="72" cy="52" r="18" fill="none" stroke="#9b3328" stroke-width="1.2"/><text x="72" y="57" text-anchor="middle" font-family="serif" font-size="11" fill="#9b3328">华夏</text><text x="160" y="212" text-anchor="middle" font-family="serif" font-size="12" fill="#4f4032" letter-spacing="4">示范卷段 · 紫禁起笔</text></svg>`)}`;
  const svgTile2 = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240"><rect width="320" height="240" fill="#f4e8cf"/><path d="M0 152 Q100 175 180 135 T320 160 L320 240 L0 240 Z" fill="#ead8b9" stroke="#b58952" stroke-width="1.2"/><path d="M110 150 L132 58 L175 150 Z" fill="#b58952" fill-opacity="0.25" stroke="#2b2118" stroke-width="1"/><circle cx="212" cy="128" r="24" fill="#fbf7ec" stroke="#2b2118" stroke-width="1"/><line x1="20" y1="60" x2="290" y2="60" stroke="#706253" stroke-dasharray="4 5" stroke-width="0.8"/><text x="160" y="212" text-anchor="middle" font-family="serif" font-size="12" fill="#4f4032" letter-spacing="4">示范卷段 · 丝路与海</text></svg>`)}`;
  return {
    visitors: [],
    traces: [],
    notes: [
      {
        id: 'seed-note-1',
        visitor_id: 'curator-seed',
        pen_name: '林修远 · 示范题跋',
        view: 'portal',
        focus: 'china',
        x_pct: 86,
        y_pct: 18,
        ink_color: '#9b3328',
        content: '初展全国铜版舆图：三十四省区九百余座真实馆舍由此落笔。点击右上「随处题跋」即可在任意坐标留下您的边注。',
        likes: 6,
        is_seed: 1,
        created_at: now,
      },
      {
        id: 'seed-note-2',
        visitor_id: 'curator-seed',
        pen_name: '陈嘉敏 · 示范题跋',
        view: 'atlas',
        focus: 'china',
        museum_name: '故宫博物院',
        x_pct: 86,
        y_pct: 64,
        ink_color: '#8c3b32',
        content: '点击顶栏八大片区可立体抬升对应矿物水彩版图；点击香港、澳门或台湾将自动潜入高精度海岸线海图。',
        likes: 4,
        is_seed: 1,
        created_at: now,
      },
      {
        id: 'seed-note-3',
        visitor_id: 'curator-seed',
        pen_name: '方伯伦 · 示范题跋',
        view: 'pavilions',
        focus: 'china',
        museum_name: '苏州博物馆（本馆）',
        x_pct: 93,
        y_pct: 18,
        ink_color: '#537473',
        content: '右下角可随时在「铜版蚀刻线稿」与「实景材质」之间切换，32 座地标均附本地高清实景对照。',
        likes: 5,
        is_seed: 1,
        created_at: now,
      },
    ],
    progress: {},
    creations: [],
    scroll_tiles: [
      {
        id: 'seed-tile-1',
        seq: 1,
        visitor_id: 'curator-seed',
        pen_name: '林修远 · 示范',
        title: '卷首 · 宫墙与维港',
        inscription: '从紫禁中轴到维港倒 T 塔，铜版线稿贯通南北。',
        region_pigment: 'hong_kong',
        image_data: svgTile1,
        is_seed: 1,
        created_at: now,
      },
      {
        id: 'seed-tile-2',
        seq: 2,
        visitor_id: 'curator-seed',
        pen_name: '方伯伦 · 示范',
        title: '次段 · 敦煌至濠镜',
        inscription: '沙金与赭石辉映陆海丝路，留待后来行客接续。',
        region_pigment: 'macau',
        image_data: svgTile2,
        is_seed: 1,
        created_at: now,
      },
    ],
    nextTraceId: 1,
  };
}

function normalizeLegacySeedNotes(db: LocalDB): LocalDB {
  if (!Array.isArray(db.notes)) return db;
  let changed = false;
  db.notes = db.notes.map((n) => {
    if (n.id === 'seed-note-1') {
      const needsPos =
        (n.x_pct === 23 && n.y_pct === 40) || (n.x_pct === 83 && n.y_pct === 26);
      const needsCopy = n.content.includes('点击右下「随处题跋」');
      if (needsPos || needsCopy) {
        changed = true;
        return {
          ...n,
          ...(needsPos ? { x_pct: 86, y_pct: 18 } : {}),
          ...(needsCopy
            ? { content: n.content.replace('点击右下「随处题跋」', '点击右上「随处题跋」') }
            : {}),
        };
      }
    }
    if (n.id === 'seed-note-2' && n.x_pct === 66 && n.y_pct === 44) {
      changed = true;
      return { ...n, x_pct: 86, y_pct: 64 };
    }
    if (n.id === 'seed-note-3') {
      const needsPos = n.x_pct === 70 && n.y_pct === 32;
      const needsCopy = n.content.includes('22 座地标均附本地高清实景对照');
      if (needsPos || needsCopy) {
        changed = true;
        return {
          ...n,
          ...(needsPos ? { x_pct: 93, y_pct: 18 } : {}),
          ...(needsCopy
            ? { content: n.content.replace('22 座地标均附本地高清实景对照', '32 座地标均附本地高清实景对照') }
            : {}),
        };
      }
    }
    return n;
  });
  if (changed) writeLocalDB(db);
  return db;
}

function readLocalDB(): LocalDB {
  try {
    const raw = localStorage.getItem(LOCAL_STORE_KEY);
    if (raw) return normalizeLegacySeedNotes(JSON.parse(raw) as LocalDB);
  } catch {
    /* ignore */
  }
  const fresh = makeSeedLocalDB();
  writeLocalDB(fresh);
  return fresh;
}

function writeLocalDB(db: LocalDB) {
  try {
    localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(db));
  } catch {
    /* quota guard */
  }
}

function ensureLocalVisitor(db: LocalDB, vid: string, penName?: string, isNewSession?: boolean): VisitorProfile {
  const now = new Date().toISOString();
  let v = db.visitors.find((x) => x.id === vid);
  if (!v) {
    v = {
      id: vid,
      pen_name: penName || `行客${vid.slice(-4).toUpperCase()}`,
      archetype: null,
      created_at: now,
      last_seen_at: now,
      visit_count: 1,
    };
    db.visitors.push(v);
  } else {
    v.last_seen_at = now;
    if (isNewSession) v.visit_count = (v.visit_count || 1) + 1;
    if (penName && penName.trim()) v.pen_name = penName.trim();
  }
  if (!db.progress[vid]) {
    db.progress[vid] = {
      visitor_id: vid,
      stamps: [],
      story_choices: {},
      visited_regions: [],
      viewed_museums: [],
      toggled_3d_material: false,
      updated_at: now,
    };
  }
  return v;
}

function pushUnique(arr: string[], val: string) {
  if (!arr.includes(val)) arr.push(val);
}

async function reqJson<T>(url: string, options?: RequestInit): Promise<T | null> {
  if (backendMode === 'local') return null;
  if (backendMode === 'unknown' && backendProbePromise) {
    const resolved = await backendProbePromise;
    if (resolved === 'local') return null;
  }

  const isProbeLeader = backendMode === 'unknown' && !backendProbePromise;
  let resolveProbe: (mode: 'sqlite' | 'local') => void = () => {};
  if (isProbeLeader) {
    backendProbePromise = new Promise<'sqlite' | 'local'>((resolve) => {
      resolveProbe = resolve;
    });
  }

  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {}),
      },
    });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('application/json')) {
      backendMode = 'local';
      resolveProbe('local');
      return null;
    }
    const data = (await res.json()) as T;
    backendMode = 'sqlite';
    resolveProbe('sqlite');
    return data;
  } catch {
    backendMode = 'local';
    resolveProbe('local');
    return null;
  } finally {
    if (isProbeLeader) backendProbePromise = null;
  }
}

export async function initVisitor(penName?: string) {
  const visitor_id = getLocalVisitorId();
  const isNewSession = !sessionStorage.getItem('atlas_session_started');
  if (isNewSession) sessionStorage.setItem('atlas_session_started', '1');

  const remote = await reqJson<{ visitor: VisitorProfile; progress: QuestProgress }>('/api/visitor/init', {
    method: 'POST',
    body: JSON.stringify({ visitor_id, pen_name: penName ?? getLocalPenName(), is_new_session: isNewSession }),
  });
  if (remote) return remote;

  const db = readLocalDB();
  const visitor = ensureLocalVisitor(db, visitor_id, penName ?? getLocalPenName(), isNewSession);
  writeLocalDB(db);
  return { visitor, progress: db.progress[visitor_id] };
}

export async function logTrace(payload: {
  event_type: string;
  view?: string;
  region?: string;
  museum_id?: string;
  museum_name?: string;
  detail?: string;
}) {
  const visitor_id = getLocalVisitorId();
  const remote = await reqJson<{ ok: boolean; progress: QuestProgress }>('/api/trace', {
    method: 'POST',
    body: JSON.stringify({ visitor_id, ...payload }),
  });
  if (remote) return remote;

  const db = readLocalDB();
  const v = ensureLocalVisitor(db, visitor_id);
  const p = db.progress[visitor_id];
  db.traces.unshift({
    id: db.nextTraceId++,
    visitor_id,
    pen_name: v.pen_name,
    event_type: payload.event_type,
    view: payload.view || null,
    region: payload.region || null,
    museum_id: payload.museum_id || null,
    museum_name: payload.museum_name || null,
    detail: payload.detail || null,
    created_at: new Date().toISOString(),
  });
  if (db.traces.length > 300) db.traces.length = 300;
  if (payload.event_type === 'region_dive' && payload.region) pushUnique(p.visited_regions, payload.region);
  if (payload.event_type === 'museum_open' && payload.museum_id) {
    pushUnique(p.viewed_museums, payload.museum_id);
    if (payload.region) pushUnique(p.visited_regions, payload.region);
  }
  if (payload.event_type === 'model_style_toggle' && payload.detail === 'material') {
    p.toggled_3d_material = true;
  }
  p.updated_at = new Date().toISOString();
  writeLocalDB(db);
  return { ok: true, progress: p };
}

export async function fetchNotes(params: { view?: string; focus?: string; museum_id?: string }) {
  const qs = new URLSearchParams();
  if (params.view) qs.set('view', params.view);
  if (params.focus) qs.set('focus', params.focus);
  if (params.museum_id) qs.set('museum_id', params.museum_id);
  const remote = await reqJson<{ notes: SpatialNote[] }>(`/api/notes?${qs.toString()}`);
  if (remote) return remote.notes;

  const db = readLocalDB();
  return db.notes.filter((n) => {
    if (params.view && n.view !== params.view) return false;
    if (params.museum_id && n.museum_id !== params.museum_id) return false;
    if (params.focus && n.focus && n.focus !== params.focus && n.focus !== 'china') return false;
    return true;
  });
}

export async function createNote(payload: {
  pen_name: string;
  view: string;
  focus?: string;
  museum_id?: string;
  museum_name?: string;
  x_pct: number;
  y_pct: number;
  ink_color: string;
  content: string;
}) {
  const visitor_id = getLocalVisitorId();
  const remote = await reqJson<{ note: SpatialNote; progress: QuestProgress }>('/api/notes', {
    method: 'POST',
    body: JSON.stringify({ visitor_id, ...payload }),
  });
  if (remote) return remote;

  const db = readLocalDB();
  const v = ensureLocalVisitor(db, visitor_id, payload.pen_name);
  const note: SpatialNote = {
    id: `note_${Math.random().toString(36).slice(2, 10)}`,
    visitor_id,
    pen_name: v.pen_name,
    view: payload.view,
    focus: payload.focus || 'china',
    museum_id: payload.museum_id || null,
    museum_name: payload.museum_name || null,
    x_pct: payload.x_pct,
    y_pct: payload.y_pct,
    ink_color: payload.ink_color,
    content: payload.content,
    likes: 0,
    is_seed: 0,
    created_at: new Date().toISOString(),
  };
  db.notes.unshift(note);
  db.traces.unshift({
    id: db.nextTraceId++,
    visitor_id,
    pen_name: v.pen_name,
    event_type: 'note_pin',
    view: payload.view,
    region: payload.focus || null,
    museum_name: payload.museum_name || null,
    detail: payload.content.slice(0, 60),
    created_at: note.created_at,
  });
  pushUnique(db.progress[visitor_id].stamps, 'seal-note');
  writeLocalDB(db);
  return { note, progress: db.progress[visitor_id] };
}

export async function likeNote(id: string) {
  const remote = await reqJson<{ note: SpatialNote }>(`/api/notes/${id}/like`, { method: 'POST' });
  if (remote) return remote;
  const db = readLocalDB();
  const n = db.notes.find((x) => x.id === id);
  if (n) {
    n.likes += 1;
    writeLocalDB(db);
    return { note: n };
  }
  return null;
}

export async function deleteNote(id: string) {
  const remote = await reqJson<{ ok: boolean }>(`/api/notes/${id}`, { method: 'DELETE' });
  if (remote) return remote;
  const db = readLocalDB();
  db.notes = db.notes.filter((x) => x.id !== id);
  writeLocalDB(db);
  return { ok: true };
}

export async function submitStoryChoice(chapter_id: string, choice_id: string, archetype: string) {
  const visitor_id = getLocalVisitorId();
  const remote = await reqJson<{ progress: QuestProgress; visitor: VisitorProfile }>('/api/progress/story', {
    method: 'POST',
    body: JSON.stringify({ visitor_id, chapter_id, choice_id, archetype }),
  });
  if (remote) return remote;

  const db = readLocalDB();
  const v = ensureLocalVisitor(db, visitor_id);
  const p = db.progress[visitor_id];
  p.story_choices[chapter_id] = choice_id;
  v.archetype = archetype;
  if (Object.keys(p.story_choices).length >= 4) pushUnique(p.stamps, 'seal-story');
  db.traces.unshift({
    id: db.nextTraceId++,
    visitor_id,
    pen_name: v.pen_name,
    event_type: 'story_choice',
    view: null,
    region: null,
    museum_name: null,
    detail: `${chapter_id}:${choice_id}:${archetype}`,
    created_at: new Date().toISOString(),
  });
  writeLocalDB(db);
  return { progress: p, visitor: v };
}

export async function claimStamp(stamp_id: string) {
  const visitor_id = getLocalVisitorId();
  const remote = await reqJson<{ progress: QuestProgress }>('/api/progress/stamp', {
    method: 'POST',
    body: JSON.stringify({ visitor_id, stamp_id }),
  });
  if (remote) return remote;

  const db = readLocalDB();
  const v = ensureLocalVisitor(db, visitor_id);
  const p = db.progress[visitor_id];
  pushUnique(p.stamps, stamp_id);
  db.traces.unshift({
    id: db.nextTraceId++,
    visitor_id,
    pen_name: v.pen_name,
    event_type: 'quest_stamp',
    view: null,
    region: null,
    museum_name: null,
    detail: stamp_id,
    created_at: new Date().toISOString(),
  });
  writeLocalDB(db);
  return { progress: p };
}

export async function fetchCreations() {
  const remote = await reqJson<{ creations: SoloCreation[] }>('/api/creations');
  if (remote) return remote.creations;
  return readLocalDB().creations;
}

export async function publishCreation(payload: {
  pen_name: string;
  title: string;
  museum_name?: string;
  region: string;
  caption?: string;
  image_data: string;
}) {
  const visitor_id = getLocalVisitorId();
  const remote = await reqJson<{ creation: SoloCreation; progress: QuestProgress }>('/api/creations', {
    method: 'POST',
    body: JSON.stringify({ visitor_id, ...payload }),
  });
  if (remote) return remote;

  const db = readLocalDB();
  const v = ensureLocalVisitor(db, visitor_id, payload.pen_name);
  const creation: SoloCreation = {
    id: `art_${Math.random().toString(36).slice(2, 10)}`,
    visitor_id,
    pen_name: v.pen_name,
    title: payload.title,
    museum_name: payload.museum_name || null,
    region: payload.region,
    caption: payload.caption || '',
    image_data: payload.image_data,
    likes: 0,
    created_at: new Date().toISOString(),
  };
  db.creations.unshift(creation);
  pushUnique(db.progress[visitor_id].stamps, 'seal-cocreate');
  db.traces.unshift({
    id: db.nextTraceId++,
    visitor_id,
    pen_name: v.pen_name,
    event_type: 'solo_creation',
    view: 'cocreate',
    region: payload.region,
    museum_name: payload.museum_name || null,
    detail: payload.title,
    created_at: creation.created_at,
  });
  writeLocalDB(db);
  return { creation, progress: db.progress[visitor_id] };
}

export async function likeCreation(id: string) {
  const remote = await reqJson<{ creation: SoloCreation }>(`/api/creations/${id}/like`, { method: 'POST' });
  if (remote) return remote;
  const db = readLocalDB();
  const c = db.creations.find((x) => x.id === id);
  if (c) {
    c.likes += 1;
    writeLocalDB(db);
    return { creation: c };
  }
  return null;
}

export async function deleteCreation(id: string) {
  const remote = await reqJson<{ ok: boolean }>(`/api/creations/${id}`, { method: 'DELETE' });
  if (remote) return remote;
  const db = readLocalDB();
  db.creations = db.creations.filter((x) => x.id !== id);
  writeLocalDB(db);
  return { ok: true };
}

export async function fetchScrollTiles() {
  const remote = await reqJson<{ tiles: ScrollTile[] }>('/api/scroll-tiles');
  if (remote) return remote.tiles;
  return readLocalDB().scroll_tiles;
}

export async function appendScrollTile(payload: {
  pen_name: string;
  title: string;
  inscription?: string;
  region_pigment: string;
  image_data: string;
}) {
  const visitor_id = getLocalVisitorId();
  const remote = await reqJson<{ tile: ScrollTile; progress: QuestProgress }>('/api/scroll-tiles', {
    method: 'POST',
    body: JSON.stringify({ visitor_id, ...payload }),
  });
  if (remote) return remote;

  const db = readLocalDB();
  const v = ensureLocalVisitor(db, visitor_id, payload.pen_name);
  const seq = db.scroll_tiles.length ? Math.max(...db.scroll_tiles.map((t) => t.seq)) + 1 : 1;
  const tile: ScrollTile = {
    id: `tile_${Math.random().toString(36).slice(2, 10)}`,
    seq,
    visitor_id,
    pen_name: v.pen_name,
    title: payload.title,
    inscription: payload.inscription || '',
    region_pigment: payload.region_pigment,
    image_data: payload.image_data,
    is_seed: 0,
    created_at: new Date().toISOString(),
  };
  db.scroll_tiles.push(tile);
  pushUnique(db.progress[visitor_id].stamps, 'seal-cocreate');
  db.traces.unshift({
    id: db.nextTraceId++,
    visitor_id,
    pen_name: v.pen_name,
    event_type: 'scroll_cocreate',
    view: 'cocreate',
    region: payload.region_pigment === 'cinnabar' ? null : payload.region_pigment,
    museum_name: null,
    detail: `#${seq} ${payload.title}`,
    created_at: tile.created_at,
  });
  writeLocalDB(db);
  return { tile, progress: db.progress[visitor_id] };
}

export async function fetchAdminOverview(): Promise<AdminOverviewData> {
  const remote = await reqJson<AdminOverviewData>('/api/admin/overview');
  if (remote) return remote;

  const db = readLocalDB();
  const museumCounts = new Map<string, { museum_name: string; region: string; count: number }>();
  const eventCounts = new Map<string, number>();
  for (const t of db.traces) {
    eventCounts.set(t.event_type, (eventCounts.get(t.event_type) || 0) + 1);
    if (t.museum_name) {
      const k = t.museum_name;
      const cur = museumCounts.get(k);
      if (cur) cur.count += 1;
      else museumCounts.set(k, { museum_name: t.museum_name, region: t.region || 'taiwan', count: 1 });
    }
  }
  const archCounts = new Map<string, number>();
  for (const v of db.visitors) {
    const k = v.archetype || '未定流派';
    archCounts.set(k, (archCounts.get(k) || 0) + 1);
  }
  const totalStamps = Object.values(db.progress).reduce((acc, p) => acc + p.stamps.length, 0);

  return {
    db_engine: 'GitHub Pages 静态演示（浏览器本地持久化；本地运行 npm start 启用 SQLite 后端）',
    kpis: {
      visitors: db.visitors.length,
      traces: db.traces.length,
      notes: db.notes.length,
      creations: db.creations.length,
      scroll_tiles: db.scroll_tiles.length,
      total_stamps: totalStamps,
    },
    topMuseums: Array.from(museumCounts.values()).sort((a, b) => b.count - a.count).slice(0, 12),
    eventBreakdown: Array.from(eventCounts.entries())
      .map(([event_type, count]) => ({ event_type, count }))
      .sort((a, b) => b.count - a.count),
    archetypes: Array.from(archCounts.entries())
      .map(([archetype, count]) => ({ archetype, count }))
      .sort((a, b) => b.count - a.count),
    recentTraces: db.traces.slice(0, 80),
    visitors: db.visitors.map((v) => {
      const p = db.progress[v.id];
      return {
        id: v.id,
        pen_name: v.pen_name,
        archetype: v.archetype || null,
        visit_count: v.visit_count || 1,
        created_at: v.created_at || '',
        last_seen_at: v.last_seen_at || '',
        stamps_count: p?.stamps.length || 0,
        regions_visited: p?.visited_regions || [],
        story_chapters_done: Object.keys(p?.story_choices || {}).length,
      };
    }),
    notes: db.notes,
    creations: db.creations.map(({ image_data: _omit, ...rest }) => rest),
  };
}

export function triggerExport(format: 'json' | 'csv') {
  if (backendMode === 'sqlite') {
    window.open(`/api/admin/export?format=${format}`, '_blank');
    return;
  }
  const db = readLocalDB();
  let content = '';
  let mime = 'application/json;charset=utf-8';
  let filename = 'museum_atlas_export.json';
  if (format === 'csv') {
    const header = 'id,visitor_id,pen_name,event_type,view,region,museum_name,detail,created_at';
    const esc = (v: unknown) => `"${String(v ?? '').replaceAll('"', '""')}"`;
    const rows = db.traces.map((t) =>
      [t.id, t.visitor_id, t.pen_name, t.event_type, t.view, t.region, t.museum_name, t.detail, t.created_at]
        .map(esc)
        .join(',')
    );
    content = '\uFEFF' + [header, ...rows].join('\n');
    mime = 'text/csv;charset=utf-8';
    filename = 'museum_atlas_traces.csv';
  } else {
    content = JSON.stringify({ exported_at: new Date().toISOString(), ...db }, null, 2);
  }
  const blob = new Blob([content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}
