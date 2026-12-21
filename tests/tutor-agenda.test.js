'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const js = fs.readFileSync(path.join(ROOT, 'p5/deeptutor.js'), 'utf8');

function extractFunction(name) {
  const start = js.indexOf('function ' + name + '(');
  assert.ok(start >= 0, `missing ${name}`);
  let i = js.indexOf('{', start);
  let depth = 0;
  for (; i < js.length; i++) {
    if (js[i] === '{') depth++;
    else if (js[i] === '}') {
      depth--;
      if (depth === 0) return js.slice(start, i + 1);
    }
  }
  throw new Error('unclosed ' + name);
}

const stripClock = new Function(extractFunction('agentTodoStripClock') + '; return agentTodoStripClock;')();
const todoTitle = new Function('agentTodoStripClock', extractFunction('agentTodoTitle') + '; return agentTodoTitle;')(stripClock);
const todoDetail = new Function('agentTodoStripClock', extractFunction('agentTodoDetail') + '; return agentTodoDetail;')(stripClock);

test('todo title/detail strip dates, AGENT PLAN metadata and clock times', () => {
  assert.equal(todoTitle('12/20 操作系统：2020 A 卷计算题 4 类'), '操作系统：2020 A 卷计算题 4 类');
  assert.equal(todoTitle('12/22 操作系统：考前看一页纸（09:00–09:30）'), '操作系统：考前看一页纸');
  const d = todoDetail('AGENT PLAN · 期末考试周 · 操作系统原理 · 2026-12-20 · 约 80 分钟；读《保分手册》§六，亲手算银行家；资料：知识库');
  assert.ok(!d.includes('AGENT PLAN'));
  assert.ok(!d.includes('约 80 分钟'));
  assert.ok(d.startsWith('读《保分手册》'));
  const d2 = todoDetail('AGENT PLAN · 操作系统原理 · 2026-12-22 · 约 30 分钟；10:00 明德楼 238 考试；带一页纸');
  assert.ok(!/\d{1,2}:\d{2}/.test(d2));
});

test('today agenda renders tasks and exams as todos without clock times', () => {
  const today = '2026-12-20';
  const fn = new Function(
    'agentLocalDateKey', 'esc', 'agentTodoTitle', 'agentTodoDetail',
    extractFunction('agentTodoAgendaHtml') + '; return agentTodoAgendaHtml;'
  )(
    (v) => (v instanceof Date ? today : String(v || '').slice(0, 10)),
    (v) => String(v || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'),
    todoTitle,
    todoDetail
  );
  const cards = [
    { id: '1', title: '12/20 操作系统：2020 A 卷计算题 4 类', note: 'AGENT PLAN · 期末考试周 · 操作系统原理 · 2026-12-20 · 约 80 分钟；读《保分手册》§六', status: 'todo', archived: 0, due_date: today },
    { id: '2', title: '12/20 计网：第4章 4.5–4.8', note: 'AGENT PLAN · 期末考试周 · 计算机网络 · 2026-12-20 · 约 60 分钟；默写路由协议对比表', status: 'doing', archived: 0, due_date: today },
    { id: '3', title: '12/20 嵌入式：8051 定时器', note: 'AGENT PLAN · 期末考试周 · 嵌入式系统原理 · 2026-12-20 · 约 30 分钟；初值计算', status: 'done', archived: 0, due_date: today },
    { id: '4', title: '12/20 已归档', status: 'todo', archived: 1, due_date: today },
    { id: '5', title: '12/21 明天', status: 'todo', archived: 0, due_date: '2026-12-21' },
  ];
  const events = [
    { id: 'e1', title: '【考试】操作系统原理', start: '2026-12-20T02:00:00Z', notes: '[AGENT-PLAN:操作系统原理] 10:00 考试' },
    { id: 'e2', title: '操作系统｜学习时间块', start: '2026-12-20T06:00:00Z', notes: '' },
  ];
  const html = fn(events, cards);
  assert.ok(html.includes('今日待办'));
  assert.ok(html.includes('TODAY TODOS'));
  assert.ok(html.includes('操作系统：2020 A 卷计算题 4 类'));
  assert.ok(html.includes('计网：第4章 4.5–4.8'));
  assert.ok(html.includes('嵌入式：8051 定时器'));
  assert.ok(html.includes('考试'));
  assert.ok(!html.includes('已归档'));
  assert.ok(!html.includes('明天'));
  assert.ok(!html.includes('学习时间块'));
  assert.ok(!html.includes('agenda-block-time'));
  assert.ok(!/\d{2}:\d{2}/.test(html), 'todo agenda must not render clock times');
  assert.ok(html.includes('is-done'));
  assert.ok(html.includes('已完成'));
  const empty = fn([], [{ id: 'x', title: '12/21', due_date: '2026-12-21', archived: 0, status: 'todo' }]);
  assert.ok(empty.includes('今天没有待办'));
});

test('calendar page reads task board and uses todo agenda instead of timeline', () => {
  const cal = js.slice(js.indexOf('async function calendar(content)'), js.indexOf('function newEvent()'));
  assert.ok(cal.includes("dtApi('/api/task-board')"));
  assert.ok(cal.includes('agentTodoAgendaHtml(events, cards)'));
  assert.ok(cal.includes('TODAY TODOS 今日待办'));
  assert.ok(!cal.includes('agentAgendaHtml(events)'), 'calendar page should no longer render the time axis');
});
