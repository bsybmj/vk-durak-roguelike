/* «Козырной Дурак» — Wave 35 art pack runtime (Визуал и UI)
   Подключение без изменения логики игры:
     <link rel="stylesheet" href="wave35-artpack.css">
     <script src="wave35-artpack.js" defer><\/script>
   Скрипт встраивает SVG-текстуры как CSS-переменные, помечает карты
   слоями материала и показывает штамп «БОСС ПОВЕРЖЕН» при победе над боссом.
   Ничего не перехватывает: все слои pointer-events: none, тап проходит в игру
   и сразу снимает эффект победы. Не трогает переходы экранов, полёт карт,
   tally и всплывающие бонусы. ES5-совместимо (Chrome 80). */
(function () {
  'use strict';
  if (window.__w35ArtPack) return;
  window.__w35ArtPack = true;

  var SVG = window.W35_ARTPACK_ASSETS || {};
  function uri(svg) { return svg ? 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) + '")' : 'none'; }

  function setVars() {
    var s = document.documentElement.style;
    s.setProperty('--w35-foil', uri(SVG.foil));
    s.setProperty('--w35-bonusfoil', uri(SVG.bonusfoil || SVG.foil));
    s.setProperty('--w35-holo', uri(SVG.holo));
    s.setProperty('--w35-poly', uri(SVG.poly));
    s.setProperty('--w35-gold', uri(SVG.gold));
    s.setProperty('--w35-glass', uri(SVG.glass));
    s.setProperty('--w35-steel', uri(SVG.steel));
    s.setProperty('--w35-lucky', uri(SVG.lucky));
    s.setProperty('--w35-rosette', uri(SVG.rosette));
    s.setProperty('--w35-stamp', uri(SVG.stamp));
    s.setProperty('--w35-suits', uri(SVG.suits));
  }

  function materialFor(el) {
    var c = ' ' + el.className + ' ';
    if (c.indexOf(' back ') >= 0) return null;
    if (c.indexOf(' edition-foil ') >= 0) return 'foil';
    if (c.indexOf(' edition-holographic ') >= 0) return 'holo';
    if (c.indexOf(' edition-polychrome ') >= 0) return 'poly';
    if (c.indexOf(' edition-negative ') >= 0) return 'neg';
    if (c.indexOf(' gold ') >= 0) return 'gold';
    if (c.indexOf(' foil ') >= 0) return 'bonusfoil';
    if (c.indexOf(' glass ') >= 0) return 'glass';
    if (c.indexOf(' steel ') >= 0) return 'steel';
    if (c.indexOf(' lucky ') >= 0) return 'lucky';
    return null;
  }

  var SVGNS = 'http://www.w3.org/2000/svg';
  function syncGoldPlates(card) {
    var svg = card.querySelector('.atlas-card-svg');
    if (!svg) return;
    var want = (' ' + card.className + ' ').indexOf(' gold ') >= 0 && (' ' + card.className + ' ').indexOf(' back ') < 0;
    var have = svg.querySelector('.w35-gold-plate');
    if (!want) {
      var olds = svg.querySelectorAll('.w35-gold-plate');
      for (var q = 0; q < olds.length; q++) olds[q].parentNode.removeChild(olds[q]);
      return;
    }
    if (have) return;
    var idx = svg.querySelectorAll('.atlas-index');
    for (var j = 0; j < idx.length; j++) {
      var g = document.createElementNS(SVGNS, 'g');
      if (idx[j].getAttribute('transform')) g.setAttribute('transform', idx[j].getAttribute('transform'));
      g.setAttribute('class', 'w35-gold-plate');
      g.setAttribute('aria-hidden', 'true');
      var r = document.createElementNS(SVGNS, 'rect');
      r.setAttribute('x', '7.5'); r.setAttribute('y', '8.5'); r.setAttribute('width', '21.5'); r.setAttribute('height', '41');
      r.setAttribute('rx', '4');
      r.setAttribute('fill', '#fbf4df'); r.setAttribute('fill-opacity', '0.92');
      r.setAttribute('stroke', '#8a6410'); r.setAttribute('stroke-width', '0.8'); r.setAttribute('stroke-opacity', '0.7');
      g.appendChild(r);
      svg.insertBefore(g, idx[j]);
    }
  }

  function syncMaterials(root) {
    var els = (root || document).querySelectorAll('.card, .collectible');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var host = el.classList.contains('card') ? (el.querySelector('.card-face') || el) : (el.querySelector('.collectible-art') || el);
      if (el.classList.contains('card')) syncGoldPlates(el);
      var want = materialFor(el);
      var cur = null;
      for (var k = 0; k < host.children.length; k++) {
        if (host.children[k].classList && host.children[k].classList.contains('w35-mat')) { cur = host.children[k]; break; }
      }
      if (!want) { if (cur) host.removeChild(cur); continue; }
      if (cur && cur.getAttribute('data-w35') === want) continue;
      if (!cur) {
        cur = document.createElement('span');
        cur.className = 'w35-mat';
        cur.setAttribute('aria-hidden', 'true');
        host.appendChild(cur);
      }
      cur.setAttribute('data-w35', want);
      cur.className = 'w35-mat w35-mat-' + want;
    }
  }

  /* ---------- Победа над боссом ---------- */
  var bossSeen = false;
  var fxActive = null;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function clearFx() {
    if (fxActive && fxActive.parentNode) fxActive.parentNode.removeChild(fxActive);
    fxActive = null;
  }

  function showBossVictory() {
    clearFx();
    var fx = document.createElement('div');
    fx.className = 'w35-boss-fx';
    fx.setAttribute('aria-hidden', 'true');
    var html = '<div class="w35-dim"></div><div class="w35-rosette"></div><div class="w35-stamp"></div>';
    if (!reduce) {
      for (var i = 0; i < 18; i++) {
        var ang = (Math.PI * 2 * i) / 18 + (i % 2 ? 0.17 : -0.1);
        var dist = 120 + (i % 3) * 34;
        var dx = Math.round(Math.cos(ang) * dist);
        var dy = Math.round(Math.sin(ang) * dist * 0.9 + 40);
        html += '<i class="w35-chip" style="background-position:-' + ((i % 4) * 26) + 'px 0;--dx:' + dx + 'px;--dy:' + dy + 'px;--rot:' + ((i * 47) % 360 - 180) + 'deg;animation-delay:' + (120 + (i % 5) * 30) + 'ms"></i>';
      }
    }
    fx.innerHTML = html;
    document.body.appendChild(fx);
    fxActive = fx;
    window.__w35BossFxCount = (window.__w35BossFxCount || 0) + 1;
    setTimeout(function () { if (fxActive === fx) clearFx(); }, 1550);
  }

  function skipFx() { if (fxActive) clearFx(); }

  function scan() {
    lastScanAt = Date.now();
    var felt = document.querySelector('.felt');
    var shell = document.querySelector('.table-shell');
    var bossNow = !!(shell && shell.classList.contains('boss-round')) || !!(felt && felt.classList.contains('boss-hall') && shell);
    if (bossNow) bossSeen = true;
    var cashout = !!(felt && felt.classList.contains('has-cashout')) || !!document.querySelector('.receipt-transition');
    // Wave 35: the game triggers the stamp itself (before the receipt) via W35ArtPack.showBossVictory().
    if (cashout && bossSeen) bossSeen = false;
    if (!cashout && scan.cashoutPrev) clearFx();
    scan.cashoutPrev = cashout;
    if (felt && !shell && !cashout && /screen-(map|shop|menu)/.test(felt.className)) { /* keep bossSeen until cashout */ }
    syncMaterials(document);
  }

  var pending = false;
  var classTimer = 0;
  var lastScanAt = 0;
  var CLASS_MUTATION_DELAY = 120;
  var IGNORED_CLASS_RE = /(^|\s)(?:motion-flyer|cascade-float-pop|w35-mat(?:-[a-z0-9_-]+)?|joker-jiggle|counter-punch)(?=\s|$)/g;

  function elementClassName(el) {
    if (!el) return '';
    if (typeof el.className === 'string') return el.className;
    return el.getAttribute ? (el.getAttribute('class') || '') : '';
  }

  function classSignature(value) {
    var raw = ' ' + String(value || '').replace(/\s+/g, ' ') + ' ';
    return raw.replace(IGNORED_CLASS_RE, ' ').replace(/\s+/g, ' ').replace(/^ | $/g, '');
  }

  function isIgnoredClassMutation(record) {
    if (record.type !== 'attributes' || record.attributeName !== 'class') return false;
    return classSignature(record.oldValue) === classSignature(elementClassName(record.target));
  }

  function scheduleFrame() {
    if (classTimer) {
      window.clearTimeout(classTimer);
      classTimer = 0;
    }
    if (pending) return;
    pending = true;
    (window.requestAnimationFrame || setTimeout)(function () { pending = false; scan(); });
  }

  function flushClassScan() {
    classTimer = 0;
    var wait = CLASS_MUTATION_DELAY - (Date.now() - lastScanAt);
    if (wait > 0) {
      classTimer = window.setTimeout(flushClassScan, wait);
      return;
    }
    scheduleFrame();
  }

  function schedule(records) {
    if (!records || !records.length) return;
    var allIgnored = true;
    var onlyClass = true;
    for (var i = 0; i < records.length; i++) {
      var record = records[i];
      if (isIgnoredClassMutation(record)) continue;
      allIgnored = false;
      if (record.type !== 'attributes' || record.attributeName !== 'class') onlyClass = false;
    }
    if (allIgnored) return;
    if (!onlyClass) { scheduleFrame(); return; }
    var wait = CLASS_MUTATION_DELAY - (Date.now() - lastScanAt);
    if (wait <= 0) { scheduleFrame(); return; }
    if (!classTimer) classTimer = window.setTimeout(flushClassScan, wait);
  }

  function boot() {
    document.documentElement.classList.add('w35-art');
    setVars();
    scan();
    var mo = new MutationObserver(schedule);
    mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
    document.addEventListener('pointerdown', skipFx, true);
    document.addEventListener('touchstart', skipFx, true);
    window.W35ArtPack = { rescan: scan, clearFx: clearFx, showBossVictory: showBossVictory };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
