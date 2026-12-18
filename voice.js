/* =========================================================
   고객의 소리(voice.html) 접수 폼
   - 접수 내용은 홈페이지에 공개되지 않습니다. Netlify 관리자 화면(Forms)에서 관리자만 봅니다.
   - '접수 완료'는 실제 접수가 연결되어 있고(FORM_CONNECTED = true), 서버가 받았다고 답했을 때만 표시합니다.
     연결 전에는 접수 완료를 표시하지 않고, 카카오톡·전화로 보내는 방법을 안내합니다.

   ▶ 실제 접수 연결 방법 (Netlify Forms, 관리자가 한 번만)
     1) Netlify 사이트 화면 → Forms(양식) 메뉴 → 'Enable form detection'(양식 감지 켜기)
     2) homepage 폴더를 다시 올림 (그래야 Netlify가 voice.html의 양식을 찾아냄)
     3) Forms 메뉴에 'voice' 양식이 보이면, 아래 FORM_CONNECTED 를 true 로 바꾸고 폴더를 한 번 더 올림
     4) 직접 시험 접수를 한 번 해 보고, Forms 메뉴에 들어온 것을 확인
     5) (권장) Forms → Form notifications 에서 새 접수가 오면 관리자 이메일로 알림 받기 설정
   ========================================================= */
(function () {
  'use strict';

  var FORM_CONNECTED = false; // 확인 필요: 위 1)~4)를 마친 뒤에만 true 로 바꿉니다

  var form = document.getElementById('voice-form');
  if (!form) return;
  form.noValidate = true; // 안내 문구는 아래에서 직접 보여 줌 (스크립트가 꺼진 브라우저는 기본 검사 사용)
  var status = document.getElementById('voice-status');
  var submitBtn = document.getElementById('voice-submit');
  var textArea = form.querySelector('[name="message"]');
  var counter = document.getElementById('voice-count');
  var MAX = 2000;

  if (textArea && counter) {
    var upd = function () { counter.textContent = textArea.value.length + ' / ' + MAX + '자'; };
    textArea.addEventListener('input', upd); upd();
  }

  // 휴대폰 번호: 숫자만 남기고 010-1234-5678 모양으로
  var tel = form.querySelector('[name="phone"]');
  if (tel) tel.addEventListener('blur', function () {
    var d = tel.value.replace(/\D/g, '');
    if (/^01\d{8,9}$/.test(d)) tel.value = d.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3');
    else if (/^0\d{8,10}$/.test(d)) tel.value = d.replace(/^(02|0\d{2})(\d{3,4})(\d{4})$/, '$1-$2-$3');
  });

  function fieldError(name, msg) {
    var el = form.querySelector('[data-error="' + name + '"]');
    if (el) { el.textContent = msg || ''; el.hidden = !msg; }
  }

  function validate() {
    var ok = true, first = null;
    var type = form.querySelector('[name="type"]:checked');
    fieldError('type', type ? '' : '문의 유형을 골라 주세요.'); if (!type) { ok = false; first = first || form.querySelector('[name="type"]'); }
    var name = form.elements.name.value.trim();
    fieldError('name', name ? '' : '이름을 적어 주세요.'); if (!name) { ok = false; first = first || form.elements.name; }
    var digits = form.elements.phone.value.replace(/\D/g, '');
    var telOk = /^0\d{8,10}$/.test(digits);
    fieldError('phone', telOk ? '' : '연락받을 전화번호를 숫자로 적어 주세요. 예) 010-1234-5678'); if (!telOk) { ok = false; first = first || form.elements.phone; }
    var msg = form.elements.message.value.trim();
    fieldError('message', msg.length >= 5 ? '' : '내용을 5자 이상 적어 주세요.'); if (msg.length < 5) { ok = false; first = first || form.elements.message; }
    var agree = form.elements.agree.checked;
    fieldError('agree', agree ? '' : '개인정보 수집·이용에 동의해야 접수할 수 있어요.'); if (!agree) { ok = false; first = first || form.elements.agree; }
    if (first) first.focus();
    return ok;
  }

  function show(kind, html) {
    status.className = 'voice__status voice__status--' + kind;
    status.innerHTML = html;
    status.hidden = false;
    status.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  var KAKAO = 'https://pf.kakao.com/_xiGLxkn/chat';
  function fallbackHtml(title) {
    return '<p class="voice__status-title">' + title + '</p>' +
      '<p>작성하신 내용은 지워지지 않았어요. 아래 방법으로 보내 주시면 담당자가 확인합니다.</p>' +
      '<p class="voice__status-actions">' +
        '<button type="button" class="btn btn-outline btn--sm" id="voice-copy">작성한 내용 복사</button>' +
        '<a class="btn btn-outline btn--sm" href="' + KAKAO + '" target="_blank" rel="noopener">카카오톡으로 보내기</a>' +
        '<a class="btn btn-outline btn--sm" href="tel:15772123">1577-2123 전화</a>' +
      '</p>';
  }

  function summaryText() {
    var type = form.querySelector('[name="type"]:checked');
    return '[고객의 소리]\n유형: ' + (type ? type.value : '') + '\n이름: ' + form.elements.name.value.trim() +
      '\n연락처: ' + form.elements.phone.value.trim() + '\n내용: ' + form.elements.message.value.trim();
  }

  status.addEventListener('click', function (e) {
    if (e.target.id !== 'voice-copy') return;
    (window.SSP_COPY ? window.SSP_COPY(summaryText()) : Promise.reject()).then(function () {
      e.target.textContent = '복사했어요';
    }, function () { e.target.textContent = '복사하지 못했어요'; });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    status.hidden = true;
    if (form.elements['bot-field'] && form.elements['bot-field'].value) return; // 자동 등록 프로그램 차단
    if (!validate()) return;

    if (!FORM_CONNECTED) {
      show('wait', fallbackHtml('아직 홈페이지 온라인 접수가 연결되지 않았어요'));
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = '보내는 중…';
    var body = new URLSearchParams(new FormData(form)).toString();
    fetch(form.getAttribute('action') || '/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body
    }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      form.reset();
      if (counter) counter.textContent = '0 / ' + MAX + '자';
      show('ok', '<p class="voice__status-title">접수 완료</p><p>보내 주신 내용이 접수되었습니다. 담당자가 확인한 뒤 남겨 주신 연락처로 연락드립니다. 작성하신 내용과 개인정보는 홈페이지에 공개되지 않습니다.</p>');
    }).catch(function () {
      show('wait', fallbackHtml('접수가 되지 않았어요'));
    }).then(function () {
      submitBtn.disabled = false;
      submitBtn.textContent = '접수하기';
    });
  });
})();
