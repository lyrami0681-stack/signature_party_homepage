/* =========================================================
   반짝이는 글자 효과 (ShinyText)
   - React Bits의 ShinyText 부품을 일반 JS로 옮긴 것. 따로 설치할 것 없음.
   - 사용법: 효과를 줄 글자에 data-shiny 를 붙이면 자동으로 작동.
       <h1 data-shiny data-shiny-layer data-shiny-color="#d9d9d9" data-shiny-speed="2.4">...</h1>
   - data-shiny-layer: 원래 글자(색·밑줄 강조)는 그대로 두고, 그 위에
     빛만 지나가는 투명한 층을 하나 얹음. (이 홈페이지 첫 화면 제목에 사용)
   - 설정 이름(data-shiny-○○): color, shine-color, speed, delay, angle,
     shine-width, softness, bands, glow, direction(left/right),
     easing(smooth/linear/snappy), trigger(loop/hover/view),
     yoyo, follow-pointer, pause-on-hover, disabled
   - '움직임 줄이기'를 켠 기기에서는 빛이 지나가지 않음.
   ========================================================= */
(function () {
  'use strict';

  var EASINGS = {
    linear: function (t) { return t; },
    smooth: function (t) { return 0.5 - Math.cos(Math.PI * t) / 2; },
    snappy: function (t) { return t < 0.5 ? 16 * Math.pow(t, 5) : 1 - Math.pow(-2 * t + 2, 5) / 2; }
  };
  var TRIGGERS = ['loop', 'hover', 'view'];
  var FALLOFF = [0, 0.2, 0.4, 0.6, 0.8, 1];

  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

  var paint = null;
  function parseColor(value) {
    if (!paint) paint = document.createElement('canvas').getContext('2d');
    if (!paint) return null;
    paint.fillStyle = '#000000';
    paint.fillStyle = value;
    var resolved = String(paint.fillStyle);
    if (resolved.charAt(0) === '#') {
      return [1, 3, 5].map(function (i) { return parseInt(resolved.slice(i, i + 2), 16); }).concat(1);
    }
    var parts = resolved.match(/[\d.]+/g);
    if (!parts || parts.length < 3) return null;
    return [Number(parts[0]), Number(parts[1]), Number(parts[2]), parts.length > 3 ? Number(parts[3]) : 1];
  }

  function blend(from, to, amount) {
    function channel(a, b) {
      return Math.round(Math.pow(Math.pow(a / 255, 2.2) * (1 - amount) + Math.pow(b / 255, 2.2) * amount, 1 / 2.2) * 255);
    }
    var alpha = from[3] * (1 - amount) + to[3] * amount;
    if (alpha <= 0) return 'rgba(0, 0, 0, 0)';
    function weigh(a, b) { return (a * from[3] * (1 - amount) + b * to[3] * amount) / alpha; }
    var same = from[3] === to[3];
    var r = same ? channel(from[0], to[0]) : Math.round(weigh(from[0], to[0]));
    var g = same ? channel(from[1], to[1]) : Math.round(weigh(from[1], to[1]));
    var b = same ? channel(from[2], to[2]) : Math.round(weigh(from[2], to[2]));
    return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + Math.round(alpha * 1000) / 1000 + ')';
  }

  function ShinyText(host, opts) {
    opts = opts || {};
    var s = {
      color: opts.color || '#b5b5b5',
      shineColor: opts.shineColor || '#ffffff',
      speed: Math.max(0.1, opts.speed != null ? opts.speed : 2),
      delay: Math.max(0, opts.delay || 0),
      angle: opts.angle != null ? opts.angle : 120,
      shineWidth: clamp(opts.shineWidth != null ? opts.shineWidth : 40, 2, 200),
      softness: clamp(opts.softness != null ? opts.softness : 0.8, 0, 1),
      bands: clamp(Math.round(opts.bands || 1), 1, 3),
      glow: clamp(opts.glow || 0, 0, 1),
      sign: opts.direction === 'right' ? 1 : -1,
      ease: EASINGS[opts.easing] || EASINGS.smooth,
      trigger: TRIGGERS.indexOf(opts.trigger) >= 0 ? opts.trigger : 'loop',
      yoyo: !!opts.yoyo,
      followPointer: !!opts.followPointer,
      pauseOnHover: !!opts.pauseOnHover,
      disabled: !!opts.disabled,
      layer: !!opts.layer
    };

    /* 빛을 칠할 요소(root) 만들기 */
    var root, glowEl = null;
    if (s.layer) {
      // 원래 글자 위에 같은 글자를 투명하게 한 겹 더 얹고, 그 층에만 빛을 칠함
      root = document.createElement('span');
      root.className = 'shiny-text shiny-text--layer';
      root.setAttribute('aria-hidden', 'true');
      root.innerHTML = host.innerHTML;
      [].forEach.call(root.querySelectorAll('[id]'), function (n) { n.removeAttribute('id'); });
      [].forEach.call(root.querySelectorAll('.mark'), function (n) { n.classList.remove('mark'); });
      host.classList.add('shiny-host');
      host.appendChild(root);
    } else {
      root = host;
      root.classList.add('shiny-text');
      if (s.glow > 0) {
        glowEl = document.createElement('span');
        glowEl.className = 'shiny-text__glow';
        glowEl.setAttribute('aria-hidden', 'true');
        glowEl.innerHTML = root.innerHTML;
        root.appendChild(glowEl);
      }
    }

    var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false;
    var state = { pos: null, vel: 0, phase: 'idle', from: 0, to: 0, start: 0, duration: 1, resume: 0,
      flip: false, inside: false, target: 0, visible: true, seen: false };
    var base = parseColor(s.color);
    var shine = parseColor(s.shineColor);
    var clear = shine ? [shine[0], shine[1], shine[2], 0] : null;
    if (s.layer) base = clear; // 층 방식: 빛 말고는 완전히 투명
    var raf = 0, timer = 0, last = 0;

    function extent() { return s.shineWidth / 2 + (s.bands - 1) * s.shineWidth * 1.3 + 2; }
    function entry() { return s.sign > 0 ? -extent() : 100 + extent(); }
    function exit() { return s.sign > 0 ? 100 + extent() : -extent(); }
    function nearest() { return state.target < 50 ? -extent() : 100 + extent(); }

    function gradient(pos, fill) {
      var half = s.shineWidth / 2, core = half * (1 - s.softness), fade = half - core, stops = [];
      for (var band = 0; band < s.bands; band++) {
        var center = pos - s.sign * band * s.shineWidth * 1.3;
        var strength = 1 - band * 0.28;
        [-1, 1].forEach(function (side) {
          FALLOFF.forEach(function (f) {
            stops.push([center + side * (core + fade * (1 - f)), f * f * (3 - 2 * f) * strength]);
          });
        });
      }
      stops.sort(function (a, b) { return a[0] - b[0]; });
      var list = stops.map(function (x) { return blend(fill, shine, x[1]) + ' ' + x[0].toFixed(2) + '%'; });
      return 'linear-gradient(' + s.angle + 'deg, ' + blend(fill, shine, 0) + ' 0%, ' + list.join(', ') + ', ' + blend(fill, shine, 0) + ' 100%)';
    }

    function plain() { return s.layer ? 'none' : 'linear-gradient(' + s.color + ', ' + s.color + ')'; }

    function draw() {
      if (!base || !shine || state.pos === null || s.disabled) {
        root.style.backgroundImage = plain();
        if (glowEl) glowEl.style.backgroundImage = 'none';
        return;
      }
      root.style.backgroundImage = gradient(state.pos, base);
      if (glowEl) {
        glowEl.style.backgroundImage = gradient(state.pos, clear);
        glowEl.style.opacity = String(s.glow);
      }
    }

    function sweep(from, to, now) {
      var span = Math.abs(exit() - entry()) || 1;
      state.phase = 'sweep';
      state.from = from; state.to = to; state.start = now;
      state.duration = s.speed * 1000 * Math.max(0.15, Math.abs(to - from) / span);
    }

    function wake() {
      if (raf) return;
      clearTimeout(timer); timer = 0;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }

    function tick(now) {
      raf = 0;
      var dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (s.disabled) { state.pos = null; state.phase = 'idle'; draw(); return; }
      if (s.followPointer && state.inside) {
        if (state.pos === null) state.pos = nearest();
        var k = 220;
        state.vel += ((state.target - state.pos) * k - state.vel * 2 * Math.sqrt(k)) * dt;
        state.pos += state.vel * dt;
        state.phase = 'follow';
        draw();
        raf = requestAnimationFrame(tick);
        return;
      }
      if (state.phase === 'follow') { state.vel = 0; sweep(state.pos != null ? state.pos : nearest(), nearest(), now); }
      if (state.phase === 'sweep') {
        if (s.pauseOnHover && state.inside) { state.start += dt * 1000; raf = requestAnimationFrame(tick); return; }
        var t = clamp((now - state.start) / state.duration, 0, 1);
        state.pos = state.from + (state.to - state.from) * s.ease(t);
        draw();
        if (t < 1) { raf = requestAnimationFrame(tick); return; }
        if (s.trigger !== 'loop' || reduce) { state.phase = 'idle'; state.pos = null; draw(); return; }
        state.phase = 'wait';
        state.resume = now + s.delay * 1000;
      }
      if (state.phase === 'wait') {
        if (!state.visible) return;
        if (now < state.resume) { clearTimeout(timer); timer = setTimeout(wake, state.resume - now); return; }
        if (s.yoyo) {
          state.flip = !state.flip;
          sweep(state.flip ? exit() : entry(), state.flip ? entry() : exit(), now);
        } else {
          sweep(entry(), exit(), now);
        }
        raf = requestAnimationFrame(tick);
        return;
      }
      if (state.phase === 'idle' && s.trigger === 'loop' && !reduce && state.visible) {
        state.flip = false;
        sweep(entry(), exit(), now);
        raf = requestAnimationFrame(tick);
      }
    }

    function locate(e) {
      var rect = root.getBoundingClientRect();
      var rad = s.angle * Math.PI / 180, dx = Math.sin(rad), dy = -Math.cos(rad);
      var length = Math.abs(rect.width * dx) + Math.abs(rect.height * dy) || 1;
      var along = (e.clientX - rect.left - rect.width / 2) * dx + (e.clientY - rect.top - rect.height / 2) * dy;
      return 50 + (along / length) * 100;
    }

    host.addEventListener('pointerenter', function (e) {
      state.inside = true;
      state.target = locate(e);
      if (s.disabled) return;
      if (s.followPointer) { if (state.pos === null) state.pos = nearest(); }
      else if (s.trigger === 'hover' && state.phase === 'idle' && !reduce) sweep(entry(), exit(), performance.now());
      wake();
    });
    host.addEventListener('pointermove', function (e) {
      state.target = locate(e);
      if (s.followPointer) wake();
    });
    host.addEventListener('pointerleave', function () { state.inside = false; wake(); });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        var visible = entries.some(function (i) { return i.isIntersecting; });
        state.visible = visible;
        if (!visible) return;
        if (s.trigger === 'view' && !state.seen && !reduce && !s.disabled) {
          state.seen = true;
          sweep(entry(), exit(), performance.now());
        }
        wake();
      }).observe(host);
    }

    draw();
    wake();
  }

  /* data-shiny 붙은 요소를 찾아 자동 실행 */
  function num(v) { return v == null || v === '' ? undefined : Number(v); }
  function flag(el, name) { return el.hasAttribute('data-shiny-' + name) && el.getAttribute('data-shiny-' + name) !== 'false'; }
  function init() {
    [].forEach.call(document.querySelectorAll('[data-shiny]'), function (el) {
      var d = function (n) { return el.getAttribute('data-shiny-' + n); };
      ShinyText(el, {
        color: d('color') || undefined,
        shineColor: d('shine-color') || undefined,
        speed: num(d('speed')),
        delay: num(d('delay')),
        angle: num(d('angle')),
        shineWidth: num(d('shine-width')),
        softness: num(d('softness')),
        bands: num(d('bands')),
        glow: num(d('glow')),
        direction: d('direction') || undefined,
        easing: d('easing') || undefined,
        trigger: d('trigger') || undefined,
        yoyo: flag(el, 'yoyo'),
        followPointer: flag(el, 'follow-pointer'),
        pauseOnHover: flag(el, 'pause-on-hover'),
        disabled: flag(el, 'disabled'),
        layer: flag(el, 'layer')
      });
    });
  }
  window.ShinyText = ShinyText;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
