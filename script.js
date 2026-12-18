/* 서초시그니처파티룸 안내 페이지 — 동작 스크립트 */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. 상단 메뉴: 스크롤하면 흐린 유리 배경 */
  var nav = document.getElementById('nav');
  function onScroll() {
    nav.classList.toggle('is-scrolled', window.scrollY > 12);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* 2. 스크롤 등장: 같은 묶음 안의 요소는 0.08초 간격으로 차례로 */
  var targets = document.querySelectorAll('.reveal, .reveal-img');
  var groups = new Map();
  targets.forEach(function (el) {
    var parent = el.parentElement;
    var i = groups.get(parent) || 0;
    el.style.setProperty('--stagger', (Math.min(i, 6) * 0.08) + 's');
    groups.set(parent, i + 1);
  });

  if (reduceMotion || !('IntersectionObserver' in window)) {
    targets.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    targets.forEach(function (el) { io.observe(el); });
  }

  /* 3. 요금 카드 + 전체 요금표: prices.js의 같은 데이터로 그림 */
  renderPrices();

  /* 3-1. 공간 소개 카드 대표 사진: space-images.js 각 층의 첫 번째 사진. 없거나 깨지면 '공간 사진 준비 중' 그대로 */
  document.querySelectorAll('[data-space-photo]').forEach(function (frame) {
    var list = (window.SSP_IMAGES || {})[frame.getAttribute('data-space-photo')] || [];
    if (!list.length) return;
    var img = new Image();
    img.alt = list[0].alt;
    img.loading = 'lazy';
    img.onload = function () { frame.classList.add('is-loaded'); };
    img.onerror = function () { img.remove(); };
    img.src = list[0].src;
    frame.insertBefore(img, frame.firstChild);
  });

  /* 4. 첫 화면 사진 슬라이드: 2초마다 오른쪽→왼쪽으로 넘어가고, 5번째 다음은 1번째로 이어짐
        - 다음 사진은 차례가 오기 전에 미리 불러옴. 아직 덜 불러왔으면 다 불러올 때까지 기다렸다가 넘김
        - 마우스를 올리거나 버튼에 포커스가 있을 때, 화면 밖이거나 다른 탭을 볼 때는 잠시 멈춤
        - '움직임 줄이기'를 켠 기기에서는 자동으로 넘기지 않음 (버튼·점·스와이프로는 넘길 수 있음) */
  (function heroSlider() {
    var root = document.getElementById('hero-slider');
    if (!root) return;
    var track = root.querySelector('.hslide__track');
    var slides = [].slice.call(track.querySelectorAll('.hslide__slide'));
    var total = slides.length;
    if (total < 2) return;
    var nameEl = root.querySelector('.hslide__name');
    var tagEl = root.querySelector('.hslide__tag');
    var label = root.querySelector('.hslide__label');
    var dotsBox = root.querySelector('.hslide__dots');
    var playBtn = root.querySelector('.hslide__play');
    var INTERVAL = 2000, MOVE = reduceMotion ? 0 : 700;
    var cur = 0, pos = 0, busy = false, timer = 0;
    var userPaused = reduceMotion, hover = false, focusIn = false, offscreen = false;

    // 사진마다 가운데에 둘 위치
    slides.forEach(function (s) {
      var img = s.querySelector('img');
      if (s.getAttribute('data-pos')) img.style.objectPosition = s.getAttribute('data-pos');
    });

    // 끊김 없는 반복용: 1번째 사진을 맨 뒤에 한 장 더 붙임 (화면 읽기 프로그램에는 숨김)
    var clone = slides[0].cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.removeAttribute('aria-label');
    var cImg = clone.querySelector('img');
    cImg.removeAttribute('id'); cImg.removeAttribute('onload'); cImg.removeAttribute('fetchpriority'); cImg.alt = '';
    track.appendChild(clone);

    // 위치 점
    var dots = slides.map(function (s, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'hslide__dot';
      b.setAttribute('aria-label', (i + 1) + '번째 사진 보기: ' + s.getAttribute('data-name'));
      b.addEventListener('click', function () { goTo(i); });
      dotsBox.appendChild(b);
      return b;
    });

    function load(i) {
      var img = slides[(i + total) % total].querySelector('img');
      var src = img.getAttribute('data-src');
      if (src) { img.src = src; img.removeAttribute('data-src'); }
      return img;
    }
    function ready(img) { return img.complete && img.naturalWidth > 0; }

    function setPos(p, animate) {
      pos = p;
      track.classList.toggle('is-moving', !!animate && MOVE > 0);
      track.style.transform = 'translate3d(' + (-p * 100) + '%, 0, 0)';
    }

    function paint() {
      var s = slides[cur];
      nameEl.textContent = s.getAttribute('data-name');
      tagEl.hidden = !s.hasAttribute('data-staged');
      dots.forEach(function (d, i) { d.setAttribute('aria-current', i === cur ? 'true' : 'false'); });
      slides.forEach(function (sl, i) { sl.setAttribute('aria-hidden', i === cur ? 'false' : 'true'); });
      // 다음 두 장 미리 불러오기
      load(cur + 1); load(cur + 2);
    }

    // p: 이동할 자리(0~total, total은 맨 뒤에 붙인 1번째 사진)
    function moveTo(p, done) {
      busy = true;
      setPos(p, true);
      setTimeout(function () {
        if (pos === total) setPos(0, false); // 맨 뒤 복사본에 닿으면 소리 없이 1번째로 되돌림
        busy = false;
        if (done) done();
        schedule(INTERVAL - MOVE); // 넘어가기 시작한 때부터 2초 뒤에 다음 사진
      }, MOVE);
    }

    function goTo(n, dir) {
      if (busy || n === cur) return;
      clearTimeout(timer);
      var from = cur;
      cur = (n + total) % total;
      load(cur);
      paint();
      if (dir === 1 && from === total - 1 && cur === 0) {
        moveTo(total);                        // 5번째 → 1번째: 오른쪽에서 왼쪽으로 이어서
      } else if (dir === -1 && from === 0 && cur === total - 1) {
        setPos(total, false);                 // 1번째 → 5번째(이전): 복사본 자리로 순간 이동 후
        track.getBoundingClientRect();
        moveTo(total - 1);                    // 왼쪽에서 오른쪽으로
      } else {
        moveTo(cur);
      }
    }
    function next() { goTo(cur + 1, 1); }
    function prev() { goTo(cur - 1, -1); }

    function paused() { return userPaused || hover || focusIn || offscreen || document.hidden; }
    function schedule(wait) {
      if (typeof wait !== "number") wait = INTERVAL;
      clearTimeout(timer);
      label.setAttribute('aria-live', paused() ? 'polite' : 'off');
      if (paused() || busy) return;
      timer = setTimeout(function tryNext() {
        if (paused() || busy) return;
        var img = load(cur + 1);
        if (ready(img)) return next();
        // 아직 덜 불러왔으면 빈 화면 대신 기다렸다가 넘김
        img.addEventListener('load', function () { if (!paused() && !busy) next(); }, { once: true });
        img.addEventListener('error', function () { if (!paused() && !busy) next(); }, { once: true });
      }, wait);
    }

    root.querySelector('.hslide__arrow--next').addEventListener('click', next);
    root.querySelector('.hslide__arrow--prev').addEventListener('click', prev);

    function setPlayLabel() {
      root.classList.toggle('is-paused', userPaused);
      playBtn.setAttribute('aria-label', userPaused ? '자동 넘김 다시 시작' : '자동 넘김 멈추기');
    }
    playBtn.removeAttribute('aria-pressed');
    playBtn.addEventListener('click', function () { userPaused = !userPaused; setPlayLabel(); schedule(); });

    // 마우스를 올린 동안·키보드로 버튼을 고르는 동안 잠시 멈춤 (손가락 터치는 해당 없음)
    root.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hover = true; schedule(); } });
    root.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { hover = false; schedule(); } });
    root.addEventListener('focusin', function () { focusIn = true; schedule(); });
    root.addEventListener('focusout', function (e) { if (!root.contains(e.relatedTarget)) { focusIn = false; schedule(); } });
    document.addEventListener('visibilitychange', schedule);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { offscreen = !en[0].isIntersecting; schedule(); }).observe(root);
    }

    // 휴대폰: 좌우로 밀어서 넘기기 (위아래 스크롤은 그대로)
    var sx = 0, sy = 0, touching = false;
    var vp = root.querySelector('.hslide__viewport');
    vp.addEventListener('touchstart', function (e) { var t = e.touches[0]; sx = t.clientX; sy = t.clientY; touching = true; }, { passive: true });
    vp.addEventListener('touchend', function (e) {
      if (!touching) return;
      touching = false;
      var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { if (dx < 0) next(); else prev(); }
    }, { passive: true });

    // 키보드: 슬라이드 안에서 ← → 로 넘기기
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    });

    setPos(0, false);
    setPlayLabel();
    paint();
    schedule();
  })();

  /* 5. 블로그 등에서 #faq-refund 같은 주소로 들어오면 그 질문을 펼쳐서 보여 줌 */
  function openFromHash() {
    var id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    var el = document.getElementById(id);
    if (el && el.tagName === 'DETAILS') {
      el.open = true;
      el.scrollIntoView({ block: 'start' });
    }
  }
  openFromHash();
  window.addEventListener('hashchange', openFromHash);

  /* ---------- 요금 그리기 ---------- */
  function renderPrices() {
    var D = window.SSP_DATA, R = window.SSP_RENDER;
    var wrap = document.getElementById('pcards');
    var tables = document.getElementById('price-tables');
    if (!D || !R || !wrap) return;

    wrap.innerHTML = D.order.map(function (id) { return R.card(id); }).join('');
    if (tables) tables.innerHTML = D.order.map(function (id) { return R.table(id); }).join('');

    // 요금 카드로 바로 들어온 주소(#price-suite 등)는 카드가 그려진 뒤 그 위치로 이동
    var h = decodeURIComponent(location.hash.slice(1));
    if (/^price-/.test(h) && document.getElementById(h)) {
      requestAnimationFrame(function () { document.getElementById(h).scrollIntoView({ block: 'start' }); });
    }
  }

  /* 6. 푸터 연도 */
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
