/* Generic storyboard player for animated teaching diagrams.
 * The build step injects STORYBOARD (JSON) and the diagram SVG inline.
 * Interactive mode plays/scrubs the steps; ?export=1 freezes controls and
 * exposes window.__seek(ms) so an automated renderer can capture GIF frames.
 */
(function () {
  'use strict';
  var S = window.STORYBOARD || {};
  var steps = Array.isArray(S.steps) ? S.steps : [];
  if (!steps.length) return;

  var exportMode = new URLSearchParams(location.search).get('export') === '1';
  if (exportMode) document.body.classList.add('export');

  var $ = function (id) { return document.getElementById(id); };
  var els = {
    stepNow: $('stepNow'), stepTotal: $('stepTotal'), stepBadge: $('stepBadge'),
    stepTitle: $('stepTitle'), stepBody: $('stepBody'), stepFormula: $('stepFormula'),
    dots: $('dots'), btnPlay: $('btnPlay'), btnPrev: $('btnPrev'), btnNext: $('btnNext'), btnReplay: $('btnReplay')
  };
  var parts = Array.prototype.slice.call(document.querySelectorAll('[data-part]'));
  var firstStep = new Map();
  steps.forEach(function (s, i) {
    (s.show || []).forEach(function (id) {
      if (!firstStep.has(id)) firstStep.set(id, i);
    });
  });

  var starts = [];
  var total = 0;
  steps.forEach(function (s) {
    starts.push(total);
    total += Math.max(1000, Number(s.holdMs) || 4000);
  });

  var idx = 0;
  var elapsed = 0;
  var playing = false;
  var raf = 0;
  var lastTs = 0;
  var shownStep = -1;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function stepAt(t) {
    var k = 0;
    while (k + 1 < steps.length && starts[k + 1] <= t) k++;
    return k;
  }

  function setCaption(k) {
    var s = steps[k] || {};
    els.stepBadge.textContent = s.badge || '';
    els.stepTitle.textContent = s.title || '';
    els.stepBody.textContent = s.body || '';
    els.stepFormula.textContent = s.formula || '';
    els.stepFormula.style.display = s.formula ? 'inline-block' : 'none';
    els.stepNow.textContent = String(k + 1).padStart(2, '0');
    Array.prototype.forEach.call(els.dots.children, function (d, i) {
      d.classList.toggle('active', i === k);
      d.classList.toggle('done', i < k);
      d.setAttribute('aria-current', i === k ? 'step' : 'false');
    });
  }

  function focusSet(k) {
    return new Set((steps[k] && steps[k].focus) || []);
  }

  // Interactive mode: CSS transitions handle opacity; classes drive state.
  function applyStep(k) {
    var focus = focusSet(k);
    parts.forEach(function (p) {
      var id = p.getAttribute('data-part');
      var fs = firstStep.has(id) ? firstStep.get(id) : null;
      p.classList.toggle('is-on', fs !== null && fs <= k);
      p.classList.toggle('is-focus', focus.has(id));
    });
    setCaption(k);
  }

  // Export mode: determine every opacity from the timeline only, so screenshots
  // at arbitrary timestamps are deterministic and need no CSS animation clock.
  function renderAt(t) {
    var k = stepAt(t);
    var focus = focusSet(k);
    parts.forEach(function (p) {
      var id = p.getAttribute('data-part');
      var fs = firstStep.has(id) ? firstStep.get(id) : null;
      var a = 0;
      // Structural parts (cell body, gates, operators) are not "revealed" by
      // any step: they form the permanent diagram and must stay visible.
      if (fs === null) a = 1;
      else if (fs <= k) a = clamp((t - starts[fs]) / 650, 0, 1);
      p.style.opacity = a.toFixed(3);
      p.classList.toggle('is-focus', focus.has(id));
    });
    setCaption(k);
  }

  window.__duration = total;
  window.__steps = starts;
  window.__seek = function (t) {
    t = Number(t) || 0;
    renderAt(clamp(t, 0, total));
  };

  if (exportMode) {
    renderAt(0);
    var ready = function () { window.__ready = true; };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(ready); else ready();
    return;
  }

  els.stepTotal.textContent = String(steps.length).padStart(2, '0');
  steps.forEach(function (s, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'dot';
    b.textContent = String(i + 1).padStart(2, '0');
    b.title = s.badge || ('第 ' + (i + 1) + ' 步');
    b.setAttribute('aria-label', '跳到第 ' + (i + 1) + ' 步：' + (s.title || ''));
    b.addEventListener('click', function () { goToStep(i); });
    els.dots.appendChild(b);
  });

  applyStep(0);

  function updatePlayLabel() {
    els.btnPlay.textContent = playing ? '暂停' : (elapsed >= total - 1 ? '重播' : '播放');
    els.btnPlay.setAttribute('aria-label', playing ? '暂停播放' : '开始播放');
  }

  function tick(ts) {
    if (!playing) return;
    if (!lastTs) lastTs = ts;
    var dt = Math.min(100, ts - lastTs);
    lastTs = ts;
    elapsed += dt;
    if (elapsed >= total) {
      elapsed = total;
      playing = false;
      shownStep = steps.length - 1;
      applyStep(shownStep);
      updatePlayLabel();
      return;
    }
    var k = stepAt(elapsed);
    if (k !== shownStep) {
      shownStep = k;
      applyStep(k);
    }
    updatePlayLabel();
    raf = requestAnimationFrame(tick);
  }

  function play() {
    if (elapsed >= total - 1) {
      elapsed = 0;
      shownStep = 0;
      applyStep(0);
    }
    playing = true;
    lastTs = 0;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
    updatePlayLabel();
  }

  function pause() {
    playing = false;
    cancelAnimationFrame(raf);
    updatePlayLabel();
  }

  function goToStep(k) {
    pause();
    k = clamp(k, 0, steps.length - 1);
    elapsed = starts[k] + 1;
    shownStep = k;
    applyStep(k);
    updatePlayLabel();
  }

  els.btnPlay.addEventListener('click', function () { if (playing) pause(); else play(); });
  els.btnPrev.addEventListener('click', function () { goToStep(stepAt(elapsed) - 1); });
  els.btnNext.addEventListener('click', function () { goToStep(stepAt(elapsed) + 1); });
  els.btnReplay.addEventListener('click', function () {
    elapsed = 0; shownStep = 0; applyStep(0); play();
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.target && /INPUT|TEXTAREA|SELECT/.test(ev.target.tagName || '')) return;
    if (ev.key === ' ') { ev.preventDefault(); if (playing) pause(); else play(); }
    if (ev.key === 'ArrowRight') goToStep(stepAt(elapsed) + 1);
    if (ev.key === 'ArrowLeft') goToStep(stepAt(elapsed) - 1);
  });

  updatePlayLabel();
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce) {
    setTimeout(function () { shownStep = 0; applyStep(0); play(); }, 320);
  }
})();
