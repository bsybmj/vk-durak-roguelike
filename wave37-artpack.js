/* «Козырной Дурак» — Wave 37 table art pack runtime (Визуал и UI). ES5, Chrome 80.
   Подключение (после wave35/wave36):
     <link rel="stylesheet" href="wave37-table.css">
     <link rel="stylesheet" href="wave37-shop-fixes.css">
     <script src="wave37-artpack-assets.js" defer></script>
     <script src="wave37-artpack.js" defer></script>
   Подменяет src у img.joker-art и img.opponent-portrait на гравюры пака.
   Не трогает счёт, полёт карт и последовательность хода.
   Эффект большой комбинации — только по вызову window.W37ComboFX.play(tier, label). */
(function () {
  'use strict';
  if (window.__w37ArtPack) return;
  window.__w37ArtPack = true;
  var A = window.W37_ART || { jokers: {}, portraits: {} };
  var warmed = {};
  function prewarm(dict) {
    if (!dict || typeof Image === 'undefined') return;
    for (var key in dict) {
      if (!Object.prototype.hasOwnProperty.call(dict, key)) continue;
      var uri = dict[key];
      if (!uri || warmed[uri]) continue;
      var pre = new Image();
      pre.decoding = 'sync';
      warmed[uri] = pre;
      pre.src = uri;
      if (typeof pre.decode === 'function') {
        try { pre.decode().catch(function () {}); } catch (e) {}
      }
    }
  }
  prewarm(A.jokers);
  prewarm(A.portraits);
  if ((' ' + document.documentElement.className + ' ').indexOf(' w37-art ') < 0) {
    document.documentElement.className = (document.documentElement.className + ' w37-art').trim();
  }

  function idFromSrc(src, folder) {
    var i = src.indexOf(folder);
    if (i < 0) return null;
    var rest = src.slice(i + folder.length);
    var m = /^([a-z0-9_]+)\.webp/.exec(rest);
    return m ? m[1] : null;
  }
  function swap(img, folder, dict) {
    var src = img.getAttribute('src') || '';
    if (src.indexOf('data:') === 0 && img.getAttribute('data-w37') === '1') return;
    var id = idFromSrc(src, folder);
    if (!id || !dict[id]) return;
    var next = dict[id];
    var pre = warmed[next];
    if (pre && (!pre.complete || pre.naturalWidth < 8)) {
      if (!pre.complete) schedule();
      return;
    }
    img.setAttribute('data-w37', '1');
    img.setAttribute('data-w37-orig', src);
    img.decoding = 'sync';
    img.src = next;
    if ((' ' + img.className + ' ').indexOf(' w37-art-on ') < 0) {
      img.className = (img.className + ' w37-art-on').trim();
    }
  }
  function scan() {
    var js = document.querySelectorAll('img.joker-art');
    for (var i = 0; i < js.length; i++) swap(js[i], 'art/jokers/', A.jokers);
    var ps = document.querySelectorAll('img.opponent-portrait');
    for (var k = 0; k < ps.length; k++) swap(ps[k], 'art/portraits/', A.portraits);
  }
  var pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    setTimeout(function () { pending = false; scan(); }, 30);
  }
  scan();
  if (window.MutationObserver) {
    new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
  } else {
    setInterval(scan, 500);
  }

  /* ---- big combo FX hook: flat 2D engraved print sunburst, crisp vector suits, zero flash ---- */
  var SUIT_SVGS = [
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2C9 6.5 4 9.6 4 13.5c0 2.5 1.9 4.3 4.2 4.3 1.4 0 2.6-.7 3.3-1.8-.1 2.2-.8 3.9-2.5 5h6c-1.7-1.1-2.4-2.8-2.5-5 .7 1.1 1.9 1.8 3.3 1.8 2.3 0 4.2-1.8 4.2-4.3C20 9.6 15 6.5 12 2z"/></svg>',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21.2C7.1 17.5 3.5 14 3.5 9.5 3.5 6.5 5.8 4.2 8.6 4.2c1.6 0 3 .8 3.4 2.1.4-1.3 1.8-2.1 3.4-2.1 2.8 0 5.1 2.3 5.1 5.3 0 4.5-3.6 8-8.5 11.7z"/></svg>',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.2 20.5 12 12 21.8 3.5 12z"/></svg>',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3.2a3.7 3.7 0 0 0-3.2 5.5 3.8 3.8 0 1 0-1.6 7.3c1.6 0 2.9-.8 3.6-2-.1 2.4-.8 4.3-2.5 5.8h7.4c-1.7-1.5-2.4-3.4-2.5-5.8.7 1.2 2 2 3.6 2a3.8 3.8 0 1 0-1.6-7.3A3.7 3.7 0 0 0 12 3.2z"/></svg>'
  ];
  var layer = null;
  var clearTimer = null;
  var shakeTimer = null;
  function clear() {
    if (clearTimer) { clearTimeout(clearTimer); clearTimer = null; }
    if (shakeTimer) { clearTimeout(shakeTimer); shakeTimer = null; }
    if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
    layer = null;
    document.documentElement.className = document.documentElement.className.replace(/\s*w37-shake/g, '').replace(/\s*w37-hitpause/g, '');
  }
  function play(tier, label) {
    tier = Math.max(2, Math.min(4, tier | 0 || 2));
    clear();
    layer = document.createElement('div');
    layer.className = 'w37-fx w37-t' + tier;
    layer.setAttribute('aria-hidden', 'true');

    var rays = tier === 2 ? 10 : tier === 3 ? 14 : 18;
    for (var r = 0; r < rays; r++) {
      var ray = document.createElement('div');
      ray.className = 'w37-fx-ray' + (r % 2 === 1 ? ' w37-ray-alt' : '');
      ray.style.transform = 'rotate(' + (r * 360 / rays) + 'deg)';
      if (tier === 4) ray.style.height = '210px';
      else if (tier === 3) ray.style.height = '175px';
      layer.appendChild(ray);
    }

    var ring = document.createElement('div');
    ring.className = 'w37-fx-ring';
    layer.appendChild(ring);

    var n = tier === 2 ? 8 : tier === 3 ? 14 : 20;
    for (var s = 0; s < n; s++) {
      var sp = document.createElement('span');
      sp.className = 'w37-fx-suit' + (s % 4 === 0 || s % 4 === 3 ? ' w37-black' : '');
      sp.innerHTML = SUIT_SVGS[s % 4];
      var ang = (s / n) * Math.PI * 2;
      var dist = 88 + (s % 3) * 28 + tier * 12;
      sp.style.setProperty('--dx', Math.round(Math.cos(ang) * dist) + 'px');
      sp.style.setProperty('--dy', Math.round(Math.sin(ang) * dist) + 'px');
      sp.style.setProperty('--rot', ((s * 47) % 90 - 45) + 'deg');
      layer.appendChild(sp);
    }

    var stamp = document.createElement('div');
    stamp.className = 'w37-fx-stamp w37-t' + tier;
    if (tier >= 4) {
      var kicker = document.createElement('span');
      kicker.className = 'w37-stamp-kicker';
      kicker.appendChild(document.createTextNode('КОЗЫРНОЙ УДАР!'));
      stamp.appendChild(kicker);
      if (label && label.toUpperCase() !== 'КОЗЫРНОЙ УДАР!') {
        var main = document.createElement('span');
        main.className = 'w37-stamp-main';
        main.appendChild(document.createTextNode(label));
        stamp.appendChild(main);
      }
    } else {
      stamp.appendChild(document.createTextNode(label || (tier === 3 ? 'СИЛЬНАЯ КОМБИНАЦИЯ!' : 'КОМБИНАЦИЯ!')));
    }
    layer.appendChild(stamp);

    document.body.appendChild(layer);
    if (tier >= 4) {
      document.documentElement.className += ' w37-hitpause';
      shakeTimer = setTimeout(function () {
        document.documentElement.className = document.documentElement.className.replace(/\s*w37-hitpause/g, '') + ' w37-shake';
      }, 65);
    } else if (tier >= 3) {
      document.documentElement.className += ' w37-shake';
    }
    void layer.offsetWidth;
    layer.className += ' w37-fx-go';
    var ms = tier >= 4 ? 1550 : 1350;
    clearTimer = setTimeout(clear, ms);
    return ms;
  }

  /* Босс: если правило перенеслось на 2 строки, помечаем стол классом,
     чтобы CSS опустил портрет/реплику ниже полосы правила. */
  function markRule() {
    var strip = document.querySelector('.boss-rule-strip');
    var shell = document.querySelector('.table-shell');
    if (!shell) return;
    var wrap = strip && strip.getBoundingClientRect().height > 20;
    var has = (' ' + shell.className + ' ').indexOf(' w37-rule-wrap ') >= 0;
    if (wrap && !has) shell.className = (shell.className + ' w37-rule-wrap').trim();
    if (!wrap && has) shell.className = (' ' + shell.className + ' ').replace(' w37-rule-wrap ', ' ').trim();
  }
  setInterval(markRule, 300);

  window.W37ComboFX = {
    play: play,
    clear: clear,
    tierFor: function (chips, mult) {
      var total = (chips || 0) * (mult || 0);
      if (total >= 5000 || mult >= 20) return 4;
      if (total >= 1500 || mult >= 10) return 3;
      if (total >= 500 || mult >= 5) return 2;
      return 0;
    }
  };
})();
