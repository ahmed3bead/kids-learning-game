// Reading aloud: the tablet listens to the child, checks every word, and corrects him like a teacher would.
// "echo" lessons: Bubo reads first and the child repeats. "solo" lessons: the child reads alone.
(function () {
  'use strict';
  var $ = K.$, D = K.data, S = K.state;

  // ---------- comparing what was heard with what was written ----------
  var AR_MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;
  function norm(lang, s) {
    s = String(s || '').toLowerCase();
    if (lang === 'ar') {
      s = s.replace(AR_MARKS, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
    } else {
      s = s.replace(/’/g, "'");
    }
    return s.replace(/[^\p{L}\p{N}'\s]/gu, ' ').split(/\s+/).filter(Boolean);
  }
  function lev(a, b) {
    if (a === b) return 0;
    var m = a.length, n = b.length, prev = [], cur, i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur = [i];
      for (j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }
  function same(lang, want, got) {
    if (want === got) return true;
    if (lang === 'ar') {                       // "والفيل" heard as "الفيل", "الشمس" as "شمس": close enough for a 6-year-old
      var w = want.replace(/^و(?=ال)/, '').replace(/^ال/, ''), g = got.replace(/^و(?=ال)/, '').replace(/^ال/, '');
      if (w === g) return true;
      want = w; got = g;
    }
    var L = want.length, allow = L <= 4 ? 0 : L <= 7 ? 1 : 2;   // short words must be exact
    return lev(want, got) <= allow;
  }
  // which written words were said, in order (a word may be skipped or an extra word said)
  function check(lang, words, heard) {
    var got = norm(lang, heard), ok = [], pos = 0;
    words.forEach(function (w) {
      var hit = -1;
      for (var k = pos; k < Math.min(got.length, pos + 4); k++) if (same(lang, w, got[k])) { hit = k; break; }
      if (hit >= 0) { ok.push(true); pos = hit + 1; } else ok.push(false);
    });
    return ok;
  }
  function best(lang, words, alts) {
    var top = null;
    (alts || []).forEach(function (h) {
      var r = check(lang, words, h), n = r.filter(Boolean).length;
      if (!top || n > top.n) top = { ok: r, n: n, text: h };
    });
    return top || { ok: words.map(function () { return false; }), n: 0, text: '' };
  }
  function passed(r) {
    var miss = r.ok.length - r.n;
    return r.n > 0 && (r.ok.length <= 5 ? miss === 0 : miss <= 1);   // up to 5 words: every word; longer: one slip allowed
  }
  K.readCheck = { norm: norm, check: check, best: best, passed: passed };
  K.listen = function (lang, words, on) { return listen(lang, words, on); };   // exposed for testing

  // ---------- the microphone ----------
  var seq = 0, handlers = {};
  window.srEvent = function (id, type, data) { var h = handlers[id]; if (h) h(type, data); };
  K.srStatus = null;
  window.srSupport = function (o) { K.srStatus = o; if (K.onSrStatus) K.onSrStatus(o); };
  if (window.AndroidSR && AndroidSR.check) setTimeout(function () { AndroidSR.check(); }, 800);

  // listen once; on(type, data) gets ready / begin / level / partial / end, and the promise ends with {heard:[...]} or {error}
  function listen(lang, words, on) {
    return new Promise(function (res) {
      var id = 'l' + (++seq), finished = false;
      function end(v) { if (finished) return; finished = true; delete handlers[id]; res(v); }
      handlers[id] = function (type, data) {
        if (type === 'result') { var arr = []; try { arr = JSON.parse(data); } catch (e) {} end({ heard: arr }); }
        else if (type === 'error') end({ error: data });
        else if (on) on(type, data);
      };
      current = { id: id, end: end };
      if (window.AndroidSR && AndroidSR.listen) {
        AndroidSR.listen(lang, id, words.join('|'));
      } else if (window.webkitSpeechRecognition || window.SpeechRecognition) {     // desktop browser (needs internet)
        var R = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
        R.lang = lang === 'ar' ? 'ar-EG' : 'en-US'; R.interimResults = true; R.maxAlternatives = 5;
        var finalAlts = null;
        R.onstart = function () { window.srEvent(id, 'ready', 'web'); };
        R.onresult = function (e) {
          var r = e.results[e.results.length - 1];
          if (r.isFinal) { finalAlts = []; for (var i = 0; i < r.length; i++) finalAlts.push(r[i].transcript); }
          else window.srEvent(id, 'partial', r[0].transcript);
        };
        R.onerror = function (e) { window.srEvent(id, 'error', e.error === 'no-speech' ? '6' : e.error === 'not-allowed' ? 'perm' : '5'); };
        R.onend = function () { window.srEvent(id, finalAlts ? 'result' : 'error', finalAlts ? JSON.stringify(finalAlts) : '7'); };
        current.web = R;
        try { R.start(); } catch (e) { end({ error: 'none' }); }
      } else {
        end({ error: 'none' });
      }
    });
  }
  var current = null;
  function stopListening(cancel) {
    if (!current) return;
    if (window.AndroidSR) { if (cancel) AndroidSR.cancel(); else AndroidSR.stop(); }
    else if (current.web) { try { cancel ? current.web.abort() : current.web.stop(); } catch (e) {} }
    if (cancel) current.end({ error: cancel === 'help' ? 'help' : 'cancel' });
  }

  // ---------- the reading screen ----------
  var owl = K.mascot($('#read-owl'));
  var G = null;           // the running reading lesson
  var PRAISE = ['برافو! قراءة ممتازة', 'أحسنت! قراءة صحيحة', 'ممتاز! كل الكلمات صحيحة', 'رائع جداً!', 'أحسنت!'];
  var PRAISE_EN = ['Great reading!', 'Well done!', 'Super!', 'Excellent!'];

  function words(item) { return item.split(/\s+/).filter(Boolean); }
  function renderCard(it) {
    var w = words(it.text);
    $('#read-card').className = 'read-card' + (it.lang === 'en' ? ' en' : '') + (w.length <= 1 ? ' one' : w.length <= 3 ? ' few' : '');
    $('#read-card').innerHTML = (it.pic ? '<div class="rpic">' + it.pic + '</div>' : '') + w.map(function (x, i) { return '<span class="rw" data-i="' + i + '">' + K.esc(x) + '</span>'; }).join(' ');
    if (it.pic) $('#read-card').classList.add('story');
    $('#read-heard').textContent = '';
  }
  function mark(ok, final) {
    K.$$('#read-card .rw').forEach(function (s, i) {
      s.classList.toggle('good', !!ok[i]);
      s.classList.toggle('bad', !!final && !ok[i]);
    });
  }
  function micState(st) {           // idle / wait / on
    var m = $('#read-mic'); m.className = 'mic ' + st;
    m.style.setProperty('--lv', 0);
  }

  K.reading = {
    start: function (w, i) {
      var L = w.lessons[i];
      if (L.pages) {        // a story: pages in order, each with its picture
        G = { w: w, i: i, L: L, items: L.pages.map(function (p) { return { text: p[1], pic: p[0], lang: L.lang, ws: norm(L.lang, p[1]) }; }), pos: 0, mistakes: 0, token: {} };
        $('#read').style.setProperty('--c', w.color);
        K.show('s-read'); first = true; run(G); return;
      }
      var pool = K.shuffle(D.READ[L.set]);
      // practise the sentences he found hard before, then new ones
      var hard = (S.readHard || []).filter(function (h) { return h.set === L.set; }).map(function (h) { return h.text; });
      var list = hard.slice(0, 2).concat(pool.filter(function (t) { return hard.indexOf(t) < 0; })).slice(0, 6);
      G = { w: w, i: i, L: L, items: list.map(function (t) { return { text: t, lang: L.lang, ws: norm(L.lang, t) }; }), pos: 0, mistakes: 0, token: {} };
      $('#read').style.setProperty('--c', w.color);
      K.show('s-read');
      first = true;
      run(G);
    },
    stop: function () { if (G) G.token.dead = true; G = null; stopListening(true); K.stopSpeak(); }
  };
  var first = true;

  function alive(g) { return G === g && !g.token.dead; }

  async function run(g) {
    if (g.L.pages) { renderCard(g.items[0]); await say(g, 'قصة: ' + g.L.t + ' 📖'); }
    while (alive(g) && g.pos < g.items.length) {
      $('#rbar').style.width = (g.pos / g.items.length * 100) + '%';
      var res = await doItem(g, g.items[g.pos]);
      if (!alive(g)) return;
      if (res !== 'first') g.mistakes++;
      g.pos++;
    }
    if (!alive(g)) return;
    $('#rbar').style.width = '100%';
    if (g.L.quiz) { g.mistakes += await quiz(g); if (!alive(g)) return; }
    var r = { w: g.w, i: g.i, L: g.L, mistakes: g.mistakes <= 1 ? 0 : g.mistakes <= 2 ? 2 : 4 };
    G = null;
    K.app.finish(r);
  }

  // two questions about the story; returns how many were missed on the first try
  async function quiz(g) {
    var missed = 0, en = g.L.lang === 'en', lang = en ? 'en' : 'ar';
    $('.read-ctl').hidden = true; $('#read-heard').textContent = '';
    await say(g, 'أحسنت! الآن أجب عن سؤالين عن القصة 🤔');
    for (var q = 0; q < g.L.quiz.length && alive(g); q++) {
      var Q = g.L.quiz[q], right = Q[1][0], opts = K.shuffle(Q[1]), state = { wrong: false };
      $('#read-card').className = 'read-card quiz' + (en ? ' en' : '');
      $('#read-card').innerHTML = '<div class="qq">' + K.esc(Q[0]) + '</div><div class="qopts">' +
        opts.map(function (o) { return '<button class="qopt">' + K.esc(o) + '</button>'; }).join('') + '</div>';
      owl.say(Q[0] + ' 🤔', [[Q[0], lang]]);
      await new Promise(function (res) {
        K.$$('#read-card .qopt').forEach(function (b) {
          b.onclick = function () {
            if (!alive(g)) return res();
            if (b.textContent === right) {
              b.classList.add('ok'); K.sfx.ok(); owl.mood('happy', 1000);
              K.speak([[en ? 'Yes!' : 'صحيح!', lang], [right, lang]]).then(function () { setTimeout(res, 300); });
            } else {
              b.classList.add('no'); K.sfx.bad(); owl.mood('sad', 900); K.speak('فكّر مرة أخرى');
              if (!state.wrong) { state.wrong = true; missed++; }
            }
          };
        });
      });
    }
    $('.read-ctl').hidden = false;
    return missed;
  }

  function say(g, text, parts, mood) { return alive(g) ? owl.say(text, parts, mood) : Promise.resolve(); }
  function readAloud(g, it) {
    $('#read-card').classList.add('speaking');
    return K.speak([[it.text, it.lang]]).then(function () { $('#read-card').classList.remove('speaking'); });
  }

  // one sentence; resolves 'first' (right first time), 'later' (right after help) or 'miss'
  async function doItem(g, it) {
    renderCard(it); micState('idle');
    $('#read-skip').hidden = true;
    var ws = it.ws, tries = 0, deaf = 0, helped = false, echo = g.L.mode === 'echo';
    var en = it.lang === 'en';
    if (echo) {
      await say(g, first ? 'استمع جيداً، ثم كرر بعدي 👂' : 'استمع وكرر 👂');
      if (!alive(g)) return;
      await readAloud(g, it);
    } else {
      await say(g, first ? 'اقرأ بصوت عالٍ، وأنا أستمع إليك 🎤' : K.pick(['اقرأ 🎤', 'هيا اقرأ 🎤', 'دورك الآن 🎤']));
    }
    first = false;
    while (alive(g)) {
      micState('wait');
      var got = await listen(it.lang, it.text.replace(/[.,!?؟،]/g, '').split(/\s+/), function (type, data) {
        if (type === 'ready') micState('on');
        else if (type === 'end') { micState('think'); owl.text('لحظة... 🤔'); }
        else if (type === 'level') $('#read-mic').style.setProperty('--lv', Math.max(0, Math.min(1, (parseFloat(data) + 2) / 12)));
        else if (type === 'partial') { $('#read-heard').textContent = data; mark(check(it.lang, ws, data), false); }
      });
      micState('idle');
      if (!alive(g)) return;
      if (got.error) {
        if (got.error === 'cancel') return;
        if (got.error === 'help') { helped = true; renderCard(it); await readAloud(g, it); continue; }
        if (got.error === '6' || got.error === '7') {               // heard nothing / nothing understandable
          deaf++;
          if (deaf >= 2) $('#read-skip').hidden = false;
          await say(g, 'لا أسمعك جيداً 🙉 اقترب واقرأ بصوت أعلى', null, 'sad');
          continue;
        }
        $('#read-skip').hidden = false;
        var why = got.error === 'model' ? 'لم أستطع تجهيز السمع، اطلب المساعدة من بابا' : got.error === 'perm' ? 'الميكروفون مغلق، اطلب المساعدة من بابا' : 'لا أستطيع الاستماع الآن، اضغط زر التالي ⏭️';
        await say(g, why, null, 'sad');
        await waitSkip(g);
        return 'miss';
      }
      var r = best(it.lang, ws, got.heard);
      $('#read-heard').textContent = r.text;
      mark(r.ok, true);
      logRead(it, r);
      if (passed(r)) {
        K.sfx.ok(); K.confetti(10);
        var pr = K.pick(en ? PRAISE_EN : PRAISE);
        await say(g, pr + ' 🎉', [[pr, en ? 'en' : 'ar']], 'happy');
        fixHard(it, true);
        await K.wait(400);
        return tries === 0 && !helped ? 'first' : 'later';
      }
      tries++;
      K.sfx.bad();
      var missed = it.text.split(/\s+/).filter(function (x, i) { return !r.ok[i]; });
      if (tries === 1) {
        if (missed.length && missed.length <= 3) {
          await say(g, 'اقتربت! 💪 استمع إلى ' + (missed.length > 1 ? 'هذه الكلمات' : 'هذه الكلمة'), null, 'sad');
          if (!alive(g)) return;
          for (var k = 0; k < missed.length && alive(g); k++) { flash(it, missed[k]); await K.speak([[missed[k], it.lang]]); await K.wait(250); }
          await say(g, 'اقرأ الجملة كلها مرة أخرى 🎤');
        } else {
          await say(g, 'لنحاول مرة أخرى، اقرأ ببطء كلمة كلمة 🐢', null, 'sad');
        }
      } else if (tries === 2) {
        await say(g, 'استمع إليّ وأنا أقرؤها، ثم كرر بعدي 👂');
        if (!alive(g)) return;
        renderCard(it); await readAloud(g, it);
      } else {
        fixHard(it, false);
        await say(g, 'لا بأس! سنتدرب عليها مرة أخرى 🌱');
        await K.wait(300);
        return 'miss';
      }
      renderCard(it);
    }
  }
  function flash(it, word) {
    K.$$('#read-card .rw').forEach(function (s) { if (s.textContent === word) { s.classList.remove('flash'); void s.offsetWidth; s.classList.add('flash'); } });
  }
  function waitSkip(g) {
    return new Promise(function (res) {
      var t = setInterval(function () { if (!alive(g)) { clearInterval(t); res(false); } }, 500);
      $('#read-skip').onclick = function () { clearInterval(t); K.sfx.tap(); res(true); };
    });
  }

  // remember hard sentences (practised again next time) and words (shown to dad in the report)
  function fixHard(it, ok) {
    var set = G && G.L.set, list = S.readHard || (S.readHard = []);
    var at = -1; list.forEach(function (h, i) { if (h.text === it.text) at = i; });
    if (ok && at >= 0) list.splice(at, 1);
    if (!ok && at < 0) list.push({ text: it.text, set: set });
    K.persist();
  }
  function logRead(it, r) {
    var d = K.dayLog(), words = it.text.split(/\s+/), hw = S.hardWords || (S.hardWords = {});
    if (passed(r)) d.rOk++; else d.rBad++;
    words.forEach(function (w, i) {
      var key = w.replace(/[.,!?؟،]/g, ''), e = hw[key] || (hw[key] = { lang: it.lang, miss: 0, ok: 0 });
      if (r.ok[i]) e.ok++; else e.miss++;
    });
    K.persist();
  }

  // tap the mic: start listening if idle, or say "I'm done" if listening
  K.tap($('#read-mic'), function () {
    if (!G) return;
    if (current && $('#read-mic').classList.contains('on')) stopListening(false);
  });
  // 🔊 = "help me": Bubo reads the sentence, then listens again (the sentence no longer counts as read alone)
  K.tap($('#read-hear'), function () {
    if (!G || !current) return;
    K.sfx.tap(); G.help = true; stopListening('help');
  });
  K.tap($('#read-close'), function () { var w = G && G.w; K.reading.stop(); K.app.showMap(w || D.world('rd')); });
})();
