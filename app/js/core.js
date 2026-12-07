// Core helpers shared by every screen: DOM, random, saving progress, voice, sound effects, confetti.
var K = window.K = {};
(function () {
  'use strict';

  K.$ = function (s, root) { return (root || document).querySelector(s); };
  K.$$ = function (s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); };
  K.esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  K.rnd = function (n) { return Math.floor(Math.random() * n); };
  K.pick = function (a) { return a[K.rnd(a.length)]; };
  K.shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = K.rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  K.range = function (a, b) { var r = []; for (var i = a; i <= b; i++) r.push(i); return r; };
  K.wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  // `correct` plus n-1 other distinct items from pool
  K.choices = function (correct, pool, n, key) {
    key = key || function (x) { return x; };
    var out = [correct], seen = {}; seen[key(correct)] = 1;
    var p = K.shuffle(pool);
    for (var i = 0; i < p.length && out.length < n; i++) { var k = key(p[i]); if (!seen[k]) { seen[k] = 1; out.push(p[i]); } }
    return K.shuffle(out);
  };
  K.today = function () { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); };

  // ---------- saved progress ----------
  function load(k, def) { try { var v = localStorage.getItem('v2_' + k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  K.state = load('state', null) || { name: '', digits: 'ar', stars: 0, lessons: {}, stickers: [], srs: {} };
  // one entry per day: minutes played, lessons finished, answers right/wrong, sentences read right/wrong
  K.dayLog = function () {
    var log = K.state.log || (K.state.log = {}), d = K.today();
    return log[d] || (log[d] = { secs: 0, lessons: 0, ok: 0, bad: 0, rOk: 0, rBad: 0 });
  };
  (function prune() { var log = K.state.log || {}, t = K.today(); Object.keys(log).forEach(function (d) { if (+d < t - 60) delete log[d]; }); })();
  // count playing time while a lesson or reading screen is open and the app is in front
  setInterval(function () {
    if (document.visibilityState === 'visible' && (K.screen === 's-lesson' || K.screen === 's-read' || K.screen === 's-write' || K.screen === 's-dict' || K.screen === 's-surah' || K.screen === 's-map')) { K.dayLog().secs += 15; K.persist(); }
  }, 15000);
  K.persist = function () { try { localStorage.setItem('v2_state', JSON.stringify(K.state)); } catch (e) {} };
  K.num = function (n) {
    var s = String(n);
    return K.state.digits === 'ar' ? s.replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.charAt(+d); }) : s;
  };

  // ---------- voice ----------
  // K.speak([['أين حرف', 'ar'], ['B', 'en']]) speaks the parts in order and resolves when done.
  var seq = 0, pending = {}, token = 0;
  window.ttsDone = function (id) { var f = pending[id]; if (f) { delete pending[id]; f(); } };
  // never read emoji or symbols aloud (the voice would say "microphone", "ear", ...)
  function clean(t) {
    return String(t).replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u200d\uFE0F\u20E3★☆←→⏭✕✓✗]/gu, ' ').replace(/\s+/g, ' ').trim();
  }
  function speakOne(text, lang) {
    text = clean(text);
    if (!text) return Promise.resolve();
    return new Promise(function (res) {
      var id = 't' + (++seq);
      var guard = setTimeout(function () { if (pending[id]) { delete pending[id]; res(); } }, 1500 + String(text).length * 140);
      pending[id] = function () { clearTimeout(guard); res(); };
      if (window.AndroidTTS && AndroidTTS.say) { try { AndroidTTS.say(String(text), lang, id); } catch (e) { window.ttsDone(id); } return; }
      if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
        try {
          var u = new SpeechSynthesisUtterance(text), want = lang.substring(0, 2), vs = speechSynthesis.getVoices();
          u.lang = want === 'ar' ? 'ar-SA' : 'en-US'; u.rate = 0.85;
          for (var i = 0; i < vs.length; i++) if (vs[i].lang && vs[i].lang.substring(0, 2) === want) { u.voice = vs[i]; break; }
          u.onend = u.onerror = function () { window.ttsDone(id); };
          speechSynthesis.speak(u);
        } catch (e) { window.ttsDone(id); }
        return;
      }
      setTimeout(function () { window.ttsDone(id); }, 600);   // no voice available: just pause briefly
    });
  }
  K.stopSpeak = function () {
    token++;
    Object.keys(pending).forEach(function (id) { window.ttsDone(id); });
    try { if (window.AndroidTTS && AndroidTTS.stop) AndroidTTS.stop(); else if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
  };
  K.speak = function (parts) {
    if (!parts) return Promise.resolve();
    if (typeof parts === 'string') parts = [[parts, 'ar']];
    if (typeof parts[0] === 'string') parts = [parts];
    K.stopSpeak();
    var my = token, p = Promise.resolve();
    parts.forEach(function (pt) { p = p.then(function () { if (my === token) return speakOne(pt[0], pt[1] || 'ar'); }); });
    return p;
  };
  if (window.speechSynthesis) try { speechSynthesis.getVoices(); } catch (e) {}

  // ---------- sound effects (made on the fly, no files) ----------
  var ac = null;
  function actx() {
    if (!ac) { var A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(f, t0, dur, type, vol) {
    var c = actx(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.14, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  K.sfx = {
    tap: function () { tone(880, 0, 0.07, 'triangle', 0.06); },
    ok: function () { tone(660, 0, 0.16, 'triangle'); tone(880, 0.08, 0.16, 'triangle'); tone(1320, 0.16, 0.25, 'triangle', 0.1); },
    bad: function () { tone(280, 0, 0.16, 'square', 0.04); tone(210, 0.12, 0.22, 'square', 0.04); },
    star: function () { tone(1046, 0, 0.12, 'sine', 0.12); tone(1568, 0.06, 0.2, 'sine', 0.08); },
    win: function () { [523, 659, 784, 1046, 784, 1046].forEach(function (f, i) { tone(f, i * 0.12, 0.22, 'triangle', 0.12); }); },
    pop: function () { tone(520, 0, 0.05, 'sine', 0.1); tone(990, 0.04, 0.08, 'sine', 0.08); }
  };

  // ---------- confetti ----------
  K.confetti = function (n) {
    var box = document.createElement('div'); box.className = 'confetti';
    var bits = ['⭐', '🎉', '✨', '🌟', '🎈', '💛', '💚', '💙'];
    for (var i = 0; i < (n || 26); i++) {
      var s = document.createElement('span');
      s.textContent = K.pick(bits);
      s.style.left = (Math.random() * 100) + 'vw';
      s.style.animationDelay = (Math.random() * 0.5) + 's';
      s.style.animationDuration = (1.4 + Math.random() * 1.2) + 's';
      s.style.fontSize = (1.4 + Math.random() * 1.8) + 'rem';
      box.appendChild(s);
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 3200);
  };

  // ---------- screens ----------
  K.screen = null;
  K.show = function (id) {
    K.$$('.scr').forEach(function (s) { s.classList.remove('on'); });
    K.$('#' + id).classList.add('on');
    K.screen = id;
  };
  // tap handler that reacts to finger down (fast on tablets) and still works with a mouse
  K.tap = function (el, fn) {
    el.addEventListener('click', function (e) { fn(e, e.target); });
  };
})();
