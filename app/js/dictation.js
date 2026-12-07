// Dictation: Bubo says a word, the child builds it from letter tiles (with look-alike letters mixed in to train the ear).
(function () {
  'use strict';
  var $ = K.$, D = K.data, S = K.state;
  var owl = K.mascot($('#d-owl'));
  var LOOK = ['بتثني', 'جحخ', 'دذ', 'رز', 'سش', 'صض', 'طظ', 'عغ', 'فق', 'هةت', 'اأإآ', 'وؤ', 'كق', 'bdpq', 'mnu', 'iljt', 'vwy', 'ceo', 'hn', 'gq'];
  var G = null;

  function letters(w) { return Array.from(w); }
  function cousins(ch) {
    var out = []; LOOK.forEach(function (g) { if (g.indexOf(ch) >= 0) out = out.concat(Array.from(g).filter(function (c) { return c !== ch; })); });
    return out;
  }
  function pool(L) {
    var src = L.lang === 'ar' ? D.AR_ALL : D.EN_ALL;
    return src.filter(function (x) {
      if (!/^[؀-ۿa-z]+$/.test(x.w)) return false;
      var n = letters(x.w).length;
      return n >= L.min && n <= L.max;
    });
  }

  K.dictation = {
    start: function (w, i) {
      var L = w.lessons[i], list = K.shuffle(pool(L)).slice(0, 6);
      G = { w: w, i: i, L: L, list: list, pos: 0, mistakes: 0 };
      $('#dict').style.setProperty('--c', w.color);
      $('#dict').classList.toggle('en', L.lang === 'en');
      K.show('s-dict');
      next(true);
    },
    stop: function () { G = null; K.stopSpeak(); }
  };

  function say(it) { return K.speak(G.L.lang === 'en' ? [['اكتب كلمة', 'ar'], [it.w, 'en']] : [['اكتب كلمة', 'ar'], [it.w, 'ar']]); }

  function next(first) {
    if (!G) return;
    if (G.pos >= G.list.length) { var r = { w: G.w, i: G.i, L: G.L, mistakes: G.mistakes }; G = null; K.app.finish(r); return; }
    var it = G.list[G.pos], ch = letters(it.w);
    G.it = it; G.filled = 0; G.miss = 0;
    $('#dbar').style.width = (G.pos / G.list.length * 100) + '%';
    $('#d-pic').textContent = G.L.pic ? it.p : '🎧';
    $('#d-pic').classList.toggle('ear', !G.L.pic);
    $('#d-slots').innerHTML = ch.map(function (c, k) { return '<span class="slot-l" data-k="' + k + '"></span>'; }).join('');
    $('#d-word').textContent = '';
    // the word's letters + look-alikes + a few random ones
    var extra = [];
    ch.forEach(function (c) { extra = extra.concat(cousins(c)); });
    var abc = G.L.lang === 'ar' ? D.AR_LETTERS : 'abcdefghijklmnopqrstuvwxyz'.split('');
    extra = K.shuffle(extra.filter(function (c) { return ch.indexOf(c) < 0; }));
    var tiles = ch.slice(), want = Math.min(10, ch.length + 4);
    for (var k = 0; k < extra.length && tiles.length < want; k++) if (tiles.indexOf(extra[k]) < 0) tiles.push(extra[k]);
    while (tiles.length < want) { var r = K.pick(abc); if (ch.indexOf(r) < 0) tiles.push(r); }
    $('#d-tiles').innerHTML = K.shuffle(tiles).map(function (c) { return '<button class="tile">' + K.esc(c) + '</button>'; }).join('');
    owl.say((first ? 'استمع إلى الكلمة، ثم رتّب حروفها 🎧' : 'الكلمة التالية 🎧'), [[first ? 'استمع إلى الكلمة، ثم رتّب حروفها' : 'الكلمة التالية', 'ar']])
      .then(function () { if (G && G.it === it) say(it); });
  }

  K.tap($('#d-tiles'), function (e, t) {
    var b = t.closest('.tile'); if (!G || !b || b.disabled) return;
    var ch = letters(G.it.w), want = ch[G.filled];
    if (b.textContent === want) {
      K.sfx.pop(); b.disabled = true; b.classList.add('used');
      var slot = $('#d-slots .slot-l[data-k="' + G.filled + '"]'); slot.textContent = want; slot.classList.add('in');
      G.filled++;
      if (G.filled >= ch.length) return wordDone();
    } else {
      K.sfx.bad(); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
      if (!G.miss) G.mistakes++;
      G.miss++; K.dayLog().bad++; K.persist();
      owl.mood('sad', 900);
      // after two wrong tiles, say the word again slowly and light the right tile
      if (G.miss % 2 === 0) {
        owl.text('استمع جيداً 👂');
        say(G.it);
        K.$$('#d-tiles .tile').forEach(function (x) { if (!x.disabled && x.textContent === want) { x.classList.remove('hint'); void x.offsetWidth; x.classList.add('hint'); } });
      } else owl.text('ليس هذا الحرف، حاول مرة أخرى');
    }
  });

  function wordDone() {
    var it = G.it;
    if (!G.miss) { K.dayLog().ok++; K.persist(); }
    K.srsMark('dc', G.L.id, 'dict', it.w, !G.miss);
    $('#d-word').textContent = it.w;
    $('#d-pic').textContent = it.p; $('#d-pic').classList.remove('ear');
    K.sfx.ok(); owl.mood('happy', 1200);
    var pr = K.pick(['أحسنت!', 'ممتاز!', 'برافو!', 'رائع!']);
    owl.text(pr + ' 🎉');
    K.speak(G.L.lang === 'en' ? [[pr, 'ar'], [it.w, 'en']] : [[pr, 'ar'], [it.w, 'ar']]).then(function () { return K.wait(500); })
      .then(function () { if (G) { G.pos++; next(false); } });
  }

  K.tap($('#d-hear'), function () { if (G && G.it) say(G.it); });
  K.tap($('#d-pic'), function () { if (G && G.it) say(G.it); });
  K.tap($('#d-close'), function () { var w = G && G.w; K.dictation.stop(); K.app.showMap(w || D.world('dc')); });
})();
