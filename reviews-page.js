/* 후기 페이지(reviews.html) — reviews.js의 후기 중 관리자가 확인한(checked: true) 것만 보여 줌 */
(function () {
  'use strict';

  var box = document.getElementById('reviews-list');
  if (!box) return;
  var tabsBox = document.getElementById('reviews-tabs');
  var esc = (window.SSP_RENDER && window.SSP_RENDER.esc) || function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var SPACES = { suite: '2층 시그니처 스위트', convention: '4층 시그니처 컨벤션', rooftop: '6층 시그니처 루프탑' };

  /* 이름 가리기: 김민지 → 김*지 / 이수 → 이* / 남궁민수 → 남**수 / 한 글자 → * */
  function maskName(name) {
    var n = String(name || '').trim();
    if (!n) return '고객';
    var chars = Array.from(n);
    if (chars.length === 1) return '*';
    if (chars.length === 2) return chars[0] + '*';
    return chars[0] + chars.slice(1, -1).map(function () { return '*'; }).join('') + chars[chars.length - 1];
  }

  function fmtDate(d) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d || ''));
    return m ? m[1] + '.' + m[2] + '.' + m[3] : '';
  }

  var all = (window.SSP_REVIEWS || []).filter(function (r) {
    return r && r.checked === true && String(r.text || '').trim();
  }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });

  if (!all.length) {
    box.innerHTML =
      '<div class="rv-empty">' +
        '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H8l-4 4z"/><path d="M8 10h8M8 13h5"/></svg>' +
        '<p class="rv-empty__title">고객 후기를 준비 중입니다</p>' +
        '<p class="rv-empty__text">실제로 이용하신 고객님의 후기를 확인한 뒤 이곳에 차례로 올릴 예정입니다.</p>' +
      '</div>';
    if (tabsBox) tabsBox.hidden = true;
    return;
  }

  var current = 'all';

  function card(r) {
    var space = SPACES[r.space] || '';
    var where = [space, r.space === 'suite' ? r.room : ''].filter(Boolean).join(' · ');
    var photos = (r.photos || []).filter(Boolean);
    return '<article class="rv-card">' +
      '<header class="rv-card__head">' +
        (where ? '<p class="rv-card__space">' + esc(where) + '</p>' : '') +
        '<p class="rv-card__meta"><span>' + esc(maskName(r.name)) + ' 고객님</span>' +
          (fmtDate(r.date) ? '<time datetime="' + esc(r.date) + '">' + fmtDate(r.date) + '</time>' : '') + '</p>' +
      '</header>' +
      '<p class="rv-card__text">' + esc(r.text).replace(/\n/g, '<br>') + '</p>' +
      (photos.length ? '<div class="rv-card__photos">' + photos.map(function (src, i) {
        return '<a href="' + esc(src) + '" target="_blank" rel="noopener" aria-label="후기 사진 ' + (i + 1) + ' 크게 보기 (새 창)">' +
          '<img src="' + esc(src) + '" alt="고객이 보낸 후기 사진 ' + (i + 1) + '" loading="lazy" onerror="this.parentNode.remove()"></a>';
      }).join('') + '</div>' : '') +
    '</article>';
  }

  function render() {
    var list = all.filter(function (r) { return current === 'all' || r.space === current; });
    box.innerHTML = list.length ? list.map(card).join('')
      : '<div class="rv-empty rv-empty--small"><p class="rv-empty__text">이 공간의 후기는 아직 없습니다.</p></div>';
  }

  // 공간별 보기 버튼: 후기가 있는 공간만
  if (tabsBox) {
    var keys = ['all'].concat(Object.keys(SPACES).filter(function (k) { return all.some(function (r) { return r.space === k; }); }));
    tabsBox.innerHTML = keys.map(function (k) {
      var n = k === 'all' ? all.length : all.filter(function (r) { return r.space === k; }).length;
      var label = k === 'all' ? '전체' : SPACES[k].replace(' 시그니처', '');
      return '<button type="button" class="dgal__tab" data-k="' + k + '" aria-pressed="' + (k === current) + '">' + label + ' <small>' + n + '</small></button>';
    }).join('');
    tabsBox.hidden = keys.length < 3; // 한 공간 후기만 있으면 버튼 숨김
    tabsBox.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-k]');
      if (!b) return;
      current = b.getAttribute('data-k');
      [].forEach.call(tabsBox.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      render();
    });
  }
  render();
})();
