-- MemoryLab portable SQLite schema (single-user, app-owned file)
-- This schema mirrors V1-V4 and is initialized by Spring SQL init.

CREATE TABLE IF NOT EXISTS sys_user (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  username           TEXT    NOT NULL UNIQUE,
  password_hash      TEXT    NOT NULL DEFAULT '',
  nickname           TEXT,
  email              TEXT,
  timezone           TEXT    NOT NULL DEFAULT 'Asia/Shanghai',
  day_cutoff_hour    INTEGER NOT NULL DEFAULT 4,
  daily_new_limit    INTEGER NOT NULL DEFAULT 20,
  daily_review_limit INTEGER NOT NULL DEFAULT 200,
  desired_retention  REAL    NOT NULL DEFAULT 0.900,
  created_at         TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted            INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS deck (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL,
  parent_id   INTEGER NOT NULL DEFAULT 0,
  name        TEXT    NOT NULL,
  description TEXT,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  card_count  INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted     INTEGER NOT NULL DEFAULT 0,
  UNIQUE (user_id, parent_id, name)
);
CREATE INDEX IF NOT EXISTS idx_deck_user ON deck(user_id, parent_id);

CREATE TABLE IF NOT EXISTS note (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL,
  deck_id    INTEGER NOT NULL,
  title      TEXT    NOT NULL,
  content_md TEXT,
  source     TEXT,
  chapter    TEXT,
  biz_key    TEXT,
  created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted    INTEGER NOT NULL DEFAULT 0,
  UNIQUE (user_id, biz_key)
);
CREATE INDEX IF NOT EXISTS idx_note_deck ON note(user_id, deck_id);

CREATE TABLE IF NOT EXISTS card (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id        INTEGER NOT NULL,
  note_id        INTEGER,
  deck_id        INTEGER NOT NULL,
  card_type      TEXT    NOT NULL DEFAULT 'QA',
  front          TEXT    NOT NULL,
  back           TEXT    NOT NULL,
  extra          TEXT,
  state          INTEGER NOT NULL DEFAULT 0,
  due_date       TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_review    TEXT,
  stability      REAL    NOT NULL DEFAULT 0,
  difficulty     REAL    NOT NULL DEFAULT 0,
  elapsed_days   INTEGER NOT NULL DEFAULT 0,
  scheduled_days INTEGER NOT NULL DEFAULT 0,
  reps           INTEGER NOT NULL DEFAULT 0,
  lapses         INTEGER NOT NULL DEFAULT 0,
  learning_step  INTEGER NOT NULL DEFAULT 0,
  suspended      INTEGER NOT NULL DEFAULT 0,
  leech          INTEGER NOT NULL DEFAULT 0,
  favorite       INTEGER NOT NULL DEFAULT 0,
  wrong          INTEGER NOT NULL DEFAULT 0,
  wrong_count    INTEGER NOT NULL DEFAULT 0,
  last_wrong_at  TEXT,
  version        INTEGER NOT NULL DEFAULT 0,
  created_at     TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted        INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_card_due ON card(user_id, state, due_date);
CREATE INDEX IF NOT EXISTS idx_card_deck ON card(user_id, deck_id);
CREATE INDEX IF NOT EXISTS idx_card_note ON card(note_id);
CREATE INDEX IF NOT EXISTS idx_card_favorite ON card(user_id, favorite);
CREATE INDEX IF NOT EXISTS idx_card_wrong ON card(user_id, wrong);

CREATE TABLE IF NOT EXISTS tag (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL,
  name       TEXT    NOT NULL,
  color      TEXT,
  created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, name)
);

CREATE TABLE IF NOT EXISTS card_tag (
  card_id INTEGER NOT NULL,
  tag_id  INTEGER NOT NULL,
  PRIMARY KEY (card_id, tag_id)
);
CREATE INDEX IF NOT EXISTS idx_card_tag_tag ON card_tag(tag_id);

CREATE TABLE IF NOT EXISTS review_log (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id            INTEGER NOT NULL,
  card_id            INTEGER NOT NULL,
  rating             INTEGER NOT NULL,
  state_before       INTEGER NOT NULL,
  state_after        INTEGER NOT NULL,
  stability_before   REAL    NOT NULL DEFAULT 0,
  stability_after    REAL    NOT NULL DEFAULT 0,
  difficulty_before  REAL    NOT NULL DEFAULT 0,
  difficulty_after   REAL    NOT NULL DEFAULT 0,
  elapsed_days       INTEGER NOT NULL DEFAULT 0,
  scheduled_days     INTEGER NOT NULL DEFAULT 0,
  review_duration_ms INTEGER NOT NULL DEFAULT 0,
  reviewed_at        TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  client_req_id      TEXT,
  UNIQUE (user_id, client_req_id)
);
CREATE INDEX IF NOT EXISTS idx_log_card ON review_log(card_id, reviewed_at);
CREATE INDEX IF NOT EXISTS idx_log_user ON review_log(user_id, reviewed_at);

CREATE TABLE IF NOT EXISTS fsrs_param (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id           INTEGER NOT NULL,
  version           TEXT    NOT NULL DEFAULT 'v4.5',
  weights           TEXT    NOT NULL,
  desired_retention REAL    NOT NULL DEFAULT 0.900,
  max_interval      INTEGER NOT NULL DEFAULT 36500,
  created_at        TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, version)
);

CREATE TABLE IF NOT EXISTS daily_stat (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL,
  stat_date    TEXT    NOT NULL,
  new_count    INTEGER NOT NULL DEFAULT 0,
  review_count INTEGER NOT NULL DEFAULT 0,
  again_count  INTEGER NOT NULL DEFAULT 0,
  hard_count   INTEGER NOT NULL DEFAULT 0,
  good_count   INTEGER NOT NULL DEFAULT 0,
  easy_count   INTEGER NOT NULL DEFAULT 0,
  retention    REAL    NOT NULL DEFAULT 0,
  study_ms     INTEGER NOT NULL DEFAULT 0,
  due_count    INTEGER NOT NULL DEFAULT 0,
  UNIQUE (user_id, stat_date)
);

CREATE TABLE IF NOT EXISTS import_job (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL,
  filename      TEXT    NOT NULL,
  file_hash     TEXT,
  status        TEXT    NOT NULL DEFAULT 'PENDING',
  total_notes   INTEGER NOT NULL DEFAULT 0,
  total_cards   INTEGER NOT NULL DEFAULT 0,
  created_cards INTEGER NOT NULL DEFAULT 0,
  skipped_cards INTEGER NOT NULL DEFAULT 0,
  error_msg     TEXT,
  created_at    TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  finished_at   TEXT
);
CREATE INDEX IF NOT EXISTS idx_import_user ON import_job(user_id, created_at);

CREATE TABLE IF NOT EXISTS study_session (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id        INTEGER NOT NULL,
  started_at     TEXT    NOT NULL,
  ended_at       TEXT,
  cards_reviewed INTEGER NOT NULL DEFAULT 0,
  again_count    INTEGER NOT NULL DEFAULT 0,
  duration_ms    INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_session_user ON study_session(user_id, started_at);

CREATE TABLE IF NOT EXISTS learning_method (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id        INTEGER NOT NULL DEFAULT 1,
  name           TEXT    NOT NULL,
  category       TEXT,
  description    TEXT,
  evidence_level TEXT    NOT NULL DEFAULT 'MEDIUM',
  source         TEXT,
  builtin        INTEGER NOT NULL DEFAULT 0,
  active         INTEGER NOT NULL DEFAULT 1,
  created_at     TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, name)
);

CREATE TABLE IF NOT EXISTS weekly_plan (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL DEFAULT 1,
  week_start TEXT    NOT NULL,
  week_end   TEXT    NOT NULL,
  status     TEXT    NOT NULL DEFAULT 'DRAFT',
  note       TEXT,
  created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, week_start)
);

CREATE TABLE IF NOT EXISTS weekly_plan_item (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  plan_id     INTEGER NOT NULL,
  method_id   INTEGER,
  custom_name TEXT,
  target_days INTEGER NOT NULL DEFAULT 5,
  avg_score   REAL,
  decision    TEXT,
  created_at  TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_item_plan ON weekly_plan_item(plan_id);
CREATE INDEX IF NOT EXISTS idx_item_method ON weekly_plan_item(method_id);

CREATE TABLE IF NOT EXISTS method_log (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL DEFAULT 1,
  item_id      INTEGER NOT NULL,
  log_date     TEXT    NOT NULL,
  score        INTEGER NOT NULL,
  note         TEXT,
  duration_min INTEGER NOT NULL DEFAULT 0,
  created_at   TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (item_id, log_date)
);
CREATE INDEX IF NOT EXISTS idx_log_user_date ON method_log(user_id, log_date);

-- Portable defaults. The real data migration replaces/ignores these rows.
INSERT OR IGNORE INTO sys_user (id, username, password_hash, nickname, timezone, daily_new_limit, daily_review_limit, desired_retention)
VALUES (1, 'me', '', '我', 'Asia/Shanghai', 20, 200, 0.900);

INSERT OR IGNORE INTO fsrs_param (user_id, version, weights, desired_retention, max_interval)
VALUES (1, 'v4.5', '[0.4,0.6,2.4,5.8,4.93,0.94,0.86,0.01,1.49,0.14,0.94,2.18,0.05,0.34,1.26,0.29,2.61]', 0.900, 36500);

INSERT OR IGNORE INTO deck (id, user_id, parent_id, name, description, sort_order)
VALUES (1, 1, 0, '操作系统原理', '导入课件与记忆卡', 0);

INSERT OR IGNORE INTO learning_method (id, user_id, name, category, description, evidence_level, source, builtin)
VALUES
(1, 1, '主动回忆（检索练习）', 'retrieval', '合上资料先回想，再核对答案', 'HIGH', 'Roediger & Karpicke 2006; Dunlosky 2013', 1),
(2, 1, '间隔重复', 'spacing', '把复习分散到多天，按遗忘概率排期', 'HIGH', 'Cepeda 2006; FSRS', 1),
(3, 1, '交错练习', 'interleaving', '不同题型/章节混合练，强迫先判断类型', 'MEDIUM', 'Rohrer & Taylor 2007', 1),
(4, 1, '精细化复述（问为什么）', 'elaboration', '对结论追问为什么/什么情况下不成立', 'MEDIUM', 'Dunlosky 2013', 1),
(5, 1, '自我解释', 'elaboration', '用自己的话解释每一步推导，而不是背结论', 'MEDIUM', 'Dunlosky 2013', 1),
(6, 1, '费曼技巧', 'elaboration', '假装讲给外行听，卡住的地方就是没懂', 'MEDIUM', '自我解释的变体', 1),
(7, 1, '闪卡自测', 'retrieval', '问题→先答→翻面核对，适合碎片时间', 'HIGH', '测试效应', 1),
(8, 1, '思维导图', 'note-taking', '画结构图梳理关系', 'LOW', 'Dunlosky 2013 评估为低效用', 1),
(9, 1, '划线/重读', 'note-taking', '熟悉感强但提取弱，容易产生“会了”的错觉', 'LOW', 'Dunlosky 2013 评估为低效用', 1);
