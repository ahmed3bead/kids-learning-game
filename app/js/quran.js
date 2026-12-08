// Quran corner: listen to Sheikh Al-Husary, memorize ayah by ayah, then recite from memory while the tablet listens and checks.
// Text: Tanzil Project (tanzil.net). Recitation: Mahmoud Khalil Al-Husary (everyayah.com).
(function () {
  'use strict';
  var $ = K.$, S = K.state, D = K.data;
  var Q = null;                 // K.QURAN once loaded (text of all 114 surahs)
  var BUNDLED = { 1: 1 }; for (var b = 78; b <= 114; b++) BUNDLED[b] = 1;
  var ORDER = [1]; for (var o = 114; o >= 78; o--) ORDER.push(o);            // the usual path for children
  var GAP = [1, 2, 4, 7, 14, 30];                                          // days until the next review of a memorized surah
  var q = function () { return S.quran || (S.quran = { s: {}, miss: {} }); };
  var rec = function (s) { var d = q().s; return d[s] || (d[s] = { learned: 0, mem: false, box: 0, due: 0, weak: [] }); };
  var owlL = K.mascot($('#ql-owl')), owl = K.mascot($('#qs-owl'));
  var audio = new Audio();
  var ar = function (n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.charAt(+d); }); };

  // ---------- text (loaded the first time the Quran corner opens) ----------
  function loadText() {
    if (Q) return Promise.resolve(Q);
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = 'quran/quran-data.js';
      s.onload = function () { Q = K.QURAN; res(Q); }; s.onerror = rej; document.head.appendChild(s);
    });
  }
  var LETTER = /[ء-يٱۀ-ۓ]/;
  function uWords(t) { var out = []; t.split(' ').forEach(function (w) { if (out.length && !LETTER.test(w)) out[out.length - 1] += ' ' + w; else out.push(w); }); return out; }
  function count(s) { return Q.u[s - 1].length; }
  function name(s) { return Q.names[s - 1]; }
  function hasAudio(s) { return !window.AndroidQuran || BUNDLED[s] || AndroidQuran.has(s, count(s)); }   // in a browser every surah streams
  function url(s, a) { var n = ('00' + s).slice(-3) + ('00' + a).slice(-3) + '.mp3'; if (!window.AndroidQuran) return 'https://everyayah.com/data/Husary_64kbps/' + n; return (BUNDLED[s] ? 'quran/audio/' : 'qdl/') + n; }

  // play one ayah; resolves when it ends (or fails)
  var playTok = 0, nativeDone = {};
  window.qPlayDone = function (id) { var f = nativeDone[id]; delete nativeDone[id]; if (f) f(); };
  function play(s, a) {
    K.stopSpeak();
    var my = ++playTok;
    if (!BUNDLED[s] && window.AndroidQuran && AndroidQuran.play) {        // downloaded surah: Android plays it
      return new Promise(function (res) { var id = 'p' + my; nativeDone[id] = function () { if (my === playTok) res(); }; AndroidQuran.play(s, a, id); });
    }
    return new Promise(function (res) {
      audio.onended = audio.onerror = function () { if (my === playTok) res(); };
      audio.src = url(s, a);
      var p = audio.play(); if (p && p.catch) p.catch(function () { if (my === playTok) setTimeout(res, 400); });
    });
  }
  function stopAudio() { playTok++; try { audio.pause(); } catch (e) {} if (window.AndroidQuran && AndroidQuran.stopPlay) AndroidQuran.stopPlay(); }

  // ---------- surah list ----------
  function status(s) {
    var r = (q().s[s]) || null;
    if (r && r.mem) return r.due <= K.today() ? '<span class="qb due">🔁 راجعها</span>' : '<span class="qb mem">⭐ حافظ</span>';
    if (r && r.learned) return '<span class="qb lrn">' + ar(r.learned) + ' / ' + ar(count(s)) + '</span>';
    if (!hasAudio(s)) return '<span class="qb dl">⬇️ تحميل</span>';
    return '';
  }
  function card(s) {
    return '<button class="qcard" data-s="' + s + '"><span class="qn">' + ar(s) + '</span><span class="qname">' + name(s) + '</span><span class="qc">' + ar(count(s)) + (count(s) <= 10 ? ' آيات' : ' آية') + '</span>' + status(s) + '</button>';
  }
  function showList() {
    K.show('s-quran');
    loadText().then(function () {
      var due = Object.keys(q().s).filter(function (s) { var r = q().s[s]; return r.mem && r.due <= K.today(); }).map(Number);
      var html = '';
      if (due.length) html += '<h3 class="qh">🔁 مراجعة اليوم</h3><div class="qgrid">' + due.map(card).join('') + '</div>';
      html += '<h3 class="qh">📗 الفاتحة وجزء عمّ</h3><div class="qgrid">' + ORDER.map(card).join('') + '</div>';
      html += '<h3 class="qh">📚 باقي السور (تتحمّل عند الحاجة)</h3><div class="qgrid">' + Array.from({ length: 76 }, function (x, i) { return i + 2; }).map(card).join('') + '</div>';
      html += '<p class="qcredit">نص القرآن الكريم من مشروع تنزيل tanzil.net · التلاوة: الشيخ محمود خليل الحصري (everyayah.com)</p>';
      $('#ql-list').innerHTML = html;
      var next = ORDER.filter(function (s) { return !(q().s[s] || {}).mem; })[0];
      owlL.say(due.length ? 'عندك ' + ar(due.length) + ' سورة للمراجعة اليوم 🔁' : 'هيا نحفظ سورة ' + name(next) + ' 📗',
        [[due.length ? 'عندك سور للمراجعة اليوم' : 'هيا نحفظ سورة ' + name(next), 'ar']]);
    });
  }
  K.tap($('#ql-list'), function (e, t) {
    var c = t.closest('.qcard'); if (!c) return;
    K.sfx.tap(); openSurah(+c.getAttribute('data-s'));
  });
  K.tap($('#ql-back'), function () { stopAudio(); K.app.home(); });

  // ---------- downloading a surah that is not inside the app ----------
  var dlFor = null;
  window.qEvent = function (type, s, done, total) {
    if (s !== dlFor) return;
    if (type === 'progress') { $('#qs-dl-bar').style.width = (done / total * 100) + '%'; $('#qs-dl-msg').textContent = 'جارٍ التحميل: ' + ar(done) + ' من ' + ar(total) + ' آية'; }
    else if (type === 'done') { dlFor = null; $('#qs-dl').hidden = true; openSurah(s); }
    else if (type === 'error' || type === 'busy') { dlFor = null; $('#qs-dl-msg').textContent = 'لم يكتمل التحميل (' + ar(done) + ' من ' + ar(total) + ')، تأكد من الإنترنت واضغط مرة أخرى ليكمل'; $('#qs-dl-go').hidden = false; }
  };
  function askDownload(s) {
    $('#qs-dl').hidden = false; $('#qs-dl-go').hidden = false; $('#qs-dl-bar').style.width = '0';
    $('#qs-dl-msg').textContent = 'تلاوة سورة ' + name(s) + ' غير موجودة على التابلت. تحتاج إنترنت مرة واحدة للتحميل.';
    $('#qs-dl-go').onclick = function () {
      if (!window.AndroidQuran) { $('#qs-dl-msg').textContent = 'التحميل يعمل على التابلت فقط'; return; }
      $('#qs-dl-go').hidden = true; $('#qs-dl-msg').textContent = 'جارٍ التحميل...'; dlFor = s; AndroidQuran.download(s, count(s));
    };
  }

  // ---------- surah screen ----------
  var R = null;   // { s, n, mode, token }
  function openSurah(s) {
    stopAudio(); if (R) R.token.dead = true;
    R = { s: s, n: count(s), mode: null, token: {} };
    K.show('s-surah');
    $('#qs-title').textContent = 'سورة ' + name(s);
    $('#qs-dl').hidden = true;
    renderText();
    setMode(null);
    if (!hasAudio(s)) { askDownload(s); return; }
    var r = rec(s);
    owl.say(r.mem ? 'أنت تحفظ هذه السورة، سمّعها لتراجعها ⭐' : r.learned ? 'حفظت ' + ar(r.learned) + ' آيات، نكمل الحفظ؟ 🧠' : 'نبدأ بالاستماع، ثم نحفظ آية آية 🎧',
      [[r.mem ? 'أنت تحفظ هذه السورة، سمّعها لتراجعها' : r.learned ? 'نكمل الحفظ؟' : 'نبدأ بالاستماع، ثم نحفظ آية آية', 'ar']]);
  }
  function renderText() {
    var s = R.s, html = '';
    if (s !== 1 && s !== 9) html += '<div class="basm">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>';
    Q.u[s - 1].forEach(function (t, i) {
      html += '<span class="ay" data-a="' + (i + 1) + '">' + uWords(t).map(function (w, k) { return '<span class="qw" data-k="' + k + '">' + w + '</span>'; }).join(' ') +
        ' <span class="an">﴿' + ar(i + 1) + '﴾</span></span> ';
    });
    $('#qs-text').innerHTML = html;
  }
  function ayEl(a) { return $('#qs-text .ay[data-a="' + a + '"]'); }
  function focus(a, cls) {
    K.$$('#qs-text .ay').forEach(function (e) { e.classList.remove('cur', 'hint'); e.querySelectorAll('.qw').forEach(function (w) { w.classList.remove('g', 'r'); }); });
    if (!a) return;
    var e = ayEl(a); e.classList.add('cur');
    if (cls && cls.indexOf('hid') >= 0) e.classList.add('hid', 'hint'); else e.classList.remove('hid');
    e.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function hideFrom(a, to) { for (var i = a; i <= to; i++) ayEl(i).classList.add('hid'); }
  function unhideAll() { K.$$('#qs-text .ay').forEach(function (e) { e.classList.remove('hid'); }); }
  function alive(tok) { return R && R.token === tok && !tok.dead; }
  function setMode(m) {
    R.mode = m;
    K.$$('#qs-modes button').forEach(function (b) { b.classList.toggle('sel', b.getAttribute('data-m') === m); });
    $('#qs-rep').hidden = m !== 'listen';
    $('#qs-mic').hidden = !(m === 'hifz' || m === 'test');
    $('#qs-feedback').innerHTML = '';
  }
  function stopAll() { stopAudio(); K.stopSpeak(); if (R) { R.token.dead = true; R.token = {}; } if (window.AndroidSR) try { AndroidSR.cancel(); } catch (e) {} }

  // listen: every ayah repeated N times, the current one highlighted
  var REP = 1;
  async function listen(from) {
    stopAll(); var tok = R.token; setMode('listen'); unhideAll();
    if (from === 1 && R.s !== 1 && R.s !== 9) { owl.text('🎧'); await play(1, 1); }
    for (var a = from || 1; a <= R.n && alive(tok); a++) {
      focus(a);
      for (var k = 0; k < REP && alive(tok); k++) await play(R.s, a);
    }
    if (alive(tok)) { focus(0); owl.say('أحسنت الاستماع! الآن جرّب الحفظ 🧠', [['أحسنت الاستماع، الآن جرّب الحفظ', 'ar']]); setMode(null); }
  }

  // ---------- reciting one ayah and checking it ----------
  function micState(st) { $('#qs-mic').className = 'mic ' + st; }
  // resolves { ok, missed:[simple words], heard } or { none:true } when nothing was heard
  async function recite(a, tok) {
    var words = Q.c[R.s - 1][a - 1].split(' '), ws = K.readCheck.norm('ar', words.join(' '));
    micState('wait');
    var got = await K.listen('ar', words, function (type, d) {
      if (type === 'ready') micState('on');
      else if (type === 'level') $('#qs-mic').style.setProperty('--lv', Math.max(0, Math.min(1, (parseFloat(d) + 2) / 12)));
      else if (type === 'end') { micState('think'); owl.text('لحظة... 🤔'); }
    });
    micState('idle');
    if (!alive(tok)) return { dead: true };
    if (got.error) return { none: true, error: got.error };
    var r = K.readCheck.best('ar', ws, got.heard), miss = r.ok.length - r.n;
    var ok = r.n > 0 && (ws.length < 8 ? miss === 0 : miss <= 1);
    var missed = words.filter(function (w, i) { return !r.ok[i]; });
    // show which words were right / missed (inside the ayah when the two scripts line up word for word)
    var e = ayEl(a), uw = e.querySelectorAll('.qw');
    if (uw.length === ws.length) uw.forEach(function (w, i) { w.classList.add(r.ok[i] ? 'g' : 'r'); });
    else if (missed.length) $('#qs-feedback').innerHTML = 'كلمات فاتتك: ' + missed.map(function (w) { return '<span class="tag">' + w + '</span>'; }).join(' ');
    if (!ok) missed.forEach(function (w) { q().miss[w] = (q().miss[w] || 0) + 1; });
    K.persist();
    return { ok: ok, missed: missed, heard: r.text };
  }
  // up to `tries` attempts; between attempts the sheikh recites the ayah again
  async function reciteUntil(a, tok, hidden, tries) {
    for (var t = 0; t < tries && alive(tok); t++) {
      focus(a, hidden ? 'hid hint' : '');
      $('#qs-feedback').innerHTML = '';
      owl.text(hidden ? '🎤 اقرأ الآية ' + ar(a) + ' من حفظك' : '🎤 اقرأ الآية ' + ar(a));
      var r = await recite(a, tok);
      if (r.dead) return false;
      if (r.none) {
        if (r.error === 'perm' || r.error === 'model' || r.error === 'none') { owl.say('الميكروفون لا يعمل، اطلب المساعدة من بابا'); return false; }
        await owl.say('لم أسمعك جيداً 🙉 اقترب واقرأ بصوت أعلى', null, 'sad'); t--; if (++R.deaf > 3) return false; continue;
      }
      R.deaf = 0;
      if (r.ok) { K.sfx.ok(); owl.mood('happy', 900); ayEl(a).classList.remove('hid'); await owl.say(K.pick(['أحسنت! 🎉', 'ما شاء الله! 🎉', 'ممتاز! 🎉', 'بارك الله فيك! 🎉'])); return true; }
      K.sfx.bad(); owl.mood('sad', 900);
      ayEl(a).classList.remove('hid');
      await owl.say('انتبه لهذه الكلمات، واستمع إلى الشيخ 👂', [['انتبه لهذه الكلمات، واستمع إلى الشيخ', 'ar']]);
      if (!alive(tok)) return false;
      await play(R.s, a);
      await K.wait(300);
    }
    return false;
  }

  // ---------- memorize: one new ayah at a time, then link it with the ayahs before it ----------
  async function hifz() {
    stopAll(); var tok = R.token, r = rec(R.s); setMode('hifz'); unhideAll(); R.deaf = 0;
    var a = Math.min(r.learned + 1, R.n);
    if (r.learned >= R.n) { return test(); }
    while (a <= R.n && alive(tok)) {
      hideFrom(a + 1, R.n);
      // 1) listen three times with the text in front of him
      focus(a);
      await owl.say('استمع إلى الآية ' + ar(a) + ' ثلاث مرات 🎧', [['استمع إلى الآية ثلاث مرات', 'ar']]);
      if (a === 1 && R.s !== 1 && R.s !== 9 && alive(tok)) await play(1, 1);
      for (var k = 0; k < 3 && alive(tok); k++) { await play(R.s, a); await K.wait(250); }
      if (!alive(tok)) return;
      // 2) recite it while looking
      await owl.say('الآن اقرأها وأنت تنظر 👀', [['الآن اقرأها وأنت تنظر', 'ar']]);
      if (!await reciteUntil(a, tok, false, 3)) { if (!alive(tok)) return; }
      // 3) recite it from memory (only the first word shows)
      await owl.say('الآن من حفظك، بدون نظر 🧠', [['الآن من حفظك، بدون نظر', 'ar']]);
      var okMem = await reciteUntil(a, tok, true, 3);
      if (!alive(tok)) return;
      if (!okMem) { await owl.say('سنعيد هذه الآية مرة أخرى 🔁', [['سنعيد هذه الآية مرة أخرى', 'ar']]); continue; }
      r.learned = Math.max(r.learned, a); K.persist();
      // 4) link: recite the last ayahs together from memory (up to three)
      if (a > 1) {
        var from = Math.max(1, a - 2);
        await owl.say('اربط الآيات: اقرأ من الآية ' + ar(from) + ' إلى ' + ar(a) + ' 🔗', [['اربط الآيات، اقرأ من الآية ' + ar(from) + ' إلى الآية ' + ar(a), 'ar']]);
        hideFrom(from, a);
        for (var j = from; j <= a && alive(tok); j++) await reciteUntil(j, tok, true, 2);
        unhideAll(); hideFrom(a + 1, R.n);
      }
      a++;
    }
    if (!alive(tok)) return;
    unhideAll(); focus(0);
    K.sfx.win(); K.confetti();
    await owl.say('ما شاء الله! حفظت سورة ' + name(R.s) + ' كاملة 🌟 الآن سمّعها كلها', [['ما شاء الله! حفظت سورة ' + name(R.s) + ' كاملة، الآن سمّعها كلها', 'ar']], 'happy');
    setMode(null);
  }

  // ---------- recite the whole surah from memory ----------
  async function test() {
    stopAll(); var tok = R.token, r = rec(R.s); setMode('test'); R.deaf = 0;
    hideFrom(1, R.n);
    await owl.say('سمّع السورة كلها من حفظك، آية آية ⭐', [['سمّع السورة كلها من حفظك، آية آية', 'ar']]);
    var good = 0, weak = [];
    for (var a = 1; a <= R.n && alive(tok); a++) {
      var ok = await reciteUntil(a, tok, true, 2);
      if (!alive(tok)) return;
      if (ok) good++; else weak.push(a);
    }
    unhideAll(); focus(0);
    var pass = good / R.n >= 0.9;
    r.weak = weak;
    if (pass) {
      r.mem = true; r.learned = R.n;
      r.box = r.due ? Math.min(r.box + 1, GAP.length - 1) : 0; r.due = K.today() + GAP[r.box];
      if (!r.stk) { var left = D.STICKERS.filter(function (x) { return S.stickers.indexOf(x) < 0; }); if (left.length) { r.stk = K.pick(left); S.stickers.push(r.stk); } }
      S.stars += 3;
      K.sfx.win(); K.confetti(40);
      await owl.say('ما شاء الله! سمّعت سورة ' + name(R.s) + ' 🌟 المراجعة القادمة بعد ' + ar(GAP[r.box]) + ' يوم',
        [['ما شاء الله! سمّعت سورة ' + name(R.s) + ' بإتقان', 'ar']], 'happy');
    } else {
      r.box = 0; r.due = K.today() + 1;
      if (weak.length) $('#qs-feedback').innerHTML = 'آيات تحتاج مراجعة: ' + weak.map(function (x) { return '<span class="tag">' + ar(x) + '</span>'; }).join(' ');
      await owl.say('أحسنت المحاولة! راجع الآيات المكتوبة ثم سمّع مرة أخرى 💪', [['أحسنت المحاولة، راجع الآيات ثم سمّع مرة أخرى', 'ar']]);
    }
    K.dayLog().qOk = (K.dayLog().qOk || 0) + good; K.dayLog().qBad = (K.dayLog().qBad || 0) + weak.length;
    K.persist();
    var fb = $('#qs-feedback').innerHTML; setMode(null); $('#qs-feedback').innerHTML = fb;
  }

  K.tap($('#qs-modes'), function (e, t) {
    var b = t.closest('button'); if (!b || !R || !hasAudio(R.s)) return;
    K.sfx.tap();
    var m = b.getAttribute('data-m');
    if (m === 'listen') listen(1); else if (m === 'hifz') hifz(); else test();
  });
  K.tap($('#qs-rep'), function (e, t) {
    var b = t.closest('button'); if (!b) return;
    REP = +b.getAttribute('data-r');
    K.$$('#qs-rep button').forEach(function (x) { x.classList.toggle('sel', x === b); });
  });
  // tap an ayah to hear it (or, while listening, start from it)
  K.tap($('#qs-text'), function (e, t) {
    var a = t.closest('.ay'); if (!a || !R || !hasAudio(R.s)) return;
    var n = +a.getAttribute('data-a');
    if (R.mode === 'listen' || !R.mode) listen(n);
  });
  K.tap($('#qs-mic'), function () { if (window.AndroidSR) AndroidSR.stop(); });
  K.tap($('#qs-stop'), function () { stopAll(); setMode(null); unhideAll(); focus(0); owl.text('توقفنا ✋'); });
  K.tap($('#qs-back'), function () { stopAll(); R = null; showList(); });

  K.quran = { open: showList, back: function () { if (K.screen === 's-surah') { stopAll(); R = null; showList(); } else { stopAudio(); K.app.home(); } } };
})();
