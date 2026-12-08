import React, { useEffect, useState } from 'react';
import { v1, errorText } from '../api';
import { PageHead, Surface, ErrorBox, Loading, Stat } from '../components';

function stateLabel(state) {
  return ({ 0: '新卡', 1: '学习中', 2: '复习中', 3: '重学' })[state] || `状态 ${state}`;
}

export default function StatsPage() {
  const [overview, setOverview] = useState(null);
  const [daily, setDaily] = useState([]);
  const [heat, setHeat] = useState([]);
  const [states, setStates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [o, d, h, s] = await Promise.all([
        v1('/stats/overview'),
        v1('/stats/daily?days=30'),
        v1('/stats/heatmap?days=90'),
        v1('/stats/card-states'),
      ]);
      setOverview(o || {});
      setDaily(Array.isArray(d) ? d : []);
      setHeat(Array.isArray(h) ? h : []);
      setStates(Array.isArray(s) ? s : []);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const maxDaily = Math.max(1, ...daily.map((d) => Number(d.reviewCount || 0)));
  const maxHeat = Math.max(1, ...heat.map((d) => Number(d.count || 0)));

  return (
    <div>
      <PageHead kicker="METRICS / RETENTION" title="统计" sub="每日复习、保持率、状态分布与全年热力图。" />

      {error ? <ErrorBox>{error}</ErrorBox> : null}
      {loading ? <Loading text="正在计算统计" /> : null}

      {!loading && overview ? (
        <>
          <div className="ml-grid ml-grid-4" style={{ marginBottom: 14 }}>
            <Stat value={overview.todayDue ?? 0} label="Due today 今日到期" />
            <Stat value={overview.todayReviewed ?? 0} label="Reviewed 今日已复习" />
            <Stat value={`${Math.round((overview.retention7d || 0) * 100)}%`} label="Retention 近7天保持率" />
            <Stat value={overview.totalCards ?? 0} label="Total 卡片总数" />
          </div>

          <div className="ml-grid ml-grid-2">
            <Surface className="ml-card-pad">
              <h2 className="ml-card-title">近 30 天复习</h2>
              <div style={{ display: 'flex', alignItems: 'end', gap: 4, height: 150, padding: '10px 0 0' }}>
                {daily.map((d) => (
                  <div key={d.date} title={`${d.date} · 复习 ${d.reviewCount} · 新卡 ${d.newCount}`} style={{ flex: 1, display: 'flex', alignItems: 'end', height: '100%' }}>
                    <div style={{ width: '100%', height: `${Math.max(3, (Number(d.reviewCount) / maxDaily) * 100)}%`, background: 'var(--ml-accent)', opacity: d.reviewCount ? 0.82 : 0.16, borderRadius: 2 }} />
                  </div>
                ))}
              </div>
              <p className="ml-card-sub" style={{ marginTop: 8 }}>柱高为每日复习量；空柱表示当天无记录。</p>
            </Surface>

            <Surface className="ml-card-pad">
              <h2 className="ml-card-title">卡片状态</h2>
              <div className="ml-grid ml-grid-2">
                {states.map((s) => (
                  <div className="ml-rail-row" key={s.state}>
                    <span>{stateLabel(s.state)}</span>
                    <b>{s.count}</b>
                  </div>
                ))}
              </div>
              {!states.length ? <p className="ml-card-sub">暂无状态数据。</p> : null}
            </Surface>
          </div>

          <Surface className="ml-card-pad" style={{ marginTop: 14 }}>
            <h2 className="ml-card-title">近 90 天热力</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 12 }}>
              {heat.map((d) => (
                <span
                  key={d.date}
                  title={`${d.date} · ${d.count} 次`}
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: 3,
                    background: 'var(--ml-accent)',
                    opacity: d.count ? Math.max(0.25, Number(d.count) / maxHeat) : 0.08,
                  }}
                />
              ))}
              {!heat.length ? <p className="ml-card-sub">暂无热力数据。</p> : null}
            </div>
          </Surface>
        </>
      ) : null}
    </div>
  );
}
