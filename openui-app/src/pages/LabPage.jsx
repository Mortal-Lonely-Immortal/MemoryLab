import React, { useCallback, useEffect, useState } from 'react';
import { v1, errorText } from '../api';
import { PageHead, Surface, Btn, ErrorBox, Empty, Loading } from '../components';

function today() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function LabPage() {
  const [plan, setPlan] = useState(null);
  const [methods, setMethods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [p, m] = await Promise.all([
        v1('/method-lab/plan/current'),
        v1('/method-lab/methods'),
      ]);
      setPlan(p || null);
      setMethods(Array.isArray(m) ? m : []);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function score(item, value) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await v1('/method-lab/score', { method: 'POST', body: { itemId: item.id, date: today(), score: value } });
      await load();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHead kicker="METHOD LAB / WEEKLY" title="LAB 方法" sub="本周方法论执行计划与每日打分。" >
        <Btn onClick={load} disabled={loading || busy}>刷新计划</Btn>
      </PageHead>

      {error ? <ErrorBox>{error}</ErrorBox> : null}
      {loading ? <Loading text="正在读取本周方法计划" /> : null}

      {!loading && plan ? (
        <div className="ml-grid ml-grid-2">
          <Surface className="ml-card-pad">
            <h2 className="ml-card-title">本周计划 · {plan.weekStart} — {plan.weekEnd}</h2>
            <p className="ml-card-sub">{plan.note || '本周自动生成，可调整。'}</p>
            <div className="ml-lab-list" style={{ marginTop: 12 }}>
              {(plan.items || []).map((item) => (
                <div className="ml-lab-item" key={item.id}>
                  <div>
                    <b>{item.name}</b>
                    <p>{item.description || item.category} · 目标 {item.targetDays} 天 · 均分 {item.avgScore == null ? '—' : Number(item.avgScore).toFixed(1)}</p>
                  </div>
                  <div className="ml-lab-score">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} type="button" disabled={busy} onClick={() => score(item, n)} title={`今日打分 ${n}`}>{n}</button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Surface>

          <Surface className="ml-card-pad">
            <h2 className="ml-card-title">方法库 · {methods.length} 个</h2>
            <div className="ml-lab-list" style={{ marginTop: 10 }}>
              {methods.map((m) => (
                <div className="ml-lab-item" key={m.id}>
                  <div>
                    <b>{m.name}</b>
                    <p>{m.category} · {m.evidenceLevel || '—'}</p>
                  </div>
                  <span className="ml-chip">{m.category || 'method'}</span>
                </div>
              ))}
            </div>
          </Surface>
        </div>
      ) : null}

      {!loading && !plan && !error ? (
        <Empty title="本周还没有计划" text="经典界面可以生成和调整本周方法计划；新界面会继续迁移这一步。" />
      ) : null}
    </div>
  );
}
