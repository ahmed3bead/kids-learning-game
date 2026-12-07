// Screens and game flow: welcome, home (worlds), lesson map, lesson, result, sticker album, settings.
(function () {
  'use strict';
  var $ = K.$, D = K.data, S = K.state;
  var PRAISE = ['برافو!', 'ممتاز!', 'شاطر!', 'رائع!', 'أحسنت!', 'هايل!'];
  var TRY = ['حاول مرة أخرى', 'اقتربت! حاول مرة أخرى', 'لا بأس، حاول مرة أخرى'];

  // ---------- welcome (first run) ----------
  var hello = K.mascot($('#hello-owl'));
  function showHello() {
    K.show('s-hello');
    hello.say('أهلاً! أنا بوبو 🦉 ما اسمك؟', 'أهلاً! أنا بوبو. ما اسمك؟', 'happy');
  }
  K.tap($('#hello-go'), function () {
    var n = $('#hello-name').value.trim();
    if (!n) { $('#hello-name').focus(); return; }
    S.name = n.slice(0, 20); K.persist(); K.sfx.win(); showHome(true);
  });

  // ---------- home ----------
  var homeOwl = K.mascot($('#home-owl'));
  function worldProgress(w) {
    if (!w.lessons) return '';
    var done = w.lessons.filter(function (l) { return (S.lessons[l.id] || 0) > 0; }).length;
    return K.num(done) + ' / ' + K.num(w.lessons.length);
  }
  function showHome(greet) {
    K.show('s-home');
    $('#home-stars').textContent = K.num(S.stars);
    $('#home-stk').textContent = K.num(S.stickers.length);
    $('#worlds').innerHTML = D.WORLDS.map(function (w) {
      return '<button class="world" data-w="' + w.id + '" style="--c:' + w.color + '"><span class="ic">' + w.icon + '</span><span class="nm">' + w.name +
        '</span><span class="sb">' + w.sub + '</span>' + (w.lessons ? '<span class="pr">' + worldProgress(w) + '</span>' : '') + '</button>';
    }).join('');
    var st = S.streak || {}, today = K.today();
    $('#home-streak').textContent = K.num(st.last >= today - 1 ? st.n || 0 : 0);
    $('#home-ch').classList.toggle('done', st.last === today);
    var up = timeUp();
    $('#worlds').classList.toggle('tired', up);
    var msg = up ? 'انتهى وقت التعلّم اليوم، أحسنت يا ' + K.esc(S.name) + '! 🌙' + (qFree() ? '<br>القرآن ما زال مفتوحاً 🕌' : '')
      : greet ? ('أهلاً يا ' + K.esc(S.name) + '! ماذا سنتعلم اليوم؟') : 'اختر لعبة 👇';
    homeOwl.say(msg, null, greet ? 'happy' : null);
  }
  K.tap($('#worlds'), function (e, t) {
    var b = t.closest('.world'); if (!b) return;
    K.sfx.tap();
    var w = D.world(b.getAttribute('data-w'));
    if (timeUp() && !(w.quran && qFree())) { K.sfx.bad(); homeOwl.say('انتهى وقت التعلّم اليوم، نكمل غداً إن شاء الله 🌙'); return; }
    if (w.link) { K.stopSpeak(); location.href = w.link; return; }
    if (w.quran) { K.stopSpeak(); K.quran.open(); return; }
    showMap(w);
  });

  // ---------- lesson map ----------
  var curWorld = null;
  function stars(n) { return '<span class="st">' + [1, 2, 3].map(function (i) { return i <= n ? '★' : '☆'; }).join('') + '</span>'; }
  function showMap(w) {
    curWorld = w; K.stopSpeak();
    K.show('s-map');
    $('#map').style.setProperty('--c', w.color);
    $('#map-title').textContent = w.icon + ' ' + w.name;
    var total = w.lessons.reduce(function (a, l) { return a + (S.lessons[l.id] || 0); }, 0);
    $('#map-stars').textContent = K.num(total) + ' / ' + K.num(w.lessons.length * 3);
    var next = -1, html = '';
    w.lessons.forEach(function (l, i) {
      var st = S.lessons[l.id] || 0, open = S.allOpen || isOpen(w, i);
      if (open && !st && next < 0) next = i;
      var x = [0, 1, 2, 1][i % 4];
      html += '<div class="node-row" style="--x:' + x + '"><button class="node' + (open ? '' : ' locked') + (i === next ? ' next' : '') + '" data-i="' + i + '">' +
        '<span class="ni' + (/^[a-z]/i.test(l.icon) ? ' en' : '') + '">' + (open ? l.icon : '🔒') + '</span></button><div class="nl">' + K.esc(l.t) + '</div>' + (open ? stars(st) : '') + '</div>';
    });
    $('#path').innerHTML = html;
    var n = $('#path .next'); if (n) setTimeout(function () { n.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 150);
  }
  // a lesson opens when the one before it on the same track is done (English reading has its own track)
  function isOpen(w, i) {
    var L = w.lessons[i];
    for (var j = i - 1; j >= 0; j--) if (w.lessons[j].track === L.track) return (S.lessons[w.lessons[j].id] || 0) > 0;
    return true;
  }
  function openLesson(w, i) { if (w.id === 'rd' || w.id === 'st') K.reading.start(w, i); else if (w.id === 'wr') K.writing.start(w, i); else if (w.id === 'dc') K.dictation.start(w, i); else startLesson(w, i); }
  K.tap($('#path'), function (e, t) {
    var b = t.closest('.node'); if (!b) return;
    if (b.classList.contains('locked')) { K.sfx.bad(); K.speak('أنهِ الدرس السابق أولاً'); return; }
    K.sfx.tap(); openLesson(curWorld, +b.getAttribute('data-i'));
  });
  K.tap($('#map-back'), function () { K.sfx.tap(); showHome(); });

  // ---------- lesson ----------
  var lessonOwl = K.mascot($('#lesson-owl'));
  var R = null;   // running lesson
  // ---------- time limit (set by the parent) ----------
  function qFree() { return S.qFree !== false; }
  function timeLeft() {
    if (!S.limit) return Infinity;
    return (S.limit + ((S.extra || {})[K.today()] || 0)) * 60 - K.dayLog().secs;
  }
  function timeUp() { return timeLeft() <= 0; }

  // ---------- today's challenge: 5 review questions, keeps a streak of days ----------
  var CH = { id: 'ch', name: 'تحدي اليوم', icon: '🔥', color: '#f0632b', lessons: [{ id: 'ch', t: 'تحدي اليوم' }] };
  K.tap($('#home-ch'), function () {
    K.sfx.tap();
    if (timeUp()) { K.sfx.bad(); homeOwl.say('انتهى وقت التعلّم اليوم، نكمل غداً إن شاء الله 🌙'); return; }
    R = { w: CH, i: 0, L: CH.lessons[0], qs: K.buildChallenge(), pos: 0, mistakes: 0, missed: false, locked: false, challenge: true };
    $('#lesson').style.setProperty('--c', CH.color);
    K.show('s-lesson'); showQ();
  });

  function startLesson(w, i) {
    var L = w.lessons[i];
    R = { w: w, i: i, L: L, qs: K.buildLesson(w, L), pos: 0, mistakes: 0, missed: false, locked: false };
    $('#lesson').style.setProperty('--c', w.color);
    K.show('s-lesson');
    showQ();
  }
  function showQ() {
    var q = R.qs[R.pos];
    R.missed = false; R.locked = false;
    $('#bar').style.width = (R.pos / R.qs.length * 100) + '%';
    $('#lesson-rev').hidden = !q.review;
    $('#visual').innerHTML = q.visual;
    $('#opts').className = 'opts n' + q.opts.length + (q.opts[0].c.indexOf('pic') >= 0 ? ' pics-opts' : '') + (q.opts[0].c.indexOf('word') >= 0 ? ' words-opts' : '');
    $('#opts').innerHTML = q.opts.map(function (o, k) { return '<button class="opt ' + o.c + '" data-k="' + k + '">' + o.h + '</button>'; }).join('');
    lessonOwl.mood(null);
    lessonOwl.say(q.text, typeof q.say === 'string' ? [[q.say, 'ar']] : q.say);
  }
  function sayAgain() { var q = R.qs[R.pos]; lessonOwl.say(q.text, typeof q.say === 'string' ? [[q.say, 'ar']] : q.say); }
  K.tap($('#lesson-owl'), function () { if (R && !R.locked) sayAgain(); });
  K.tap($('#visual'), function () { if (R && !R.locked) sayAgain(); });

  K.tap($('#opts'), function (e, t) {
    var b = t.closest('.opt'); if (!b || !R || R.locked || b.classList.contains('no')) return;
    var q = R.qs[R.pos], o = q.opts[+b.getAttribute('data-k')];
    if (String(o.v) === String(q.ans)) {
      R.locked = true;
      b.classList.add('ok');
      K.sfx.ok();
      if (q.done) $('#visual').innerHTML = q.done;
      K.srsMark(q.world || R.w.id, q.lesson, q.type, q.p, !R.missed);
      if (!R.missed) { K.dayLog().ok++; K.persist(); }
      lessonOwl.mood('happy', 1200);
      lessonOwl.text(K.pick(PRAISE) + ' 🎉');
      var after = typeof q.after === 'string' ? [[q.after, 'ar']] : q.after;
      Promise.all([K.speak(after), K.wait(1100)]).then(function () { return K.wait(250); }).then(nextQ);
    } else {
      if (!R.missed) { R.missed = true; R.mistakes++; K.dayLog().bad++; K.persist(); }
      b.classList.add('no');
      K.sfx.bad();
      lessonOwl.mood('sad', 1000);
      var m = K.pick(TRY);
      lessonOwl.text(m + ' 💪');
      K.speak(m);
    }
  });
  function nextQ() {
    if (!R) return;
    R.pos++;
    if (R.pos >= R.qs.length) return finishLesson();
    showQ();
  }
  K.tap($('#lesson-close'), function () { var ch = R && R.challenge; K.stopSpeak(); R = null; if (ch) showHome(); else showMap(curWorld); });

  // ---------- result ----------
  var doneOwl = K.mascot($('#done-owl'));
  function finishLesson(r) {
    r = r || R; R = null;
    K.dayLog().lessons++;
    $('#bar').style.width = '100%';
    var st = r.mistakes <= 1 ? 3 : r.mistakes <= 3 ? 2 : 1, prev = S.lessons[r.L.id] || 0, streakMsg = '';
    if (r.challenge) {
      var sk = S.streak || (S.streak = { n: 0, last: 0 }), today = K.today();
      var firstToday = sk.last !== today;
      if (firstToday) { sk.n = sk.last === today - 1 ? sk.n + 1 : 1; sk.last = today; S.stars += st; }
      streakMsg = sk.n === 1 ? '🔥 أول يوم في التحدي!' : sk.n === 2 ? '🔥 يومان متتاليان!' : '🔥 ' + K.num(sk.n) + (sk.n <= 10 ? ' أيام متتالية!' : ' يوماً متتالياً!');
      prev = firstToday && sk.n % 3 === 0 ? 0 : 1;          // a new sticker every 3 days in a row
    } else if (st > prev) { S.stars += st - prev; S.lessons[r.L.id] = st; }
    var sticker = null;
    if (!prev) {
      var left = D.STICKERS.filter(function (s) { return S.stickers.indexOf(s) < 0; });
      if (left.length) { sticker = K.pick(left); S.stickers.push(sticker); }
    }
    K.persist();
    K.show('s-done');
    $('#done-stars').innerHTML = [1, 2, 3].map(function (i) { return '<span class="ds' + (i <= st ? ' on' : '') + '" style="animation-delay:' + (0.3 + i * 0.35) + 's">★</span>'; }).join('');
    $('#done-sticker').hidden = !sticker;
    $('#done-sticker').innerHTML = sticker ? '<div class="lbl">ملصق جديد!</div><div class="stk">' + sticker + '</div>' : '';
    var hasNext = r.i + 1 < r.w.lessons.length && !timeUp();
    $('#done-next').hidden = !hasNext;
    $('#done-again').hidden = !!r.challenge;
    $('#done-next').onclick = function () { K.sfx.tap(); openLesson(r.w, r.i + 1); };
    $('#done-again').onclick = function () { K.sfx.tap(); openLesson(r.w, r.i); };
    $('#done-map').onclick = function () { K.sfx.tap(); if (r.challenge) showHome(); else showMap(r.w); };
    K.sfx.win(); K.confetti();
    [1, 2, 3].forEach(function (i) { if (i <= st) setTimeout(K.sfx.star, 300 + i * 350); });
    var msg = st === 3 ? 'ممتاز يا ' + S.name + '! ثلاث نجوم!' : st === 2 ? 'أحسنت يا ' + S.name + '! نجمتان' : 'أحسنت! جرّب مرة أخرى لتأخذ نجوماً أكثر';
    if (streakMsg) msg += ' ' + streakMsg;
    if (timeUp()) msg += '. انتهى وقت التعلّم اليوم';
    doneOwl.say(K.esc(msg) + (sticker ? '<br>وربحت ملصقاً جديداً!' : ''), msg + (sticker ? '، وربحت ملصقاً جديداً' : ''), 'happy');
  }

  // ---------- sticker album ----------
  function showAlbum() {
    K.show('s-album');
    $('#album').innerHTML = D.STICKERS.map(function (s) { var has = S.stickers.indexOf(s) >= 0; return '<div class="slot' + (has ? ' has' : '') + '">' + (has ? s : '?') + '</div>'; }).join('');
    $('#album-count').textContent = K.num(S.stickers.length) + ' / ' + K.num(D.STICKERS.length);
    K.speak(S.stickers.length ? 'هذه الملصقات التي جمعتها' : 'أكمل الدروس لتجمع الملصقات');
  }
  K.tap($('#home-album'), function () { K.sfx.tap(); showAlbum(); });
  K.tap($('#album-back'), function () { K.sfx.tap(); showHome(); });

  // ---------- grown-ups only: settings behind a question a 6-year-old can't answer ----------
  var gateAns = 0;
  function openGate() {
    var a = 6 + K.rnd(4), b = 6 + K.rnd(4); gateAns = a * b;
    $('#gate-q').textContent = 'للكبار فقط: كم يساوي ' + a + ' × ' + b + '؟';
    $('#gate-in').value = ''; $('#gate').hidden = false; $('#gate-box').hidden = false; $('#settings').hidden = true; $('#report').hidden = true;
  }
  K.tap($('#home-gear'), function () { K.sfx.tap(); K.stopSpeak(); openGate(); });
  K.tap($('#gate-ok'), function () {
    if (+$('#gate-in').value === gateAns) {
      $('#gate-box').hidden = true; $('#settings').hidden = false;
      $('#set-name').value = S.name;
      K.$$('#set-digits button').forEach(function (b) { b.classList.toggle('sel', b.getAttribute('data-d') === S.digits); });
      var v = window.AndroidTTS && AndroidTTS.voices ? AndroidTTS.voices() : '';
      $('#set-voice').textContent = v ? (v.indexOf('ar:1') >= 0 ? 'الصوت العربي: موجود ✓' : 'الصوت العربي مش متسطّب ✗') : '';
      $('#set-open').checked = !!S.allOpen;
      $('#set-qfree').checked = qFree();
      showLimit();
      showSr(K.srStatus);
      if (window.AndroidSR && AndroidSR.check) AndroidSR.check();
    } else { K.sfx.bad(); $('#gate-in').value = ''; }
  });
  K.tap($('#gate-cancel'), function () { $('#gate').hidden = true; });
  $('#set-open').addEventListener('change', function () { S.allOpen = this.checked; K.persist(); });
  $('#set-qfree').addEventListener('change', function () { S.qFree = this.checked; K.persist(); });
  function showLimit() {
    K.$$('#set-limit button').forEach(function (b) { b.classList.toggle('sel', +b.getAttribute('data-l') === (S.limit || 0)); });
    var left = timeLeft();
    $('#set-left').textContent = left === Infinity ? '' : left > 0 ? 'باقي ' + Math.ceil(left / 60) + ' دقيقة النهارده' : 'الوقت خلص النهارده';
  }
  K.tap($('#set-limit'), function (e, t) { var b = t.closest('button'); if (!b) return; S.limit = +b.getAttribute('data-l'); K.persist(); showLimit(); });
  K.tap($('#set-more'), function () { var x = S.extra || (S.extra = {}), d = K.today(); x[d] = (x[d] || 0) + 15; K.persist(); showLimit(); });

  // can the tablet hear Arabic / English, and without internet?
  function showSr(o) {
    var el = $('#set-sr');
    if (!o) { el.textContent = window.AndroidSR ? 'بفحص...' : (window.webkitSpeechRecognition ? 'متصفح (يحتاج نت)' : 'مش متاح هنا'); return; }
    if (!o.available) { el.textContent = 'مش متاح على الجهاز ✗'; return; }
    function st(base) {
      var has = function (list) { return (list || []).some(function (l) { return l.toLowerCase().indexOf(base) === 0; }); };
      return has(o.installed) ? '✓ بدون نت' : has(o.pending) ? '⏳ بيتنزّل' : has(o.online) ? '✓ بالنت بس' : '✗';
    }
    var ar = o.arModel ? '✓ بدون نت' : o.arError ? '✗' : '⏳ بيجهز';
    el.textContent = 'عربي ' + ar + ' · English ' + st('en') + (o.mic ? '' : ' · الميكروفون مقفول ✗');
  }
  K.onSrStatus = showSr;
  // microphone check: Bubo says a sentence while the tablet listens, then shows what it heard and how long it took
  K.tap($('#set-mic'), function () {
    var out = $('#set-mic-out'), t0 = 0, test = 'ذَهَبَ أَحْمَدُ إِلَى الْمَدْرَسَةِ';
    out.textContent = 'بسمع... اتكلم أو سيب بوبو تتكلم';
    K.listen('ar', ['!test'], function (type) {
      if (type === 'ready') K.speak([[test, 'ar']]);
      if (type === 'end') { t0 = Date.now(); out.textContent = 'بفكّر...'; }
    }).then(function (r) {
      var secs = t0 ? ((Date.now() - t0) / 1000).toFixed(1) + ' ث' : '';
      out.textContent = r.error ? ('خطأ: ' + r.error) : ('سمعت: «' + r.heard[0] + '» ' + secs);
    });
  });

  // ---------- dad's report ----------
  var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  function pct(a, b) { return b ? Math.round(a * 100 / b) + '٪' : '—'; }
  function showReport() {
    $('#settings').hidden = true; $('#report').hidden = false;
    $('#rep-name').textContent = S.name;
    var log = S.log || {}, t = K.today(), d0 = log[t] || { secs: 0, lessons: 0, ok: 0, bad: 0, rOk: 0, rBad: 0 };
    var h = '<div class="rep-cards">' +
      card(Math.round(d0.secs / 60), 'دقيقة النهارده') + card(d0.lessons, 'درس خلّصه') +
      card(pct(d0.ok, d0.ok + d0.bad), 'إجابات صح من أول مرة') + card(d0.rOk + ' / ' + (d0.rOk + d0.rBad), 'جمل قراها صح') + '</div>';
    h += '<h4>آخر ٧ أيام</h4><table><tr><th>اليوم</th><th>دقايق</th><th>دروس</th><th>الإجابات</th><th>القراءة</th></tr>';
    for (var i = 0; i < 7; i++) {
      var day = t - i, e = log[day] || { secs: 0, lessons: 0, ok: 0, bad: 0, rOk: 0, rBad: 0 };
      var name = i === 0 ? 'النهارده' : i === 1 ? 'امبارح' : DAYS[new Date(day * 86400000).getUTCDay()];
      h += '<tr><td>' + name + '</td><td>' + Math.round(e.secs / 60) + '</td><td>' + e.lessons + '</td><td>' + pct(e.ok, e.ok + e.bad) + '</td><td>' +
        (e.rOk + e.rBad ? e.rOk + ' / ' + (e.rOk + e.rBad) : '—') + '</td></tr>';
    }
    h += '</table><h4>التقدّم</h4><table><tr><th>المادة</th><th>الدروس</th><th>النجوم</th></tr>';
    D.WORLDS.forEach(function (w) {
      if (!w.lessons) return;
      var done = w.lessons.filter(function (l) { return S.lessons[l.id]; }).length, st = w.lessons.reduce(function (a, l) { return a + (S.lessons[l.id] || 0); }, 0);
      h += '<tr><td>' + w.icon + ' ' + w.name + '</td><td>' + done + ' / ' + w.lessons.length + '</td><td>' + st + ' / ' + w.lessons.length * 3 + '</td></tr>';
    });
    h += '</table>';
    // Quran
    var qs = (S.quran || {}).s || {}, mem = [], lrn = [], dueQ = [];
    Object.keys(qs).forEach(function (s) {
      var r = qs[s], nm = K.QURAN ? K.QURAN.names[s - 1] : 'سورة ' + s;
      if (r.mem) { mem.push(nm); if (r.due <= K.today()) dueQ.push(nm); } else if (r.learned) lrn.push(nm + ' (' + r.learned + ' آيات)');
    });
    h += '<h4>🕌 القرآن</h4><div class="tags">' +
      (mem.length ? mem.map(function (x) { return '<span class="tag ok">⭐ ' + K.esc(x) + '</span>'; }).join('') : '<span class="tag ok">لم يكمل سورة بعد</span>') +
      lrn.map(function (x) { return '<span class="tag">🧠 ' + K.esc(x) + '</span>'; }).join('') +
      dueQ.map(function (x) { return '<span class="tag">🔁 مراجعة: ' + K.esc(x) + '</span>'; }).join('') + '</div>';
    var qm = (S.quran || {}).miss || {}, qmk = Object.keys(qm).sort(function (a, b) { return qm[b] - qm[a]; }).slice(0, 12);
    if (qmk.length) h += '<h4>كلمات من القرآن يخطئ فيها</h4><div class="tags">' + qmk.map(function (w) { return '<span class="tag">' + K.esc(w) + ' <small>(' + qm[w] + ')</small></span>'; }).join('') + '</div>';
    // words he stumbles on when reading
    var hw = S.hardWords || {}, hard = Object.keys(hw).filter(function (k) { return hw[k].miss > hw[k].ok; })
      .sort(function (a, b) { return (hw[b].miss - hw[b].ok) - (hw[a].miss - hw[a].ok); }).slice(0, 14);
    h += '<h4>كلمات بيتلخبط فيها في القراءة</h4><div class="tags">' + (hard.length ? hard.map(function (k) {
      return '<span class="tag' + (hw[k].lang === 'en' ? ' en' : '') + '">' + K.esc(k) + ' <small>(' + hw[k].miss + ' غلط)</small></span>'; }).join('') : '<span class="tag ok">مافيش لسه 👍</span>') + '</div>';
    // questions he gets wrong most (letters, numbers, words)
    var srs = S.srs || {}, weak = Object.keys(srs).map(function (k) { return srs[k]; }).filter(function (e) { return e.m && e.b <= 1; })
      .sort(function (a, b) { return b.m - a.m; }).slice(0, 14);
    h += '<h4>أسئلة محتاج يتمرن عليها</h4><div class="tags">' + (weak.length ? weak.map(function (e) {
      var w = D.world(e.w), L = D.lesson(e.l);
      return '<span class="tag">' + (w ? w.icon : '') + ' ' + K.esc(e.p) + ' <small>' + (L ? K.esc(L.lesson.t) : '') + '</small></span>'; }).join('') : '<span class="tag ok">مافيش لسه 👍</span>') + '</div>';
    $('#rep-body').innerHTML = h;
  }
  function card(v, l) { return '<div class="rep-card"><b>' + v + '</b><span>' + l + '</span></div>'; }
  K.tap($('#set-report'), function () { K.sfx.tap(); showReport(); });
  K.tap($('#rep-close'), function () { $('#report').hidden = true; $('#settings').hidden = false; });
  K.tap($('#set-close'), function () {
    var n = $('#set-name').value.trim(); if (n) S.name = n.slice(0, 20);
    K.persist(); $('#gate').hidden = true; showHome();
  });
  K.tap($('#set-digits'), function (e, t) {
    var b = t.closest('button'); if (!b) return;
    S.digits = b.getAttribute('data-d'); K.persist();
    K.$$('#set-digits button').forEach(function (x) { x.classList.toggle('sel', x === b); });
  });
  K.tap($('#set-test'), function () { K.speak([['أهلاً يا ' + ($('#set-name').value || S.name), 'ar'], ['Hello! A B C', 'en']]); });
  K.tap($('#set-reset'), function () {
    if (!confirm('هتمسح كل التقدّم والنجوم والستيكرز. متأكد؟')) return;
    S.stars = 0; S.lessons = {}; S.stickers = []; S.srs = {}; S.log = {}; S.hardWords = {}; S.readHard = []; K.persist(); $('#gate').hidden = true; showHome();
  });

  K.app = { finish: finishLesson, showMap: function (w) { showMap(w); }, home: function () { showHome(); } };

  // ---------- Android Back key ----------
  window.appBack = function () {
    if (!$('#gate').hidden) { $('#gate').hidden = true; return; }
    if (K.screen === 's-lesson') { K.stopSpeak(); R = null; showMap(curWorld); }
    else if (K.screen === 's-read') { K.reading.stop(); showMap(curWorld || D.world('rd')); }
    else if (K.screen === 's-write') { K.writing.stop(); showMap(curWorld || D.world('wr')); }
    else if (K.screen === 's-dict') { K.dictation.stop(); showMap(curWorld || D.world('dc')); }
    else if (K.screen === 's-quran' || K.screen === 's-surah') K.quran.back();
    else if (K.screen === 's-map' || K.screen === 's-album' || K.screen === 's-done') showHome();
  };

  // first touch unlocks sound on some devices
  document.addEventListener('pointerdown', function once() { K.sfx.tap && 0; document.removeEventListener('pointerdown', once); }, { once: true });

  // start
  var startWorld = (location.hash.match(/world=(\w+)/) || [])[1];
  if (!S.name) showHello();
  else if (startWorld && D.world(startWorld) && D.world(startWorld).lessons) showMap(D.world(startWorld));
  else showHome(true);
})();
