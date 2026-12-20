'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const dt = fs.readFileSync(path.join(ROOT, 'p5/deeptutor.js'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'p5/deeptutor.css'), 'utf8');
const html = fs.readFileSync(path.join(ROOT, 'p5/index.html'), 'utf8');

test('saved figures reuse the pan/zoom viewer with full initial fit', () => {
  assert.match(dt, /function openSavedFigure/);
  assert.match(dt, /window\.TutorImageViewer\.open\(\{ kind: 'html', html: html, title: title \}\)/);
  const viewer = fs.readFileSync(path.join(ROOT, 'p5/tutor-image-viewer.js'), 'utf8');
  assert.match(viewer, /function fitForCurrent/);
  assert.match(viewer, /stage\.addEventListener\('wheel'/);
  assert.match(viewer, /stage\.addEventListener\('pointerdown'/);
});

test('notebook records are individual big-title cards with a reader', () => {
  assert.match(dt, /class="nb-records"/);
  assert.match(dt, /class="nb-card"/);
  assert.match(dt, /class="nb-card-title"/);
  assert.match(dt, /async function openNotebookRecord/);
  assert.match(dt, /class="nb-read"/);
  assert.match(dt, /noteDisplayTitle/);
  assert.match(dt, /notePreview/);
  assert.match(dt, /noteBodyHtml/);
  assert.match(dt, /DTWorkspace\.openNotebookRecord/);
  assert.match(dt, /openNotebookRecord: openNotebookRecord/);
});

test('modal supports a wide reading layout', () => {
  assert.match(dt, /function modal\(title, sub, body, opts\)/);
  assert.match(dt, /dt-modal-wide/);
  assert.match(dt, /modal\(n\.name \|\| 'NOTEBOOK'.*\{ wide: true \}\)/);
  assert.match(dt, /noteTypeLabel\(r\.type \|\| r\.record_type\)/);
});

test('reader/card styles exist and are readable rather than 8px', () => {
  for (const sel of ['.dt-modal-wide', '.nb-card-title', '.nb-card-preview', '.nb-read {', '.nb-reader-q', '.fig-card', '.nb-shelf-card']) {
    assert.ok(css.includes(sel), 'missing CSS selector ' + sel);
  }
  assert.match(css, /\.nb-read \{[\s\S]*?font-size:\s*15px/);
  assert.match(css, /\.nb-card-title \{[\s\S]*?font-size:\s*20px/);
  assert.match(css, /\.fig-title-btn \{[\s\S]*?font-size:\s*19px/);
});

test('asset versions are bumped for the UI refresh', () => {
  assert.ok(html.includes("deeptutor.js?v=20261220e"));
  assert.ok(html.includes("deeptutor.css?v=20261220f"));
});
