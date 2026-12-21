# -*- coding: utf-8 -*-
"""新学监视数据：知识库/文档阅读时长 + AI 出题。

数据口径（与 p5/new-learning-monitor.js、STATS 页保持一致）：
- doc_read：完成一次文档/知识库预览/阅读会话后的实际停留秒数。
- ai_quiz：一次 AI 出题成功生成并保存的题目；seconds 是生成用时，questions 是题数。
- 新学当量（分钟）= 阅读秒数/60 + AI 出题用时/60 + AI 题数 × 1。
  AI 题按 1 题 ≈ 1 分钟当量折算；该权重在 QUESTION_MINUTES 中集中定义。
- 数据库只追加事件；按天聚合由 heatmap() 完成，可回填历史数据。
"""
import datetime as _dt

ALLOWED_TYPES = ("doc_read", "ai_quiz")
MAX_SECONDS = 4 * 3600
MAX_QUESTIONS = 200
QUESTION_MINUTES = 1.0
MAX_DAYS = 366


def ensure_table(conn):
    """幂等建表；调用方决定是否 commit。"""
    conn.execute(
        """CREATE TABLE IF NOT EXISTS new_learning_events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL DEFAULT 1,
            event_type TEXT NOT NULL,
            source TEXT DEFAULT '',
            title TEXT DEFAULT '',
            seconds INTEGER NOT NULL DEFAULT 0,
            questions INTEGER NOT NULL DEFAULT 0,
            event_date TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )"""
    )
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_new_learning_user_date "
        "ON new_learning_events(user_id, event_date)"
    )


def _safe_date(value, today=None):
    today = today or _dt.date.today()
    if value:
        try:
            raw = str(value).strip()[:10]
            day = _dt.date.fromisoformat(raw)
            # 允许本年度/上一年回填，以及跨时区一天内的日期；拒绝明显未来日期。
            if day <= today + _dt.timedelta(days=1) and day >= today - _dt.timedelta(days=MAX_DAYS + 7):
                return day.isoformat()
        except Exception:
            pass
    return today.isoformat()


def _clamp_int(value, low, high):
    try:
        return max(low, min(high, int(value)))
    except Exception:
        return low


def record_event(event_type, seconds=0, questions=0, source="", title="",
                 user_id=1, event_date=None, _conn=None):
    """写入一条新学事件；返回写入后的事件摘要。"""
    event_type = str(event_type or "").strip()
    if event_type not in ALLOWED_TYPES:
        raise ValueError("event_type 只能是 doc_read 或 ai_quiz")
    seconds = _clamp_int(seconds, 0, MAX_SECONDS)
    questions = _clamp_int(questions, 0, MAX_QUESTIONS)
    if event_type == "doc_read":
        if seconds <= 0:
            raise ValueError("doc_read 需要大于 0 的阅读秒数")
        questions = 0
    elif event_type == "ai_quiz":
        if questions <= 0 and seconds <= 0:
            raise ValueError("ai_quiz 需要题数或生成用时")
    title = str(title or "").strip()[:200]
    source = str(source or "").strip()[:80]
    day = _safe_date(event_date)

    own = _conn is None
    conn = _conn
    if conn is None:
        from deeptutor.database import get_db
        conn = get_db()
    try:
        ensure_table(conn)
        cur = conn.execute(
            """INSERT INTO new_learning_events
               (user_id, event_type, source, title, seconds, questions, event_date)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            (int(user_id or 1), event_type, source, title, seconds, questions, day),
        )
        event_id = cur.lastrowid
        if own:
            conn.commit()
        return {
            "id": event_id,
            "user_id": int(user_id or 1),
            "event_type": event_type,
            "source": source,
            "title": title,
            "seconds": seconds,
            "questions": questions,
            "event_date": day,
            "value": round(seconds / 60.0 + questions * QUESTION_MINUTES, 2),
        }
    finally:
        if own:
            conn.close()


def heatmap(days=365, user_id=1, today=None, _conn=None):
    """返回最近 days 天的新学热力数据与摘要。"""
    days = max(1, min(MAX_DAYS, int(days or 365)))
    today = today or _dt.date.today()
    if isinstance(today, str):
        today = _dt.date.fromisoformat(today[:10])
    start = today - _dt.timedelta(days=days - 1)

    own = _conn is None
    conn = _conn
    if conn is None:
        from deeptutor.database import get_db
        conn = get_db()
    try:
        ensure_table(conn)
        rows = conn.execute(
            """SELECT event_date,
                      COALESCE(SUM(seconds), 0) AS seconds,
                      COALESCE(SUM(CASE WHEN event_type = 'doc_read' THEN seconds ELSE 0 END), 0) AS read_seconds,
                      COALESCE(SUM(CASE WHEN event_type = 'ai_quiz' THEN seconds ELSE 0 END), 0) AS ai_seconds,
                      COALESCE(SUM(questions), 0) AS questions,
                      COUNT(*) AS events
               FROM new_learning_events
               WHERE user_id = ? AND event_date >= ? AND event_date <= ?
               GROUP BY event_date
               ORDER BY event_date ASC""",
            (int(user_id or 1), start.isoformat(), today.isoformat()),
        ).fetchall()
    finally:
        if own:
            conn.close()

    items = []
    total_seconds = total_read = total_ai = total_questions = total_events = 0
    total_value = 0.0
    for r in rows:
        row = dict(r) if not isinstance(r, dict) else r
        seconds = int(row.get("seconds") or 0)
        read_seconds = int(row.get("read_seconds") or 0)
        ai_seconds = int(row.get("ai_seconds") or 0)
        questions = int(row.get("questions") or 0)
        value = round(read_seconds / 60.0 + ai_seconds / 60.0 + questions * QUESTION_MINUTES, 2)
        items.append({
            "date": row.get("event_date"),
            "seconds": seconds,
            "read_seconds": read_seconds,
            "ai_seconds": ai_seconds,
            "questions": questions,
            "events": int(row.get("events") or 0),
            "value": value,
        })
        total_seconds += seconds
        total_read += read_seconds
        total_ai += ai_seconds
        total_questions += questions
        total_events += int(row.get("events") or 0)
        total_value += value

    active_days = len(items)
    summary = {
        "total_seconds": total_seconds,
        "read_seconds": total_read,
        "ai_seconds": total_ai,
        "total_questions": total_questions,
        "total_events": total_events,
        "active_days": active_days,
        "active_ratio": round(active_days / float(days), 4),
        "total_value": round(total_value, 2),
    }
    return {
        "days": days,
        "start": start.isoformat(),
        "end": today.isoformat(),
        "question_minutes": QUESTION_MINUTES,
        "items": items,
        "summary": summary,
    }
