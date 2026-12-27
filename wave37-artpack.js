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
    if (img.getAttribute('data-w37') === '1') return;
    var src = img.getAttribute('src') || '';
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

  /* ---- big combo FX hook: flat 2D engraved print sunburst, zero soft glow ---- */
  var SUITS = ['\u2660', '\u2665', '\u2666', '\u2663'];
  var layer = null;
  function clear() {
    if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
    layer = null;
    document.documentElement.className = document.documentElement.className.replace(/\s*w37-shake/g, '');
  }
  function play(tier, label) {
    tier = Math.max(2, Math.min(4, tier | 0 || 2));
    clear();
    layer = document.createElement('div');
    layer.className = 'w37-fx w37-t' + tier;
    layer.setAttribute('aria-hidden', 'true');

    var frame = document.createElement('div');
    frame.className = 'w37-fx-frame';
    layer.appendChild(frame);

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

    var n = tier === 2 ? 8 : tier === 3 ? 14 : 22;
    for (var s = 0; s < n; s++) {
      var sp = document.createElement('span');
      var suit = SUITS[s % 4];
      sp.className = 'w37-fx-suit' + (s % 4 === 0 || s % 4 === 3 ? ' w37-black' : '');
      sp.appendChild(document.createTextNode(suit));
      var ang = (s / n) * Math.PI * 2;
      var dist = 90 + (s % 3) * 30 + tier * 12;
      sp.style.setProperty('--dx', Math.round(Math.cos(ang) * dist) + 'px');
      sp.style.setProperty('--dy', Math.round(Math.sin(ang) * dist) + 'px');
      sp.style.setProperty('--rot', ((s * 47) % 90 - 45) + 'deg');
      layer.appendChild(sp);
    }

    var stamp = document.createElement('div');
    stamp.className = 'w37-fx-stamp w37-t' + tier;
    stamp.appendChild(document.createTextNode(label || (tier >= 4 ? 'КОЗЫРНОЙ УДАР!' : tier === 3 ? 'СИЛЬНАЯ КОМБИНАЦИЯ!' : 'КОМБИНАЦИЯ!')));
    layer.appendChild(stamp);

    document.body.appendChild(layer);
    if (tier >= 3) document.documentElement.className += ' w37-shake';
    void layer.offsetWidth;
    layer.className += ' w37-fx-go';
    var ms = tier >= 4 ? 1600 : 1250;
    setTimeout(clear, ms);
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
