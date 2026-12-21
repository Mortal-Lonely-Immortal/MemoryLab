/* New Learning Monitor — 记录知识库/文档阅读与 AI 出题。
 *
 * 设计：
 * - 程序打开时加载；只在文档阅读会话或 AI 出题时计时，不统计空挂时间。
 * - 站内阅读：previewKbFile / openReadingMaterial / openBookPage 打开时 startDoc，
 *   closeModal/遮罩关闭时 stopDoc；切到别的文档时自动结束上一段。
 * - 外部打开（知识库 OPEN 调用系统程序）：openKbFile 成功后 startExternalDoc，
 *   应用重新获得焦点时结束；按“离开应用去读文档”的时间近似。
 * - 教程阅读（docs 的 VIEW）由后端 study-time 记录并写入新学，前端只补汲取点。
 * - AI 出题（exam-ai）成功后 recordAIQuiz，题数与生成用时写入新学。
 * - 事件 POST 到 docs-service：/api/tutor/new-learning/event；失败进本地队列，
 *   下次打开或网络恢复时补发。
 */
(function (global) {
  'use strict';

  var API = '/api';
  var QUEUE_KEY = 'memoryLabNewLearningQueue';
  var SESSION_MIN_SECONDS = 5;
  var REWARD_MIN_SECONDS = 30;
  var MAX_SESSION_SECONDS = 4 * 3600;
  var MAX_QUEUE = 80;
  var AI_QUESTION_MINUTES = 1;
  var state = { doc: null, flushing: false };

  function nowMs() { return Date.now(); }

  function localDateKey(value) {
    var d = value instanceof Date ? value : new Date(value || nowMs());
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function readQueue() {
    try {
      var q = JSON.parse(global.localStorage.getItem(QUEUE_KEY) || '[]');
      return Array.isArray(q) ? q : [];
    } catch (e) { return []; }
  }

  function writeQueue(list) {
    try {
      if (!list.length) global.localStorage.removeItem(QUEUE_KEY);
      else global.localStorage.setItem(QUEUE_KEY, JSON.stringify(list.slice(-MAX_QUEUE)));
    } catch (e) {}
  }

  function send(payload) {
    return global.fetch(API + '/tutor/new-learning/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json().catch(function () { return {}; });
    });
  }

  function postEvent(payload) {
    return send(payload).catch(function () {
      var q = readQueue();
      q.push(payload);
      writeQueue(q);
      return null;
    });
  }

  function flushQueue() {
    if (state.flushing) return Promise.resolve(0);
    var q = readQueue();
    if (!q.length) return Promise.resolve(0);
    state.flushing = true;
    var remain = [];
    var sent = 0;
    var chain = Promise.resolve();
    q.forEach(function (payload) {
      chain = chain.then(function () {
        return send(payload).then(function () { sent++; }, function () { remain.push(payload); });
      });
    });
    return chain.then(function () {
      writeQueue(remain);
      state.flushing = false;
      return sent;
    }, function () {
      state.flushing = false;
      writeQueue(remain);
      return sent;
    });
  }

  function currentUserId() {
    try { return Number(global.MEMORYLAB_USER_ID || 1) || 1; } catch (e) { return 1; }
  }

  function readingPoints(seconds) {
    seconds = Number(seconds) || 0;
    if (seconds < REWARD_MIN_SECONDS) return 0;
    return Math.min(4, Math.max(1, Math.floor(seconds / 300)));
  }

  function aiQuizPoints(questions) {
    questions = Number(questions) || 0;
    if (questions <= 0) return 0;
    return Math.min(4, Math.max(1, Math.ceil(questions / 3)));
  }

  function awardAbsorb(points) {
    if (!points) return;
    try {
      if (typeof global.awardPersona === 'function') global.awardPersona('absorb', points);
    } catch (e) {}
  }

  function startDoc(opts) {
    opts = opts || {};
    stopDoc('switch');
    var mode = opts.external ? 'external' : 'modal';
    state.doc = {
      mode: mode,
      source: String(opts.source || 'knowledge_base'),
      title: String(opts.title || '未命名文档').slice(0, 200),
      startedAt: nowMs(),
      minSeconds: opts.minSeconds != null ? Number(opts.minSeconds) : SESSION_MIN_SECONDS
    };
    return state.doc;
  }

  function startExternalDoc(opts) {
    opts = opts || {};
    opts.external = true;
    return startDoc(opts);
  }

  function stopDoc(reason, onlyMode) {
    var doc = state.doc;
    if (!doc) return null;
    if (onlyMode && doc.mode !== onlyMode) return null;
    state.doc = null;
    var seconds = Math.round((nowMs() - doc.startedAt) / 1000);
    seconds = Math.max(0, Math.min(MAX_SESSION_SECONDS, seconds));
    if (seconds < doc.minSeconds) return { skipped: true, seconds: seconds, reason: reason };
    var payload = {
      event_type: 'doc_read',
      source: doc.source,
      title: doc.title,
      seconds: seconds,
      questions: 0,
      date: localDateKey(new Date()),
      user_id: currentUserId()
    };
    postEvent(payload);
    var points = readingPoints(seconds);
    awardAbsorb(points);
    return { seconds: seconds, absorb: points, reason: reason, source: doc.source, title: doc.title };
  }

  function stopModalDoc(reason) { return stopDoc(reason || 'modal-close', 'modal'); }
  function stopExternalDoc(reason) { return stopDoc(reason || 'external-return', 'external'); }

  function recordAIQuiz(opts) {
    opts = opts || {};
    var questions = Math.max(0, Math.min(200, Math.round(Number(opts.questions) || 0)));
    var seconds = Math.max(0, Math.min(MAX_SESSION_SECONDS, Math.round(Number(opts.seconds) || 0)));
    if (!questions && !seconds) return { skipped: true, questions: 0, seconds: 0, absorb: 0 };
    var payload = {
      event_type: 'ai_quiz',
      source: String(opts.source || 'exam-ai'),
      title: String(opts.title || 'AI 出题').slice(0, 200),
      seconds: seconds,
      questions: questions,
      date: localDateKey(new Date()),
      user_id: currentUserId()
    };
    postEvent(payload);
    var points = aiQuizPoints(questions);
    awardAbsorb(points);
    return { questions: questions, seconds: seconds, absorb: points };
  }

  // 教程阅读由 docs-service 的 /documents/<id>/study-time 写入新学；这里只补汲取点。
  function awardReading(seconds) {
    var points = readingPoints(seconds);
    awardAbsorb(points);
    return points;
  }

  function getActiveDoc() {
    if (!state.doc) return null;
    return {
      mode: state.doc.mode,
      source: state.doc.source,
      title: state.doc.title,
      seconds: Math.round((nowMs() - state.doc.startedAt) / 1000)
    };
  }

  function init() {
    if (typeof global.addEventListener === 'function') {
      global.addEventListener('focus', function () {
        stopExternalDoc('focus-return');
      });
      global.addEventListener('pagehide', function () {
        stopDoc('pagehide');
        flushQueue();
      });
      global.addEventListener('beforeunload', function () {
        stopDoc('beforeunload');
      });
    }
    if (typeof global.document !== 'undefined' && global.document.addEventListener) {
      global.document.addEventListener('visibilitychange', function () {
        if (global.document.visibilityState === 'hidden') stopModalDoc('hidden');
        else flushQueue();
      });
    }
    flushQueue();
  }

  var api = {
    init: init,
    startDoc: startDoc,
    startExternalDoc: startExternalDoc,
    stopDoc: stopDoc,
    stopModalDoc: stopModalDoc,
    stopExternalDoc: stopExternalDoc,
    recordAIQuiz: recordAIQuiz,
    awardReading: awardReading,
    getActiveDoc: getActiveDoc,
    flushQueue: flushQueue,
    _test: {
      localDateKey: localDateKey,
      readingPoints: readingPoints,
      aiQuizPoints: aiQuizPoints,
      sessionMinSeconds: SESSION_MIN_SECONDS,
      rewardMinSeconds: REWARD_MIN_SECONDS,
      aiQuestionMinutes: AI_QUESTION_MINUTES
    }
  };

  global.NewLearningMonitor = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  init();
})(typeof window !== 'undefined' ? window : globalThis);
