/*
 * TutorImageViewer — pan/zoom viewer for AI-generated images and HTML figures.
 * Pure state helpers are exported through _test so they can be unit-tested in Node.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TutorImageViewer = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var MIN_ZOOM = 0.25;
  var MAX_ZOOM = 8;
  var WHEEL_SENSITIVITY = 0.0016;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function clampZoom(value, min, max) {
    var lo = Number.isFinite(min) ? min : MIN_ZOOM;
    var hi = Number.isFinite(max) ? max : MAX_ZOOM;
    var v = Number(value);
    if (!Number.isFinite(v)) return 1;
    return Math.max(lo, Math.min(hi, v));
  }

  function createState() {
    return { scale: 1, x: 0, y: 0 };
  }

  function resetState() {
    return createState();
  }

  function panBy(state, dx, dy) {
    var s = state || createState();
    return {
      scale: Number.isFinite(s.scale) ? s.scale : 1,
      x: (Number(s.x) || 0) + (Number(dx) || 0),
      y: (Number(s.y) || 0) + (Number(dy) || 0)
    };
  }

  /**
   * Zoom around a focus point measured from the stage centre.
   * Keeps the content point under the cursor stationary.
   */
  function zoomAround(state, factor, focusX, focusY, minZoom, maxZoom) {
    var s = state || createState();
    var prev = clampZoom(s.scale, minZoom, maxZoom);
    var f = Number.isFinite(Number(factor)) && Number(factor) > 0 ? Number(factor) : 1;
    var next = clampZoom(prev * f, minZoom, maxZoom);
    var ratio = next / prev;
    var fx = Number(focusX) || 0;
    var fy = Number(focusY) || 0;
    return {
      scale: next,
      x: fx - (fx - (Number(s.x) || 0)) * ratio,
      y: fy - (fy - (Number(s.y) || 0)) * ratio
    };
  }

  function wheelFactor(deltaY) {
    var d = Number(deltaY);
    if (!Number.isFinite(d)) d = 0;
    d = clamp(d, -240, 240);
    return Math.exp(-d * WHEEL_SENSITIVITY);
  }

  function zoomPercent(scale) {
    return Math.round((Number(scale) || 1) * 100) + '%';
  }

  /**
   * Fit a fixed logical canvas (the 1200x800 HTML/SVG diagram canvas) inside
   * the viewer stage, leaving a little padding. Never upscales past maxScale.
   */
  function fitScale(contentWidth, contentHeight, stageWidth, stageHeight, padding, maxScale) {
    var cw = Number(contentWidth);
    var ch = Number(contentHeight);
    var sw = Number(stageWidth);
    var sh = Number(stageHeight);
    var pad = Number.isFinite(Number(padding)) ? Math.max(0, Number(padding)) : 24;
    var cap = Number.isFinite(Number(maxScale)) ? Number(maxScale) : 1;
    if (!(cw > 0 && ch > 0 && sw > 0 && sh > 0)) return 1;
    var fit = Math.min((sw - pad) / cw, (sh - pad) / ch, cap);
    return fit > 0 && Number.isFinite(fit) ? fit : 1;
  }

  var doc = typeof document !== 'undefined' ? document : null;
  var overlay = null;
  var stage = null;
  var host = null;
  var titleEl = null;
  var zoomEl = null;
  var state = createState();
  var baseScale = 1;
  var drag = null;
  var current = null;
  var boundMedia = false;

  function ensureDom() {
    if (!doc) return null;
    if (overlay) return overlay;
    overlay = doc.createElement('div');
    overlay.id = 'dt-image-viewer';
    overlay.className = 'dt-iv';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-hidden', 'true');
    overlay.setAttribute('aria-label', '图片查看器');
    overlay.innerHTML =
      '<div class="dt-iv-bar">' +
        '<div class="dt-iv-title"></div>' +
        '<div class="dt-iv-tools">' +
          '<button type="button" class="dt-iv-btn" data-iv="out" aria-label="缩小" title="缩小">−</button>' +
          '<span class="dt-iv-zoom" aria-live="polite">100%</span>' +
          '<button type="button" class="dt-iv-btn" data-iv="in" aria-label="放大" title="放大">+</button>' +
          '<button type="button" class="dt-iv-btn" data-iv="fit" title="重置大小和位置">FIT 复位</button>' +
          '<button type="button" class="dt-iv-btn" data-iv="close" aria-label="关闭查看器" title="关闭 (Esc)">CLOSE 关闭</button>' +
        '</div>' +
      '</div>' +
      '<div class="dt-iv-stage" data-iv-stage><div class="dt-iv-item"></div></div>' +
      '<div class="dt-iv-tip">拖动平移 · 滚轮缩放 · 双击复位 · Esc 关闭</div>';

    doc.body.appendChild(overlay);
    stage = overlay.querySelector('[data-iv-stage]');
    host = overlay.querySelector('.dt-iv-item');
    titleEl = overlay.querySelector('.dt-iv-title');
    zoomEl = overlay.querySelector('.dt-iv-zoom');
    bindDom();
    return overlay;
  }

  function applyState() {
    if (!host) return;
    host.style.transform = 'translate(' + state.x + 'px,' + state.y + 'px) scale(' + (baseScale * state.scale) + ')';
    if (zoomEl) zoomEl.textContent = zoomPercent(state.scale);
  }

  function stageFocus(clientX, clientY) {
    if (!stage) return { x: 0, y: 0 };
    var rect = stage.getBoundingClientRect();
    return {
      x: clientX - (rect.left + rect.width / 2),
      y: clientY - (rect.top + rect.height / 2)
    };
  }

  function zoomAt(factor, clientX, clientY) {
    var p = stageFocus(clientX, clientY);
    state = zoomAround(state, factor, p.x, p.y, MIN_ZOOM, MAX_ZOOM);
    applyState();
  }

  function fitForCurrent() {
    if (!stage || !current || current.kind !== 'html') return 1;
    return fitScale(1200, 800, stage.clientWidth, stage.clientHeight, 28, 1);
  }

  function resetView() {
    state = resetState();
    var item = host && host.firstChild;
    if (item && item.tagName === 'IMG') item.style.transform = '';
    baseScale = fitForCurrent();
    applyState();
  }

  function bindDom() {
    if (!overlay || !stage) return;

    overlay.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-iv]') : null;
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      var action = btn.getAttribute('data-iv');
      if (action === 'close') close();
      else if (action === 'fit') resetView();
      else if (action === 'in') zoomAt(1.25, 0, 0);
      else if (action === 'out') zoomAt(0.8, 0, 0);
    });

    stage.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      drag = {
        id: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        baseX: state.x,
        baseY: state.y
      };
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
      stage.classList.add('is-dragging');
      e.preventDefault();
    });

    stage.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      state = {
        scale: state.scale,
        x: drag.baseX + (e.clientX - drag.startX),
        y: drag.baseY + (e.clientY - drag.startY)
      };
      applyState();
    });

    function endDrag(e) {
      if (!drag) return;
      try {
        if (e && e.pointerId !== undefined) stage.releasePointerCapture(e.pointerId);
      } catch (err) { /* ignore */ }
      drag = null;
      stage.classList.remove('is-dragging');
    }
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);

    stage.addEventListener('wheel', function (e) {
      e.preventDefault();
      zoomAt(wheelFactor(e.deltaY), e.clientX, e.clientY);
    }, { passive: false });

    stage.addEventListener('dblclick', function (e) {
      e.preventDefault();
      resetView();
    });

    doc.addEventListener('keydown', function (e) {
      if (!isOpen()) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomAt(1.25, 0, 0); }
      else if (e.key === '-') { e.preventDefault(); zoomAt(0.8, 0, 0); }
      else if (e.key === '0') { e.preventDefault(); resetView(); }
    });
  }

  function open(opts) {
    if (!doc) return;
    ensureDom();
    opts = opts || {};
    current = { kind: opts.kind === 'html' ? 'html' : 'image', title: opts.title || '导师生成图' };
    titleEl.textContent = current.title;
    host.innerHTML = '';
    if (current.kind === 'html') {
      var frame = doc.createElement('iframe');
      frame.className = 'dt-iv-frame';
      frame.width = '1200';
      frame.height = '800';
      frame.setAttribute('sandbox', '');
      frame.setAttribute('title', current.title);
      frame.setAttribute('srcdoc', String(opts.html || ''));
      host.appendChild(frame);
    } else {
      var img = doc.createElement('img');
      img.className = 'dt-iv-img';
      img.draggable = false;
      img.alt = current.title;
      img.src = String(opts.src || '');
      host.appendChild(img);
    }
    state = resetState();
    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    doc.body.classList.add('dt-iv-lock');
    // The stage only has a measurable size once the dialog is visible. Fit the
    // whole 1200x800 HTML canvas inside it, so the initial view is complete.
    baseScale = fitForCurrent();
    applyState();
    var closeBtn = overlay.querySelector('[data-iv="close"]');
    if (closeBtn && closeBtn.focus) setTimeout(function () { try { closeBtn.focus(); } catch (err) { /* ignore */ } }, 0);
  }

  function close() {
    if (!overlay) return;
    overlay.classList.remove('is-open');
    overlay.setAttribute('aria-hidden', 'true');
    if (doc && doc.body) doc.body.classList.remove('dt-iv-lock');
    drag = null;
    if (stage) stage.classList.remove('is-dragging');
    current = null;
  }

  function isOpen() {
    return !!(overlay && overlay.classList.contains('is-open'));
  }

  function bindTutorMedia() {
    if (boundMedia || !doc) return;
    boundMedia = true;
    // Capture phase so clicking an image does not navigate its anchor to a new tab.
    doc.addEventListener('click', function (e) {
      var target = e.target;
      if (!target || !target.closest) return;
      var img = target.closest('.dt-msg-figure img');
      if (img) {
        e.preventDefault();
        e.stopPropagation();
        var fig = img.closest('.dt-msg-figure');
        var cap = fig && fig.querySelector('.dt-media-caption');
        open({
          kind: 'image',
          src: img.currentSrc || img.getAttribute('src') || '',
          title: (fig && fig.getAttribute('data-caption')) || (cap && cap.textContent) || img.getAttribute('alt') || '导师生成图'
        });
        return;
      }
      var zoomBtn = target.closest('[data-dt-figure-open]');
      if (zoomBtn) {
        e.preventDefault();
        e.stopPropagation();
        var box = zoomBtn.closest('.dt-figure');
        var iframe = box && box.querySelector('iframe');
        var figImg = box && box.querySelector('.dt-figure-img');
        var figTitle = (box && box.getAttribute('data-caption')) || '导师图解';
        if (iframe) {
          open({ kind: 'html', html: iframe.getAttribute('srcdoc') || '', title: figTitle });
        } else if (figImg) {
          open({ kind: 'image', src: figImg.currentSrc || figImg.getAttribute('src') || '', title: figTitle });
        }
      }
    }, true);
  }

  if (doc) {
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', bindTutorMedia);
    else bindTutorMedia();
  }

  return {
    open: open,
    close: close,
    isOpen: isOpen,
    bindTutorMedia: bindTutorMedia,
    _test: {
      MIN_ZOOM: MIN_ZOOM,
      MAX_ZOOM: MAX_ZOOM,
      clamp: clamp,
      clampZoom: clampZoom,
      createState: createState,
      resetState: resetState,
      panBy: panBy,
      zoomAround: zoomAround,
      wheelFactor: wheelFactor,
      zoomPercent: zoomPercent,
      fitScale: fitScale
    }
  };
});
