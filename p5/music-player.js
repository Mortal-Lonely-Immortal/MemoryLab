/* ============================================================
   MEMORY LAB · MUSIC PLAYER  (music-player.js)
   ------------------------------------------------------------
   A square, draggable, resizable frosted-glass floating player.

   Inside the glass: the "12-face" crystal (an icosahedron — 12
   vertices / 20 triangular facets, the same faceted core motif as
   the first opening-film poster) surrounded by four concentric
   orbit rings. Nothing else lives in the visual: no dust, no
   shards, no grid.

   Orbits
     · four rings, each with its own non-linear angular speed
       (integrated from a base rate + two sine modulations, so the
       instantaneous speed keeps changing, sometimes reversing)
     · each ring breathes with a different audio band (bass / low /
       mid / high) plus a shared beat impulse and a quiet idle
       breathing so the piece is alive when paused
     · rings pass behind and in front of the crystal (depth split)
       and carry one or two small beads on their own orbits

   Audio
     · three original ambient loops composed for this project
       (assets/audio/memento|focus|afterglow.mp3), looped seamlessly
     · import local files (button or drag & drop onto the window);
       local tracks join the playlist for the session
     · Web Audio AnalyserNode sits before the volume gain, so the
       visualizer reacts even at low volume; if Web Audio is
       unavailable the player still plays and the crystal uses a
       gentle synthetic pulse instead

   Window
     · drag by the title strip (or by dragging the crystal), resize
       from the bottom-right corner; always square; clamped to the
       viewport; position / size / volume / current track / open
       state persisted in localStorage
     · click the crystal (without dragging) toggles play / pause
     · closing the window keeps the music playing; the floating
       music chip reopens it and shows a small equaliser while
       playing
     · respects prefers-reduced-motion (calmer rotation, no beat
       flashes); no autoplay on load
   ============================================================ */
(function () {
  'use strict';

  var STORAGE_KEY = 'memoryLab.music.v1';
  var MIN_SIZE = 190;
  var MAX_SIZE = 560;
  var DEFAULT_SIZE = 320;

  var BUILTIN = [
    { id: 'memento', title: 'MEMENTO', cn: '记忆之器', file: 'memento.mp3' },
    { id: 'focus', title: 'FOCUS', cn: '专注', file: 'focus.mp3' },
    { id: 'afterglow', title: 'AFTERGLOW', cn: '余晖', file: 'afterglow.mp3' }
  ];

  function assetUrl(p) {
    try { return new URL(p, document.baseURI).href; } catch (e) { return p; }
  }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtTime(s) {
    if (!isFinite(s) || s < 0) return '--:--';
    s = Math.floor(s);
    return Math.floor(s / 60) + ':' + pad2(s % 60);
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function reducedMotion() {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  }

  /* ---------------- icons (inline svg, currentColor) ---------------- */
  var ICON = {
    note: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.2 17.4V5.4l9-1.9v12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.6" cy="17.5" r="2.7" fill="currentColor"/><circle cx="15.7" cy="15.6" r="2.7" fill="currentColor"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.4 5.2v13.6L19.6 12z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.8" y="4.8" width="3.9" height="14.4" rx="1.2" fill="currentColor"/><rect x="13.3" y="4.8" width="3.9" height="14.4" rx="1.2" fill="currentColor"/></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.2 5.6v12.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M18.8 5.8v12.4L9.3 12z" fill="currentColor"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.8 5.6v12.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M5.2 5.8v12.4L14.7 12z" fill="currentColor"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.2 6.2l11.6 11.6M17.8 6.2L6.2 17.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.4v13.2M5.4 12h13.2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    vol: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.6h3.3L12 5.8v12.4l-4.7-3.8H4z" fill="currentColor"/><path d="M15.2 9.1c1.15 1.6 1.15 4.2 0 5.8M17.9 6.6c2.35 3 2.35 7.8 0 10.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.6h3.3L12 5.8v12.4l-4.7-3.8H4z" fill="currentColor"/><path d="M15.4 9.4l5.2 5.2M20.6 9.4l-5.2 5.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>'
  };

  /* ---------------- palettes (crystal + orbits) per app theme ---------------- */
  var PALETTES = {
    black: {
      glow: [232, 16, 34],
      crystal: [[7, 12, 66], [21, 37, 128], [42, 78, 238], [112, 160, 255]],
      edge: [236, 243, 255], edgeGlow: [72, 112, 255], spec: [255, 255, 255],
      rings: [[255, 72, 82], [247, 244, 238], [232, 8, 22], [255, 182, 186]],
      ringGlow: [255, 44, 54],
      bead: [247, 244, 238], beadGlow: [255, 62, 72]
    },
    white: {
      glow: [53, 209, 232],
      crystal: [[9, 24, 110], [23, 56, 200], [42, 92, 255], [112, 166, 255]],
      edge: [242, 251, 255], edgeGlow: [53, 209, 232], spec: [255, 255, 255],
      rings: [[27, 87, 255], [53, 209, 232], [120, 200, 255], [32, 68, 202]],
      ringGlow: [27, 87, 255],
      bead: [234, 248, 255], beadGlow: [53, 209, 232]
    }
  };

  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function mixc(a, b, t) {
    t = clamp(t, 0, 1);
    return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
  }
  function themeName() {
    var t = document.documentElement.getAttribute('data-theme');
    return PALETTES[t] ? t : 'black';
  }

  /* ============================================================
     State / persistence
     ============================================================ */
  var state = {
    open: false,
    x: null,
    y: null,
    size: DEFAULT_SIZE,
    volume: 0.55,
    muted: false,
    idx: 0,
    playing: false,
    localSeq: 0
  };
  var tracks = [];
  var els = {};
  var audio = null;
  var graph = null;
  var drag = null;
  var resize = null;
  var seekHold = false;
  var errorFlag = false;
  var audioReady = false;

  function loadSaved() {
    var bag = {};
    try { bag = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; } catch (e) { bag = {}; }
    if (typeof bag.open === 'boolean') state.open = bag.open;
    if (typeof bag.x === 'number' && isFinite(bag.x)) state.x = bag.x;
    if (typeof bag.y === 'number' && isFinite(bag.y)) state.y = bag.y;
    if (typeof bag.size === 'number' && isFinite(bag.size)) state.size = bag.size;
    if (typeof bag.volume === 'number' && isFinite(bag.volume)) state.volume = clamp(bag.volume, 0, 1);
    if (typeof bag.muted === 'boolean') state.muted = bag.muted;
    state.trackId = typeof bag.trackId === 'string' ? bag.trackId : 'memento';
    state.hasSavedOpen = typeof bag.open === 'boolean';
  }
  var saveTimer = 0;
  function persist(now) {
    if (now) {
      writeSaved();
      return;
    }
    if (saveTimer) return;
    saveTimer = window.setTimeout(function () { saveTimer = 0; writeSaved(); }, 220);
  }
  function writeSaved() {
    try {
      var t = tracks[state.idx];
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        open: state.open,
        x: Math.round(state.x == null ? 0 : state.x),
        y: Math.round(state.y == null ? 0 : state.y),
        size: Math.round(state.size),
        volume: state.volume,
        muted: state.muted,
        trackId: t && !t.local ? t.id : 'memento'
      }));
    } catch (e) {}
  }

  /* ============================================================
     Audio engine
     ============================================================ */
  function ensureGraph() {
    if (graph) return graph;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      var ctx = new AC();
      var src = ctx.createMediaElementSource(audio);
      var analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.5;
      var gain = ctx.createGain();
      gain.gain.value = state.muted ? 0 : state.volume * 0.9;
      src.connect(analyser);
      analyser.connect(gain);
      gain.connect(ctx.destination);
      graph = {
        ctx: ctx,
        src: src,
        analyser: analyser,
        gain: gain,
        freq: new Uint8Array(analyser.frequencyBinCount),
        time: new Uint8Array(analyser.fftSize)
      };
      audio.volume = 1;
    } catch (e) {
      graph = null;
    }
    return graph;
  }

  function applyVolume() {
    if (graph) {
      graph.gain.gain.value = state.muted ? 0 : state.volume * 0.9;
      audio.muted = false;
    } else if (audio) {
      audio.volume = state.volume;
      audio.muted = state.muted;
    }
    if (els.mute) {
      els.mute.innerHTML = state.muted ? ICON.mute : ICON.vol;
      els.mute.setAttribute('aria-label', state.muted ? '取消静音' : '静音');
      els.mute.setAttribute('aria-pressed', state.muted ? 'true' : 'false');
    }
    if (els.vol) {
      els.vol.value = String(Math.round(state.volume * 100));
      els.vol.style.setProperty('--mlm-v', Math.round(state.volume * 100) + '%');
    }
  }

  function setPlayingUI() {
    if (els.play) {
      els.play.innerHTML = state.playing ? ICON.pause : ICON.play;
      els.play.setAttribute('aria-label', state.playing ? '暂停' : '播放');
    }
    if (els.win) els.win.classList.toggle('is-playing', state.playing);
    if (els.bubble) els.bubble.classList.toggle('is-playing', state.playing);
    if (els.bubble) {
      var t = tracks[state.idx];
      els.bubble.setAttribute('aria-label', (state.open ? '音乐播放器' : '打开音乐播放器') + (state.playing && t ? '，正在播放 ' + t.title : ''));
      els.bubble.title = state.playing && t ? '音乐播放器 · 正在播放 ' + t.title : '音乐播放器（可拖动 / 可缩放）';
    }
    if (els.win) els.win.classList.toggle('is-paused', !state.playing);
  }

  function play() {
    if (!audio) return;
    if (errorFlag) {
      errorFlag = false;
      if (audio.src) audio.load();
    }
    var g = ensureGraph();
    var p = null;
    try {
      if (g && g.ctx.state === 'suspended') g.ctx.resume();
      p = audio.play();
    } catch (e) { p = null; }
    if (p && p.catch) {
      p.catch(function () {
        state.playing = false;
        setPlayingUI();
      });
    }
  }
  function pause() {
    if (!audio) return;
    try { audio.pause(); } catch (e) {}
  }
  function togglePlay() {
    if (state.playing) pause(); else play();
  }

  function trackSrc(t) {
    return t.local ? t.src : assetUrl('assets/audio/' + t.file);
  }
  function currentTrack() { return tracks[state.idx] || tracks[0] || null; }

  function loadTrack(i, wantPlay) {
    if (!tracks.length) return;
    var wasPlaying = state.playing;
    state.idx = ((i % tracks.length) + tracks.length) % tracks.length;
    var t = currentTrack();
    errorFlag = false;
    audioReady = false;
    if (audio) {
      try { audio.pause(); } catch (e) {}
      audio.src = trackSrc(t);
      audio.load();
      try { audio.currentTime = 0; } catch (e) {}
    }
    updateTrackUI();
    updateProgress(0, 0);
    updateMediaSession(t);
    var shouldPlay = wantPlay == null ? wasPlaying : !!wantPlay;
    if (shouldPlay) play();
    persist();
  }

  function nextTrack() {
    var was = state.playing;
    loadTrack(state.idx + 1, was);
  }
  function prevTrack() {
    var was = state.playing;
    if (audio && audio.currentTime > 3) {
      try { audio.currentTime = 0; } catch (e) {}
      updateProgress(0, audio.duration || 0);
      return;
    }
    loadTrack(state.idx - 1, was);
  }

  function updateTrackUI() {
    var t = currentTrack();
    if (!t) return;
    if (els.title) els.title.textContent = t.title;
    if (els.cn) els.cn.textContent = t.cn || (t.local ? '本地音乐' : '');
    if (els.index) els.index.textContent = pad2(state.idx + 1) + ' / ' + pad2(tracks.length);
    if (els.cnt) els.cnt.textContent = pad2(tracks.length);
    if (els.win) els.win.classList.toggle('is-local', !!t.local);
    if (els.dur) els.dur.textContent = '--:--';
    if (els.cur) els.cur.textContent = '0:00';
    if (els.seek) {
      els.seek.value = '0';
      els.seek.style.setProperty('--mlm-p', '0%');
      els.seek.setAttribute('aria-valuetext', '0:00');
    }
    if (els.hint) els.hint.textContent = 'PRESS PLAY · 点击播放';
    setPlayingUI();
  }

  function updateProgress(cur, dur) {
    if (!els.seek) return;
    if (!seekHold) {
      var p = dur && isFinite(dur) && dur > 0 ? clamp(cur / dur, 0, 1) : 0;
      els.seek.value = String(Math.round(p * 1000));
      els.seek.style.setProperty('--mlm-p', (p * 100).toFixed(2) + '%');
    }
    if (els.cur) els.cur.textContent = cur > 0 ? fmtTime(cur) : '0:00';
    if (els.dur && dur && isFinite(dur) && dur > 0) els.dur.textContent = fmtTime(dur);
    if (els.seek && dur && isFinite(dur) && dur > 0) {
      els.seek.setAttribute('aria-valuetext', fmtTime(seekHold ? (Number(els.seek.value) / 1000) * dur : cur) + ' / ' + fmtTime(dur));
    }
  }

  function updateMediaSession(t) {
    try {
      if (navigator.mediaSession && window.MediaMetadata && t) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: t.title,
          artist: 'MemoryLab Sessions',
          album: 'Memory Radio · 记忆电台'
        });
      }
    } catch (e) {}
  }

  function importFiles(fileList) {
    var files = [];
    for (var i = 0; i < (fileList ? fileList.length : 0); i++) {
      var f = fileList[i];
      if (!f) continue;
      if (!/^audio\//.test(f.type || '') && !/\.(mp3|wav|ogg|m4a|aac|flac|opus|webm)$/i.test(f.name || '')) continue;
      files.push(f);
    }
    if (!files.length) return;
    var firstIdx = tracks.length;
    files.forEach(function (f) {
      var name = (f.name || 'AUDIO').replace(/\.[^.]+$/, '');
      if (name.length > 26) name = name.slice(0, 24) + '…';
      state.localSeq++;
      tracks.push({
        id: 'local-' + state.localSeq,
        title: name.toUpperCase(),
        cn: '本地音乐',
        local: true,
        src: URL.createObjectURL(f)
      });
    });
    loadTrack(firstIdx, true);
    dropFlash('已加入播放列表 · ' + files.length + ' 首');
  }

  function dropFlash(msg) {
    if (!els.drop) return;
    if (msg) els.drop.querySelector('span').textContent = msg;
    els.drop.classList.add('is-flash');
    window.clearTimeout(dropFlash._t);
    dropFlash._t = window.setTimeout(function () { els.drop.classList.remove('is-flash'); }, 1200);
  }

  /* ============================================================
     DOM
     ============================================================ */
  function buildDom() {
    var root = document.createElement('div');
    root.id = 'mlm-root';
    root.innerHTML =
      '<button class="mlm-bubble" type="button" aria-label="打开音乐播放器" title="音乐播放器（可拖动 / 可缩放）">' +
        '<span class="mlm-bubble-icon">' + ICON.note + '</span>' +
        '<span class="mlm-bubble-label">音乐</span>' +
        '<span class="mlm-bubble-eq" aria-hidden="true"><i></i><i></i><i></i></span>' +
      '</button>' +
      '<section class="mlm-window" role="region" aria-label="音乐播放器 Memory Radio" aria-hidden="true" tabindex="-1">' +
        '<div class="mlm-glass" aria-hidden="true"></div>' +
        '<div class="mlm-stage">' +
          '<canvas class="mlm-canvas" aria-hidden="true"></canvas>' +
        '</div>' +
        '<div class="mlm-scrim" aria-hidden="true"></div>' +
        '<div class="mlm-head">' +
          '<span class="mlm-dot" aria-hidden="true"></span>' +
          '<span class="mlm-head-title">Memory Radio</span>' +
          '<span class="mlm-head-cn">记忆电台</span>' +
          '<span class="mlm-head-spacer"></span>' +
          '<span class="mlm-head-idx"><b class="mlm-idx">01 / 03</b><i class="mlm-head-cnt"></i></span>' +
          '<button class="mlm-btn mlm-close" type="button" aria-label="收起音乐播放器" title="收起（音乐继续播放）">' + ICON.close + '</button>' +
        '</div>' +
        '<div class="mlm-hint" aria-hidden="true">PRESS PLAY · 点击播放</div>' +
        '<div class="mlm-bottom">' +
          '<div class="mlm-track">' +
            '<span class="mlm-title">MEMENTO</span>' +
            '<span class="mlm-cn">记忆之器</span>' +
          '</div>' +
          '<div class="mlm-progress">' +
            '<span class="mlm-time mlm-cur">0:00</span>' +
            '<input class="mlm-seek" type="range" min="0" max="1000" step="1" value="0" aria-label="播放进度">' +
            '<span class="mlm-time mlm-dur">--:--</span>' +
          '</div>' +
          '<div class="mlm-controls">' +
            '<button class="mlm-btn mlm-prev" type="button" aria-label="上一首" title="上一首">' + ICON.prev + '</button>' +
            '<button class="mlm-btn mlm-play" type="button" aria-label="播放" title="播放 / 暂停">' + ICON.play + '</button>' +
            '<button class="mlm-btn mlm-next" type="button" aria-label="下一首" title="下一首">' + ICON.next + '</button>' +
            '<span class="mlm-spacer"></span>' +
            '<button class="mlm-btn mlm-import" type="button" aria-label="导入本地音乐" title="导入本地音乐（也可以把音频文件拖进窗口）">' + ICON.plus + '</button>' +
            '<button class="mlm-btn mlm-mute" type="button" aria-label="静音" title="静音" aria-pressed="false">' + ICON.vol + '</button>' +
            '<input class="mlm-vol" type="range" min="0" max="100" step="1" value="55" aria-label="音量">' +
          '</div>' +
        '</div>' +
        '<div class="mlm-resize" title="拖动调整大小" aria-hidden="true"><i></i><i></i></div>' +
        '<div class="mlm-drop" aria-hidden="true"><span>DROP AUDIO · 拖入音乐</span></div>' +
        '<input class="mlm-file" type="file" accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac,.aac,.opus" multiple tabindex="-1" aria-hidden="true">' +
      '</section>';
    document.body.appendChild(root);
    els.root = root;
    els.bubble = root.querySelector('.mlm-bubble');
    els.win = root.querySelector('.mlm-window');
    els.canvas = root.querySelector('.mlm-canvas');
    els.stage = root.querySelector('.mlm-stage');
    els.head = root.querySelector('.mlm-head');
    els.close = root.querySelector('.mlm-close');
    els.play = root.querySelector('.mlm-play');
    els.prev = root.querySelector('.mlm-prev');
    els.next = root.querySelector('.mlm-next');
    els.importBtn = root.querySelector('.mlm-import');
    els.mute = root.querySelector('.mlm-mute');
    els.vol = root.querySelector('.mlm-vol');
    els.seek = root.querySelector('.mlm-seek');
    els.cur = root.querySelector('.mlm-cur');
    els.dur = root.querySelector('.mlm-dur');
    els.title = root.querySelector('.mlm-title');
    els.cn = root.querySelector('.mlm-cn');
    els.index = root.querySelector('.mlm-idx');
    els.cnt = root.querySelector('.mlm-head-cnt');
    els.hint = root.querySelector('.mlm-hint');
    els.resize = root.querySelector('.mlm-resize');
    els.drop = root.querySelector('.mlm-drop');
    els.file = root.querySelector('.mlm-file');

    // the resize grip's parent captures pointerdown; build it as a real handle
    els.resize.addEventListener('pointerdown', onResizeDown);
    els.resize.addEventListener('pointermove', onResizeMove);
    els.resize.addEventListener('pointerup', onResizeUp);
    els.resize.addEventListener('pointercancel', onResizeUp);
  }

  /* ============================================================
     Window geometry: open / close / move / resize
     ============================================================ */
  function viewport() { return { w: window.innerWidth, h: window.innerHeight }; }
  function maxSize() {
    var vp = viewport();
    return Math.max(MIN_SIZE, Math.min(MAX_SIZE, vp.w - 16, vp.h - 16));
  }
  function defaultPos(size) {
    var vp = viewport();
    var narrow = vp.w < 720;
    return {
      x: narrow ? 12 : 22,
      y: Math.max(8, vp.h - size - (narrow ? 84 : 62))
    };
  }
  function setPos(x, y) {
    var vp = viewport();
    state.x = clamp(Math.round(x), 6, Math.max(6, vp.w - state.size - 6));
    state.y = clamp(Math.round(y), 6, Math.max(6, vp.h - state.size - 6));
    if (els.win) {
      els.win.style.left = state.x + 'px';
      els.win.style.top = state.y + 'px';
    }
  }
  function setSize(s) {
    state.size = clamp(Math.round(s), MIN_SIZE, maxSize());
    if (els.win) {
      els.win.style.width = state.size + 'px';
      els.win.style.height = state.size + 'px';
    }
    setPos(state.x == null ? defaultPos(state.size).x : state.x, state.y == null ? defaultPos(state.size).y : state.y);
    if (canvasState.w !== state.size) resizeCanvas();
  }
  function clampToViewport() {
    var ms = maxSize();
    if (state.size > ms) setSize(ms);
    if (state.x == null || state.y == null) {
      var p = defaultPos(state.size);
      setPos(p.x, p.y);
    } else {
      setPos(state.x, state.y);
    }
  }

  function openPanel(silent) {
    if (!els.win) return;
    if (!state.open) {
      state.open = true;
      clampToViewport();
      els.win.classList.add('is-open');
      els.win.setAttribute('aria-hidden', 'false');
      els.bubble.classList.add('is-hidden');
      startLoop();
      resizeCanvas();
      setPlayingUI();
      if (!silent) persist();
      if (!silent) {
        try { els.win.focus({ preventScroll: true }); } catch (e) {}
      }
    }
  }
  function closePanel(silent) {
    if (!els.win || !state.open) return;
    state.open = false;
    els.win.classList.remove('is-open');
    els.win.setAttribute('aria-hidden', 'true');
    els.bubble.classList.remove('is-hidden');
    stopLoop();
    setPlayingUI();
    if (!silent) {
      persist(true);
      try { els.bubble.focus({ preventScroll: true }); } catch (e) {}
    }
  }
  function togglePanel() {
    if (state.open) closePanel(); else openPanel();
  }

  // --- dragging: title strip (immediate) or visual area (threshold; click = play/pause)
  function onWinPointerDown(e) {
    if (e.button != null && e.button !== 0) return;
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('button, input, .mlm-resize')) return;
    var inHead = !!t.closest('.mlm-head');
    var inStage = !!t.closest('.mlm-stage');
    if (!inHead && !inStage) return;
    e.preventDefault();
    drag = {
      id: e.pointerId,
      sx: e.clientX,
      sy: e.clientY,
      x: state.x,
      y: state.y,
      moved: false,
      toggle: inStage
    };
    try { els.win.setPointerCapture(e.pointerId); } catch (err) {}
    els.win.classList.add(inHead ? 'is-dragging' : 'is-pressing');
  }
  function onWinPointerMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.sx;
    var dy = e.clientY - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) > 4) {
      drag.moved = true;
      els.win.classList.add('is-dragging');
      els.win.classList.remove('is-pressing');
    }
    if (drag.moved) setPos(drag.x + dx, drag.y + dy);
  }
  function onWinPointerUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    els.win.classList.remove('is-dragging', 'is-pressing');
    if (d.toggle && !d.moved) {
      togglePlay();
    } else if (d.moved) {
      persist(true);
    }
  }

  function onResizeDown(e) {
    if (e.button != null && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    resize = { id: e.pointerId, sx: e.clientX, sy: e.clientY, size: state.size };
    try { els.resize.setPointerCapture(e.pointerId); } catch (err) {}
    els.win.classList.add('is-resizing');
  }
  function onResizeMove(e) {
    if (!resize || e.pointerId !== resize.id) return;
    var dx = e.clientX - resize.sx;
    var dy = e.clientY - resize.sy;
    var d = Math.max(dx, dy);
    var vp = viewport();
    var ns = clamp(resize.size + d, MIN_SIZE, maxSize());
    if (ns !== state.size) {
      state.size = ns;
      els.win.style.width = ns + 'px';
      els.win.style.height = ns + 'px';
      // keep the square inside the viewport: when it grows past the right or
      // bottom edge, slide it up/left instead of stopping the resize
      var reserve = vp.w < 720 ? 84 : 68;
      var nx = Math.min(state.x, Math.max(6, vp.w - ns - 6));
      var ny = Math.min(state.y, Math.max(6, vp.h - ns - reserve));
      if (nx !== state.x || ny !== state.y) setPos(nx, ny);
      resizeCanvas();
    }
  }
  function onResizeUp(e) {
    if (!resize || e.pointerId !== resize.id) return;
    resize = null;
    els.win.classList.remove('is-resizing');
    persist(true);
  }

  /* ============================================================
     Canvas 2D — icosahedron crystal + orbit rings
     ============================================================ */
  var canvasState = { w: 0, h: 0, dpr: 1 };
  var ctx = null;
  var vis = { t: 0, last: 0, running: false, raf: 0 };

  // --- geometry -------------------------------------------------
  var G = (function buildIco() {
    var PHI = (1 + Math.sqrt(5)) / 2;
    var raw = [
      [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
      [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
      [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1]
    ];
    function nrm(p) { var l = Math.hypot(p[0], p[1], p[2]) || 1; return [p[0] / l, p[1] / l, p[2] / l]; }
    function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
    function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
    function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
    var V = raw.map(nrm);
    var edge = 2 / Math.sqrt(1 + PHI * PHI);
    var faces = [];
    for (var i = 0; i < 12; i++) {
      for (var j = i + 1; j < 12; j++) {
        for (var k = j + 1; k < 12; k++) {
          var a = V[i], b = V[j], c = V[k];
          if (Math.abs(dist(a, b) - edge) > 0.03) continue;
          if (Math.abs(dist(b, c) - edge) > 0.03) continue;
          if (Math.abs(dist(a, c) - edge) > 0.03) continue;
          var tri = [i, j, k];
          var cen = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
          var n0 = cross(sub(b, a), sub(c, a));
          if (dot(n0, cen) < 0) { tri = [i, k, j]; }
          faces.push(tri);
        }
      }
    }
    // edges with their two adjacent faces
    var emap = {};
    faces.forEach(function (f, fi) {
      [[f[0], f[1]], [f[1], f[2]], [f[2], f[0]]].forEach(function (pair) {
        var key = pair[0] < pair[1] ? pair[0] + '-' + pair[1] : pair[1] + '-' + pair[0];
        if (!emap[key]) emap[key] = { a: pair[0], b: pair[1], f: [] };
        emap[key].f.push(fi);
      });
    });
    var edges = Object.keys(emap).map(function (k) { return emap[k]; });
    return { V: V, faces: faces, edges: edges };
  })();

  // orbit rings: radius, tilt, precession speed, modulation, band, width, solid/dash, bead(s)
  var RINGS = [
    { r: 1.14, tilt: 0.58, roll: 0.14, yaw: 0.3, spd: 0.44, mf: 0.29, mp: 0.4, mf2: 0.71, mp2: 1.3, band: 'bass', gain: 0.26, w: 1.35, dash: null, alpha: 0.86, beads: [{ a: 0.4, spd: 0.46, mf: 0.31, mp: 2.1 }] },
    { r: 1.38, tilt: -0.7, roll: -0.22, yaw: 1.4, spd: -0.33, mf: 0.23, mp: 1.7, mf2: 0.57, mp2: 0.2, band: 'low', gain: 0.24, w: 1.1, dash: null, alpha: 0.72, beads: [{ a: 2.3, spd: -0.38, mf: 0.27, mp: 0.9 }] },
    { r: 1.62, tilt: 0.86, roll: 0.28, yaw: 2.6, spd: 0.25, mf: 0.37, mp: 2.8, mf2: 0.93, mp2: 0.6, band: 'mid', gain: 0.22, w: 1.0, dash: null, alpha: 0.6, beads: [{ a: 4.2, spd: 0.33, mf: 0.41, mp: 1.2 }] },
    { r: 1.86, tilt: -0.42, roll: 0.08, yaw: 0.9, spd: -0.18, mf: 0.19, mp: 0.5, mf2: 0.49, mp2: 2.4, band: 'high', gain: 0.20, w: 1.0, dash: [0.16, 0.5], alpha: 0.46, beads: [{ a: 1.1, spd: -0.22, mf: 0.23, mp: 2.0 }, { a: 4.0, spd: -0.22, mf: 0.23, mp: 2.0 }] }
  ];

  function resizeCanvas() {
    if (!els.canvas) return;
    var rect = els.win.getBoundingClientRect();
    var w = Math.max(1, rect.width);
    var h = Math.max(1, rect.height);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvasState.w === w && canvasState.h === h && canvasState.dpr === dpr && ctx) return;
    canvasState.w = w;
    canvasState.h = h;
    canvasState.dpr = dpr;
    els.canvas.width = Math.round(w * dpr);
    els.canvas.height = Math.round(h * dpr);
    els.canvas.style.width = '100%';
    els.canvas.style.height = '100%';
    if (!ctx) ctx = els.canvas.getContext('2d');
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // --- audio analysis state ------------------------------------
  var live = {
    bass: 0, low: 0, mid: 0, high: 0, energy: 0, beat: 0, rms: 0,
    bassAvg: 0, lastBeat: -1, prevEnergy: 0, prevBass: 0,
    bassSlow: 0.3, lowSlow: 0.3, midSlow: 0.3, highSlow: 0.3,
    jumpE: 0, jumpB: 0, dyn: { bass: 0, low: 0, mid: 0, high: 0 },
    rms: 0, rmsSlow: 0.1, rmsJump: 0, peakSlow: 0.3, bassPeak: 0, prevRms: 0
  };
  var anim = { cry: { rx: 0.38, ry: 0.2, rz: 0 } };
  RINGS.forEach(function (r, i) { r._yaw = r.yaw; r._tilt = r.tilt; r._beads = r.beads.map(function (b) { b._a = b.a; return b; }); r._ph = i * 1.7; });

  function bandLevels() {
    var f = graph.freq;
    var sr = graph.ctx.sampleRate || 44100;
    var n = f.length;
    var binHz = (sr / 2) / n;
    function band(f0, f1) {
      var i0 = Math.max(1, Math.floor(f0 / binHz));
      var i1 = Math.min(n - 1, Math.ceil(f1 / binHz));
      var s = 0, c = 0;
      for (var i = i0; i <= i1; i++) { s += f[i]; c++; }
      return c ? (s / c) / 255 : 0;
    }
    return {
      bass: band(26, 140),
      low: band(140, 420),
      mid: band(420, 1600),
      high: band(1600, 6500),
      peak: bassPeak()
    };
    function bassPeak() {
      var i0 = Math.max(1, Math.floor(28 / binHz));
      var i1 = Math.min(n - 1, Math.ceil(150 / binHz));
      var m = 0;
      for (var i = i0; i <= i1; i++) if (f[i] > m) m = f[i];
      return m / 255;
    }
  }

  function sampleAudio(t, dt) {
    var target = { bass: 0, low: 0, mid: 0, high: 0, peak: 0 };
    var rmsTarget = 0;
    var playing = audio && !audio.paused && !audio.ended;
    if (graph && playing) {
      try {
        graph.analyser.getByteFrequencyData(graph.freq);
        graph.analyser.getByteTimeDomainData(graph.time);
        target = bandLevels();
        var sum = 0, td = graph.time;
        for (var ti = 0; ti < td.length; ti += 2) { var v = (td[ti] - 128) / 128; sum += v * v; }
        rmsTarget = Math.sqrt(sum / (td.length / 2));
      } catch (e) {}
    }
    live.prevEnergy = live.energy;
    live.prevBass = live.bass;
    var atk = 0.42, rel = 0.085;
    function follow(cur, v) { return cur + (v - cur) * (v > cur ? atk : rel); }
    live.bass = follow(live.bass, target.bass);
    live.low = follow(live.low, target.low);
    live.mid = follow(live.mid, target.mid);
    live.high = follow(live.high, target.high);
    live.bassPeak = follow(live.bassPeak, target.peak || 0);
    live.rms = live.rms + (rmsTarget - live.rms) * (rmsTarget > live.rms ? 0.6 : 0.14);
    live.rmsJump = live.rms - live.prevRms;
    live.prevRms = live.rms;
    live.peakSlow += (live.bassPeak - live.peakSlow) * 0.035;
    var pauseScale = playing ? 1 : 0.55;
    var bandEnergy = live.bass * 0.34 + live.low * 0.26 + live.mid * 0.24 + live.high * 0.16;
    live.energy = (bandEnergy * 0.7 + Math.min(1, live.rms * 3.4) * 0.3) * pauseScale;
    // onset: a jump in energy / bass (works for kicks and for plucks on pads)
    var jumpE = live.energy - live.prevEnergy;
    var jumpB = live.bass - live.prevBass;
    live.jumpE = jumpE; live.jumpB = jumpB;
    // dynamic part: how far each band sits above / below its own recent average
    live.dyn.bass = clamp((live.bass - live.bassSlow) * 4.4, -0.55, 0.95);
    live.dyn.low = clamp((live.low - live.lowSlow) * 4.4, -0.55, 0.95);
    live.dyn.mid = clamp((live.mid - live.midSlow) * 4.4, -0.55, 0.95);
    live.dyn.high = clamp((live.high - live.highSlow) * 4.4, -0.55, 0.95);
    live.bassSlow += (live.bass - live.bassSlow) * 0.025;
    live.lowSlow += (live.low - live.lowSlow) * 0.025;
    live.midSlow += (live.mid - live.midSlow) * 0.025;
    live.highSlow += (live.high - live.highSlow) * 0.025;
    live.bassAvg += (live.bass - live.bassAvg) * 0.045;
    if (playing && !reducedMotion() && live.energy > 0.1 && t - live.lastBeat > 0.24 &&
        (live.rmsJump > 0.018 || live.bassPeak > live.peakSlow * 1.22 + 0.02 || jumpE > 0.02 || jumpB > 0.04)) {
      live.beat = 1;
      live.lastBeat = t;
    }
    live.beat *= Math.pow(0.08, dt); // ~0.08 factor per second, frame-rate independent
    if (live.beat < 0.002) live.beat = 0;
    // axis rotation / speed (integrated => not linear in time)
    var e = Math.min(1, live.energy * 1.6 + live.beat * 0.5);
    var speedK = reducedMotion() ? 0.22 : 1;
    anim.cry.ry += dt * speedK * (0.24 + 0.16 * Math.sin(t * 0.19 + 0.6) + 0.34 * e);
    anim.cry.rx = 0.38 + 0.15 * Math.sin(t * 0.21 + 0.4);
    anim.cry.rz += dt * speedK * (0.05 + 0.09 * Math.sin(t * 0.13));
    for (var i = 0; i < RINGS.length; i++) {
      var r = RINGS[i];
      var baseRate = r.spd * (1 + 0.78 * Math.sin(r.mf * t + r.mp) + 0.42 * Math.sin(r.mf2 * t + r.mp2));
      r._yaw += dt * speedK * (baseRate + 0.16 * e * (i % 2 ? -1 : 1));
      r._tilt = r.tilt + 0.15 * Math.sin(t * (0.17 + 0.03 * i) + r._ph);
      for (var j = 0; j < r._beads.length; j++) {
        var b = r._beads[j];
        b._a += dt * speedK * (b.spd * (1 + 0.55 * Math.sin(b.mf * t + b.mp)) + 0.22 * e * Math.sign(b.spd || 1));
      }
    }
  }

  // rotation helper (Y -> X -> Z)
  function rot(p, rx, ry, rz) {
    var cy = Math.cos(ry), sy = Math.sin(ry);
    var x1 = p[0] * cy + p[2] * sy;
    var z1 = -p[0] * sy + p[2] * cy;
    var cx = Math.cos(rx), sx = Math.sin(rx);
    var y1 = p[1] * cx - z1 * sx;
    var z2 = p[1] * sx + z1 * cx;
    var cz = Math.cos(rz), sz = Math.sin(rz);
    return [x1 * cz - y1 * sz, x1 * sz + y1 * cz, z2];
  }

  function convexHull(pts) {
    var p = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    if (p.length < 3) return p;
    function cross(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    var lower = [];
    for (var i = 0; i < p.length; i++) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p[i]) <= 0) lower.pop();
      lower.push(p[i]);
    }
    var upper = [];
    for (var j = p.length - 1; j >= 0; j--) {
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p[j]) <= 0) upper.pop();
      upper.push(p[j]);
    }
    lower.pop(); upper.pop();
    return lower.concat(upper);
  }

  function draw(t) {
    if (!ctx) return;
    var w = canvasState.w, h = canvasState.h;
    if (!w || !h) return;
    ctx.clearRect(0, 0, w, h);
    var pal = PALETTES[themeName()] || PALETTES.black;
    var reduce = reducedMotion();
    var mx = Math.min(w, h);
    var base = mx * 0.155;
    var cx = w * 0.5;
    var cy = h * 0.425;
    var D = 9.0;
    var idle = 0.5 + 0.5 * Math.sin(t * 0.85);
    var energy = live.energy;
    var beat = reduce ? 0 : live.beat;
    var levelAbs = clamp((energy - 0.35) / 0.4, 0, 1);
    var cbase = base * (1 + 0.045 * live.bass + 0.055 * levelAbs + 0.035 * beat + 0.015 * (idle - 0.5));

    function proj(p, s, b) {
      return [cx + p[0] * s * b, cy - p[1] * s * b];
    }
    function persp(z) { return D / (D - z); }

    // ---- outer halo ----
    var haloR = base * (2.75 + 0.45 * live.bass + 0.55 * beat);
    var hg = ctx.createRadialGradient(cx, cy, base * 0.1, cx, cy, haloR);
    hg.addColorStop(0, rgba(pal.glow, 0.2 + 0.2 * energy + 0.16 * beat));
    hg.addColorStop(0.45, rgba(pal.glow, 0.11 + 0.10 * energy));
    hg.addColorStop(1, rgba(pal.glow, 0));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = hg;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // ---- crystal geometry ----
    var R = { rx: anim.cry.rx, ry: anim.cry.ry, rz: anim.cry.rz };
    var rv = new Array(12);
    var pv = new Array(12);
    var p2 = new Array(12);
    var hullPts = [];
    for (var i = 0; i < 12; i++) {
      var q = rot(G.V[i], R.rx, R.ry, R.rz);
      rv[i] = q;
      var s = persp(q[2]);
      p2[i] = [q[0], q[1], q[2], s];
      pv[i] = proj(q, s, cbase);
      hullPts.push(pv[i]);
    }
    // hull
    var hull = convexHull(hullPts);
    // faces
    var faceData = [];
    for (var fi = 0; fi < G.faces.length; fi++) {
      var f = G.faces[fi];
      var a = rv[f[0]], b = rv[f[1]], c = rv[f[2]];
      var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      var vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      var nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      faceData.push({ f: f, n: [nx, ny, nz], z: (a[2] + b[2] + c[2]) / 3, front: nz > 0.02 });
    }
    // edges
    var edgeData = [];
    for (var ei = 0; ei < G.edges.length; ei++) {
      var ed = G.edges[ei];
      var front = false;
      for (var k = 0; k < ed.f.length; k++) if (faceData[ed.f[k]].front) { front = true; break; }
      edgeData.push({
        a: ed.a, b: ed.b,
        z: (rv[ed.a][2] + rv[ed.b][2]) / 2,
        front: front
      });
    }

    // ---- orbit ring geometry (shared by back/front passes) ----
    var ringData = [];
    var NSEG = 96;
    for (var ri = 0; ri < RINGS.length; ri++) {
      var ring = RINGS[ri];
      var bandV = live[ring.band] || 0;
      var dynV = (live.dyn && live.dyn[ring.band]) || 0;
      var level = 0.55 + 0.6 * levelAbs;
      var pulse = ring.gain * dynV * level + 0.20 * levelAbs + 0.085 * beat + 0.018 * idle;
      var rr = ring.r * (1 + pulse + 0.035 * (0.5 + 0.5 * Math.sin(t * 0.7 + ring._ph)));
      var pts = [];
      var pz = [];
      for (var si = 0; si <= NSEG; si++) {
        var ang = (si / NSEG) * Math.PI * 2;
        var lx = Math.cos(ang) * rr, ly = Math.sin(ang) * rr;
        // apply roll, then tilt(X), then precession around Y
        var cz = Math.cos(ring.roll), sz = Math.sin(ring.roll);
        var x1 = lx * cz - ly * sz, y1 = lx * sz + ly * cz;
        var ct = Math.cos(ring._tilt), st = Math.sin(ring._tilt);
        var y2 = y1 * ct, z2 = y1 * st;
        var cyaw = Math.cos(ring._yaw), syaw = Math.sin(ring._yaw);
        var x3 = x1 * cyaw + z2 * syaw, z3 = -x1 * syaw + z2 * cyaw;
        var s3 = persp(z3);
        pts.push([cx + x3 * s3 * base, cy - y2 * s3 * base]);
        pz.push(z3);
      }
      // beads
      var beads = [];
      for (var bi = 0; bi < ring._beads.length; bi++) {
        var bd = ring._beads[bi];
        var bx = Math.cos(bd._a) * rr, by = Math.sin(bd._a) * rr;
        var cz2 = Math.cos(ring.roll), sz2 = Math.sin(ring.roll);
        var bx1 = bx * cz2 - by * sz2, by1 = bx * sz2 + by * cz2;
        var ct2 = Math.cos(ring._tilt), st2 = Math.sin(ring._tilt);
        var by2 = by1 * ct2, bz2 = by1 * st2;
        var cy2 = Math.cos(ring._yaw), sy2 = Math.sin(ring._yaw);
        var bx3 = bx1 * cy2 + bz2 * sy2, bz3 = -bx1 * sy2 + bz2 * cy2;
        var bs = persp(bz3);
        beads.push({ x: cx + bx3 * bs * base, y: cy - by2 * bs * base, z: bz3, s: bs });
      }
      ringData.push({ def: ring, pts: pts, pz: pz, beads: beads, pulse: pulse });
    }

    // ---- drawing helpers for rings ----
    function ringRuns(points, zs, wantFront) {
      var runs = [];
      var cur = null;
      var n = points.length - 1;
      for (var i = 0; i < n; i++) {
        var mid = (zs[i] + zs[i + 1]) / 2;
        var front = mid >= 0;
        if (front !== wantFront) { cur = null; continue; }
        if (!cur) { cur = [points[i]]; runs.push(cur); }
        cur.push(points[i + 1]);
      }
      return runs;
    }
    function strokeRingRuns(rd, wantFront) {
      var runs = ringRuns(rd.pts, rd.pz, wantFront);
      if (!runs.length) return;
      var def = rd.def;
      var col = pal.rings[RINGS.indexOf(def)] || pal.rings[0];
      var glowCol = pal.ringGlow;
      var alpha = def.alpha * (wantFront ? 1 : 0.42) * (0.78 + 0.22 * Math.min(1, live.energy * 2.2 + 0.25));
      var lw = def.w * Math.max(1, base / 40);
      if (reduce) lw = def.w * Math.max(1, base / 44);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // glow pass
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = rgba(glowCol, alpha * 0.22);
      ctx.lineWidth = lw * 6.5;
      if (def.dash) ctx.setLineDash([def.dash[0] * base * 2.6, def.dash[1] * base * 2.6]);
      runs.forEach(function (run) { path(run); ctx.stroke(); });
      // core pass
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = rgba(col, alpha);
      ctx.lineWidth = lw;
      if (def.dash) ctx.setLineDash([def.dash[0] * base * 2.6, def.dash[1] * base * 2.6]);
      runs.forEach(function (run) { path(run); ctx.stroke(); });
      ctx.restore();
      function path(run) {
        ctx.beginPath();
        ctx.moveTo(run[0][0], run[0][1]);
        for (var q = 1; q < run.length; q++) ctx.lineTo(run[q][0], run[q][1]);
      }
    }
    function drawBeads(rd, wantFront) {
      var def = rd.def;
      var idx = RINGS.indexOf(def);
      for (var bi = 0; bi < rd.beads.length; bi++) {
        var b = rd.beads[bi];
        if ((b.z >= 0) !== wantFront) continue;
        var depth = wantFront ? 1 : 0.5;
        var bandV = live[def.band] || 0;
        var rglow = base * (0.19 + 0.16 * live.high + 0.10 * bandV + 0.12 * beat);
        var rg = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, Math.max(2, rglow));
        var bc = pal.bead;
        var bg = bi % 2 === 0 ? pal.beadGlow : pal.bead;
        rg.addColorStop(0, rgba(bc, 0.95 * depth));
        rg.addColorStop(0.28, rgba(bg, 0.72 * depth));
        rg.addColorStop(1, rgba(bg, 0));
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(b.x, b.y, Math.max(1.5, rglow), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        // solid core
        ctx.save();
        ctx.fillStyle = rgba(bc, 0.95 * depth);
        ctx.beginPath();
        ctx.arc(b.x, b.y, Math.max(1.1, base * (0.035 + 0.015 * bandV)), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // ===== 1. orbit back halves =====
    ringData.forEach(function (rd) { strokeRingRuns(rd, false); drawBeads(rd, false); });

    // ===== 2. crystal: back faces =====
    var backFaces = faceData.filter(function (fd) { return !fd.front; }).sort(function (a, b) { return a.z - b.z; });
    var frontFaces = faceData.filter(function (fd) { return fd.front; }).sort(function (a, b) { return a.z - b.z; });

    function facePath(fd) {
      var f = fd.f;
      ctx.beginPath();
      ctx.moveTo(pv[f[0]][0], pv[f[0]][1]);
      ctx.lineTo(pv[f[1]][0], pv[f[1]][1]);
      ctx.lineTo(pv[f[2]][0], pv[f[2]][1]);
      ctx.closePath();
    }
    backFaces.forEach(function (fd, idx) {
      var col = mixc(pal.crystal[0], pal.crystal[1], 0.35);
      facePath(fd);
      ctx.fillStyle = rgba(col, 0.24);
      ctx.fill();
      ctx.strokeStyle = rgba(pal.edgeGlow, 0.10);
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // back edges
    edgeData.filter(function (ed) { return !ed.front; }).sort(function (a, b) { return a.z - b.z; }).forEach(function (ed) {
      ctx.beginPath();
      ctx.moveTo(pv[ed.a][0], pv[ed.a][1]);
      ctx.lineTo(pv[ed.b][0], pv[ed.b][1]);
      ctx.strokeStyle = rgba(pal.edge, 0.16 + 0.08 * energy);
      ctx.lineWidth = Math.max(0.7, cbase * 0.018);
      ctx.stroke();
    });

    // ===== 3. crystal: front faces (faceted shading) =====
    var L = (function () { var l = [-0.48, 0.64, 0.62], m = Math.hypot(l[0], l[1], l[2]); return [l[0] / m, l[1] / m, l[2] / m]; })();
    var Hv = (function () { var h = [L[0], L[1], L[2] + 1], m = Math.hypot(h[0], h[1], h[2]); return [h[0] / m, h[1] / m, h[2] / m]; })();
    var faceGlow = 0.35 + 0.45 * energy + 0.3 * beat;
    frontFaces.forEach(function (fd, idx) {
      var n = fd.n;
      var diff = Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
      var fill = Math.pow(diff, 0.82);
      var spec = Math.pow(Math.max(0, n[0] * Hv[0] + n[1] * Hv[1] + n[2] * Hv[2]), 24);
      var rim = Math.pow(1 - Math.max(0, n[2]), 2.4);
      var jitter = ((fd.f[0] * 7 + fd.f[1] * 13 + fd.f[2] * 5) % 9) / 9; // stable per-face variation
      var col = mixc(pal.crystal[0], pal.crystal[1], 0.22 + 0.42 * fill);
      col = mixc(col, pal.crystal[2], 0.18 + 0.5 * fill + 0.1 * jitter);
      col = mixc(col, pal.crystal[3], 0.18 * fill * fill + 0.22 * spec);
      col = mixc(col, pal.spec, 0.55 * spec + 0.10 * faceGlow * rim);
      var alpha = 0.86;
      facePath(fd);
      var g = ctx.createLinearGradient(pv[fd.f[0]][0], pv[fd.f[0]][1], pv[fd.f[2]][0], pv[fd.f[2]][1]);
      g.addColorStop(0, rgba(col, alpha));
      g.addColorStop(1, rgba(mixc(col, pal.crystal[0], 0.22), alpha));
      ctx.fillStyle = g;
      ctx.fill();
      // faint inner edge for crisp facets
      ctx.strokeStyle = rgba(pal.edgeGlow, 0.16 + 0.14 * fill);
      ctx.lineWidth = Math.max(0.6, cbase * 0.012);
      ctx.stroke();
    });

    // ===== 4. sheen + inner glow, clipped to crystal silhouette =====
    if (hull.length >= 3) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(hull[0][0], hull[0][1]);
      for (var hi = 1; hi < hull.length; hi++) ctx.lineTo(hull[hi][0], hull[hi][1]);
      ctx.closePath();
      ctx.clip();
      // inner core light
      ctx.globalCompositeOperation = 'lighter';
      var ig = ctx.createRadialGradient(cx - cbase * 0.1, cy - cbase * 0.16, 0, cx, cy, cbase * 1.05);
      ig.addColorStop(0, rgba(pal.spec, 0.34 + 0.22 * live.bass + 0.18 * beat));
      ig.addColorStop(0.32, rgba(pal.edgeGlow, 0.22 + 0.2 * energy));
      ig.addColorStop(1, rgba(pal.edgeGlow, 0));
      ctx.fillStyle = ig;
      ctx.fillRect(cx - cbase * 1.4, cy - cbase * 1.4, cbase * 2.8, cbase * 2.8);
      // top-left glass sheen
      var sg = ctx.createRadialGradient(cx - cbase * 0.55, cy - cbase * 0.68, 0, cx - cbase * 0.55, cy - cbase * 0.68, cbase * 1.25);
      sg.addColorStop(0, rgba(pal.spec, 0.34 + 0.10 * beat));
      sg.addColorStop(0.4, rgba(pal.crystal[3], 0.13));
      sg.addColorStop(1, rgba(pal.crystal[3], 0));
      ctx.fillStyle = sg;
      ctx.fillRect(cx - cbase * 1.4, cy - cbase * 1.4, cbase * 2.8, cbase * 2.8);
      ctx.restore();
    }

    // ===== 5. front edges (glow + crisp core) =====
    var frontEdges = edgeData.filter(function (ed) { return ed.front; }).sort(function (a, b) { return a.z - b.z; });
    ctx.save();
    ctx.lineCap = 'round';
    // glow layer
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = rgba(pal.edgeGlow, 0.16 + 0.26 * energy + 0.22 * beat);
    ctx.lineWidth = Math.max(2.2, cbase * (0.13 + 0.05 * energy));
    frontEdges.forEach(function (ed) {
      ctx.beginPath(); ctx.moveTo(pv[ed.a][0], pv[ed.a][1]); ctx.lineTo(pv[ed.b][0], pv[ed.b][1]); ctx.stroke();
    });
    // crisp layer
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = rgba(pal.edge, 0.82 + 0.14 * Math.min(1, energy + beat));
    ctx.lineWidth = Math.max(0.9, cbase * (0.036 + 0.010 * energy));
    frontEdges.forEach(function (ed) {
      ctx.beginPath(); ctx.moveTo(pv[ed.a][0], pv[ed.a][1]); ctx.lineTo(pv[ed.b][0], pv[ed.b][1]); ctx.stroke();
    });
    ctx.restore();

    // ===== 6. vertex nodes =====
    var vorder = [];
    for (var vi = 0; vi < 12; vi++) if (rv[vi][2] > -0.15) vorder.push(vi);
    vorder.sort(function (a, b) { return rv[a][2] - rv[b][2]; });
    vorder.forEach(function (vi) {
      var pp = pv[vi];
      var front = rv[vi][2] > 0.05;
      var rr2 = cbase * (0.075 + 0.025 * live.high + 0.03 * beat);
      var ng = ctx.createRadialGradient(pp[0], pp[1], 0, pp[0], pp[1], Math.max(2, rr2));
      ng.addColorStop(0, rgba(pal.edge, front ? 0.95 : 0.5));
      ng.addColorStop(0.35, rgba(pal.edgeGlow, front ? 0.5 : 0.2));
      ng.addColorStop(1, rgba(pal.edgeGlow, 0));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = ng;
      ctx.beginPath(); ctx.arc(pp[0], pp[1], Math.max(2, rr2), 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.fillStyle = rgba(pal.edge, front ? 0.92 : 0.35);
      ctx.beginPath(); ctx.arc(pp[0], pp[1], Math.max(0.9, cbase * 0.03), 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });

    // ===== 7. orbit front halves + beads =====
    ringData.forEach(function (rd) { strokeRingRuns(rd, true); drawBeads(rd, true); });

    // subtle film grain-less vignette on the crystal stage is handled in CSS.
  }

  function loop(now) {
    if (!state.open || document.hidden) { vis.running = false; return; }
    vis.raf = requestAnimationFrame(loop);
    var t = now / 1000;
    var dt = vis.last ? Math.min(0.05, t - vis.last) : 0.016;
    vis.last = t;
    vis.t = t;
    sampleAudio(t, dt);
    draw(t);
  }
  function startLoop() {
    if (vis.running || !state.open || document.hidden) return;
    vis.running = true;
    vis.last = 0;
    vis.raf = requestAnimationFrame(loop);
  }
  function stopLoop() {
    vis.running = false;
    if (vis.raf) cancelAnimationFrame(vis.raf);
    vis.raf = 0;
  }
  function onVisibilityChange() {
    if (document.hidden) stopLoop();
    else if (state.open) startLoop();
  }
  document.addEventListener('visibilitychange', onVisibilityChange);

  /* ============================================================
     Events
     ============================================================ */
  function bindEvents() {
    els.bubble.addEventListener('click', function () { openPanel(); });
    els.close.addEventListener('click', function () { closePanel(); });
    els.play.addEventListener('click', function () { togglePlay(); });
    els.prev.addEventListener('click', function () { prevTrack(); });
    els.next.addEventListener('click', function () { nextTrack(); });
    els.importBtn.addEventListener('click', function () { els.file.click(); });
    els.mute.addEventListener('click', function () {
      state.muted = !state.muted;
      applyVolume();
      persist(true);
    });
    els.file.addEventListener('change', function () {
      importFiles(els.file.files);
      try { els.file.value = ''; } catch (e) {}
    });
    els.vol.addEventListener('input', function () {
      state.volume = clamp(Number(els.vol.value) / 100, 0, 1);
      if (state.volume > 0 && state.muted) { state.muted = false; }
      applyVolume();
      persist();
    });
    els.seek.addEventListener('pointerdown', function () { seekHold = true; });
    els.seek.addEventListener('input', function () {
      var dur = audio && isFinite(audio.duration) ? audio.duration : 0;
      var v = Number(els.seek.value) / 1000;
      els.seek.style.setProperty('--mlm-p', (v * 100).toFixed(2) + '%');
      if (dur > 0) {
        try { audio.currentTime = v * dur; } catch (e) {}
        if (els.cur) els.cur.textContent = fmtTime(v * dur);
      }
    });
    function endSeek() {
      seekHold = false;
      if (audio) updateProgress(audio.currentTime || 0, audio.duration || 0);
    }
    els.seek.addEventListener('pointerup', endSeek);
    els.seek.addEventListener('pointercancel', endSeek);
    els.seek.addEventListener('change', function () {
      var dur = audio && isFinite(audio.duration) ? audio.duration : 0;
      var v = Number(els.seek.value) / 1000;
      if (dur > 0) {
        try { audio.currentTime = v * dur; } catch (e) {}
      }
      seekHold = false;
    });

    // drag / click stage / head
    els.win.addEventListener('pointerdown', onWinPointerDown);
    els.win.addEventListener('pointermove', onWinPointerMove);
    els.win.addEventListener('pointerup', onWinPointerUp);
    els.win.addEventListener('pointercancel', onWinPointerUp);

    // keyboard on window: Escape closes; space on window toggles play
    els.win.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closePanel();
      }
    });

    // drag & drop audio
    ['dragenter', 'dragover'].forEach(function (evt) {
      els.win.addEventListener(evt, function (e) {
        if (!e.dataTransfer) return;
        var hasFiles = false;
        try { hasFiles = Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') !== -1; } catch (err) {}
        if (!hasFiles) return;
        e.preventDefault();
        e.stopPropagation();
        if (els.drop) { els.drop.classList.remove('is-flash'); els.drop.querySelector('span').textContent = 'DROP AUDIO · 拖入音乐'; }
        els.win.classList.add('is-drop');
      });
    });
    els.win.addEventListener('dragleave', function (e) {
      if (e.relatedTarget && els.win.contains(e.relatedTarget)) return;
      els.win.classList.remove('is-drop');
    });
    els.win.addEventListener('drop', function (e) {
      if (!e.dataTransfer) return;
      e.preventDefault();
      e.stopPropagation();
      els.win.classList.remove('is-drop');
      importFiles(e.dataTransfer.files);
    });

    // window resize: keep the square inside the viewport
    var rAF = 0;
    window.addEventListener('resize', function () {
      if (rAF) return;
      rAF = requestAnimationFrame(function () {
        rAF = 0;
        clampToViewport();
        resizeCanvas();
      });
    });

    // audio element events
    audio.addEventListener('play', function () {
      state.playing = true;
      setPlayingUI();
    });
    audio.addEventListener('pause', function () {
      state.playing = false;
      setPlayingUI();
    });
    audio.addEventListener('loadedmetadata', function () {
      audioReady = true;
      if (els.dur && isFinite(audio.duration) && audio.duration > 0) els.dur.textContent = fmtTime(audio.duration);
      updateProgress(audio.currentTime || 0, audio.duration || 0);
    });
    audio.addEventListener('durationchange', function () {
      if (els.dur && isFinite(audio.duration) && audio.duration > 0) els.dur.textContent = fmtTime(audio.duration);
    });
    audio.addEventListener('timeupdate', function () {
      updateProgress(audio.currentTime || 0, audio.duration || 0);
    });
    audio.addEventListener('ended', function () {
      if (tracks.length > 1) loadTrack(state.idx + 1, true);
      else {
        try { audio.currentTime = 0; audio.play(); } catch (e) {}
      }
    });
    audio.addEventListener('error', function () {
      errorFlag = true;
      state.playing = false;
      setPlayingUI();
      if (els.hint) els.hint.textContent = 'AUDIO UNAVAILABLE · 音频加载失败';
    });
    audio.addEventListener('playing', function () {
      if (els.hint && !state.playing) els.hint.textContent = 'PRESS PLAY · 点击播放';
    });

    // keep palette/UI in sync if the app theme changes (palette read per frame)
    try {
      new MutationObserver(function () { applyVolume(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    } catch (e) {}

    // media session actions (best effort)
    try {
      if (navigator.mediaSession && navigator.mediaSession.setActionHandler) {
        navigator.mediaSession.setActionHandler('play', function () { play(); });
        navigator.mediaSession.setActionHandler('pause', function () { pause(); });
        navigator.mediaSession.setActionHandler('nexttrack', function () { nextTrack(); });
        navigator.mediaSession.setActionHandler('previoustrack', function () { prevTrack(); });
      }
    } catch (e) {}
  }

  /* ============================================================
     Init
     ============================================================ */
  function init() {
    loadSaved();
    tracks = BUILTIN.map(function (t) { return { id: t.id, title: t.title, cn: t.cn, file: t.file, local: false }; });

    audio = new Audio();
    audio.preload = 'metadata';
    audio.setAttribute('playsinline', '');

    buildDom();
    bindEvents();

    // first-run default: open on desktop screens, collapsed chip on small screens
    if (!state.hasSavedOpen) {
      state.open = window.innerWidth >= 900 && window.innerHeight >= 620;
    }
    var restored = 0;
    for (var i = 0; i < tracks.length; i++) if (tracks[i].id === state.trackId) { restored = i; break; }
    state.idx = restored;

    // size + position
    setSize(Math.min(state.size || DEFAULT_SIZE, maxSize()));
    if (state.x == null || state.y == null) {
      var dp = defaultPos(state.size);
      state.x = dp.x;
      state.y = dp.y;
    }
    clampToViewport();

    // initial track (paused)
    loadTrack(restored, false);
    applyVolume();
    setPlayingUI();

    var wantOpen = state.open;
    state.open = false;
    if (wantOpen) openPanel(true);
    else {
      els.win.classList.remove('is-open');
      els.win.setAttribute('aria-hidden', 'true');
      els.bubble.classList.remove('is-hidden');
      setPlayingUI();
    }

    try { new ResizeObserver(function () { if (state.open) resizeCanvas(); }).observe(els.win); } catch (e) {}

    window.__mlm = {
      open: function () { openPanel(); },
      close: function () { closePanel(); },
      toggle: togglePanel,
      play: play,
      pause: pause,
      next: nextTrack,
      prev: prevTrack,
      importFiles: importFiles,
      state: function () {
        var t = currentTrack();
        return {
          open: state.open,
          playing: state.playing,
          idx: state.idx,
          track: t ? t.title : '',
          local: t ? !!t.local : false,
          count: tracks.length,
          size: state.size,
          x: state.x,
          y: state.y,
          volume: state.volume,
          muted: state.muted,
          duration: audio ? audio.duration : 0,
          time: audio ? audio.currentTime : 0,
          energy: live.energy,
          beat: live.beat,
          bands: { bass: live.bass, low: live.low, mid: live.mid, high: live.high },
          jumpE: live.jumpE, jumpB: live.jumpB, bassAvg: live.bassAvg, rms: live.rms, rmsJump: live.rmsJump, peak: live.bassPeak, peakSlow: live.peakSlow
        };
      },
      audio: audio
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
