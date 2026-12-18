/* 모든 페이지 공통 — 상단 메뉴(휴대폰 펼침 메뉴), 복사 버튼, 푸터 연도 */
(function () {
  'use strict';

  /* 1. 펼침 메뉴: 좁은 화면(태블릿·휴대폰)에서 ☰ 버튼을 누르면 메뉴가 아래로 펼쳐짐 */
  var nav = document.getElementById('nav');
  var toggle = document.querySelector('.nav__toggle');
  var menu = document.getElementById('nav-menu');
  if (nav && toggle && menu) {
    var setOpen = function (open) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    };
    toggle.addEventListener('click', function () { setOpen(!nav.classList.contains('is-open')); });
    // 메뉴 안 링크를 누르면 닫힘 (같은 페이지 안 이동일 때도)
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    // Esc 키, 메뉴 바깥 누르기, 화면이 넓어지면 닫힘
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('is-open') && !nav.contains(e.target)) setOpen(false);
    });
    var wide = window.matchMedia('(min-width: 1101px)');
    var onWide = function () { if (wide.matches) setOpen(false); };
    if (wide.addEventListener) wide.addEventListener('change', onWide); else if (wide.addListener) wide.addListener(onWide);
  }

  /* 2. 복사 버튼: data-copy="복사할 글자" 를 단 버튼을 누르면 복사하고 결과를 알려 줌 */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      // 브라우저가 거절하면 예전 방식으로 한 번 더 시도
      return navigator.clipboard.writeText(text).catch(function () { return oldCopy(text); });
    }
    return oldCopy(text);
  }
  function oldCopy(text) {
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      document.body.removeChild(ta);
      if (ok) resolve(); else reject(new Error('copy failed'));
    });
  }
  window.SSP_COPY = copyText;
  [].forEach.call(document.querySelectorAll('[data-copy]'), function (btn) {
    var msg = document.getElementById(btn.getAttribute('data-copy-msg'));
    btn.addEventListener('click', function () {
      copyText(btn.getAttribute('data-copy')).then(function () {
        if (msg) msg.textContent = '주소를 복사했어요. 지도 앱이나 메시지에 붙여 넣어 쓰세요.';
      }, function () {
        if (msg) msg.textContent = '복사하지 못했어요. 주소를 길게 눌러 직접 복사해 주세요.';
      });
    });
  });

  /* 3. 푸터 연도 */
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
