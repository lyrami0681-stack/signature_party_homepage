/* 공간 상세 페이지(2층·4층·6층) — 대표 사진, 갤러리, 요금
   사진 목록: space-images.js / 요금: prices.js  (이 파일은 고칠 필요 없음) */
(function () {
  'use strict';

  var id = document.body.getAttribute('data-space');
  var D = window.SSP_DATA, R = window.SSP_RENDER;
  var IMGS = (window.SSP_IMAGES && window.SSP_IMAGES[id]) || [];
  var space = D && D.spaces[id];
  if (!space) return;

  var CAMERA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
  function esc(s) { return R ? R.esc(s) : String(s); }
  function placeholder(small) {
    return '<div class="ph ph--gray"><span class="ph__label' + (small ? ' ph__label--sm' : '') + '">' + CAMERA + '공간 사진 준비 중</span></div>';
  }

  /* 사진이 깨지면 목록에서 빼고 다시 그림 → 깨진 이미지·작동하지 않는 버튼이 남지 않음
     all: 이 층의 전체 사진 / photos: 지금 갤러리에 보이는 사진 (룸 탭으로 고른 것) */
  var all = IMGS.slice();
  var room = '';                       // '' = 전체
  var photos = all;
  function applyRoom() {
    photos = room ? all.filter(function (p) { return p.room === room; }) : all;
    if (!photos.length) { room = ''; photos = all; }
  }
  function drop(src) {
    all = all.filter(function (p) { return p.src !== src; });
    applyRoom();
    renderHero();
    renderGallery();
  }

  /* 사진 위 표시: 방 이름 · 연출 이미지 */
  function tag(p) { return [p.room, p.staged ? '연출 이미지' : ''].filter(Boolean).join(' · '); }

  /* 룸 구분: space-images.js에서 사진에 room이 적힌 경우에만 탭이 나타남 (2층 그린룸·우드룸·블랙룸 등) */
  function roomTabs() {
    var order = (space.rooms || []).map(function (r) { return r.name; });
    var names = [];
    all.forEach(function (p) { if (p.room && names.indexOf(p.room) < 0) names.push(p.room); });
    if (!names.length) return '';
    names.sort(function (a, b) {
      var ia = order.indexOf(a), ib = order.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    function tab(value, label, count) {
      return '<button type="button" class="dgal__tab" data-room="' + esc(value) + '" aria-pressed="' + (room === value) + '">' +
        esc(label) + ' <small>' + count + '</small></button>';
    }
    return '<div class="dgal__tabs" role="group" aria-label="룸별 사진 보기">' + tab('', '전체', all.length) +
      names.map(function (n) { return tab(n, n, all.filter(function (p) { return p.room === n; }).length); }).join('') + '</div>';
  }

  /* 1. 상단 대표 사진 (전체 사진 중 첫 번째) */
  var heroFrame = document.getElementById('dhero-frame');
  function renderHero() {
    if (!heroFrame) return;
    var p = all[0];
    heroFrame.classList.remove('is-loaded');
    if (!p) { heroFrame.innerHTML = placeholder(); return; }
    heroFrame.innerHTML = '<img src="' + esc(p.src) + '" alt="' + esc(p.alt) + '" fetchpriority="high">' + placeholder();
    var img = heroFrame.querySelector('img');
    img.onload = function () { heroFrame.classList.add('is-loaded'); };
    img.onerror = function () { drop(p.src); };
  }

  /* 2. 갤러리: 큰 사진 + 작은 썸네일 */
  var gal = document.getElementById('dgal');
  var cur = 0;

  function renderGallery() {
    if (!gal) return;
    if (!photos.length) {
      gal.className = 'dgal dgal--empty';
      gal.innerHTML = '<div class="frame dgal__main">' + placeholder() + '</div>' +
        '<p class="dgal__empty">이 층의 실제 공간 사진을 준비하고 있어요. 공간 구성은 위의 안내와 요금을 참고해 주세요.</p>';
      return;
    }
    cur = Math.min(cur, photos.length - 1);
    var many = photos.length > 1;
    gal.className = 'dgal' + (many ? '' : ' dgal--single');
    gal.innerHTML = roomTabs() +
      '<div class="dgal__stage">' +
        '<p class="dgal__room" id="dgal-room"' + (tag(photos[cur]) ? '>' + esc(tag(photos[cur])) : ' hidden>') + '</p>' +
        '<button type="button" class="dgal__main frame" id="dgal-main" aria-label="사진 크게 보기">' +
          '<img src="' + esc(photos[cur].src) + '" alt="' + esc(photos[cur].alt) + '" loading="lazy">' +
          '<span class="dgal__zoom" aria-hidden="true"><svg class="ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5M11 8v6M8 11h6"/></svg></span>' +
        '</button>' +
        (many ? '<button type="button" class="dgal__arrow dgal__arrow--prev" aria-label="이전 사진"><svg class="ico" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>' +
                '<button type="button" class="dgal__arrow dgal__arrow--next" aria-label="다음 사진"><svg class="ico" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>' +
                '<p class="dgal__count" aria-live="polite"><span id="dgal-n">' + (cur + 1) + '</span> / ' + photos.length + '</p>' : '') +
      '</div>' +
      (many ? '<ul class="dgal__thumbs">' + photos.map(function (p, i) {
        return '<li><button type="button" class="dgal__thumb frame" data-i="' + i + '" aria-label="' + (i + 1) + '번째 사진 보기"' + (i === cur ? ' aria-current="true"' : '') + '>' +
          '<img src="' + esc(p.src) + '" alt="" loading="lazy">' + (p.staged ? '<span class="dgal__thumb-tag">연출</span>' : '') + '</button></li>';
      }).join('') + '</ul>' : '') +
      (all.some(function (p) { return p.staged; }) ? '<p class="dgal__note">\'연출 이미지\' 표시가 있는 사진은 꾸미거나 보정한 이미지로, 실제 모습과 다를 수 있어요.</p>' : '');

    var main = document.getElementById('dgal-main');
    var mainImg = main.querySelector('img');
    mainImg.onload = function () { main.classList.add('is-loaded'); };
    mainImg.onerror = function () { drop(photos[cur].src); };
    if (mainImg.complete && mainImg.naturalWidth) main.classList.add('is-loaded');
    main.addEventListener('click', function () { openLb(cur); });

    gal.querySelectorAll('.dgal__thumb').forEach(function (t) {
      var ti = t.querySelector('img');
      ti.onload = function () { t.classList.add('is-loaded'); };
      if (ti.complete && ti.naturalWidth) t.classList.add('is-loaded');
      t.addEventListener('click', function () { select(+t.getAttribute('data-i')); });
    });
    var prev = gal.querySelector('.dgal__arrow--prev'), next = gal.querySelector('.dgal__arrow--next');
    if (prev) prev.addEventListener('click', function () { select(cur - 1); });
    if (next) next.addEventListener('click', function () { select(cur + 1); });
    if (many) swipe(main, function (dir) { select(cur + dir); });

    gal.querySelectorAll('.dgal__tab').forEach(function (b) {
      b.addEventListener('click', function () {
        room = b.getAttribute('data-room');
        cur = 0;
        applyRoom();
        renderGallery();
        var t = gal.querySelector('.dgal__tab[aria-pressed="true"]');
        if (t) t.focus();
      });
    });
  }

  function select(i) {
    cur = (i + photos.length) % photos.length;
    var main = document.getElementById('dgal-main');
    if (!main) return;
    var img = main.querySelector('img');
    main.classList.remove('is-loaded');
    img.src = photos[cur].src;
    img.alt = photos[cur].alt;
    if (img.complete && img.naturalWidth) main.classList.add('is-loaded');
    var n = document.getElementById('dgal-n');
    if (n) n.textContent = cur + 1;
    var rl = document.getElementById('dgal-room');
    if (rl) { rl.textContent = tag(photos[cur]); rl.hidden = !tag(photos[cur]); }
    gal.querySelectorAll('.dgal__thumb').forEach(function (t, k) {
      if (k === cur) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
    });
  }

  /* 휴대폰: 좌우로 밀어서 넘기기 */
  function swipe(el, fn) {
    var sx = null, sy = null;
    el.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    el.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { el._swiped = true; fn(dx < 0 ? 1 : -1); setTimeout(function () { el._swiped = false; }, 350); }
      sx = sy = null;
    });
    // 밀어서 넘긴 직후의 '눌림'은 확대 보기로 처리하지 않음
    el.addEventListener('click', function (e) { if (el._swiped) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  }

  /* 3. 크게 보기 (이전·다음, 키보드 ←/→/Esc, 휴대폰은 밀어서 넘김) */
  var lb = document.getElementById('dlb');
  var lbImg = document.getElementById('dlb-img');
  var lbCount = document.getElementById('dlb-count');
  var lbPrev = document.getElementById('dlb-prev');
  var lbNext = document.getElementById('dlb-next');

  function lbShow(i) {
    cur = (i + photos.length) % photos.length;
    lbImg.src = photos[cur].src;
    lbImg.alt = photos[cur].alt;
    var many = photos.length > 1;
    lbPrev.hidden = lbNext.hidden = !many;
    lbCount.textContent = [tag(photos[cur]), many ? (cur + 1) + ' / ' + photos.length : ''].filter(Boolean).join(' · ');
  }
  function openLb(i) {
    if (!lb || typeof lb.showModal !== 'function' || !photos.length) return;
    lbShow(i);
    lb.showModal();
  }
  if (lb) {
    document.getElementById('dlb-close').addEventListener('click', function () { lb.close(); });
    lbPrev.addEventListener('click', function () { lbShow(cur - 1); });
    lbNext.addEventListener('click', function () { lbShow(cur + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
    lb.addEventListener('keydown', function (e) {
      if (photos.length < 2) return;
      if (e.key === 'ArrowLeft') lbShow(cur - 1);
      if (e.key === 'ArrowRight') lbShow(cur + 1);
    });
    swipe(lb, function (dir) { if (photos.length > 1) lbShow(cur + dir); });
    lb.addEventListener('close', function () { select(cur); });   // 닫으면 갤러리도 마지막에 본 사진으로
  }

  /* 4. 이용 요금: 첫 페이지와 같은 요금 데이터·같은 카드 */
  var pc = document.getElementById('dprice-card');
  var pt = document.getElementById('dprice-table');
  if (R) {
    if (pc) pc.innerHTML = R.card(id, 'dcard-');
    if (pt) pt.innerHTML = R.table(id, false);
  }

  renderHero();
  renderGallery();
})();
