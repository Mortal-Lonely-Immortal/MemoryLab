import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { v1, errorText, formatDate } from '../api';
import { PageHead, Surface, Btn, Empty, ErrorBox, Loading } from '../components';

const DEFAULT_RATINGS = [
  { rating: 1, label: '忘记' },
  { rating: 2, label: '困难' },
  { rating: 3, label: '记得' },
  { rating: 4, label: '轻松' },
];

export default function ReviewPage() {
  const [queue, setQueue] = useState([]);
  const [index, setIndex] = useState(0);
  const [showBack, setShowBack] = useState(false);
  const [recall, setRecall] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [startedAt, setStartedAt] = useState(Date.now());

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await v1('/review/queue?user_id=1&limit=30');
      setQueue(Array.isArray(data) ? data : []);
      setIndex(0);
      setShowBack(false);
      setRecall('');
      setStartedAt(Date.now());
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const item = queue[index] || null;
  const card = item && item.card ? item.card : null;
  const ratings = useMemo(() => {
    const previews = item && Array.isArray(item.previews) ? item.previews : [];
    if (!previews.length) return DEFAULT_RATINGS;
    return previews.map((p, i) => ({
      rating: Number(p.rating) || i + 1,
      label: p.label || DEFAULT_RATINGS[i]?.label || `评分 ${i + 1}`,
      days: p.days,
    }));
  }, [item]);

  async function rate(rating) {
    if (!card || busy) return;
    setBusy(true);
    setError('');
    try {
      await v1(`/review/${card.id}`, {
        method: 'POST',
        body: {
          rating,
          durationMs: Math.max(1, Date.now() - startedAt),
          clientReqId: `openui-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        },
      });
      const next = index + 1;
      setIndex(next);
      setShowBack(false);
      setRecall('');
      setStartedAt(Date.now());
      if (next >= queue.length) await load();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHead
        kicker="RECALL / RATING"
        title="复习"
        sub="先凭记忆作答，再对照答案。评分只影响这张卡的下次到期。"
      >
        <Btn onClick={load} disabled={loading || busy}>重新取卡</Btn>
      </PageHead>

      {error ? <ErrorBox>{error}</ErrorBox> : null}
      {loading ? <Loading text="正在取复习队列" /> : null}

      {!loading && !queue.length ? (
        <Empty title="今天没有到期卡片" text="可以先去卡片页整理内容，或稍后再来。" />
      ) : null}

      {!loading && card ? (
        <div className="ml-review-layout">
          <div className="ml-review-card">
            <div className="ml-review-meta">
              <span>RECALL · {card.cardType || 'QA'} · {formatDate(card.dueDate)}</span>
              <span><strong>{index + 1}</strong> / {queue.length}</span>
            </div>
            <p className="ml-review-front">{card.front}</p>
            <p className="ml-review-label">凭记忆输入</p>
            <textarea
              className="ml-review-recall"
              value={recall}
              onChange={(e) => setRecall(e.target.value)}
              placeholder="先不要看答案，写出你记得的内容…"
              disabled={busy}
            />
            {showBack ? (
              <div className="ml-review-back">{card.back || '（这张卡没有背面内容）'}</div>
            ) : null}
            <div className="ml-review-actions">
              {!showBack ? (
                <Btn primary onClick={() => setShowBack(true)}>显示答案</Btn>
              ) : (
                ratings.map((r) => (
                  <Btn key={r.rating} onClick={() => rate(r.rating)} disabled={busy}>
                    {r.label}{r.days != null ? ` · ${r.days}天` : ''}
                  </Btn>
                ))
              )}
            </div>
          </div>

          <aside className="ml-rail">
            <h2>SESSION 本轮</h2>
            <div className="ml-rail-row"><span>进度</span><b>{index + 1} / {queue.length}</b></div>
            <div className="ml-rail-row"><span>当前状态</span><b>{showBack ? '看答案' : '回忆中'}</b></div>
            <div className="ml-rail-row"><span>卡片</span><b>#{card.id}</b></div>
            <div className="ml-rail-row"><span>复习次数</span><b>{card.reps ?? 0}</b></div>
            <div className="ml-rail-row"><span>遗忘次数</span><b>{card.lapses ?? 0}</b></div>
            <div className="ml-rail-row"><span>下次预览</span><b>{ratings.length ? `${ratings[0].days ?? '—'}天` : '—'}</b></div>
            <p className="ml-rail-note">
              评分按钮会在显示答案后出现。忘记、困难、记得、轻松分别对应不同的下次到期间隔。
            </p>
            <Btn onClick={() => setShowBack((value) => !value)}>
              {showBack ? '收起答案' : '直接看答案'}
            </Btn>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
