// Question makers. Each takes the lesson and (optionally) a fixed item `p` — used when an old item comes back for review —
// and returns { p, text, say, visual, opts:[{h, v, c}], ans, after }.
(function () {
  'use strict';
  var D = K.data, E = K.esc, N = function (n) { return K.num(n); };
  function first(w) { var c = w.charAt(0); return 'أإآ'.indexOf(c) >= 0 ? 'ا' : c; }
  function arWordsOf(L) { var r = []; L.letters.forEach(function (l) { (D.AR_WORDS[l] || []).forEach(function (w) { r.push({ w: w[0], p: w[1], l: l }); }); }); return r; }
  function enWordsOf(L) { var r = []; (L.letters || D.EN_LETTERS).forEach(function (l) { (D.EN_WORDS[l] || []).forEach(function (w) { r.push({ w: w[0], p: w[1], l: l }); }); }); return r; }
  function findAr(w) { for (var i = 0; i < D.AR_ALL.length; i++) if (D.AR_ALL[i].w === w) return D.AR_ALL[i]; }
  function findEn(w) { for (var i = 0; i < D.EN_ALL.length; i++) if (D.EN_ALL[i].w === w) return D.EN_ALL[i]; }
  function pics(n, p) { return '<div class="pics">' + new Array(n + 1).join('<span>' + p + '</span>') + '</div>'; }
  function svg(inner, cls) { return '<svg class="' + (cls || 'shape') + '" viewBox="0 0 160 160" xmlns="http://www.w3.org/2000/svg">' + inner + '</svg>'; }
  function numOpts(ans, lo, hi, n) { return K.choices(ans, K.range(lo, hi), n || 4).map(function (v) { return { h: N(v), v: v, c: 'num' }; }); }
  function clockSvg(h, m) {
    var g = '<circle cx="80" cy="80" r="74" fill="#fff" stroke="#3a2e1f" stroke-width="6"/>';
    for (var i = 1; i <= 12; i++) {
      var a = i * Math.PI / 6;
      g += '<text x="' + (80 + 57 * Math.sin(a)).toFixed(1) + '" y="' + (80 - 57 * Math.cos(a) + 7).toFixed(1) + '" font-size="19" font-weight="bold" text-anchor="middle" fill="#3a2e1f">' + N(i) + '</text>';
    }
    g += '<line x1="80" y1="80" x2="80" y2="44" stroke="#e2683c" stroke-width="9" stroke-linecap="round" transform="rotate(' + (((h % 12) + m / 60) * 30) + ' 80 80)"/>';
    g += '<line x1="80" y1="80" x2="80" y2="22" stroke="#1e88e5" stroke-width="5" stroke-linecap="round" transform="rotate(' + (m * 6) + ' 80 80)"/>';
    return svg(g + '<circle cx="80" cy="80" r="7" fill="#3a2e1f"/>', 'clock');
  }
  function clockLabel(k) { var a = k.split(':'); return 'الساعة ' + N(a[0]) + (a[1] === '30' ? ' ونصف' : ''); }

  var MARKS = { 'َ': 'الفتحة', 'ُ': 'الضمة', 'ِ': 'الكسرة', 'ْ': 'السكون', 'ً': 'تنوين الفتح', 'ٌ': 'تنوين الضم', 'ٍ': 'تنوين الكسر' };
  var SUN = ['الشمس', 'التفاحة', 'الثعلب', 'الدب', 'الذئب', 'الرجل', 'الزرافة', 'السمكة', 'الشجرة', 'الصقر', 'الضفدع', 'الطائرة', 'النمر', 'الليمون', 'الثلج'];
  var MOON = ['القمر', 'الأرنب', 'البطة', 'الجمل', 'الحصان', 'الخروف', 'العين', 'الغزال', 'الفيل', 'القطة', 'الكلب', 'الموز', 'الهدية', 'الوردة', 'اليد'];
  var SENT = [
    ['تَسْبَحُ ___ في الماءِ', 'السَّمَكَةُ', ['القِطَّةُ', 'الشَّمْسُ']],
    ['يَطيرُ ___ في السَّماءِ', 'العُصْفورُ', ['الفيلُ', 'الكَلْبُ']],
    ['أَكَلَ الوَلَدُ ___', 'تُفّاحَةً', ['كُرَةً', 'قَلَمًا']],
    ['أَقْرَأُ في ___', 'الكِتابِ', ['الكُرَةِ', 'البابِ']],
    ['تُشْرِقُ ___ في الصَّباحِ', 'الشَّمْسُ', ['القَمَرُ', 'النُّجومُ']],
    ['نَنامُ في ___', 'اللَّيْلِ', ['الصَّباحِ', 'المَدْرَسَةِ']],
    ['أَشْرَبُ ___ البارِدَ', 'الماءَ', ['الخُبْزَ', 'الكُرْسِيَّ']],
    ['تُحِبُّ القِطَّةُ ___', 'اللَّبَنَ', ['الحِذاءَ', 'الكِتابَ']],
    ['أَلْبَسُ ___ في قَدَمي', 'الحِذاءَ', ['القُبَّعَةَ', 'النَّظّارَةَ']],
    ['نَذْهَبُ إِلى ___ لِنَتَعَلَّمَ', 'المَدْرَسَةِ', ['السّوقِ', 'البَحْرِ']],
    ['أَغْسِلُ يَدَيَّ بِـ___', 'الماءِ', ['الرَّمْلِ', 'الحَليبِ']],
    ['يَعيشُ الأَسَدُ في ___', 'الغابَةِ', ['البَيْتِ', 'البَحْرِ']]
  ];
  var OPP = [['كبير', 'صغير', '🐘'], ['طويل', 'قصير', '🦒'], ['ساخن', 'بارد', '🔥'], ['فوق', 'تحت', '⬆️'], ['ليل', 'نهار', '🌙'],
    ['سريع', 'بطيء', '🐇'], ['مفتوح', 'مغلق', '🚪'], ['سعيد', 'حزين', '😀'], ['أبيض', 'أسود', '⚪'], ['قريب', 'بعيد', '📍'],
    ['ثقيل', 'خفيف', '🏋️'], ['نظيف', 'متسخ', '🧼']];

  var G = K.questions = {
    // ---------- Arabic ----------
    arName: function (L, p) {
      p = p || K.pick(L.letters);
      var name = D.AR_NAMES[p];
      return { p: p, text: 'أين حرف ' + name + '؟', say: 'أين حرف ' + name + '؟',
        visual: '<div class="hint">👀</div>',
        opts: K.choices(p, D.AR_LETTERS, 4).map(function (l) { return { h: D.SHOW(l), v: l, c: 'letter' }; }),
        ans: p, after: name };
    },
    arFirst: function (L, p) {
      var it = p ? findAr(p) : K.pick(arWordsOf(L)), l = first(it.w);
      return { p: it.w, text: 'بأي حرف تبدأ كلمة <b>' + E(it.w) + '</b>؟', say: 'بأي حرف تبدأ كلمة ' + it.w + '؟',
        visual: '<div class="big">' + it.p + '</div><div class="word"><span class="gap">؟</span>' + E(it.w.substring(1)) + '</div>',
        opts: K.choices(l, D.AR_LETTERS, 4).map(function (x) { return { h: D.SHOW(x), v: x, c: 'letter' }; }),
        ans: l, after: it.w, done: '<div class="big">' + it.p + '</div><div class="word">' + E(it.w) + '</div>' };
    },
    arPick: function (L, p) {
      p = p || K.pick(L.letters);
      var right = K.pick(D.AR_WORDS[p]), others = K.shuffle(D.AR_ALL.filter(function (x) { return first(x.w) !== p; })).slice(0, 2);
      var all = K.shuffle([{ w: right[0], p: right[1] }].concat(others));
      return { p: p, text: 'أي صورة تبدأ بحرف ' + D.AR_NAMES[p] + '؟', say: 'اختر الصورة التي تبدأ بحرف ' + D.AR_NAMES[p],
        visual: '<div class="bigletter">' + D.SHOW(p) + '</div>',
        opts: all.map(function (x) { return { h: x.p, v: x.w, c: 'pic' }; }), ans: right[0], after: right[0] };
    },
    arHaraka: function (L, p) {
      var marks = L.marks || ['َ', 'ُ', 'ِ'];
      p = p || (K.pick(L.letters.filter(function (l) { return l !== 'ا'; })) + K.pick(marks));
      var l = p.charAt(0);
      return { p: p, text: 'أين <b>' + p + '</b>؟', say: 'أين ' + p + '؟',
        visual: '<div class="hint">👂</div>',
        opts: K.shuffle(marks.map(function (m) { return { h: l + m, v: l + m, c: 'letter' }; })),
        ans: p, after: p + '، ' + D.AR_NAMES[l] + ' مع ' + MARKS[p.charAt(1)] };
    },
    arMadd: function (L, p) {
      p = p || (function () { var l = K.pick(L.letters.filter(function (x) { return x !== 'ا' && x !== 'و' && x !== 'ي'; })), m = K.pick(Object.keys(D.MADD)); return l + m + D.MADD[m]; })();
      var l = p.charAt(0);
      return { p: p, text: 'أين <b>' + p + '</b>؟', say: 'أين ' + p + '؟',
        visual: '<div class="hint">👂</div>',
        opts: K.shuffle(Object.keys(D.MADD).map(function (m) { return { h: l + m + D.MADD[m], v: l + m + D.MADD[m], c: 'letter' }; })),
        ans: p, after: p };
    },
    arReadPic: function (L, p) {
      var it = p ? findAr(p) : K.pick(D.AR_ALL);
      return { p: it.w, text: 'اقرأ الكلمة واختر صورتها', say: 'اقرأ الكلمة، واختر صورتها',
        visual: '<div class="word read">' + E(it.w) + '</div>',
        opts: K.choices(it, D.AR_ALL, 3, function (x) { return x.w; }).map(function (x) { return { h: x.p, v: x.w, c: 'pic' }; }),
        ans: it.w, after: it.w };
    },
    arPicWord: function (L, p) {
      var it = p ? findAr(p) : K.pick(D.AR_ALL);
      return { p: it.w, text: 'ما اسم هذه الصورة؟', say: 'ما اسم هذه الصورة؟',
        visual: '<div class="big">' + it.p + '</div>',
        opts: K.choices(it, D.AR_ALL, 3, function (x) { return x.w; }).map(function (x) { return { h: E(x.w), v: x.w, c: 'word' }; }),
        ans: it.w, after: it.w };
    },

    // ---------- Math ----------
    count: function (L, p) {
      var n = p ? +p.split(',')[0] : 1 + K.rnd(L.max || 10), pic = p ? p.split(',')[1] : K.pick(D.COUNT_PICS);
      return { p: n + ',' + pic, text: 'كم عددها؟', say: 'عُدّ معي، كم عددها؟', visual: pics(n, pic),
        opts: numOpts(n, 1, Math.max(5, L.max || 10)), ans: n, after: D.AR_NUM[n] };
    },
    numFind: function (L, p) {
      var n = p !== undefined ? +p : K.rnd((L.max || 10) + 1);
      return { p: n, text: 'أين العدد ' + D.AR_NUM[n] + '؟', say: 'أين العدد ' + D.AR_NUM[n] + '؟', visual: '<div class="hint">🔎</div>',
        opts: numOpts(n, 0, L.max || 10), ans: n, after: D.AR_NUM[n] };
    },
    seq: function (L, p) {
      var max = L.max || 10, s, k;
      if (p) { s = +p.split(',')[0]; k = +p.split(',')[1]; } else { s = K.rnd(Math.max(1, max - 3)); k = 1 + K.rnd(3); }
      var row = [s, s + 1, s + 2, s + 3], miss = row[k];
      return { p: s + ',' + k, text: 'ما العدد الناقص؟', say: 'ما العدد الناقص؟',
        visual: '<div class="row">' + row.map(function (v, i) { return i === k ? '<span class="gap">؟</span>' : '<span>' + N(v) + '</span>'; }).join('') + '</div>',
        opts: numOpts(miss, Math.max(0, s - 2), s + 6), ans: miss, after: D.AR_NUM[miss] };
    },
    bigger: function (L, p) {
      var max = L.max || 10, a, b, big;
      if (p) { var q = p.split(','); a = +q[0]; b = +q[1]; big = q[2] === 'b'; } else { a = K.rnd(max + 1); do { b = K.rnd(max + 1); } while (b === a); big = Math.random() < 0.6; }
      var ans = big ? Math.max(a, b) : Math.min(a, b);
      return { p: a + ',' + b + ',' + (big ? 'b' : 's'), text: big ? 'أي عدد <b>أكبر</b>؟' : 'أي عدد <b>أصغر</b>؟', say: big ? 'أي عدد أكبر؟' : 'أي عدد أصغر؟',
        visual: '<div class="hint">' + (big ? '🐘' : '🐭') + '</div>',
        opts: [a, b].map(function (v) { return { h: N(v), v: v, c: 'num' }; }), ans: ans, after: D.AR_NUM[ans] };
    },
    add: function (L, p) {
      var max = L.max || 10, a, b;
      if (p) { a = +p.split(',')[0]; b = +p.split(',')[1]; } else { a = 1 + K.rnd(max - 1); b = 1 + K.rnd(max - a); }
      var s = a + b, pic = K.pick(D.COUNT_PICS);
      return { p: a + ',' + b, text: N(a) + ' + ' + N(b) + ' = ؟', say: 'كم يساوي ' + D.AR_NUM[a] + ' زائد ' + D.AR_NUM[b] + '؟',
        visual: '<div class="sum">' + pics(a, pic) + '<b>+</b>' + pics(b, pic) + '</div><div class="eq">' + N(a) + ' + ' + N(b) + ' = <span class="gap">؟</span></div>',
        opts: numOpts(s, Math.max(1, s - 3), s + 3), ans: s, after: D.AR_NUM[a] + ' زائد ' + D.AR_NUM[b] + ' يساوي ' + D.AR_NUM[s] };
    },
    sub: function (L, p) {
      var max = L.max || 10, a, b;
      if (p) { a = +p.split(',')[0]; b = +p.split(',')[1]; } else { a = 2 + K.rnd(max - 1); b = 1 + K.rnd(a - 1); }
      var d = a - b, pic = K.pick(D.COUNT_PICS);
      var items = ''; for (var i = 0; i < a; i++) items += '<span' + (i >= a - b ? ' class="gone"' : '') + '>' + pic + '</span>';
      return { p: a + ',' + b, text: N(a) + ' − ' + N(b) + ' = ؟', say: 'كم يساوي ' + D.AR_NUM[a] + ' ناقص ' + D.AR_NUM[b] + '؟',
        visual: '<div class="pics">' + items + '</div><div class="eq">' + N(a) + ' − ' + N(b) + ' = <span class="gap">؟</span></div>',
        opts: numOpts(d, Math.max(0, d - 3), d + 3), ans: d, after: D.AR_NUM[a] + ' ناقص ' + D.AR_NUM[b] + ' يساوي ' + D.AR_NUM[d] };
    },
    shape: function (L, p) {
      var sh = p ? D.SHAPES.filter(function (x) { return x[0] === p; })[0] : K.pick(D.SHAPES);
      return { p: sh[0], text: 'ما اسم هذا الشكل؟', say: 'ما اسم هذا الشكل؟', visual: svg(sh[1]),
        opts: K.choices(sh, D.SHAPES, 3, function (x) { return x[0]; }).map(function (x) { return { h: x[0], v: x[0], c: 'word' }; }), ans: sh[0], after: sh[0] };
    },
    clock: function (L, p) {
      var key = p || ((1 + K.rnd(12)) + ':' + (K.rnd(2) ? '30' : '0'));
      var a = key.split(':'), pool = [];
      K.range(1, 12).forEach(function (h) { pool.push(h + ':0', h + ':30'); });
      pool.push(((+a[0] % 12) + 1) + ':' + a[1]);
      return { p: key, text: 'كم الساعة؟', say: 'كم الساعة؟', visual: clockSvg(+a[0], +a[1]),
        opts: K.choices(key, pool, 3).map(function (k) { return { h: clockLabel(k), v: k, c: 'word' }; }), ans: key, after: clockLabel(key) };
    },

    // ---------- English ----------
    enFind: function (L, p) {
      p = p || K.pick(L.letters);
      return { p: p, text: 'Find <b class="en">' + p.toUpperCase() + '</b>', say: [['أين حرف', 'ar'], [p.toUpperCase(), 'en']],
        visual: '<div class="hint">👂</div>',
        opts: K.choices(p, D.EN_LETTERS, 4).map(function (l) { return { h: l.toUpperCase(), v: l, c: 'letter en' }; }), ans: p, after: [[p.toUpperCase(), 'en']] };
    },
    enCase: function (L, p) {
      p = p || K.pick(L.letters);
      return { p: p, text: 'اختر الحرف الصغير', say: 'اختر الحرف الصغير', visual: '<div class="bigletter en">' + p.toUpperCase() + '</div>',
        opts: K.choices(p, D.EN_LETTERS, 4).map(function (l) { return { h: l, v: l, c: 'letter en' }; }), ans: p, after: [[p.toUpperCase() + ', ' + p, 'en']] };
    },
    enStart: function (L, p) {
      var pool = enWordsOf(L).filter(function (x) { return x.l !== 'x'; });
      var it = p ? findEn(p) : K.pick(pool);
      return { p: it.w, text: 'بأي حرف تبدأ <b class="en">' + E(it.w) + '</b>؟', say: [['بأي حرف تبدأ', 'ar'], [it.w, 'en']],
        visual: '<div class="big">' + it.p + '</div>',
        opts: K.choices(it.l, D.EN_LETTERS, 4).map(function (l) { return { h: l.toUpperCase() + ' ' + l, v: l, c: 'letter en' }; }),
        ans: it.l, after: [[it.l.toUpperCase() + ', ' + it.w, 'en']] };
    },
    enWord: function (L, p) {
      var it = p ? findEn(p) : K.pick(D.EN_ALL);
      return { p: it.w, text: 'What is this?', say: [['ما اسم هذه الصورة بالإنجليزي؟', 'ar']], visual: '<div class="big">' + it.p + '</div>',
        opts: K.choices(it, D.EN_ALL, 3, function (x) { return x.w; }).map(function (x) { return { h: E(x.w), v: x.w, c: 'word en' }; }), ans: it.w, after: [[it.w, 'en']] };
    },
    enRead: function (L, p) {
      var it = p ? findEn(p) : K.pick(D.EN_ALL);
      return { p: it.w, text: 'اقرأ واختر الصورة', say: 'اقرأ الكلمة، واختر صورتها', visual: '<div class="word read en">' + E(it.w) + '</div>',
        opts: K.choices(it, D.EN_ALL, 3, function (x) { return x.w; }).map(function (x) { return { h: x.p, v: x.w, c: 'pic' }; }), ans: it.w, after: [[it.w, 'en']] };
    },
    enColor: function (L, p) {
      var c = p ? D.COLORS.filter(function (x) { return x[1] === p; })[0] : K.pick(D.COLORS);
      return { p: c[1], text: 'What color?', say: [['ما هذا اللون بالإنجليزي؟', 'ar']], visual: '<div class="swatch" style="background:' + c[2] + '"></div>',
        opts: K.choices(c, D.COLORS, 3, function (x) { return x[1]; }).map(function (x) { return { h: x[1], v: x[1], c: 'word en' }; }), ans: c[1], after: [[c[1], 'en']] };
    },
    enNum: function (L, p) {
      var n = p ? +p : 1 + K.rnd(10), pic = K.pick(D.COUNT_PICS);
      return { p: n, text: 'How many?', say: [['كم عددها بالإنجليزي؟', 'ar']], visual: pics(n, pic),
        opts: K.choices(D.EN_NUM[n - 1], D.EN_NUM, 3).map(function (w) { return { h: w, v: w, c: 'word en' }; }), ans: D.EN_NUM[n - 1], after: [[D.EN_NUM[n - 1], 'en']] };
    },
    // ---------- Arabic: first-grade skills ----------
    // the shape of a letter at the start, middle or end of a word
    arPos: function (L, p) {
      var CON = (L.letters || D.AR_LETTERS).filter(function (l) { return 'ادذرزو'.indexOf(l) < 0; });
      var l = p ? p.charAt(0) : K.pick(CON), pos = p ? +p.charAt(1) : K.rnd(3);
      var forms = [l + 'ـ', 'ـ' + l + 'ـ', 'ـ' + l], WHERE = ['أول', 'وسط', 'آخر'];
      return { p: l + pos, text: 'شكل ' + D.AR_NAMES[l] + ' في <b>' + WHERE[pos] + '</b> الكلمة؟', say: 'اختر شكل حرف ' + D.AR_NAMES[l] + ' في ' + WHERE[pos] + ' الكلمة',
        visual: '<div class="bigletter">' + D.SHOW(l) + '</div><div class="hint">' + ['➡️', '↔️', '⬅️'][pos] + '</div>',
        opts: K.shuffle(forms.map(function (f, i) { return { h: f, v: i, c: 'letter' }; })), ans: pos,
        after: D.AR_NAMES[l] + ' في ' + WHERE[pos] + ' الكلمة' };
    },
    // sun and moon letters: is the lam of "al" pronounced?
    arLam: function (L, p) {
      var w = p || K.pick(Math.random() < 0.5 ? SUN : MOON), sun = SUN.indexOf(w) >= 0, it = findAr(w.slice(2));
      return { p: w, text: 'هل تُنطق اللام في <b>' + E(w) + '</b>؟', say: [['استمع: ' + w + '. هل تنطق اللام؟', 'ar']],
        visual: (it ? '<div class="big">' + it.p + '</div>' : '') + '<div class="word read">' + E(w) + '</div>',
        opts: [{ h: '☀️ لا تُنطق', v: 's', c: 'word' }, { h: '🌙 تُنطق', v: 'q', c: 'word' }], ans: sun ? 's' : 'q',
        after: w + '، اللام ' + (sun ? 'شمسية لا تنطق' : 'قمرية تنطق') };
    },
    // complete the sentence with the right word
    arSent: function (L, p) {
      var it = p ? SENT.filter(function (x) { return x[0] === p; })[0] : K.pick(SENT);
      var full = it[0].replace('___', it[1]);
      return { p: it[0], text: 'أكمل الجملة', say: 'أكمل الجملة بالكلمة المناسبة',
        visual: '<div class="word sent">' + E(it[0]).replace('___', '<span class="gap">؟</span>') + '</div>',
        opts: K.shuffle([it[1]].concat(it[2])).map(function (x) { return { h: E(x), v: x, c: 'word' }; }), ans: it[1], after: full };
    },
    // opposites
    arOpp: function (L, p) {
      var it = p ? OPP.filter(function (x) { return x[0] === p; })[0] : K.pick(OPP);
      var others = K.shuffle(OPP.filter(function (x) { return x !== it; })).slice(0, 2).map(function (x) { return x[1]; });
      return { p: it[0], text: 'ما عكس <b>' + it[0] + '</b>؟', say: 'ما عكس كلمة ' + it[0] + '؟',
        visual: '<div class="big">' + it[2] + '</div><div class="word">' + it[0] + '</div>',
        opts: K.shuffle([it[1]].concat(others)).map(function (x) { return { h: x, v: x, c: 'word' }; }), ans: it[1], after: it[0] + '، عكسها ' + it[1] };
    },

    // ---------- Math: first-grade skills ----------
    // tens and ones up to 99
    tens: function (L, p) {
      var n = p ? +p : 11 + K.rnd(89), t = Math.floor(n / 10), o = n % 10, i, v = '<div class="blocks">';
      for (i = 0; i < t; i++) v += '<span class="ten"></span>';
      v += '<span class="ones">'; for (i = 0; i < o; i++) v += '<span class="one"></span>'; v += '</span></div>';
      var pool = [n + 1, n - 1, n + 10, n - 10, o * 10 + t].filter(function (x) { return x !== n && x > 0 && x < 100; });
      return { p: n, text: 'كم العدد؟', say: 'كل عمود فيه عشرة. كم العدد؟', visual: v + '<div class="eq small">' + N(t) + ' عشرات و ' + N(o) + ' آحاد</div>',
        opts: K.shuffle([n].concat(K.shuffle(pool).slice(0, 3))).map(function (x) { return { h: N(x), v: x, c: 'num' }; }), ans: n,
        after: [[t + ' عشرات و ' + o + ' آحاد يساوي ' + n, 'ar']] };
    },
    // count by tens
    seq10: function (L, p) {
      var s = p ? +p.split(',')[0] : 10 * K.rnd(6), k = p ? +p.split(',')[1] : 1 + K.rnd(3);
      var row = [s, s + 10, s + 20, s + 30], miss = row[k];
      return { p: s + ',' + k, text: 'عُدّ بالعشرات: ما العدد الناقص؟', say: 'عُدّ بالعشرات، ما العدد الناقص؟',
        visual: '<div class="row">' + row.map(function (v, i) { return i === k ? '<span class="gap">؟</span>' : '<span>' + N(v) + '</span>'; }).join('') + '</div>',
        opts: K.shuffle([miss, miss + 1, miss + 10, Math.max(0, miss - 10) === miss ? miss + 20 : miss - 10]).filter(function (x, i, a) { return a.indexOf(x) === i; }).map(function (x) { return { h: N(x), v: x, c: 'num' }; }),
        ans: miss, after: [[String(miss), 'ar']] };
    },
    // patterns: what comes next?
    pattern: function (L, p) {
      var SETS = [['🔴', '🔵', '🟡'], ['🍎', '🍌', '🍇'], ['⭐', '🌙', '☀️'], ['🐱', '🐶', '🐰'], ['🔺', '🟩', '🔵']];
      var TYPES = ['AB', 'AAB', 'ABB', 'ABC'];
      var si = p ? +p.split(',')[0] : K.rnd(SETS.length), ti = p ? +p.split(',')[1] : K.rnd(TYPES.length);
      var set = SETS[si], unit = TYPES[ti].split('').map(function (c) { return set['ABC'.indexOf(c)]; }), seq = [];
      while (seq.length < 7) seq = seq.concat(unit);
      seq = seq.slice(0, 7);
      var ans = seq[6], opts = set.slice(0, 3);
      return { p: si + ',' + ti, text: 'ما الذي يأتي بعد ذلك؟', say: 'انظر إلى النمط. ما الذي يأتي بعد ذلك؟',
        visual: '<div class="pattern">' + seq.slice(0, 6).map(function (x) { return '<span>' + x + '</span>'; }).join('') + '<span class="gap">؟</span></div>',
        opts: K.shuffle(opts).map(function (x) { return { h: x, v: x, c: 'pic' }; }), ans: ans, after: 'أحسنت، هذا هو النمط' };
    },
    // longer / shorter
    longer: function (L, p) {
      var a, b, big;
      if (p) { var q = p.split(','); a = +q[0]; b = +q[1]; big = q[2] === 'l'; }
      else { a = 40 + K.rnd(100); do { b = 40 + K.rnd(100); } while (Math.abs(a - b) < 25); big = Math.random() < 0.5; }
      function bar(w, col) { return '<svg class="bar" viewBox="0 0 160 40"><rect x="4" y="8" width="' + w + '" height="24" rx="6" fill="' + col + '"/><polygon points="' + (w + 4) + ',8 ' + (w + 20) + ',20 ' + (w + 4) + ',32" fill="#f1c27d"/></svg>'; }
      var ans = big ? (a > b ? 0 : 1) : (a < b ? 0 : 1);
      return { p: a + ',' + b + ',' + (big ? 'l' : 's'), text: big ? 'أي قلم <b>أطول</b>؟' : 'أي قلم <b>أقصر</b>؟', say: big ? 'أي قلم أطول؟' : 'أي قلم أقصر؟',
        visual: '<div class="hint">' + (big ? '📏' : '✂️') + '</div>',
        opts: [{ h: bar(a, '#e53935'), v: 0, c: 'pic' }, { h: bar(b, '#1e88e5'), v: 1, c: 'pic' }], ans: ans, after: big ? 'هذا هو الأطول' : 'هذا هو الأقصر' };
    },
    // halves: which shape is cut into two equal parts?
    half: function (L, p) {
      var kind = p || K.pick(['c', 'r', 's']);
      function shp(cut) {
        var g = kind === 'c' ? '<circle cx="60" cy="60" r="52" fill="#fdd835" stroke="#3a2e1f" stroke-width="4"/>'
          : kind === 'r' ? '<rect x="8" y="24" width="104" height="72" rx="6" fill="#81c784" stroke="#3a2e1f" stroke-width="4"/>'
          : '<rect x="14" y="14" width="92" height="92" rx="6" fill="#64b5f6" stroke="#3a2e1f" stroke-width="4"/>';
        return '<svg class="half" viewBox="0 0 120 120">' + g + '<line x1="' + cut + '" y1="6" x2="' + cut + '" y2="114" stroke="#3a2e1f" stroke-width="4"/></svg>';
      }
      var opts = K.shuffle([{ h: shp(60), v: 'eq', c: 'pic' }, { h: shp(32), v: 'a', c: 'pic' }, { h: shp(86), v: 'b', c: 'pic' }]);
      return { p: kind, text: 'أي شكل مقسوم إلى <b>نصفين</b>؟', say: 'أي شكل مقسوم إلى نصفين متساويين؟', visual: '<div class="hint">½</div>',
        opts: opts, ans: 'eq', after: 'النصفان متساويان' };
    },
    // word problems (add / subtract within 10)
    story: function (L, p) {
      var ITEMS = [['تفاحات', 'تفاحة', '🍎'], ['برتقالات', 'برتقالة', '🍊'], ['كرات', 'كرة', '⚽'], ['نجمات', 'نجمة', '⭐'], ['بالونات', 'بالونة', '🎈']];
      var KIDS = [['علي', 'm'], ['عمر', 'm'], ['سارة', 'f'], ['مريم', 'f']];
      var q = p ? p.split(',').map(Number) : null, sub = q ? q[0] === 1 : L.op === 'sub';
      var a = q ? q[1] : sub ? 5 + K.rnd(6) : 3 + K.rnd(5), b = q ? q[2] : sub ? 2 + K.rnd(a - 3) : 2 + K.rnd(Math.max(1, 9 - a));
      var it = ITEMS[q ? q[3] : K.rnd(ITEMS.length)], kid = KIDS[q ? q[4] : K.rnd(KIDS.length)], m = kid[1] === 'm';
      var ii = ITEMS.indexOf(it), ki = KIDS.indexOf(kid);
      var txt = sub
        ? 'مع ' + kid[0] + ' ' + a + ' ' + it[0] + '، ' + (m ? 'أعطى صديقه ' : 'أعطت صديقتها ') + b + ' منها. كم ' + it[1] + ' بقي ' + (m ? 'معه' : 'معها') + '؟'
        : 'مع ' + kid[0] + ' ' + a + ' ' + it[0] + '، ثم ' + (m ? 'أخذ' : 'أخذت') + ' ' + b + ' أخرى. كم ' + it[1] + ' ' + (m ? 'معه' : 'معها') + ' الآن؟';
      var ans = sub ? a - b : a + b, items = '';
      for (var i = 0; i < (sub ? a : a + b); i++) items += '<span' + (sub && i >= a - b ? ' class="gone"' : '') + '>' + it[2] + '</span>';
      return { p: (sub ? 1 : 0) + ',' + a + ',' + b + ',' + ii + ',' + ki, text: txt.replace(/\d+/g, function (d) { return N(+d); }), say: txt,
        visual: '<div class="pics">' + items + '</div>', opts: numOpts(ans, Math.max(0, ans - 3), ans + 3), ans: ans,
        after: (sub ? a + ' ناقص ' + b : a + ' زائد ' + b) + ' يساوي ' + ans };
    },

    // ---------- English: vocabulary topics ----------
    enPW: function (L, p) {
      var v = L.vocab, it = p ? v.filter(function (x) { return x[0] === p; })[0] : K.pick(v);
      return { p: it[0], text: 'What is this?', say: [['ما اسم هذه الصورة بالإنجليزي؟', 'ar']], visual: '<div class="big">' + it[1] + '</div>',
        opts: K.choices(it, v, 3, function (x) { return x[0]; }).map(function (x) { return { h: E(x[0]), v: x[0], c: 'word en' }; }), ans: it[0], after: [[it[0], 'en']] };
    },
    enHP: function (L, p) {
      var v = L.vocab, it = p ? v.filter(function (x) { return x[0] === p; })[0] : K.pick(v);
      return { p: it[0], text: 'Listen and choose 👂', say: [['استمع واختر الصورة', 'ar'], [it[0], 'en']], visual: '<div class="hint">👂</div>',
        opts: K.choices(it, v, 3, function (x) { return x[0]; }).map(function (x) { return { h: x[1], v: x[0], c: 'pic' }; }), ans: it[0], after: [[it[0], 'en']] };
    },
  };

  // ---------- spaced review ----------
  // Every item keeps a "box": right first time moves it up (seen again later), a mistake sends it back to box 0 (seen again soon).
  var GAP = [0, 1, 2, 4, 7, 14];
  K.srsMark = function (worldId, lessonId, type, p, firstTry) {
    var key = type + '|' + p, s = K.state.srs, e = s[key] || { w: worldId, l: lessonId, t: type, p: p, b: 0 };
    e.b = firstTry ? Math.min(e.b + 1, GAP.length - 1) : 0;
    if (!firstTry) e.m = (e.m || 0) + 1;     // mistakes ever made on this item, for dad's report
    e.due = K.today() + GAP[e.b];
    s[key] = e;
  };
  K.srsDue = function (worldId, exceptLesson, n) {
    var t = K.today(), s = K.state.srs;
    var due = Object.keys(s).map(function (k) { return s[k]; }).filter(function (e) { return e.w === worldId && e.l !== exceptLesson && e.due <= t; });
    due.sort(function (a, b) { return a.b - b.b || a.due - b.due; });
    return due.slice(0, n);
  };

  // A lesson = 8 new questions plus up to 2 due review items from earlier lessons of the same world
  // Today's challenge: 5 questions from what he got wrong before (due for review), topped up from lessons he finished
  K.buildChallenge = function () {
    var t = K.today(), s = K.state.srs, qs = [];
    Object.keys(s).map(function (k) { return s[k]; })
      .filter(function (e) { return G[e.t] && e.due <= t && K.data.lesson(e.l); })
      .sort(function (a, b) { return a.b - b.b || a.due - b.due; })
      .forEach(function (e) {
        if (qs.length >= 5) return;
        try { var q = G[e.t](K.data.lesson(e.l).lesson, e.p); q.type = e.t; q.lesson = e.l; q.world = e.w; q.review = true; qs.push(q); } catch (x) {}
      });
    var done = [];
    ['ar', 'ma', 'en'].forEach(function (id) { var w = K.data.world(id); w.lessons.forEach(function (L) { if (K.state.lessons[L.id]) done.push([w, L]); }); });
    if (!done.length) ['ar', 'ma', 'en'].forEach(function (id) { var w = K.data.world(id); done.push([w, w.lessons[0]]); });
    for (var guard = 0; qs.length < 5 && guard < 40; guard++) {
      var p = K.pick(done), type = K.pick(p[1].types);
      try { var q = G[type](p[1]); q.type = type; q.lesson = p[1].id; q.world = p[0].id; qs.push(q); } catch (x) {}
    }
    return K.shuffle(qs);
  };

  K.buildLesson = function (world, L) {
    var qs = [], used = {}, i, tries;
    for (i = 0; i < 8; i++) {
      var type = L.types[i % L.types.length], q = null;
      for (tries = 0; tries < 12; tries++) { q = G[type](L); if (!used[type + '|' + q.p]) break; }
      used[type + '|' + q.p] = 1; q.type = type; q.lesson = L.id; qs.push(q);
    }
    qs = K.shuffle(qs);
    K.srsDue(world.id, L.id, 2).forEach(function (e, j) {
      var src = K.data.lesson(e.l); if (!src || !G[e.t]) return;
      try { var q = G[e.t](src.lesson, e.p); q.type = e.t; q.lesson = e.l; q.review = true; qs.splice(3 + j * 3, 0, q); } catch (err) {}
    });
    return qs;
  };
})();
