'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const viewer = require('../p5/tutor-image-viewer.js');
const t = viewer._test;

test('clampZoom keeps zoom inside configured bounds', () => {
  assert.equal(t.clampZoom(0.01, 0.25, 8), 0.25);
  assert.equal(t.clampZoom(99, 0.25, 8), 8);
  assert.equal(t.clampZoom(1.5, 0.25, 8), 1.5);
  assert.equal(t.clampZoom('bad', 0.25, 8), 1);
});

test('wheel up zooms in and wheel down zooms out', () => {
  assert.ok(t.wheelFactor(-120) > 1, 'wheel up should zoom in');
  assert.ok(t.wheelFactor(120) < 1, 'wheel down should zoom out');
  assert.equal(t.wheelFactor(0), 1);
});

test('wheel factor is bounded for huge delta values', () => {
  assert.ok(t.wheelFactor(-99999) <= Math.exp(240 * 0.0016) + 1e-9);
  assert.ok(t.wheelFactor(99999) >= Math.exp(-240 * 0.0016) - 1e-9);
});

test('zoomAround keeps the content point under the cursor stationary', () => {
  const before = { scale: 1, x: 0, y: 0 };
  const focusX = 120;
  const focusY = -80;
  const worldX = (focusX - before.x) / before.scale;
  const worldY = (focusY - before.y) / before.scale;
  const after = t.zoomAround(before, 1.5, focusX, focusY, 0.25, 8);
  assert.ok(after.scale > 1);
  assert.ok(Math.abs((focusX - after.x) / after.scale - worldX) < 1e-9);
  assert.ok(Math.abs((focusY - after.y) / after.scale - worldY) < 1e-9);
});

test('zoomAround clamps at max and min zoom', () => {
  const start = { scale: 7, x: 0, y: 0 };
  const atMax = t.zoomAround(start, 10, 0, 0, 0.25, 8);
  assert.equal(atMax.scale, 8);
  const atMin = t.zoomAround({ scale: 0.3, x: 0, y: 0 }, 0.1, 0, 0, 0.25, 8);
  assert.equal(atMin.scale, 0.25);
});

test('panBy translates without changing zoom', () => {
  const state = t.panBy({ scale: 1.8, x: 10, y: -20 }, 35, 12);
  assert.equal(state.scale, 1.8);
  assert.equal(state.x, 45);
  assert.equal(state.y, -8);
});

test('resetState restores fit position', () => {
  const reset = t.resetState();
  assert.deepEqual(reset, { scale: 1, x: 0, y: 0 });
});

test('zoomPercent formats zoom for the toolbar', () => {
  assert.equal(t.zoomPercent(1), '100%');
  assert.equal(t.zoomPercent(1.5), '150%');
  assert.equal(t.zoomPercent(0.333), '33%');
});

test('fitScale fits a 1200x800 canvas completely inside the viewer stage', () => {
  const fit = t.fitScale(1200, 800, 1000, 700, 24, 1);
  assert.ok(Math.abs(fit - Math.min((1000 - 24) / 1200, (700 - 24) / 800)) < 1e-9);
  assert.ok(fit < 1);
  assert.ok(fit * 1200 <= 1000 - 24 + 1e-9);
  assert.ok(fit * 800 <= 700 - 24 + 1e-9);
});

test('fitScale never upscales a diagram beyond its logical size', () => {
  assert.equal(t.fitScale(1200, 800, 1600, 1000, 28, 1), 1);
});

test('fitScale falls back safely when stage or content has no size', () => {
  assert.equal(t.fitScale(0, 0, 1000, 700), 1);
  assert.equal(t.fitScale(1200, 800, 0, 0), 1);
});
