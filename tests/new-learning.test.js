'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const monitor = require('../p5/new-learning-monitor.js');
const t = monitor._test;

test('reading points: 30s starts reward, 5min per point, capped at 4', () => {
  assert.equal(t.readingPoints(0), 0);
  assert.equal(t.readingPoints(29), 0);
  assert.equal(t.readingPoints(30), 1);
  assert.equal(t.readingPoints(300), 1);
  assert.equal(t.readingPoints(600), 2);
  assert.equal(t.readingPoints(1200), 4);
  assert.equal(t.readingPoints(99999), 4);
});

test('AI quiz points scale with questions, capped at 4', () => {
  assert.equal(t.aiQuizPoints(0), 0);
  assert.equal(t.aiQuizPoints(1), 1);
  assert.equal(t.aiQuizPoints(3), 1);
  assert.equal(t.aiQuizPoints(4), 2);
  assert.equal(t.aiQuizPoints(10), 4);
  assert.equal(t.aiQuizPoints(100), 4);
});

test('local date key uses local YYYY-MM-DD', () => {
  assert.equal(t.localDateKey(new Date(2026, 11, 20, 23, 30)), '2026-12-20');
  assert.equal(t.localDateKey(new Date(2027, 0, 1, 0, 5)), '2027-01-01');
});

test('monitor is wired into stats, KB readers, docs tutorial and AI quiz', () => {
  const index = fs.readFileSync(path.join(ROOT, 'p5/index.html'), 'utf8');
  const dt = fs.readFileSync(path.join(ROOT, 'p5/deeptutor.js'), 'utf8');
  assert.ok(index.includes('new-learning-monitor.js?v='));
  assert.ok(index.includes('/tutor/new-learning/heatmap?days=365'));
  assert.ok(index.includes('NEW LEARNING HEATMAP 新学热力'));
  assert.ok(index.includes('new-heat-chart'));
  assert.ok(index.includes('recordAIQuiz'));
  assert.ok(index.includes('awardReading(timer.seconds)'));
  assert.ok(dt.includes("startDoc({ source: 'knowledge_base'"));
  assert.ok(dt.includes("startDoc({ source: 'reading'"));
  assert.ok(dt.includes("startDoc({ source: 'book'"));
  assert.ok(dt.includes('startExternalDoc'));
  assert.ok(dt.includes('stopModalDoc'));
});
