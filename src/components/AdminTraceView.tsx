import React, { useEffect, useState } from 'react';
import { Database, Download, RefreshCw, Trash2 } from 'lucide-react';
import { AdminOverviewData, deleteCreation, deleteNote, fetchAdminOverview, triggerExport } from '../utils/api';

const EVENT_LABELS: Record<string, string> = {
  page_view: '页面切换',
  region_dive: '区域下潜',
  museum_open: '披览馆舍',
  model_style_toggle: '3D 材质切换',
  story_choice: '剧情抉择',
  quest_stamp: '盖取印信',
  note_pin: '随处题跋',
  solo_creation: '个体创作',
  scroll_cocreate: '共创长卷',
};

export const AdminTraceView: React.FC = () => {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'traces' | 'visitors' | 'notes' | 'creations'>('traces');

  const refresh = async () => {
    setLoading(true);
    const res = await fetchAdminOverview();
    setData(res);
    setLoading(false);
  };

  useEffect(() => {
    void refresh();
  }, []);

  const handleDelNote = async (id: string) => {
    await deleteNote(id);
    void refresh();
  };

  const handleDelCreation = async (id: string) => {
    await deleteCreation(id);
    void refresh();
  };

  return (
    <div className="archive-page">
      <header className="archive-header">
        <div>
          <div className="tracked-label">CURATOR TELEMETRY · BACKEND ARCHIVE</div>
          <h2 className="archive-title">观览足迹与后台档案室</h2>
          <p className="archive-sub">
            {data ? `存储引擎：${data.db_engine} · 实时留存匿名访客路径、馆舍热度、剧情流派、空间题跋与共创作品。` : '正在读取持久化后台数据...'}
          </p>
        </div>

        <div className="toolbar-right">
          <button className="ink-button" onClick={refresh}>
            <RefreshCw size={13} /> 刷新数据
          </button>
          <button className="ink-button" onClick={() => triggerExport('csv')}>
            <Download size={13} /> 导出 CSV
          </button>
          <button className="ink-button active" onClick={() => triggerExport('json')}>
            <Database size={13} /> 导出 JSON
          </button>
        </div>
      </header>

      {!loading && !data && (
        <div className="admin-offline-banner">
          未能连接至后台 SQLite 接口（<code>/api/admin/overview</code>）。请运行 <code>node server/index.mjs</code> 启动全栈持久化服务。
        </div>
      )}

      {data && (
        <>
          <div className="admin-kpi-grid">
            <div className="kpi-card">
              <span>独立访客</span>
              <strong>{data.kpis.visitors}</strong>
            </div>
            <div className="kpi-card">
              <span>留痕行为总数</span>
              <strong>{data.kpis.traces}</strong>
            </div>
            <div className="kpi-card">
              <span>朱砂印信发放</span>
              <strong>{data.kpis.total_stamps}</strong>
            </div>
            <div className="kpi-card">
              <span>随处题跋留言</span>
              <strong>{data.kpis.notes}</strong>
            </div>
            <div className="kpi-card">
              <span>藏书票作品</span>
              <strong>{data.kpis.creations}</strong>
            </div>
            <div className="kpi-card">
              <span>共创长卷段数</span>
              <strong>{data.kpis.scroll_tiles}</strong>
            </div>
          </div>

          <div className="admin-charts-row">
            <div className="admin-panel">
              <h3>博物馆热度榜（按真实点击）</h3>
              {data.topMuseums.length === 0 ? (
                <p className="empty-hint">暂无馆舍浏览记录，快去三维舆图点开几座博物馆吧。</p>
              ) : (
                <ul className="rank-list">
                  {data.topMuseums.map((m, i) => (
                    <li key={`${m.museum_name}-${i}`}>
                      <span>
                        <i className={`region-dot ${m.region || 'taiwan'}`} /> {m.museum_name}
                      </span>
                      <strong>{m.count} 次</strong>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="admin-panel">
              <h3>互动事件分布</h3>
              <ul className="rank-list">
                {data.eventBreakdown.map((e) => (
                  <li key={e.event_type}>
                    <span>{EVENT_LABELS[e.event_type] || e.event_type}</span>
                    <strong>{e.count}</strong>
                  </li>
                ))}
              </ul>
            </div>
            <div className="admin-panel">
              <h3>剧情流派占比</h3>
              <ul className="rank-list">
                {data.archetypes.map((a) => (
                  <li key={a.archetype}>
                    <span>{a.archetype}</span>
                    <strong>{a.count} 人</strong>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="archive-toolbar" style={{ marginTop: 28 }}>
            <div className="toolbar-group">
              {(
                [
                  ['traces', `实时轨迹 (${data.recentTraces.length})`],
                  ['visitors', `访客名册 (${data.visitors.length})`],
                  ['notes', `题跋管理 (${data.notes.length})`],
                  ['creations', `作品管理 (${data.creations.length})`],
                ] as const
              ).map(([k, lbl]) => (
                <button key={k} className={`filter-pill ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {tab === 'traces' && (
            <div className="archive-table-wrap">
              <table className="archive-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>时间</th>
                    <th>访客</th>
                    <th>动作</th>
                    <th>视图/地区</th>
                    <th>对象与详情</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentTraces.map((t) => (
                    <tr key={t.id}>
                      <td className="mono-cell">#{t.id}</td>
                      <td className="mono-cell">{t.created_at.slice(5, 19).replace('T', ' ')}</td>
                      <td>{t.pen_name}</td>
                      <td>{EVENT_LABELS[t.event_type] || t.event_type}</td>
                      <td>{[t.view, t.region].filter(Boolean).join(' · ') || '—'}</td>
                      <td>{[t.museum_name, t.detail].filter(Boolean).join(' — ') || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'visitors' && (
            <div className="archive-table-wrap">
              <table className="archive-table">
                <thead>
                  <tr>
                    <th>笔名 / ID</th>
                    <th>流派</th>
                    <th>印信数</th>
                    <th>剧情进度</th>
                    <th>已访地区</th>
                    <th>最近活跃</th>
                  </tr>
                </thead>
                <tbody>
                  {data.visitors.map((v) => (
                    <tr key={v.id}>
                      <td>
                        <strong>{v.pen_name}</strong>
                        <div className="tbl-en mono-cell">{v.id}</div>
                      </td>
                      <td>{v.archetype || '未定'}</td>
                      <td className="mono-cell">{v.stamps_count} / 6</td>
                      <td className="mono-cell">{v.story_chapters_done} / 4 回</td>
                      <td>{v.regions_visited.join(', ') || '—'}</td>
                      <td className="mono-cell">{v.last_seen_at.slice(0, 19).replace('T', ' ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'notes' && (
            <div className="archive-table-wrap">
              <table className="archive-table">
                <thead>
                  <tr>
                    <th>署名</th>
                    <th>位置</th>
                    <th>内容</th>
                    <th>同赏</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {data.notes.map((n) => (
                    <tr key={n.id}>
                      <td>{n.pen_name}</td>
                      <td>{n.museum_name || n.view} ({Math.round(n.x_pct)}%, {Math.round(n.y_pct)}%)</td>
                      <td>{n.content}</td>
                      <td className="mono-cell">{n.likes}</td>
                      <td>
                        <button className="cinnabar-mini" onClick={() => handleDelNote(n.id)}>
                          <Trash2 size={12} style={{ verticalAlign: 'middle' }} /> 删除
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'creations' && (
            <div className="archive-table-wrap">
              <table className="archive-table">
                <thead>
                  <tr>
                    <th>作品题名</th>
                    <th>作者</th>
                    <th>关联馆舍</th>
                    <th>点赞</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {data.creations.map((c) => (
                    <tr key={c.id}>
                      <td>{c.title}</td>
                      <td>{c.pen_name}</td>
                      <td>{c.museum_name || '—'}</td>
                      <td className="mono-cell">{c.likes}</td>
                      <td>
                        <button className="cinnabar-mini" onClick={() => handleDelCreation(c.id)}>
                          <Trash2 size={12} style={{ verticalAlign: 'middle' }} /> 删除
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
};
