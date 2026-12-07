// Content: letters, words with pictures, and the lesson path of each world.
// The order is a general first-grade progression; it will be matched to the school book later.
(function () {
  'use strict';
  var D = K.data = {};

  D.AR_NAMES = { 'ا': 'الألف', 'ب': 'الباء', 'ت': 'التاء', 'ث': 'الثاء', 'ج': 'الجيم', 'ح': 'الحاء', 'خ': 'الخاء', 'د': 'الدال',
    'ذ': 'الذال', 'ر': 'الراء', 'ز': 'الزاي', 'س': 'السين', 'ش': 'الشين', 'ص': 'الصاد', 'ض': 'الضاد', 'ط': 'الطاء', 'ظ': 'الظاء',
    'ع': 'العين', 'غ': 'الغين', 'ف': 'الفاء', 'ق': 'القاف', 'ك': 'الكاف', 'ل': 'اللام', 'م': 'الميم', 'ن': 'النون', 'ه': 'الهاء',
    'و': 'الواو', 'ي': 'الياء' };
  D.AR_LETTERS = Object.keys(D.AR_NAMES);
  D.SHOW = function (l) { return l === 'ا' ? 'أ' : l === 'ه' ? 'هـ' : l; };   // how a lone letter is shown to a child

  // [word, picture] — every picture is used once so picture questions are never ambiguous
  D.AR_WORDS = {
    'ا': [['أرنب', '🐰'], ['أسد', '🦁'], ['أناناس', '🍍']],
    'ب': [['باب', '🚪'], ['بيت', '🏠'], ['بطة', '🦆'], ['بقرة', '🐄'], ['بطيخ', '🍉']],
    'ت': [['تفاحة', '🍎'], ['تاج', '👑'], ['تمساح', '🐊']],
    'ث': [['ثعلب', '🦊'], ['ثعبان', '🐍'], ['ثلج', '❄️']],
    'ج': [['جمل', '🐫'], ['جزر', '🥕'], ['جرس', '🔔']],
    'ح': [['حصان', '🐴'], ['حوت', '🐳'], ['حليب', '🥛'], ['حقيبة', '🎒']],
    'خ': [['خروف', '🐑'], ['خبز', '🍞'], ['خيار', '🥒']],
    'د': [['ديك', '🐓'], ['دب', '🐻'], ['دودة', '🐛']],
    'ذ': [['ذئب', '🐺'], ['ذرة', '🌽'], ['ذبابة', '🪰']],
    'ر': [['ريشة', '🪶'], ['روبوت', '🤖'], ['رجل', '👨']],
    'ز': [['زرافة', '🦒'], ['زهرة', '🌸'], ['زيتون', '🫒']],
    'س': [['سمكة', '🐟'], ['سيارة', '🚗'], ['ساعة', '⏰'], ['سلحفاة', '🐢']],
    'ش': [['شمس', '☀️'], ['شجرة', '🌳'], ['شمعة', '🕯️']],
    'ص': [['صقر', '🦅'], ['صاروخ', '🚀'], ['صندوق', '📦']],
    'ض': [['ضفدع', '🐸'], ['ضوء', '💡']],
    'ط': [['طماطم', '🍅'], ['طائرة', '✈️'], ['طاووس', '🦚'], ['طبل', '🥁']],
    'ظ': [['ظرف', '✉️'], ['ظفر', '💅']],
    'ع': [['عنب', '🍇'], ['عين', '👁️'], ['عسل', '🍯'], ['عصفور', '🐦']],
    'غ': [['غزال', '🦌'], ['غيمة', '☁️'], ['غوريلا', '🦍']],
    'ف': [['فيل', '🐘'], ['فراولة', '🍓'], ['فأر', '🐭'], ['فراشة', '🦋']],
    'ق': [['قطة', '🐱'], ['قمر', '🌙'], ['قلم', '✏️'], ['قرد', '🐒']],
    'ك': [['كلب', '🐶'], ['كتاب', '📖'], ['كرة', '⚽'], ['كعكة', '🎂']],
    'ل': [['ليمون', '🍋'], ['لعبة', '🧸'], ['لحم', '🥩']],
    'م': [['موز', '🍌'], ['مفتاح', '🔑'], ['مدرسة', '🏫'], ['مظلة', '☂️']],
    'ن': [['نمر', '🐯'], ['نحلة', '🐝'], ['نجمة', '⭐'], ['نار', '🔥']],
    'ه': [['هدية', '🎁'], ['هاتف', '📱'], ['هرم', '🔺']],
    'و': [['وردة', '🌹'], ['ولد', '👦'], ['وجه', '🙂']],
    'ي': [['يد', '✋'], ['يمامة', '🕊️'], ['يقطين', '🎃']]
  };
  D.AR_ALL = [];
  D.AR_LETTERS.forEach(function (l) { D.AR_WORDS[l].forEach(function (w) { D.AR_ALL.push({ w: w[0], p: w[1], l: l }); }); });

  D.HARAKAT = { 'َ': 'فتحة', 'ُ': 'ضمة', 'ِ': 'كسرة' };
  D.MADD = { 'َ': 'ا', 'ُ': 'و', 'ِ': 'ي' };

  // English
  D.EN_WORDS = {
    a: [['apple', '🍎'], ['ant', '🐜']], b: [['ball', '⚽'], ['bee', '🐝']], c: [['cat', '🐱'], ['car', '🚗']], d: [['dog', '🐶'], ['duck', '🦆']],
    e: [['egg', '🥚'], ['elephant', '🐘']], f: [['fish', '🐟'], ['frog', '🐸']], g: [['goat', '🐐'], ['grapes', '🍇']], h: [['hat', '🎩'], ['horse', '🐴']],
    i: [['ice cream', '🍦'], ['igloo', '🛖']], j: [['jam', '🍯'], ['jeans', '👖']], k: [['key', '🔑'], ['kite', '🪁']], l: [['lion', '🦁'], ['lemon', '🍋']],
    m: [['moon', '🌙'], ['monkey', '🐒']], n: [['nest', '🪺'], ['nose', '👃']], o: [['orange', '🍊'], ['owl', '🦉']], p: [['pig', '🐷'], ['pen', '🖊️']],
    q: [['queen', '👸']], r: [['rabbit', '🐰'], ['robot', '🤖']], s: [['sun', '☀️'], ['snake', '🐍']], t: [['tree', '🌳'], ['tiger', '🐯']],
    u: [['umbrella', '☂️']], v: [['van', '🚐'], ['violin', '🎻']], w: [['watch', '⌚'], ['whale', '🐳']], y: [['yo-yo', '🪀'], ['yellow', '💛']],
    z: [['zebra', '🦓']]
  };
  D.EN_ALL = [];
  Object.keys(D.EN_WORDS).forEach(function (l) { D.EN_WORDS[l].forEach(function (w) { D.EN_ALL.push({ w: w[0], p: w[1], l: l }); }); });
  D.EN_LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('');

  D.COLORS = [['أحمر', 'red', '#e53935'], ['أزرق', 'blue', '#1e88e5'], ['أخضر', 'green', '#43a047'], ['أصفر', 'yellow', '#fdd835'],
    ['برتقالي', 'orange', '#fb8c00'], ['بنفسجي', 'purple', '#8e24aa'], ['وردي', 'pink', '#f48fb1'], ['بني', 'brown', '#795548'],
    ['أسود', 'black', '#222222'], ['أبيض', 'white', '#ffffff']];
  D.EN_NUM = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  D.AR_NUM = ['صفر', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'أحد عشر', 'اثنا عشر',
    'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر', 'عشرون'];
  D.COUNT_PICS = ['🍎', '⭐', '🐟', '🎈', '🍌', '🐥', '🌸', '⚽', '🍓', '🐞', '🚗', '🧁'];
  D.SHAPES = [
    ['دائرة', '<circle cx="80" cy="80" r="66" fill="#4aa3df"/>'],
    ['مربع', '<rect x="16" y="16" width="128" height="128" rx="8" fill="#f39c34"/>'],
    ['مثلث', '<polygon points="80,10 152,146 8,146" fill="#4cbf6a"/>'],
    ['مستطيل', '<rect x="2" y="42" width="156" height="80" rx="8" fill="#8e6bd1"/>'],
    ['نجمة', '<polygon points="80,6 99,58 154,58 110,91 126,146 80,113 34,146 50,91 6,58 61,58" fill="#fdd835"/>'],
    ['قلب', '<path d="M80 146 C20 100 4 70 22 40 C40 12 72 20 80 44 C88 20 120 12 138 40 C156 70 140 100 80 146 Z" fill="#e53935"/>']
  ];

  // Stickers the child collects, one for each lesson finished the first time
  D.STICKERS = ['🦁', '🐯', '🐼', '🐨', '🦊', '🐸', '🐵', '🦄', '🐙', '🦋', '🐢', '🦖', '🐬', '🦜', '🐝', '🐞', '🦒', '🐘',
    '🚀', '🚂', '🚁', '⛵', '🚒', '🏰', '🎡', '🌈', '🌻', '🍉', '🍩', '🍭', '🎨', '🎸', '🥁', '⚽', '🏀', '🎯', '🪁', '🧸', '🎁', '👑'];

  // ---------- lesson paths ----------
  var groups = [['ا', 'ب'], ['ت', 'ث'], ['ج', 'ح', 'خ'], ['د', 'ذ'], ['ر', 'ز'], ['س', 'ش'], ['ص', 'ض'], ['ط', 'ظ'], ['ع', 'غ'],
    ['ف', 'ق'], ['ك', 'ل'], ['م', 'ن'], ['ه', 'و', 'ي']];
  var ar = groups.map(function (g, i) {
    return { id: 'ar' + (i + 1), t: g.map(D.SHOW).join(' '), icon: D.SHOW(g[0]), types: ['arName', 'arFirst', 'arName', 'arPick'], letters: g };
  });
  ar.push({ id: 'arH1', t: 'الفتحة والضمة', icon: 'بَ', types: ['arHaraka'], marks: ['َ', 'ُ'], letters: D.AR_LETTERS });
  ar.push({ id: 'arH2', t: 'الكسرة', icon: 'بِ', types: ['arHaraka'], marks: ['َ', 'ُ', 'ِ'], letters: D.AR_LETTERS });
  ar.push({ id: 'arM', t: 'المدود', icon: 'بَا', types: ['arMadd'], letters: D.AR_LETTERS });
  ar.push({ id: 'arW1', t: 'أقرأ كلمات', icon: '📖', types: ['arReadPic', 'arPicWord'], letters: D.AR_LETTERS });
  ar.push({ id: 'arW2', t: 'كلمات أكثر', icon: '📚', types: ['arPicWord', 'arReadPic', 'arFirst'], letters: D.AR_LETTERS });
  // first-grade skills after the letters
  ar.push({ id: 'arP1', t: 'شكل الحرف في الكلمة', icon: 'بـ', types: ['arPos'], letters: ['ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'س', 'ش', 'ص', 'ض'] });
  ar.push({ id: 'arP2', t: 'أشكال حروف أخرى', icon: 'ـعـ', types: ['arPos'], letters: ['ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ك', 'ل', 'م', 'ن', 'ه', 'ي'] });
  ar.push({ id: 'arS', t: 'السكون', icon: 'بْ', types: ['arHaraka'], marks: ['َ', 'ُ', 'ِ', 'ْ'], letters: D.AR_LETTERS });
  ar.push({ id: 'arT', t: 'التنوين', icon: 'بٌ', types: ['arHaraka'], marks: ['ً', 'ٌ', 'ٍ'], letters: D.AR_LETTERS });
  ar.push({ id: 'arL', t: 'اللام الشمسية والقمرية', icon: '☀️', types: ['arLam'] });
  ar.push({ id: 'arO', t: 'الأضداد', icon: '↔️', types: ['arOpp'] });
  ar.push({ id: 'arJ', t: 'أكمل الجملة', icon: '📝', types: ['arSent'] });

  var ma = [
    { id: 'm1', t: 'العد حتى ٥', icon: '🖐️', types: ['count', 'numFind'], max: 5 },
    { id: 'm2', t: 'العد حتى ١٠', icon: '🔟', types: ['count', 'numFind'], max: 10 },
    { id: 'm3', t: 'ترتيب الأعداد', icon: '🔢', types: ['seq', 'numFind'], max: 10 },
    { id: 'm4', t: 'أكبر وأصغر', icon: '🐘', types: ['bigger'], max: 10 },
    { id: 'm5', t: 'الجمع حتى ٥', icon: '➕', types: ['add'], max: 5 },
    { id: 'm6', t: 'الجمع حتى ١٠', icon: '➕', types: ['add'], max: 10 },
    { id: 'm7', t: 'الطرح حتى ٥', icon: '➖', types: ['sub'], max: 5 },
    { id: 'm8', t: 'الطرح حتى ١٠', icon: '➖', types: ['sub'], max: 10 },
    { id: 'm9', t: 'الأشكال', icon: '🔺', types: ['shape'] },
    { id: 'm10', t: 'الساعة', icon: '⏰', types: ['clock'] },
    { id: 'm11', t: 'الأعداد حتى ٢٠', icon: '🎯', types: ['seq', 'numFind', 'bigger'], max: 20 },
    { id: 'm12', t: 'مراجعة', icon: '🏆', types: ['add', 'sub', 'count', 'bigger'], max: 10 },
    { id: 'm13', t: 'الجمع حتى ٢٠', icon: '➕', types: ['add'], max: 20 },
    { id: 'm14', t: 'الطرح حتى ٢٠', icon: '➖', types: ['sub'], max: 20 },
    { id: 'm15', t: 'مسائل جمع', icon: '🍎', types: ['story'], op: 'add' },
    { id: 'm16', t: 'مسائل طرح', icon: '🎈', types: ['story'], op: 'sub' },
    { id: 'm17', t: 'العشرات والآحاد', icon: '🧱', types: ['tens'] },
    { id: 'm18', t: 'العد بالعشرات', icon: '🔟', types: ['seq10', 'tens'] },
    { id: 'm19', t: 'الأنماط', icon: '🔴', types: ['pattern'] },
    { id: 'm20', t: 'أطول وأقصر', icon: '📏', types: ['longer'] },
    { id: 'm21', t: 'النصف', icon: '½', types: ['half'] },
    { id: 'm22', t: 'مراجعة كبيرة', icon: '🏅', types: ['add', 'sub', 'story', 'tens', 'pattern'], max: 20 }
  ];

  var en = [
    { id: 'e1', t: 'A B C D E', icon: 'A', types: ['enFind', 'enCase', 'enStart'], letters: 'abcde'.split('') },
    { id: 'e2', t: 'F G H I J', icon: 'F', types: ['enFind', 'enCase', 'enStart'], letters: 'fghij'.split('') },
    { id: 'e3', t: 'K L M N O', icon: 'K', types: ['enFind', 'enCase', 'enStart'], letters: 'klmno'.split('') },
    { id: 'e4', t: 'P Q R S T', icon: 'P', types: ['enFind', 'enCase', 'enStart'], letters: 'pqrst'.split('') },
    { id: 'e5', t: 'U V W X Y Z', icon: 'Z', types: ['enFind', 'enCase', 'enStart'], letters: 'uvwxyz'.split('') },
    { id: 'e6', t: 'Colors', icon: '🎨', types: ['enColor'] },
    { id: 'e7', t: 'Numbers', icon: '🔢', types: ['enNum'] },
    { id: 'e8', t: 'Words', icon: '🐶', types: ['enWord', 'enStart'], letters: D.EN_LETTERS },
    { id: 'e9', t: 'More words', icon: '🦒', types: ['enWord', 'enRead'], letters: D.EN_LETTERS },
    { id: 'e10', t: 'My body', icon: '👃', types: ['enPW', 'enHP'], vocab: [['eye', '👁️'], ['ear', '👂'], ['nose', '👃'], ['mouth', '👄'], ['hand', '✋'], ['foot', '🦶'], ['leg', '🦵'], ['tooth', '🦷'], ['arm', '💪']] },
    { id: 'e11', t: 'My family', icon: '👨‍👩‍👦', types: ['enPW', 'enHP'], vocab: [['mother', '👩'], ['father', '👨'], ['sister', '👧'], ['brother', '👦'], ['baby', '👶'], ['grandma', '👵'], ['grandpa', '👴']] },
    { id: 'e12', t: 'Animals', icon: '🐘', types: ['enPW', 'enHP'], vocab: [['cat', '🐱'], ['dog', '🐶'], ['bird', '🐦'], ['fish', '🐟'], ['lion', '🦁'], ['elephant', '🐘'], ['monkey', '🐒'], ['horse', '🐴'], ['cow', '🐄'], ['duck', '🦆'], ['rabbit', '🐰']] },
    { id: 'e13', t: 'Food', icon: '🍌', types: ['enPW', 'enHP'], vocab: [['apple', '🍎'], ['banana', '🍌'], ['bread', '🍞'], ['milk', '🥛'], ['egg', '🥚'], ['cake', '🎂'], ['rice', '🍚'], ['cheese', '🧀'], ['orange', '🍊'], ['water', '💧']] },
    { id: 'e14', t: 'At school', icon: '🎒', types: ['enPW', 'enHP'], vocab: [['book', '📖'], ['pen', '🖊️'], ['pencil', '✏️'], ['bag', '🎒'], ['ruler', '📏'], ['chair', '🪑'], ['crayon', '🖍️'], ['school', '🏫'], ['teacher', '🧑‍🏫']] },
    { id: 'e15', t: 'Feelings', icon: '😀', types: ['enPW', 'enHP'], vocab: [['happy', '😀'], ['sad', '😢'], ['angry', '😠'], ['tired', '😴'], ['scared', '😨'], ['surprised', '😮']] }
  ];

  // ---------- reading aloud: the tablet listens and checks ----------
  // Arabic is fully voweled like the school book; the check itself ignores the vowel marks.
  D.READ = {
    arW: ['أَسَدٌ', 'بَابٌ', 'بَيْتٌ', 'قَلَمٌ', 'وَلَدٌ', 'شَمْسٌ', 'قَمَرٌ', 'جَمَلٌ', 'سَمَكَةٌ', 'وَرْدَةٌ', 'كِتَابٌ', 'شَجَرَةٌ', 'تُفَّاحَةٌ', 'مَدْرَسَةٌ'],
    ar2: ['الْقِطُّ نَائِمٌ', 'الْبَابُ مَفْتُوحٌ', 'الشَّمْسُ حَارَّةٌ', 'الْوَرْدَةُ جَمِيلَةٌ', 'الْقَمَرُ مُنِيرٌ', 'الْوَلَدُ يَلْعَبُ', 'الْبِنْتُ تَقْرَأُ', 'أُحِبُّ أُمِّي',
      'الْفِيلُ كَبِيرٌ', 'الْمَاءُ بَارِدٌ'],
    ar3: ['ذَهَبَ أَحْمَدُ إِلَى الْمَدْرَسَةِ', 'أَكَلَ الْوَلَدُ تُفَّاحَةً', 'شَرِبَتِ الْقِطَّةُ اللَّبَنَ', 'أُحِبُّ بَلَدِي مِصْرَ', 'الْعُصْفُورُ فَوْقَ الشَّجَرَةِ',
      'رَسَمَ عَلِيٌّ بَيْتًا كَبِيرًا', 'لَعِبَ الْأَطْفَالُ فِي الْحَدِيقَةِ', 'أُمِّي تَطْبُخُ الطَّعَامَ', 'السَّمَكَةُ تَسْبَحُ فِي الْمَاءِ', 'أَبِي يَقْرَأُ الْجَرِيدَةَ'],
    ar4: ['يَذْهَبُ أَبِي إِلَى الْعَمَلِ كُلَّ يَوْمٍ', 'أَغْسِلُ يَدَيَّ قَبْلَ الْأَكْلِ', 'تُشْرِقُ الشَّمْسُ فِي الصَّبَاحِ', 'أُسَاعِدُ أُمِّي فِي تَرْتِيبِ الْبَيْتِ',
      'الْمُعَلِّمَةُ تَشْرَحُ الدَّرْسَ لِلتَّلَامِيذِ', 'نَهْرُ النِّيلِ طَوِيلٌ وَجَمِيلٌ', 'أَقْرَأُ قِصَّةً قَبْلَ النَّوْمِ', 'أُحِبُّ أَصْدِقَائِي فِي الْفَصْلِ'],
    ar5: ['ذَهَبْنَا إِلَى حَدِيقَةِ الْحَيَوَانِ وَرَأَيْنَا الْأَسَدَ وَالْفِيلَ', 'أَسْتَيْقِظُ مُبَكِّرًا وَأَلْبَسُ مَلَابِسَ الْمَدْرَسَةِ',
      'يَزْرَعُ الْفَلَّاحُ الْقَمْحَ وَالذُّرَةَ فِي الْحَقْلِ', 'أَشْرَبُ اللَّبَنَ كُلَّ يَوْمٍ لِأَكُونَ قَوِيًّا', 'الْقِطَّةُ الصَّغِيرَةُ تَلْعَبُ بِالْكُرَةِ الْحَمْرَاءِ',
      'أُحَافِظُ عَلَى نَظَافَةِ فَصْلِي وَمَدْرَسَتِي'],
    enW: ['cat', 'dog', 'sun', 'red', 'big', 'pen', 'hat', 'bed', 'fish', 'book', 'tree', 'milk'],
    en2: ['a red ball', 'a big dog', 'I am happy', 'I see a cat', 'the sun is hot', 'my pen is blue', 'I like apples', 'it is a fish'],
    en3: ['I can see a bird.', 'This is my school bag.', 'The cat is on the bed.', 'I have two hands.', 'We play in the park.', 'The sky is blue.',
      'I love my mom and dad.', 'Good morning, teacher!'],
    en4: ['I wash my hands before I eat.', 'My brother has a red bike.', 'We go to school every day.', 'The little bird can fly high.',
      'I drink milk in the morning.', 'There are three apples on the table.']
  };
  // mode "echo" = Bubo reads first and the child repeats; "solo" = the child reads alone
  var rd = [
    { id: 'r1', t: 'كرر ورايا: كلمات', icon: '👂', set: 'arW', lang: 'ar', mode: 'echo' },
    { id: 'r2', t: 'اقرأ لوحدك: كلمات', icon: '📖', set: 'arW', lang: 'ar', mode: 'solo' },
    { id: 'r3', t: 'كرر ورايا: جملة قصيرة', icon: '👂', set: 'ar2', lang: 'ar', mode: 'echo' },
    { id: 'r4', t: 'اقرأ لوحدك: جملة قصيرة', icon: '📖', set: 'ar2', lang: 'ar', mode: 'solo' },
    { id: 'r5', t: 'كرر ورايا: جمل', icon: '👂', set: 'ar3', lang: 'ar', mode: 'echo' },
    { id: 'r6', t: 'اقرأ لوحدك: جمل', icon: '📖', set: 'ar3', lang: 'ar', mode: 'solo' },
    { id: 'r7', t: 'كرر ورايا: جمل أطول', icon: '👂', set: 'ar4', lang: 'ar', mode: 'echo' },
    { id: 'r8', t: 'اقرأ لوحدك: جمل أطول', icon: '📖', set: 'ar4', lang: 'ar', mode: 'solo' },
    { id: 'r9', t: 'تحدي القراءة', icon: '🏆', set: 'ar5', lang: 'ar', mode: 'solo' },
    { id: 'r10', t: 'Say after me: words', icon: 'A', set: 'enW', lang: 'en', mode: 'echo', track: 'en' },
    { id: 'r11', t: 'Read: words', icon: 'B', set: 'enW', lang: 'en', mode: 'solo', track: 'en' },
    { id: 'r12', t: 'Say after me: phrases', icon: 'C', set: 'en2', lang: 'en', mode: 'echo', track: 'en' },
    { id: 'r13', t: 'Read: phrases', icon: 'D', set: 'en2', lang: 'en', mode: 'solo', track: 'en' },
    { id: 'r14', t: 'Say after me: sentences', icon: 'E', set: 'en3', lang: 'en', mode: 'echo', track: 'en' },
    { id: 'r15', t: 'Read: sentences', icon: 'F', set: 'en3', lang: 'en', mode: 'solo', track: 'en' },
    { id: 'r16', t: 'Say after me: long', icon: 'G', set: 'en4', lang: 'en', mode: 'echo', track: 'en' },
    { id: 'r17', t: 'Read: long sentences', icon: 'H', set: 'en4', lang: 'en', mode: 'solo', track: 'en' }
  ];

  // writing: each lesson = a few letters, each one watched, traced, then written alone
  function wl(id, t, icon, glyphs, track) { return { id: id, t: t, icon: icon, glyphs: glyphs, track: track }; }
  var wr = [
    wl('w1', 'ا ب ت ث', 'ب', ['ا', 'ب', 'ت', 'ث']), wl('w2', 'ج ح خ', 'ج', ['ج', 'ح', 'خ']), wl('w3', 'د ذ ر ز', 'د', ['د', 'ذ', 'ر', 'ز']),
    wl('w4', 'س ش ص ض', 'س', ['س', 'ش', 'ص', 'ض']), wl('w5', 'ط ظ ع غ', 'ع', ['ط', 'ظ', 'ع', 'غ']), wl('w6', 'ف ق ك ل', 'ف', ['ف', 'ق', 'ك', 'ل']),
    wl('w7', 'م ن ه', 'م', ['م', 'ن', 'ه']), wl('w8', 'و ي', 'و', ['و', 'ي']),
    wl('w9', '١ ٢ ٣', '١', ['١', '٢', '٣'], 'num'), wl('w10', '٤ ٥ ٦', '٤', ['٤', '٥', '٦'], 'num'), wl('w11', '٧ ٨ ٩ ٠', '٧', ['٧', '٨', '٩', '٠'], 'num'),
    wl('w12', 'A B C D', 'A', ['A', 'B', 'C', 'D'], 'en'), wl('w13', 'E F G H', 'E', ['E', 'F', 'G', 'H'], 'en'), wl('w14', 'I J K L', 'I', ['I', 'J', 'K', 'L'], 'en'),
    wl('w15', 'M N O P', 'M', ['M', 'N', 'O', 'P'], 'en'), wl('w16', 'Q R S T', 'Q', ['Q', 'R', 'S', 'T'], 'en'), wl('w17', 'U V W X', 'U', ['U', 'V', 'W', 'X'], 'en'),
    wl('w18', 'Y Z', 'Y', ['Y', 'Z'], 'en'),
    wl('w19', 'a b c d', 'a', ['a', 'b', 'c', 'd'], 'en'), wl('w20', 'e f g h', 'e', ['e', 'f', 'g', 'h'], 'en'), wl('w21', 'i j k l', 'i', ['i', 'j', 'k', 'l'], 'en'),
    wl('w22', 'm n o p', 'm', ['m', 'n', 'o', 'p'], 'en'), wl('w23', 'q r s t', 'q', ['q', 'r', 's', 't'], 'en'), wl('w24', 'u v w x', 'u', ['u', 'v', 'w', 'x'], 'en'),
    wl('w25', 'y z', 'y', ['y', 'z'], 'en'),
    wl('w26', '1 2 3 4 5', '1', ['1', '2', '3', '4', '5'], 'num-en'), wl('w27', '6 7 8 9 0', '6', ['6', '7', '8', '9', '0'], 'num-en')
  ];

  // dictation: word length grows; later lessons hide the picture so the child relies on his ear
  var dc = [
    { id: 'd1', t: 'كلمات من ٣ حروف', icon: '🦁', lang: 'ar', min: 2, max: 3, pic: true },
    { id: 'd2', t: '٣ حروف بدون صورة', icon: '🎧', lang: 'ar', min: 2, max: 3, pic: false },
    { id: 'd3', t: 'كلمات من ٤ حروف', icon: '🐰', lang: 'ar', min: 4, max: 4, pic: true },
    { id: 'd4', t: '٤ حروف بدون صورة', icon: '🎧', lang: 'ar', min: 4, max: 4, pic: false },
    { id: 'd5', t: 'كلمات أطول', icon: '🦒', lang: 'ar', min: 5, max: 7, pic: true },
    { id: 'd6', t: 'كلمات أطول بدون صورة', icon: '🏆', lang: 'ar', min: 5, max: 7, pic: false },
    { id: 'd7', t: '3 letters', icon: 'A', lang: 'en', min: 3, max: 3, pic: true, track: 'en' },
    { id: 'd8', t: '3 letters, no picture', icon: 'B', lang: 'en', min: 3, max: 3, pic: false, track: 'en' },
    { id: 'd9', t: '4-5 letters', icon: 'C', lang: 'en', min: 4, max: 5, pic: true, track: 'en' },
    { id: 'd10', t: 'Longer words', icon: 'D', lang: 'en', min: 4, max: 8, pic: false, track: 'en' }
  ];

  D.WORLDS = [
    { id: 'qr', name: 'القرآن', sub: 'استمع واحفظ وسمّع', icon: '🕌', color: '#1f8a5b', quran: true },
    { id: 'ar', name: 'عربي', sub: 'الحروف والكلمات', icon: '📖', color: '#4aa3df', lessons: ar },
    { id: 'ma', name: 'حساب', sub: 'عد وجمع وطرح', icon: '🍎', color: '#f39c34', lessons: ma },
    { id: 'en', name: 'English', sub: 'ABC', icon: '🔤', color: '#8e6bd1', lessons: en },
    { id: 'rd', name: 'اقرأ', sub: 'وبوبو يسمعك', icon: '🎤', color: '#e2683c', lessons: rd },
    { id: 'wr', name: 'اكتب', sub: 'بترتيب الخطوط', icon: '✏️', color: '#3bb58e', lessons: wr },
    { id: 'dc', name: 'إملاء', sub: 'اسمع واكتب', icon: '🎧', color: '#d14d8b', lessons: dc }
  ];
  D.world = function (id) { for (var i = 0; i < D.WORLDS.length; i++) if (D.WORLDS[i].id === id) return D.WORLDS[i]; };
  D.lesson = function (id) {
    for (var i = 0; i < D.WORLDS.length; i++) { var L = D.WORLDS[i].lessons || []; for (var j = 0; j < L.length; j++) if (L[j].id === id) return { world: D.WORLDS[i], lesson: L[j], index: j }; }
  };
})();
