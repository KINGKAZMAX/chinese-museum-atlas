#!/usr/bin/env node
/**
 * Zero-dependency full-stack server for 博物舆图志 (Chinese Museum Atlas)
 * Uses Node.js 24 built-in `node:sqlite` for ACID backend persistence of:
 *   - visitors & anonymous session profiles
 *   - visitor traces (page views, region dives, museum clicks, 3D toggles, story choices)
 *   - spatial guestbook notes (随处题跋 pinned to view/museum/x/y)
 *   - quest progress & cinnabar wax seals (通关文牒)
 *   - solo creations (铜版藏书票 / 海报工坊)
 *   - collaborative scroll tiles (百人接龙共创长卷)
 * Also serves the production static bundle from `dist/` with clean SPA fallback.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const DATA_DIR = path.join(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = path.join(DATA_DIR, 'atlas.sqlite');
const PORT = Number(process.env.PORT || 4174);

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');

db.exec(`
  CREATE TABLE IF NOT EXISTS visitors (
    id TEXT PRIMARY KEY,
    pen_name TEXT NOT NULL DEFAULT '无名行客',
    archetype TEXT DEFAULT NULL,
    created_at TEXT NOT NULL,
    last_seen_at TEXT NOT NULL,
    visit_count INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS traces (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    visitor_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    view TEXT,
    region TEXT,
    museum_id TEXT,
    museum_name TEXT,
    detail TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS spatial_notes (
    id TEXT PRIMARY KEY,
    visitor_id TEXT NOT NULL,
    pen_name TEXT NOT NULL,
    view TEXT NOT NULL,
    focus TEXT,
    museum_id TEXT,
    museum_name TEXT,
    x_pct REAL NOT NULL,
    y_pct REAL NOT NULL,
    ink_color TEXT NOT NULL DEFAULT '#9e3d30',
    content TEXT NOT NULL,
    likes INTEGER NOT NULL DEFAULT 0,
    is_seed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS quest_progress (
    visitor_id TEXT PRIMARY KEY,
    stamps_json TEXT NOT NULL DEFAULT '[]',
    story_choices_json TEXT NOT NULL DEFAULT '{}',
    visited_regions_json TEXT NOT NULL DEFAULT '[]',
    viewed_museums_json TEXT NOT NULL DEFAULT '[]',
    toggled_3d_material INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS creations (
    id TEXT PRIMARY KEY,
    visitor_id TEXT NOT NULL,
    pen_name TEXT NOT NULL,
    title TEXT NOT NULL,
    museum_name TEXT,
    region TEXT DEFAULT 'taiwan',
    caption TEXT,
    image_data TEXT NOT NULL,
    likes INTEGER NOT NULL DEFAULT 0,
    is_seed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS scroll_tiles (
    id TEXT PRIMARY KEY,
    seq INTEGER NOT NULL,
    visitor_id TEXT NOT NULL,
    pen_name TEXT NOT NULL,
    title TEXT NOT NULL,
    inscription TEXT,
    region_pigment TEXT NOT NULL DEFAULT 'hong_kong',
    image_data TEXT NOT NULL,
    is_seed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );
`);

// Seed subtle initial curator notes & 2 collaborative scroll starter tiles (clearly labeled is_seed=1)
const existingSeedNotes = db.prepare('SELECT COUNT(*) as c FROM spatial_notes WHERE is_seed = 1').get().c;
if (existingSeedNotes === 0) {
  const now = new Date().toISOString();
  const insNote = db.prepare(`
    INSERT INTO spatial_notes (id, visitor_id, pen_name, view, focus, museum_id, museum_name, x_pct, y_pct, ink_color, content, likes, is_seed, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);
  insNote.run(
    'seed-note-1',
    'curator-seed',
    '林修远 · 示范题跋',
    'portal',
    'overview',
    null,
    null,
    24,
    38,
    '#9e3d30',
    '初展铜版舆图：珠江口与黑潮之间，三百余座博物星火由此落笔。欢迎点击右上「随处题跋」留下您的第一条边注。',
    5,
    now
  );
  insNote.run(
    'seed-note-2',
    'curator-seed',
    '陈嘉敏 · 示范题跋',
    'atlas',
    'overview',
    null,
    '香港故宫文化博物馆',
    36,
    62,
    '#4b6e6a',
    '点击下方三地按钮可「潜入」香港、澳门、台湾高精分区图，拖动旋转亦可俯瞰中央山脉脊线。',
    3,
    now
  );
  insNote.run(
    'seed-note-3',
    'curator-seed',
    '方伯伦 · 示范题跋',
    'pavilions',
    'overview',
    null,
    '澳门科学馆',
    68,
    34,
    '#ae7d47',
    '试试切换右下角「铜版蚀刻线稿 / 实景材质」，对比建筑在古舆图线稿与当代光线下的两副面孔。',
    4,
    now
  );
}

// Seed 2 starter SVG data-URI scroll tiles so the collaborative scroll feels immediately inviting
const existingSeedTiles = db.prepare('SELECT COUNT(*) as c FROM scroll_tiles WHERE is_seed = 1').get().c;
if (existingSeedTiles === 0) {
  const now = new Date().toISOString();
  const svgTile1 = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240"><rect width="320" height="240" fill="#f5ecd6"/><path d="M0 165 Q80 120 155 155 T320 142 L320 240 L0 240 Z" fill="#dce5e0" stroke="#4b6e6a" stroke-width="1.2"/><path d="M40 165 L68 95 L98 165 Z" fill="#4b6e6a" fill-opacity="0.22" stroke="#2b2118" stroke-width="1"/><rect x="195" y="102" width="52" height="58" fill="#ede0c4" stroke="#2b2118" stroke-width="1"/><rect x="180" y="92" width="82" height="12" fill="#4b6e6a" fill-opacity="0.4" stroke="#2b2118" stroke-width="1"/><circle cx="72" cy="52" r="18" fill="none" stroke="#9e3d30" stroke-width="1.2"/><text x="72" y="57" text-anchor="middle" font-family="serif" font-size="11" fill="#9e3d30">维港</text><text x="160" y="212" text-anchor="middle" font-family="serif" font-size="12" fill="#4f4032" letter-spacing="4">示范卷段 · 香江起笔</text></svg>`)}`;
  const svgTile2 = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240"><rect width="320" height="240" fill="#f4e8cf"/><path d="M0 152 Q100 175 180 135 T320 160 L320 240 L0 240 Z" fill="#ead8b9" stroke="#ae7d47" stroke-width="1.2"/><path d="M110 150 L132 58 L175 150 Z" fill="#ae7d47" fill-opacity="0.25" stroke="#2b2118" stroke-width="1"/><circle cx="212" cy="128" r="24" fill="#fbf7ec" stroke="#2b2118" stroke-width="1"/><line x1="20" y1="60" x2="290" y2="60" stroke="#706253" stroke-dasharray="4 5" stroke-width="0.8"/><text x="160" y="212" text-anchor="middle" font-family="serif" font-size="12" fill="#4f4032" letter-spacing="4">示范卷段 · 濠镜续章</text></svg>`)}`;
  const insTile = db.prepare(`
    INSERT INTO scroll_tiles (id, seq, visitor_id, pen_name, title, inscription, region_pigment, image_data, is_seed, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);
  insTile.run('seed-tile-1', 1, 'curator-seed', '林修远 · 示范', '卷首 · 维港晨雾', '石青染海，倒 T 与方鼎共守维港东岸。', 'hong_kong', svgTile1, now);
  insTile.run('seed-tile-2', 2, 'curator-seed', '方伯伦 · 示范', '次段 · 濠镜银锥', '炮台厚石与银色圆锥，接续珠江口百年航路。', 'macau', svgTile2, now);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 6 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf-8');
        resolve(text ? JSON.parse(text) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function cleanText(val, maxLen = 200) {
  return String(val || '').trim().slice(0, maxLen);
}

function isSafeImageData(str) {
  if (typeof str !== 'string') return false;
  return /^data:image\/(png|jpeg|webp|svg\+xml);/.test(str) && str.length < 4 * 1024 * 1024;
}

function getOrCreateProgress(visitorId) {
  const row = db.prepare('SELECT * FROM quest_progress WHERE visitor_id = ?').get(visitorId);
  if (row) {
    return {
      visitor_id: row.visitor_id,
      stamps: JSON.parse(row.stamps_json || '[]'),
      story_choices: JSON.parse(row.story_choices_json || '{}'),
      visited_regions: JSON.parse(row.visited_regions_json || '[]'),
      viewed_museums: JSON.parse(row.viewed_museums_json || '[]'),
      toggled_3d_material: Boolean(row.toggled_3d_material),
      updated_at: row.updated_at,
    };
  }
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO quest_progress (visitor_id, stamps_json, story_choices_json, visited_regions_json, viewed_museums_json, toggled_3d_material, updated_at)
    VALUES (?, '[]', '{}', '[]', '[]', 0, ?)
  `).run(visitorId, now);
  return {
    visitor_id: visitorId,
    stamps: [],
    story_choices: {},
    visited_regions: [],
    viewed_museums: [],
    toggled_3d_material: false,
    updated_at: now,
  };
}

function saveProgress(p) {
  p.updated_at = new Date().toISOString();
  db.prepare(`
    UPDATE quest_progress
    SET stamps_json = ?, story_choices_json = ?, visited_regions_json = ?, viewed_museums_json = ?, toggled_3d_material = ?, updated_at = ?
    WHERE visitor_id = ?
  `).run(
    JSON.stringify([...new Set(p.stamps)]),
    JSON.stringify(p.story_choices || {}),
    JSON.stringify([...new Set(p.visited_regions)]),
    JSON.stringify([...new Set(p.viewed_museums)].slice(-200)),
    p.toggled_3d_material ? 1 : 0,
    p.updated_at,
    p.visitor_id
  );
  return p;
}

function csvEscape(v) {
  const s = String(v ?? '');
  return `"${s.replaceAll('"', '""')}"`;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  const pathname = url.pathname;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  try {
    // 1. Visitor init / pen name update
    if (pathname === '/api/visitor/init' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const vid = cleanText(body.visitor_id, 64) || `v_${crypto.randomBytes(6).toString('hex')}`;
      const penName = cleanText(body.pen_name, 30);
      const now = new Date().toISOString();
      const existing = db.prepare('SELECT * FROM visitors WHERE id = ?').get(vid);
      if (!existing) {
        db.prepare(`
          INSERT INTO visitors (id, pen_name, created_at, last_seen_at, visit_count)
          VALUES (?, ?, ?, ?, 1)
        `).run(vid, penName || `行客${vid.slice(-4).toUpperCase()}`, now, now);
      } else {
        db.prepare(`
          UPDATE visitors SET last_seen_at = ?, visit_count = visit_count + ?, pen_name = COALESCE(NULLIF(?, ''), pen_name)
          WHERE id = ?
        `).run(now, body.is_new_session ? 1 : 0, penName, vid);
      }
      const visitor = db.prepare('SELECT * FROM visitors WHERE id = ?').get(vid);
      const progress = getOrCreateProgress(vid);
      sendJson(res, 200, { visitor, progress });
      return;
    }

    // 2. Append visitor trace event (and auto-update quest telemetry)
    if (pathname === '/api/trace' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const vid = cleanText(body.visitor_id, 64);
      if (!vid) return sendJson(res, 400, { error: 'visitor_id required' });
      const now = new Date().toISOString();
      const eventType = cleanText(body.event_type, 40) || 'page_view';
      const view = cleanText(body.view, 40);
      const region = cleanText(body.region, 24);
      const museumId = cleanText(body.museum_id, 80);
      const museumName = cleanText(body.museum_name, 100);
      const detail = cleanText(body.detail, 240);

      // Ensure visitor row exists
      const ex = db.prepare('SELECT id FROM visitors WHERE id = ?').get(vid);
      if (!ex) {
        db.prepare('INSERT INTO visitors (id, pen_name, created_at, last_seen_at, visit_count) VALUES (?, ?, ?, ?, 1)').run(
          vid,
          `行客${vid.slice(-4).toUpperCase()}`,
          now,
          now
        );
      } else {
        db.prepare('UPDATE visitors SET last_seen_at = ? WHERE id = ?').run(now, vid);
      }

      db.prepare(`
        INSERT INTO traces (visitor_id, event_type, view, region, museum_id, museum_name, detail, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(vid, eventType, view || null, region || null, museumId || null, museumName || null, detail || null, now);

      // Sync automatic quest progress signals
      const p = getOrCreateProgress(vid);
      let changed = false;
      if (eventType === 'region_dive' && ['hong_kong', 'macau', 'taiwan'].includes(region)) {
        if (!p.visited_regions.includes(region)) {
          p.visited_regions.push(region);
          changed = true;
        }
      }
      if (eventType === 'museum_open' && museumId) {
        if (!p.viewed_museums.includes(museumId)) {
          p.viewed_museums.push(museumId);
          changed = true;
        }
        if (['hong_kong', 'macau', 'taiwan'].includes(region) && !p.visited_regions.includes(region)) {
          p.visited_regions.push(region);
          changed = true;
        }
      }
      if (eventType === 'model_style_toggle' && detail === 'material') {
        if (!p.toggled_3d_material) {
          p.toggled_3d_material = true;
          changed = true;
        }
      }
      if (changed) saveProgress(p);

      sendJson(res, 200, { ok: true, progress: p });
      return;
    }

    // 3. Spatial guestbook notes (随处题跋)
    if (pathname === '/api/notes' && req.method === 'GET') {
      const view = url.searchParams.get('view');
      const focus = url.searchParams.get('focus');
      const museumId = url.searchParams.get('museum_id');
      let sql = 'SELECT * FROM spatial_notes WHERE 1=1';
      const params = [];
      if (view) {
        sql += ' AND view = ?';
        params.push(view);
      }
      if (focus) {
        sql += ' AND (focus = ? OR focus IS NULL)';
        params.push(focus);
      }
      if (museumId) {
        sql += ' AND museum_id = ?';
        params.push(museumId);
      }
      sql += ' ORDER BY created_at DESC LIMIT 200';
      const rows = db.prepare(sql).all(...params);
      sendJson(res, 200, { notes: rows });
      return;
    }

    if (pathname === '/api/notes' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const content = cleanText(body.content, 240);
      if (!content) return sendJson(res, 400, { error: '留言内容不能为空' });
      const vid = cleanText(body.visitor_id, 64) || 'anon';
      const penName = cleanText(body.pen_name, 30) || `行客${vid.slice(-4).toUpperCase()}`;
      const view = cleanText(body.view, 40) || 'atlas';
      const focus = cleanText(body.focus, 24) || 'overview';
      const museumId = cleanText(body.museum_id, 80) || null;
      const museumName = cleanText(body.museum_name, 100) || null;
      const x = Math.max(4, Math.min(96, Number(body.x_pct) || 50));
      const y = Math.max(8, Math.min(90, Number(body.y_pct) || 50));
      const inkColor = /^#[0-9a-fA-F]{6}$/.test(body.ink_color || '') ? body.ink_color : '#9e3d30';
      const id = `note_${crypto.randomBytes(6).toString('hex')}`;
      const now = new Date().toISOString();

      db.prepare(`
        INSERT INTO spatial_notes (id, visitor_id, pen_name, view, focus, museum_id, museum_name, x_pct, y_pct, ink_color, content, likes, is_seed, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?)
      `).run(id, vid, penName, view, focus, museumId, museumName, x, y, inkColor, content, now);

      db.prepare('INSERT INTO traces (visitor_id, event_type, view, region, museum_id, museum_name, detail, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(
        vid, 'note_pin', view, focus, museumId, museumName, content.slice(0, 80), now
      );

      // Update pen name & stamp note seal
      db.prepare('UPDATE visitors SET pen_name = ?, last_seen_at = ? WHERE id = ?').run(penName, now, vid);
      const p = getOrCreateProgress(vid);
      if (!p.stamps.includes('seal-note')) {
        p.stamps.push('seal-note');
        saveProgress(p);
      }

      const note = db.prepare('SELECT * FROM spatial_notes WHERE id = ?').get(id);
      sendJson(res, 201, { note, progress: p });
      return;
    }

    const noteLikeMatch = pathname.match(/^\/api\/notes\/([^/]+)\/like$/);
    if (noteLikeMatch && req.method === 'POST') {
      const id = noteLikeMatch[1];
      db.prepare('UPDATE spatial_notes SET likes = likes + 1 WHERE id = ?').run(id);
      const row = db.prepare('SELECT * FROM spatial_notes WHERE id = ?').get(id);
      return row ? sendJson(res, 200, { note: row }) : sendJson(res, 404, { error: 'Not found' });
    }

    const noteDelMatch = pathname.match(/^\/api\/notes\/([^/]+)$/);
    if (noteDelMatch && req.method === 'DELETE') {
      db.prepare('DELETE FROM spatial_notes WHERE id = ?').run(noteDelMatch[1]);
      return sendJson(res, 200, { ok: true });
    }

    // 4. Quests & Story progress
    const progMatch = pathname.match(/^\/api\/progress\/([^/]+)$/);
    if (progMatch && req.method === 'GET') {
      return sendJson(res, 200, { progress: getOrCreateProgress(progMatch[1]) });
    }

    if (pathname === '/api/progress/stamp' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const vid = cleanText(body.visitor_id, 64);
      const stampId = cleanText(body.stamp_id, 64);
      if (!vid || !stampId) return sendJson(res, 400, { error: 'visitor_id and stamp_id required' });
      const p = getOrCreateProgress(vid);
      if (!p.stamps.includes(stampId)) {
        p.stamps.push(stampId);
        saveProgress(p);
        db.prepare('INSERT INTO traces (visitor_id, event_type, detail, created_at) VALUES (?, ?, ?, ?)').run(
          vid, 'quest_stamp', stampId, new Date().toISOString()
        );
      }
      sendJson(res, 200, { progress: p });
      return;
    }

    if (pathname === '/api/progress/story' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const vid = cleanText(body.visitor_id, 64);
      const chapterId = cleanText(body.chapter_id, 40);
      const choiceId = cleanText(body.choice_id, 40);
      const archetype = cleanText(body.archetype, 40);
      if (!vid || !chapterId || !choiceId) return sendJson(res, 400, { error: 'Missing story parameters' });

      const p = getOrCreateProgress(vid);
      p.story_choices[chapterId] = choiceId;
      if (Object.keys(p.story_choices).length >= 4 && !p.stamps.includes('seal-story')) {
        p.stamps.push('seal-story');
      }
      saveProgress(p);

      const now = new Date().toISOString();
      if (archetype) {
        db.prepare('UPDATE visitors SET archetype = ?, last_seen_at = ? WHERE id = ?').run(archetype, now, vid);
      }
      db.prepare('INSERT INTO traces (visitor_id, event_type, detail, created_at) VALUES (?, ?, ?, ?)').run(
        vid, 'story_choice', `${chapterId}:${choiceId}${archetype ? `:${archetype}` : ''}`, now
      );
      const visitor = db.prepare('SELECT * FROM visitors WHERE id = ?').get(vid);
      sendJson(res, 200, { progress: p, visitor });
      return;
    }

    // 5. Solo creations gallery (个体创作藏书票/海报)
    if (pathname === '/api/creations' && req.method === 'GET') {
      const rows = db.prepare('SELECT * FROM creations ORDER BY created_at DESC LIMIT 80').all();
      sendJson(res, 200, { creations: rows });
      return;
    }

    if (pathname === '/api/creations' && req.method === 'POST') {
      const body = await readJsonBody(req);
      if (!isSafeImageData(body.image_data)) {
        return sendJson(res, 400, { error: 'Invalid image payload' });
      }
      const vid = cleanText(body.visitor_id, 64) || 'anon';
      const penName = cleanText(body.pen_name, 30) || `行客${vid.slice(-4).toUpperCase()}`;
      const title = cleanText(body.title, 60) || '无题藏书票';
      const museumName = cleanText(body.museum_name, 80) || null;
      const region = ['hong_kong', 'macau', 'taiwan'].includes(body.region) ? body.region : 'taiwan';
      const caption = cleanText(body.caption, 240);
      const id = `art_${crypto.randomBytes(6).toString('hex')}`;
      const now = new Date().toISOString();

      db.prepare(`
        INSERT INTO creations (id, visitor_id, pen_name, title, museum_name, region, caption, image_data, likes, is_seed, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?)
      `).run(id, vid, penName, title, museumName, region, caption, body.image_data, now);

      db.prepare('INSERT INTO traces (visitor_id, event_type, region, museum_name, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
        vid, 'solo_creation', region, museumName, title, now
      );
      const p = getOrCreateProgress(vid);
      if (!p.stamps.includes('seal-cocreate')) {
        p.stamps.push('seal-cocreate');
        saveProgress(p);
      }
      const creation = db.prepare('SELECT * FROM creations WHERE id = ?').get(id);
      sendJson(res, 201, { creation, progress: p });
      return;
    }

    const artLikeMatch = pathname.match(/^\/api\/creations\/([^/]+)\/like$/);
    if (artLikeMatch && req.method === 'POST') {
      db.prepare('UPDATE creations SET likes = likes + 1 WHERE id = ?').run(artLikeMatch[1]);
      const row = db.prepare('SELECT * FROM creations WHERE id = ?').get(artLikeMatch[1]);
      return row ? sendJson(res, 200, { creation: row }) : sendJson(res, 404, { error: 'Not found' });
    }

    const artDelMatch = pathname.match(/^\/api\/creations\/([^/]+)$/);
    if (artDelMatch && req.method === 'DELETE') {
      db.prepare('DELETE FROM creations WHERE id = ?').run(artDelMatch[1]);
      return sendJson(res, 200, { ok: true });
    }

    // 6. Collaborative Scroll (百人接龙共创长卷)
    if (pathname === '/api/scroll-tiles' && req.method === 'GET') {
      const rows = db.prepare('SELECT * FROM scroll_tiles ORDER BY seq ASC').all();
      sendJson(res, 200, { tiles: rows });
      return;
    }

    if (pathname === '/api/scroll-tiles' && req.method === 'POST') {
      const body = await readJsonBody(req);
      if (!isSafeImageData(body.image_data)) {
        return sendJson(res, 400, { error: 'Invalid scroll image payload' });
      }
      const vid = cleanText(body.visitor_id, 64) || 'anon';
      const penName = cleanText(body.pen_name, 30) || `行客${vid.slice(-4).toUpperCase()}`;
      const title = cleanText(body.title, 40) || '无题卷段';
      const inscription = cleanText(body.inscription, 140);
      const pigment = ['hong_kong', 'macau', 'taiwan', 'cinnabar'].includes(body.region_pigment)
        ? body.region_pigment
        : 'hong_kong';
      const maxSeq = db.prepare('SELECT COALESCE(MAX(seq), 0) as m FROM scroll_tiles').get().m;
      const id = `tile_${crypto.randomBytes(6).toString('hex')}`;
      const now = new Date().toISOString();

      db.prepare(`
        INSERT INTO scroll_tiles (id, seq, visitor_id, pen_name, title, inscription, region_pigment, image_data, is_seed, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
      `).run(id, maxSeq + 1, vid, penName, title, inscription, pigment, body.image_data, now);

      db.prepare('INSERT INTO traces (visitor_id, event_type, region, detail, created_at) VALUES (?, ?, ?, ?, ?)').run(
        vid, 'scroll_cocreate', pigment === 'cinnabar' ? null : pigment, `#${maxSeq + 1} ${title}`, now
      );
      const p = getOrCreateProgress(vid);
      if (!p.stamps.includes('seal-cocreate')) {
        p.stamps.push('seal-cocreate');
        saveProgress(p);
      }
      const tile = db.prepare('SELECT * FROM scroll_tiles WHERE id = ?').get(id);
      sendJson(res, 201, { tile, progress: p });
      return;
    }

    // 7. Admin / Curator trace analytics backend overview
    if (pathname === '/api/admin/overview' && req.method === 'GET') {
      const kpis = {
        visitors: db.prepare('SELECT COUNT(*) as c FROM visitors').get().c,
        traces: db.prepare('SELECT COUNT(*) as c FROM traces').get().c,
        notes: db.prepare('SELECT COUNT(*) as c FROM spatial_notes').get().c,
        creations: db.prepare('SELECT COUNT(*) as c FROM creations').get().c,
        scroll_tiles: db.prepare('SELECT COUNT(*) as c FROM scroll_tiles').get().c,
        total_stamps: db
          .prepare('SELECT stamps_json FROM quest_progress')
          .all()
          .reduce((acc, r) => acc + JSON.parse(r.stamps_json || '[]').length, 0),
      };
      const topMuseums = db
        .prepare(`
          SELECT museum_name, region, COUNT(*) as count
          FROM traces
          WHERE museum_name IS NOT NULL AND museum_name != ''
          GROUP BY museum_name, region
          ORDER BY count DESC
          LIMIT 12
        `)
        .all();
      const eventBreakdown = db
        .prepare(`
          SELECT event_type, COUNT(*) as count
          FROM traces
          GROUP BY event_type
          ORDER BY count DESC
        `)
        .all();
      const archetypes = db
        .prepare(`
          SELECT COALESCE(archetype, '未定流派') as archetype, COUNT(*) as count
          FROM visitors
          GROUP BY COALESCE(archetype, '未定流派')
          ORDER BY count DESC
        `)
        .all();
      const recentTraces = db
        .prepare(`
          SELECT t.*, COALESCE(v.pen_name, t.visitor_id) as pen_name
          FROM traces t
          LEFT JOIN visitors v ON v.id = t.visitor_id
          ORDER BY t.id DESC
          LIMIT 80
        `)
        .all();
      const visitors = db
        .prepare(`
          SELECT v.*, q.stamps_json, q.visited_regions_json, q.story_choices_json
          FROM visitors v
          LEFT JOIN quest_progress q ON q.visitor_id = v.id
          ORDER BY v.last_seen_at DESC
          LIMIT 50
        `)
        .all()
        .map((r) => ({
          id: r.id,
          pen_name: r.pen_name,
          archetype: r.archetype,
          visit_count: r.visit_count,
          created_at: r.created_at,
          last_seen_at: r.last_seen_at,
          stamps_count: JSON.parse(r.stamps_json || '[]').length,
          regions_visited: JSON.parse(r.visited_regions_json || '[]'),
          story_chapters_done: Object.keys(JSON.parse(r.story_choices_json || '{}')).length,
        }));
      const notes = db.prepare('SELECT * FROM spatial_notes ORDER BY created_at DESC LIMIT 100').all();
      const creations = db
        .prepare('SELECT id, visitor_id, pen_name, title, museum_name, region, caption, likes, created_at FROM creations ORDER BY created_at DESC LIMIT 50')
        .all();

      sendJson(res, 200, {
        db_engine: 'Node 24 SQLite (atlas.sqlite)',
        kpis,
        topMuseums,
        eventBreakdown,
        archetypes,
        recentTraces,
        visitors,
        notes,
        creations,
      });
      return;
    }

    // 8. Admin export (JSON or CSV)
    if (pathname === '/api/admin/export' && req.method === 'GET') {
      const format = url.searchParams.get('format') || 'json';
      const traces = db.prepare('SELECT * FROM traces ORDER BY id DESC').all();
      if (format === 'csv') {
        const header = 'id,visitor_id,event_type,view,region,museum_id,museum_name,detail,created_at';
        const lines = traces.map((t) =>
          [t.id, t.visitor_id, t.event_type, t.view, t.region, t.museum_id, t.museum_name, t.detail, t.created_at]
            .map(csvEscape)
            .join(',')
        );
        res.writeHead(200, {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="museum_atlas_traces.csv"',
        });
        res.end('\uFEFF' + [header, ...lines].join('\n'));
        return;
      }
      const notes = db.prepare('SELECT * FROM spatial_notes').all();
      const visitors = db.prepare('SELECT * FROM visitors').all();
      const scroll = db.prepare('SELECT id,seq,visitor_id,pen_name,title,inscription,region_pigment,is_seed,created_at FROM scroll_tiles').all();
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': 'attachment; filename="museum_atlas_export.json"',
      });
      res.end(JSON.stringify({ exported_at: new Date().toISOString(), visitors, traces, notes, scroll }, null, 2));
      return;
    }

    if (pathname.startsWith('/api/')) {
      return sendJson(res, 404, { error: 'Unknown API endpoint' });
    }

    // Static file serving from dist/ with SPA fallback
    const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
    let filePath = path.join(DIST, safePath === '/' ? 'index.html' : safePath);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(DIST, 'index.html');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    console.error('[SERVER ERROR]', err);
    sendJson(res, err.message === 'PAYLOAD_TOO_LARGE' ? 413 : 500, { error: err.message || 'Internal error' });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`博物舆图志全栈服务已启动: http://127.0.0.1:${PORT} (SQLite: ${DB_PATH})`);
});
