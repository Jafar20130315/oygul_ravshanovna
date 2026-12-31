/*! newyear2027.js — подключать в head обычным тегом script
    Тест: ?ny_test=15 (отсчёт 15 секунд, localStorage не трогается) */
(function () {
  'use strict';

  var CFG = {
    year: 2027,
    key: 'ny2027_done',
    greetings: 2,        // сколько раз показать поздравление
    greetingMs: 6500,    // длительность одного показа
    graceDays: 7         // после этого новые посетители ничего не увидят
  };

  if (window.__ny2027) return;
  window.__ny2027 = true;

  var test = parseInt((location.search.match(/[?&]ny_test=(\d+)/) || [])[1], 10);
  function seen() { try { return localStorage.getItem(CFG.key); } catch (e) { return null; } }
  function remember() { if (!test) try { localStorage.setItem(CFG.key, '1'); } catch (e) {} }

  var utcMidnight = Date.UTC(CFG.year, 0, 1);
  // +14ч / -12ч: крайние часовые пояса планеты
  if (!test && (seen() || Date.now() > utcMidnight + (CFG.graceDays * 24 + 12) * 36e5)) return;

  var T = {
    uz: { wait: 'Yangi yilgacha oz qoldi', lock: 'Sayt soat 00:00 da ochiladi', units: ['kun', 'soat', 'daqiqa', 'soniya'], hi: ['Yangi yilingiz bilan!', 'Baxt va omad tilaymiz!'] },
    ru: { wait: 'До Нового года осталось', lock: 'Сайт откроется в 00:00', units: ['дней', 'часов', 'минут', 'секунд'], hi: ['С Новым годом!', 'Счастья и удачи!'] },
    en: { wait: 'Almost New Year', lock: 'The site opens at 00:00', units: ['days', 'hours', 'minutes', 'seconds'], hi: ['Happy New Year!', 'Wishing you joy and luck!'] }
  };
  function langFor(cc) {
    if (cc === 'UZ') return 'uz';
    if (/^(RU|BY|KZ|KG|TJ)$/.test(cc)) return 'ru';
    if (cc) return 'en';
    var n = (navigator.language || 'en').slice(0, 2);
    return T[n] ? n : 'en';
  }

  var browserTz = 'UTC';
  try { browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) {}
  var geo = { tz: browserTz, cc: '' };

  function offset(ts, tz) {
    var p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
      .formatToParts(new Date(ts)).forEach(function (x) { p[x.type] = +x.value; });
    return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - Math.floor(ts / 1000) * 1000;
  }
  function midnightIn(tz) {
    try { return utcMidnight - offset(utcMidnight - offset(utcMidnight, tz), tz); }
    catch (e) { return new Date(CFG.year, 0, 1).getTime(); }
  }

  function fetchJson(url) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 3500);
    return fetch(url, { signal: c.signal }).then(function (r) {
      clearTimeout(t);
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  }
  function locate() {
    return fetchJson('https://ipwho.is/').then(function (d) {
      if (!d.success) throw new Error('ipwho');
      return { tz: d.timezone.id, cc: d.country_code };
    }).catch(function () {
      return fetchJson('https://ipapi.co/json/').then(function (d) {
        if (!d.timezone) throw new Error('ipapi');
        return { tz: d.timezone, cc: d.country_code };
      });
    }).catch(function () { return geo; });
  }

  /* ---------- Оверлей (Shadow DOM: стили сайта не влияют) ---------- */
  var host = document.createElement('div');
  host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483647;display:block';
  var root = host.attachShadow({ mode: 'closed' });
  root.innerHTML =
    '<style>' +
    '*{box-sizing:border-box;margin:0;padding:0}' +
    '.w{position:fixed;inset:0;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4vh;padding:20px;text-align:center;color:#fff;background:#0e4a36;font-family:"Oswald","Arial Narrow",sans-serif;transition:opacity .8s;user-select:none}' +
    'canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}' +
    '.c,.g{position:relative;display:flex;flex-direction:column;align-items:center;gap:3.5vh;width:100%}' +
    '.year{font-size:clamp(64px,17vw,190px);font-weight:700;line-height:1.1;display:flex;color:#fff}' +
    '.roll{height:1em;overflow:hidden}.roll i{display:block;font-style:normal;height:1em;transition:transform 1.4s cubic-bezier(.7,0,.2,1)}' +
    '.open .year{color:#ff9d0a}.open .roll i{transform:translateY(-1em)}' +
    'h1{font-size:clamp(20px,4.5vw,38px);font-weight:600}' +
    '.t{display:flex;gap:clamp(8px,3vw,36px);justify-content:center}' +
    '.t div{min-width:2.2em;font-size:clamp(30px,8vw,76px);font-weight:700;font-variant-numeric:tabular-nums}' +
    '.t small{display:block;font-size:12px;font-weight:400;opacity:.65}' +
    '.bar{width:min(520px,80%);height:3px;background:#ffffff1f}.bar b{display:block;height:100%;width:0;background:#ff9d0a}' +
    'p{font:15px/1.5 system-ui,sans-serif;opacity:.7}' +
    '.final .year,.final h1,.final .bar,.final p,.final .t div:not(.s),.final small{display:none}' +
    '.final .t .s{font-size:min(48vw,52vh);color:#ff9d0a}' +
    '.g{display:none}.open .c h1,.open .t,.open .bar,.open .c p{display:none}.open .g{display:flex;animation:in .9s both}' +
    '.g img{width:min(260px,60vw);border:4px solid #fff}' +
    '.g h1{font-size:clamp(28px,7vw,68px)}' +
    '.word{display:inline-block;white-space:nowrap}.word i{display:inline-block;font-style:normal;animation:drop .7s cubic-bezier(.2,1.6,.4,1) both}' +
    '@keyframes drop{from{opacity:0;transform:translateY(-1.2em) rotate(-25deg)}}' +
    '@media(prefers-reduced-motion:no-preference){.open{justify-content:flex-end;padding-bottom:8vh}.open .c{display:none}}' +
    '@keyframes in{from{opacity:0;transform:scale(.85)}}' +
    '@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}canvas{display:none}}' +
    '</style>' +
    '<div class="w" role="dialog" aria-modal="true" tabindex="-1"><canvas></canvas>' +
    '<div class="c"><div class="year" aria-label="2027"><span>202</span><span class="roll"><i>6</i><i>7</i></span></div>' +
    '<h1></h1><div class="t"></div><div class="bar"><b></b></div><p></p></div>' +
    '<div class="g" aria-live="polite"><img alt="" hidden><h1></h1><p></p></div></div>';

  function $(s) { return root.querySelector(s); }
  var wrap = $('.w'), timer = $('.t');

  /* ---------- Блокировка сайта ---------- */
  var locked = [], alive = true;
  var events = ['keydown', 'keyup', 'keypress', 'wheel', 'touchmove', 'contextmenu', 'paste', 'drop'];
  function block(e) {
    // обновление страницы оставляем
    if (e.key === 'F5' || ((e.ctrlKey || e.metaKey) && e.key === 'r')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  events.forEach(function (n) { window.addEventListener(n, block, { capture: true, passive: false }); });

  function freeze() {
    if (!alive) return;
    if (!host.isConnected) document.documentElement.appendChild(host);
    if (document.body) Array.prototype.forEach.call(document.body.children, function (el) {
      if (el !== host && !el.inert) { el.inert = true; locked.push(el); }
    });
    document.querySelectorAll('video,audio').forEach(function (m) { m.pause(); });
  }
  var oldOverflow = document.documentElement.style.overflow;
  document.documentElement.style.overflow = 'hidden';
  document.documentElement.appendChild(host);
  var guard = setInterval(freeze, 300);
  freeze();

  var font = document.createElement('link');
  font.rel = 'stylesheet';
  font.href = 'https://fonts.googleapis.com/css2?family=Oswald:wght@400;600;700&display=swap';
  document.documentElement.appendChild(font);

  function unlock() {
    wrap.style.opacity = 0;
    setTimeout(function () {
      alive = false;
      clearInterval(guard);
      events.forEach(function (n) { window.removeEventListener(n, block, { capture: true }); });
      locked.forEach(function (el) { el.inert = false; });
      document.documentElement.style.overflow = oldOverflow;
      host.remove();
    }, 850);
  }

  /* ---------- Снег и салют ---------- */
  var cv = $('canvas'), ctx = cv.getContext('2d'), sparks = [], party = false, frame = 0;
  var snow = Array.from({ length: 90 }, function () {
    return { x: Math.random(), y: Math.random(), r: Math.random() * 2 + .6, v: Math.random() * .0009 + .0004 };
  });
  var COLORS = ['#ff9d0a', '#fff', '#e0322b', '#f5c518'];
  var rockets = [], dots = [], dotsWidth = 0;
  function pick() { return COLORS[Math.random() * COLORS.length | 0]; }

  // залпы конфетти из нижних углов
  function confetti() {
    for (var i = 0; i < 160; i++) {
      var left = i % 2;
      sparks.push({ x: left ? 0 : innerWidth, y: innerHeight, dx: (left ? 1 : -1) * (2 + Math.random() * 9), dy: -(8 + Math.random() * 12), g: .22, drag: .985, life: 1.6, color: pick(), flat: true });
    }
  }

  // точки, из которых складывается год
  function buildDots(w, h) {
    var off = document.createElement('canvas'), o = off.getContext('2d');
    var size = Math.min(w * .42, h * .28), top = h * .04;
    off.width = w; off.height = Math.ceil(size * 1.3);
    o.font = '700 ' + size + 'px Oswald, "Arial Narrow", sans-serif';
    o.textAlign = 'center'; o.textBaseline = 'middle';
    o.fillText(CFG.year, w / 2, off.height / 2);
    var data = o.getImageData(0, 0, off.width, off.height).data, step = Math.max(4, Math.round(size / 36));
    dots = []; dotsWidth = w;
    for (var y = 0; y < off.height; y += step)
      for (var x = 0; x < w; x += step)
        if (data[(y * w + x) * 4 + 3] > 128)
          dots.push({ x: Math.random() * w, y: h + Math.random() * h * .5, tx: x, ty: y + top, r: step * .7, k: .03 + Math.random() * .05 });
  }

  function show2027(w, h) {
    if (dotsWidth !== w) buildDots(w, h);
    dots.forEach(function (d) {
      d.x += (d.tx - d.x) * d.k;
      d.y += (d.ty - d.y) * d.k;
      ctx.fillStyle = Math.random() < .03 ? '#fff' : '#ff9d0a';
      ctx.fillRect(d.x, d.y, d.r, d.r);
    });
    if (frame++ % 22 === 0) rockets.push({ x: w * (.08 + Math.random() * .84), y: h, top: h * (.08 + Math.random() * .4), color: pick() });
    rockets = rockets.filter(function (r) {
      r.y -= h * .016;
      ctx.fillStyle = r.color;
      ctx.fillRect(r.x, r.y, 3, 22);
      if (r.y > r.top) return true;
      for (var i = 0; i < 90; i++) {
        var a = Math.random() * 6.283, v = i < 30 ? 2.5 : 3.5 + Math.random() * 2.5;
        sparks.push({ x: r.x, y: r.y, dx: Math.cos(a) * v, dy: Math.sin(a) * v, g: .05, drag: .975, life: 1, color: i < 30 ? '#fff' : r.color });
      }
      return false;
    });
    sparks = sparks.filter(function (p) {
      p.dx *= p.drag; p.dy = p.dy * p.drag + p.g;
      p.x += p.dx; p.y += p.dy; p.life -= .013;
      ctx.globalAlpha = Math.max(Math.min(p.life, 1), 0);
      ctx.fillStyle = p.color;
      if (p.flat) ctx.fillRect(p.x, p.y, 9, 5 * Math.abs(Math.sin(p.life * 14)) + 1);
      else ctx.fillRect(p.x, p.y, 3, 3);
      return p.life > 0;
    });
    ctx.globalAlpha = 1;
  }

  function draw() {
    if (!alive) return;
    var w = cv.width = innerWidth, h = cv.height = innerHeight;
    ctx.fillStyle = '#ffffff80';
    snow.forEach(function (f) {
      f.y = (f.y + f.v) % 1;
      ctx.beginPath();
      ctx.arc(f.x * w + Math.sin(f.y * 12 + f.r * 5) * 12, f.y * h, f.r, 0, 7);
      ctx.fill();
    });
    if (party) show2027(w, h);
    requestAnimationFrame(draw);
  }
  draw();

  /* ---------- Отсчёт и поздравление ---------- */
  function texts() {
    var t = T[langFor(geo.cc)];
    $('.c h1').textContent = t.wait;
    $('.c p').textContent = t.lock;
    return t;
  }

  function celebrate() {
    var t = texts(), n = 0, img = $('.g img');
    wrap.classList.remove('final');
    wrap.classList.add('open');
    party = true;
    if (/^[A-Z]{2}$/.test(geo.cc)) {
      img.onload = function () { img.hidden = false; };
      img.src = 'https://flagcdn.com/w640/' + geo.cc.toLowerCase() + '.png';
      img.alt = geo.cc;
    }
    (function show() {
      if (n === CFG.greetings) { remember(); unlock(); return; }
      var g = $('.g');
      var title = $('.g h1'), k = 0;
      title.textContent = '';
      title.setAttribute('aria-label', t.hi[n % t.hi.length]);
      t.hi[n % t.hi.length].split(' ').forEach(function (word) {
        var w = title.appendChild(document.createElement('span'));
        w.className = 'word';
        word.split('').forEach(function (ch) {
          var c = w.appendChild(document.createElement('i'));
          c.textContent = ch;
          c.style.animationDelay = (.6 + k++ * .06) + 's';
        });
        title.appendChild(document.createTextNode(' '));
      });
      confetti();
      $('.g p').textContent = CFG.year + (CFG.greetings > 1 ? ', ' + (n + 1) + ' / ' + CFG.greetings : '');
      g.style.animation = 'none'; void g.offsetWidth; g.style.animation = '';
      n++;
      setTimeout(show, CFG.greetingMs);
    })();
  }

  function start(target) {
    var t = texts(), from = Date.now(), total = Math.max(target - from, 1);
    timer.innerHTML = t.units.map(function (u, i) {
      return '<div' + (i === 3 ? ' class="s"' : '') + '><span>00</span><small>' + u + '</small></div>';
    }).join('');
    var nums = timer.querySelectorAll('span');
    (function tick() {
      var left = target - Date.now();
      if (left <= 0) return celebrate();
      var s = Math.ceil(left / 1000);
      [s / 86400 | 0, (s / 3600 | 0) % 24, (s / 60 | 0) % 60, s % 60].forEach(function (v, i) {
        nums[i].textContent = (v < 10 ? '0' : '') + v;
      });
      wrap.classList.toggle('final', s <= 10);
      $('.bar b').style.width = (100 - left / total * 100) + '%';
      setTimeout(tick, left % 1000 || 1000);
    })();
  }

  texts();
  wrap.focus();
  locate().then(function (g) {
    geo = { tz: g.tz || browserTz, cc: (g.cc || '').toUpperCase() };
    var target = test ? Date.now() + test * 1000 : midnightIn(geo.tz);
    // давно прошедший Новый год: просто открываем сайт
    if (!test && Date.now() > target + CFG.graceDays * 864e5) return unlock();
    start(target);
  });
})();