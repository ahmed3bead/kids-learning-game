// Writing with stroke order: watch Bubo write the letter, trace it with arrows, trace it faintly, then write it alone.
// Every stroke is checked: where it starts, which way it goes, its shape and where it ends.
(function () {
  'use strict';
  var $ = K.$, D = K.data, S = K.state, NS = 'http://www.w3.org/2000/svg';
  var owl = K.mascot($('#w-owl'));
  var svg = $('#w-svg'), cv = $('#w-ink'), ctx = cv.getContext('2d');
  var MODES = ['show', 'trace', 'free'];          // show = watch + trace with arrows
  var TOL = { show: { start: 15, end: 17, mean: 10.5, dot: 13 }, trace: { start: 15, end: 17, mean: 10.5, dot: 13 }, free: { start: 20, end: 22, mean: 14, dot: 17 } };
  var W = null;   // running writing lesson

  function isAr(g) { return /[؀-ۿ]/.test(g); }
  function nameOf(g) {
    if (D.AR_NAMES[g]) return [['حرف ' + D.AR_NAMES[g], 'ar']];
    var ad = '٠١٢٣٤٥٦٧٨٩'.indexOf(g); if (ad >= 0) return [['الرقم ' + D.AR_NUM[ad], 'ar']];
    if (/[0-9]/.test(g)) return [['the number', 'en'], [D.EN_NUM[+g - 1] || 'zero', 'en']];
    return [[g === g.toUpperCase() ? 'capital' : 'small', 'en'], [g.toLowerCase(), 'en']];
  }
  function show(g) { return g === 'ه' ? 'هـ' : g === 'ا' ? 'ا' : g; }

  // ---------- drawing the board ----------
  function el(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); (parent || svg).appendChild(e); return e; }
  function lines(g) {
    if (isAr(g)) { el('line', { x1: 4, x2: 96, y1: 66, y2: 66, class: 'wl base' }); el('line', { x1: 4, x2: 96, y1: 40, y2: 40, class: 'wl mid' }); }
    else { el('line', { x1: 4, x2: 96, y1: 16, y2: 16, class: 'wl' }); el('line', { x1: 4, x2: 96, y1: 42, y2: 42, class: 'wl mid' }); el('line', { x1: 4, x2: 96, y1: 84, y2: 84, class: 'wl base' }); }
  }
  function drawBoard() {
    var t = W.task, strokes = K.STROKES[t.g];
    svg.innerHTML = '<defs><marker id="arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#e2683c"/></marker></defs>';
    lines(t.g);
    // the letter itself: clear in "show", faint in "trace", hidden in "free"
    if (t.mode !== 'free') strokes.forEach(function (s) {
      if (s.length === 1) el('circle', { cx: s[0][0], cy: s[0][1], r: 4.2, class: 'model' + (t.mode === 'trace' ? ' faint' : '') });
      else el('path', { d: K.strokePath(s), class: 'model' + (t.mode === 'trace' ? ' faint' : '') });
    });
    // strokes already done turn green
    for (var i = 0; i < W.k; i++) {
      var s = strokes[W.order[i]];
      if (s.length === 1) el('circle', { cx: s[0][0], cy: s[0][1], r: 4.4, class: 'done' }); else el('path', { d: K.strokePath(s), class: 'done' });
    }
    // the next stroke: arrows and a green start dot (in "free" only after two misses)
    var cur = strokes[W.order[W.k]];
    if (!cur) return;
    var hint = t.mode === 'show' || t.mode === 'trace' || W.miss >= 2;
    if (hint && cur.length > 1 && t.mode === 'show') el('path', { d: K.strokePath(cur), class: 'guide', 'marker-end': 'url(#arr)' });
    if (hint) {
      el('circle', { cx: cur[0][0], cy: cur[0][1], r: cur.length === 1 ? 5.5 : 4.6, class: 'start' });
      el('text', { x: cur[0][0] + 5, y: cur[0][1] - 5, class: 'num' }).textContent = K.num(W.k + 1);
    }
  }

  // Bubo writes the letter, stroke by stroke, with a moving pen
  function animate(from) {
    var t = W.task, strokes = K.STROKES[t.g], my = W.anim = {};
    var layer = el('g', { class: 'anim' });
    var i = from || 0;
    return new Promise(function (res) {
      function next() {
        if (W == null || W.anim !== my) return res();
        if (i >= strokes.length) { setTimeout(function () { layer.remove(); res(); }, 350); return; }
        var s = strokes[W.order[i]];
        var badge = el('text', { x: s[0][0] + 5, y: s[0][1] - 5, class: 'num' }, layer); badge.textContent = K.num(i + 1);
        if (s.length === 1) { el('circle', { cx: s[0][0], cy: s[0][1], r: 4.4, class: 'pen-dot' }, layer); K.sfx.pop(); i++; setTimeout(next, 450); return; }
        var p = el('path', { d: K.strokePath(s), class: 'pen-line' }, layer), L = p.getTotalLength(), pen = el('circle', { r: 3.4, class: 'pen' }, layer);
        p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
        var t0 = performance.now(), dur = 500 + L * 11;
        (function step(now) {
          if (W == null || W.anim !== my) return res();
          var f = Math.min(1, (now - t0) / dur), pt = p.getPointAtLength(L * f);
          p.style.strokeDashoffset = L * (1 - f); pen.setAttribute('cx', pt.x); pen.setAttribute('cy', pt.y);
          if (f < 1) requestAnimationFrame(step); else { pen.remove(); i++; setTimeout(next, 250); }
        })(t0);
      }
      next();
    });
  }

  // ---------- the child's ink ----------
  var ink = null, inkAll = [];
  function fit() {
    var r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    ctx.setTransform(cv.width / 100, 0, 0, cv.height / 100, 0, 0);
    redrawInk();
  }
  function redrawInk() {
    ctx.clearRect(0, 0, 100, 100);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    inkAll.concat(ink ? [ink] : []).forEach(function (s) {
      ctx.strokeStyle = s.color || '#3a6fd8'; ctx.lineWidth = 5.4;
      ctx.beginPath(); s.pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
      if (s.pts.length === 1) { ctx.lineTo(s.pts[0][0] + 0.1, s.pts[0][1]); }
      ctx.stroke();
    });
  }
  function pos(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100]; }
  cv.addEventListener('pointerdown', function (e) {
    if (!W || W.busy) return;
    cv.setPointerCapture(e.pointerId); ink = { pts: [pos(e)] }; redrawInk();
  });
  cv.addEventListener('pointermove', function (e) {
    if (!ink) return;
    var p = pos(e), last = ink.pts[ink.pts.length - 1];
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) > 0.6) { ink.pts.push(p); redrawInk(); }
  });
  function up() { if (!ink) return; var s = ink; ink = null; judge(s); }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  window.addEventListener('resize', function () { if (W) fit(); });

  // ---------- checking a stroke ----------
  function len(pts) { var l = 0; for (var i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return l; }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function compare(user, exp, tol) {
    if (exp.length === 1) {
      var c = user.reduce(function (a, p) { return [a[0] + p[0] / user.length, a[1] + p[1] / user.length]; }, [0, 0]);
      if (len(user) > 22) return 'dotline';
      return dist(c, exp[0]) <= tol.dot ? 'ok' : 'place';
    }
    var e = K.strokePoints(exp, 32);
    if (len(user) < 4) return 'short';
    var u = K.resample(user, 32), n = u.length - 1;
    var ds = dist(u[0], e[0]), de = dist(u[n], e[n]);
    if (ds > tol.start && dist(u[0], e[n]) < tol.end && dist(u[n], e[0]) < tol.start) return 'reverse';
    if (ds > tol.start) return 'start';
    if (len(user) < len(e) * 0.45) return 'short';
    var mean = 0; for (var i = 0; i <= n; i++) mean += dist(u[i], e[i]); mean /= n + 1;
    if (mean > tol.mean) return 'shape';
    if (de > tol.end) return 'end';
    return 'ok';
  }
  var HINT = {
    start: 'ابدأ من النقطة الخضراء', reverse: 'الاتجاه عكس السهم، تابع السهم', shape: 'امشِ على شكل الحرف', end: 'أكمل الخط حتى نهايته',
    short: 'الخط قصير، أكمله حتى النهاية', place: 'ضع النقطة في مكانها', dotline: 'هذه نقطة صغيرة، المس مكانها فقط'
  };
  function judge(stroke) {
    var t = W.task, strokes = K.STROKES[t.g], want = W.order[W.k], tol = TOL[t.mode];
    var r = compare(stroke.pts, strokes[want], tol);
    // the dots of a letter may be put in any order
    if (r !== 'ok' && strokes[want].length === 1) {
      for (var j = W.k + 1; j < W.order.length; j++) {
        var other = W.order[j];
        if (strokes[other].length === 1 && compare(stroke.pts, strokes[other], tol) === 'ok') { W.order[j] = want; W.order[W.k] = other; r = 'ok'; break; }
      }
    }
    if (r === 'ok') {
      stroke.color = '#2e9a4f'; inkAll.push(stroke); W.k++; W.miss = 0;
      K.sfx.tap();
      if (W.k >= strokes.length) return taskDone();
      drawBoard(); redrawInk();
      return;
    }
    W.miss++; W.taskMiss++;
    K.dayLog().bad++; K.persist();
    stroke.color = '#e6604f'; inkAll.push(stroke); redrawInk();
    K.sfx.bad(); owl.mood('sad', 900);
    var h = HINT[r] || HINT.shape;
    owl.say(h + (W.miss >= 3 ? '، شاهد مرة أخرى 👀' : ''));
    W.busy = true;
    setTimeout(function () {
      if (!W) return;
      inkAll.pop(); redrawInk(); drawBoard(); W.busy = false;
      if (W.miss >= 3) { W.miss = 1; W.busy = true; animate(W.k).then(function () { if (W) { W.busy = false; drawBoard(); } }); }
    }, 900);
  }

  function taskDone() {
    var t = W.task; W.busy = true;
    if (!W.taskMiss) { K.dayLog().ok++; K.persist(); }
    K.srsMark('wr', W.L.id, 'write', t.g, W.taskMiss === 0);
    if (W.taskMiss) W.mistakes++;
    drawBoard(); redrawInk();
    K.sfx.ok(); owl.mood('happy', 1300);
    var praise = K.pick(['أحسنت! كتابة جميلة', 'ممتاز!', 'رائع! خطك جميل', 'برافو!']);
    owl.say(praise + ' 🎉').then(function () { return K.wait(300); }).then(function () { if (W) { W.pos++; nextTask(); } });
  }

  // ---------- lesson flow ----------
  function nextTask() {
    if (!W) return;
    if (W.pos >= W.tasks.length) {
      var r = { w: W.w, i: W.i, L: W.L, mistakes: W.mistakes };
      W = null; K.app.finish(r); return;
    }
    var t = W.task = W.tasks[W.pos];
    W.k = 0; W.miss = 0; W.taskMiss = 0; W.busy = true; inkAll = []; ink = null;
    W.order = K.STROKES[t.g].map(function (s, i) { return i; });
    $('#wbar').style.width = (W.pos / W.tasks.length * 100) + '%';
    $('#w-glyph').textContent = show(t.g);
    $('#w-glyph').className = 'w-glyph' + (isAr(t.g) ? '' : ' en');
    $('#w-mode').innerHTML = ['👀 شاهد ثم اكتب', '✏️ اكتب فوق الحرف', '⭐ اكتب وحدك'][MODES.indexOf(t.mode)];
    drawBoard(); fit();
    var name = nameOf(t.g), nameText = name.map(function (p) { return p[0]; }).join(' ');
    var intro;
    if (t.mode === 'show') intro = owl.say('شاهد كيف نكتب ' + (isAr(t.g) ? nameText : show(t.g)) + ' 👀', [['شاهد كيف نكتب', 'ar']].concat(name))
      .then(function () { return animate(0); }).then(function () { if (W) { drawBoard(); return owl.say('الآن اكتب أنت، تابع الأسهم ✏️'); } });
    else if (t.mode === 'trace') intro = owl.say('اكتب فوق الحرف ✏️');
    else intro = owl.say('اكتب ' + (isAr(t.g) ? nameText : show(t.g)) + ' وحدك ⭐', [['اكتب', 'ar']].concat(name).concat([['وحدك', 'ar']]));
    intro.then(function () { if (W && W.task === t) W.busy = false; });
    // let the child start writing while Bubo is still talking (not during the animation)
    if (t.mode !== 'show') W.busy = false;
  }

  K.writing = {
    start: function (w, i) {
      var L = w.lessons[i], tasks = [];
      L.glyphs.forEach(function (g) { MODES.forEach(function (m) { tasks.push({ g: g, mode: m }); }); });
      W = { w: w, i: i, L: L, tasks: tasks, pos: 0, mistakes: 0 };
      $('#write').style.setProperty('--c', w.color);
      K.show('s-write');
      requestAnimationFrame(function () { fit(); nextTask(); });
    },
    stop: function () { W = null; K.stopSpeak(); }
  };
  K.tap($('#w-watch'), function () {
    if (!W || W.busy) return;
    W.busy = true; inkAll = []; W.k = 0; redrawInk(); drawBoard();
    animate(0).then(function () { if (W) { W.busy = false; drawBoard(); } });
  });
  K.tap($('#w-clear'), function () { if (!W || W.busy) return; inkAll = []; W.k = 0; W.miss = 0; W.order = K.STROKES[W.task.g].map(function (s, i) { return i; }); redrawInk(); drawBoard(); });
  K.tap($('#w-close'), function () { var w = W && W.w; K.writing.stop(); K.app.showMap(w || D.world('wr')); });
  K.tap($('#w-glyph'), function () { if (W) K.speak(nameOf(W.task.g)); });
})();
