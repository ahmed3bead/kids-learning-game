// "بوبو" the owl: an original SVG character that talks, blinks, cheers and comforts.
(function () {
  'use strict';
  var SVG =
    '<svg class="owl" viewBox="0 0 120 132" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<g class="owl-all">' +
      '<ellipse cx="60" cy="127" rx="30" ry="4" fill="rgba(0,0,0,.12)"/>' +
      '<g class="owl-body">' +
        '<path d="M24 34 L32 10 L46 26 Z" fill="#7a4a2e"/><path d="M96 34 L88 10 L74 26 Z" fill="#7a4a2e"/>' +
        '<ellipse cx="60" cy="74" rx="42" ry="48" fill="#9a6240"/>' +
        '<path class="wing wl" d="M20 64 C6 80 10 104 26 112 C28 94 28 78 20 64 Z" fill="#7a4a2e"/>' +
        '<path class="wing wr" d="M100 64 C114 80 110 104 94 112 C92 94 92 78 100 64 Z" fill="#7a4a2e"/>' +
        '<ellipse cx="60" cy="90" rx="27" ry="30" fill="#f6dfb8"/>' +
        '<path d="M48 84 q4 4 8 0 M64 84 q4 4 8 0 M52 96 q4 4 8 0 M60 96 q4 4 8 0" stroke="#e2c08f" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
        '<circle cx="41" cy="54" r="17" fill="#fff"/><circle cx="79" cy="54" r="17" fill="#fff"/>' +
        '<g class="eyes"><circle class="pupil" cx="43" cy="56" r="8" fill="#2b1d14"/><circle class="pupil" cx="77" cy="56" r="8" fill="#2b1d14"/>' +
        '<circle cx="46" cy="52" r="2.6" fill="#fff"/><circle cx="80" cy="52" r="2.6" fill="#fff"/></g>' +
        '<g class="lids"><rect x="23" y="36" width="36" height="36" rx="18" fill="#9a6240"/><rect x="61" y="36" width="36" height="36" rx="18" fill="#9a6240"/></g>' +
        '<path class="brow" d="M27 36 Q41 30 55 38 M65 38 Q79 30 93 36" stroke="#5c3520" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        '<g class="beak"><path d="M52 66 L68 66 L60 74 Z" fill="#f39c34"/><path class="jaw" d="M53 72 L67 72 L60 80 Z" fill="#e2821d"/></g>' +
        '<circle cx="30" cy="70" r="5" fill="#f4a3a3" opacity=".55"/><circle cx="90" cy="70" r="5" fill="#f4a3a3" opacity=".55"/>' +
        '<path d="M44 121 l-6 5 M44 121 l0 6 M44 121 l6 5 M76 121 l-6 5 M76 121 l0 6 M76 121 l6 5" stroke="#f39c34" stroke-width="4" stroke-linecap="round"/>' +
      '</g>' +
    '</g></svg>';

  K.owlSVG = function () { return SVG; };

  // A mascot = owl + speech bubble living inside `host`.
  K.mascot = function (host) {
    host.classList.add('mascot');
    host.innerHTML = '<div class="owl-wrap">' + SVG + '</div><div class="bubble" hidden></div>';
    var owl = host.querySelector('.owl'), bubble = host.querySelector('.bubble'), moodTimer = null;
    var api = {
      el: host,
      mood: function (m, ms) {
        owl.classList.remove('happy', 'sad', 'talk', 'think');
        if (moodTimer) clearTimeout(moodTimer);
        if (!m) return;
        void owl.getBoundingClientRect();           // restart the animation
        owl.classList.add(m);
        if (ms) moodTimer = setTimeout(function () { owl.classList.remove(m); }, ms);
      },
      text: function (t) { bubble.hidden = !t; bubble.innerHTML = t || ''; },
      // show text in the bubble and say it; parts = speech parts for K.speak (defaults to the text in Arabic)
      say: function (t, parts, mood) {
        api.text(t);
        if (mood) api.mood(mood, 1400);
        owl.classList.add('talk');
        return K.speak(parts || [[t.replace(/<[^>]+>/g, ''), 'ar']]).then(function () { owl.classList.remove('talk'); });
      }
    };
    return api;
  };
})();
