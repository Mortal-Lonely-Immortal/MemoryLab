import React, { useCallback, useEffect, useState } from 'react';
import { v1, errorText, qs } from '../api';
import { PageHead, Surface, Btn, Empty, ErrorBox, Loading, TextInput } from '../components';

export default function CardsPage() {
  const [decks, setDecks] = useState([]);
  const [cards, setCards] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [deckId, setDeckId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const size = 20;

  useEffect(() => {
    v1('/decks').then((data) => setDecks(Array.isArray(data) ? data : [])).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const query = qs({ page, size, keyword: keyword.trim(), deckId: deckId || undefined });
      const data = await v1('/cards?' + query);
      setCards(data?.records || []);
      setTotal(data?.total || 0);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }, [page, keyword, deckId]);

  useEffect(() => { load(); }, [load]);

  async function toggleFavorite(card) {
    try {
      await v1(`/cards/${card.id}/favorite?favorite=${!card.favorite}`, { method: 'POST' });
      setCards((rows) => rows.map((row) => row.id === card.id ? { ...row, favorite: !row.favorite } : row));
    } catch (e) {
      setError(errorText(e));
    }
  }

  const pages = Math.max(1, Math.ceil(total / size));

  return (
    <div>
      <PageHead
        kicker="LIBRARY / CARDS"
        title="卡片"
        sub="搜索、按卡组筛选和分页都在这里。完整编辑与批量操作仍可从经典界面进入。"
      >
        <Btn onClick={load} disabled={loading}>刷新</Btn>
      </PageHead>

      <div className="ml-toolbar">
        <TextInput
          className="ml-input"
          placeholder="搜索卡片…"
          value={keyword}
          onChange={(e) => { setKeyword(e.target.value); setPage(1); }}
        />
        <select
          className="ml-select ml-native-select"
          value={deckId}
          onChange={(e) => { setDeckId(e.target.value); setPage(1); }}
        >
          <option value="">全部卡组</option>
          {decks.map((deck) => (
            <option key={deck.id} value={deck.id}>{deck.name} · {deck.cardCount}</option>
          ))}
        </select>
        <span className="ml-chip">结果 <strong>{total}</strong></span>
      </div>

      {error ? <ErrorBox>{error}</ErrorBox> : null}
      {loading ? <Loading text="正在加载卡片" /> : null}

      {!loading && !cards.length ? <Empty title="没有匹配的卡片" text="换一个关键词或卡组试试。" /> : null}

      {!loading && cards.length ? (
        <div className="ml-list">
          {cards.map((card) => (
            <div className="ml-list-row" key={card.id}>
              <div className="ml-list-front">
                {card.front}
                <div className="ml-list-meta">
                  #{card.id} · {card.cardType || 'QA'} · {card.deckId ? `卡组 ${card.deckId}` : '未分组'}
                </div>
              </div>
              <div className="ml-list-actions">
                <span className="ml-list-meta">{card.favorite ? '★' : '☆'}</span>
                <Btn onClick={() => toggleFavorite(card)}>
                  {card.favorite ? '取消收藏' : '收藏'}
                </Btn>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="ml-pager">
        <Btn disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>上一页</Btn>
        <span>第 {page} / {pages} 页</span>
        <Btn disabled={page >= pages || loading} onClick={() => setPage((p) => p + 1)}>下一页</Btn>
      </div>
    </div>
  );
}
