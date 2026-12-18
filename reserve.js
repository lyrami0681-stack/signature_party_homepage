/* 서초시그니처파티룸 예약 페이지 — prices.js의 요금 데이터로 예상 금액을 계산합니다.
   개인정보를 저장하거나 서버로 보내지 않습니다. '카카오톡으로 예약 신청'을 누르면
   고른 내용이 복사되고 카카오톡 채널 채팅이 새 창으로 열립니다. */
(function () {
  'use strict';
  var D = window.SSP_DATA, fmt = window.SSP_FMT;
  if (!D) return;

  var $ = function (id) { return document.getElementById(id); };
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  var state = { space: null, room: null, slot: null, options: {} };

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function won(n) { return n == null ? '문의' : fmt(n) + '원'; }

  /* ---------- 시작 공간: 주소의 ?space= 값 ---------- */
  var q = new URLSearchParams(location.search).get('space');
  state.space = D.spaces[q] ? q : D.order[0];

  /* ---------- 날짜: 오늘 이전은 고를 수 없음 ---------- */
  var today = new Date();
  var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  $('rsv-date').min = iso(today);

  /* ---------- 1. 공간 카드 ---------- */
  $('rsv-spaces').innerHTML = D.order.map(function (id) {
    var s = D.spaces[id];
    return '<label class="spacepick">' +
      '<input type="radio" name="space" value="' + id + '">' +
      '<span class="spacepick__box">' +
        '<span class="spacepick__floor">' + esc(s.floorTag) + '</span>' +
        '<span class="spacepick__name">' + esc(s.name) + '</span>' +
        '<span class="spacepick__meta">' + esc(s.area + ' · ' + s.people) + '</span>' +
        '<span class="spacepick__price">₩' + fmt(s.card.price) + (s.card.from ? ' 부터' : '') + '</span>' +
      '</span></label>';
  }).join('');

  /* ---------- 공간이 바뀌면 방·시간대·옵션을 다시 그림 ---------- */
  function setupSpace() {
    var s = D.spaces[state.space];
    document.querySelectorAll('input[name="space"]').forEach(function (r) { r.checked = (r.value === state.space); });

    // 방 (2층만)
    var roomField = $('rsv-room-field');
    if (s.rooms) {
      roomField.hidden = false;
      if (!state.room || !s.rooms.some(function (r) { return r.id === state.room; })) state.room = s.rooms[0].id;
      $('rsv-rooms').innerHTML = s.rooms.map(function (r) {
        return chip('room', r.id, r.name, r.people + '인', r.id === state.room);
      }).join('');
    } else {
      roomField.hidden = true; state.room = null;
    }

    // 시간대
    if (!s.slots.some(function (t) { return t.id === state.slot; })) state.slot = s.slots[0].id;
    $('rsv-slots').innerHTML = s.slots.map(function (t) {
      return chip('slot', t.id, t.name, t.time, t.id === state.slot);
    }).join('');

    // 시간 추가 (4층만)
    $('rsv-hours-field').hidden = !s.perHour;
    if (!s.perHour) $('rsv-hours').value = 0;

    // 인원
    var p = $('rsv-people');
    p.max = s.maxPeople;
    if (+p.value > s.maxPeople) p.value = s.maxPeople;

    // 옵션
    state.options = {};
    $('rsv-options-step').hidden = !s.options.length;
    $('rsv-last-num').textContent = s.options.length ? '5' : '4';
    renderOptions();

    history.replaceState(null, '', '?space=' + state.space);
    update();
  }

  function chip(name, value, title, sub, checked) {
    return '<label class="chip"><input type="radio" name="' + name + '" value="' + value + '"' + (checked ? ' checked' : '') + '>' +
      '<span>' + esc(title) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span></label>';
  }

  function renderOptions() {
    var s = D.spaces[state.space];
    $('rsv-options').innerHTML = s.options.map(function (o) {
      var ok = !o.rooms || o.rooms.indexOf(state.room) !== -1;
      if (!ok) state.options[o.id] = false;
      return '<label class="optpick' + (ok ? '' : ' is-disabled') + '">' +
        '<input type="checkbox" value="' + o.id + '"' + (state.options[o.id] ? ' checked' : '') + (ok ? '' : ' disabled') + '>' +
        '<span class="optpick__box" aria-hidden="true"></span>' +
        '<span class="optpick__text"><b>' + esc(o.name) + ' ' + won(o.price) + '</b><small>' + esc(o.note || '') + '</small></span>' +
        '</label>';
    }).join('');
  }

  /* ---------- 계산 ---------- */
  function dayGroup(s, dateStr) {
    if (!s.days || !dateStr) return null;
    var dow = new Date(dateStr + 'T00:00:00').getDay();
    for (var i = 0; i < s.days.length; i++) if (s.days[i].dows.indexOf(dow) !== -1) return s.days[i];
    return null;
  }

  function calc() {
    var s = D.spaces[state.space];
    var people = Math.max(1, parseInt($('rsv-people').value, 10) || 1);
    var hours = Math.max(0, parseInt($('rsv-hours').value, 10) || 0);
    var dateStr = $('rsv-date').value;
    var slot = s.slots.filter(function (t) { return t.id === state.slot; })[0];
    var room = s.rooms ? s.rooms.filter(function (r) { return r.id === state.room; })[0] : null;
    var r = { lines: [], base: null, msg: '', people: people, hours: hours, dateStr: dateStr, slot: slot, room: room, day: null };

    // 대관료
    if (state.space === 'suite') {
      r.base = s.prices[state.room][state.slot];
    } else if (state.space === 'convention') {
      r.day = dayGroup(s, dateStr);
      if (!r.day) { r.msg = '날짜를 고르면 요일별 요금이 계산돼요.'; }
      else {
        r.base = s.prices[state.slot][r.day.id];
        if (r.base == null) r.msg = '이 요일의 시간제 요금은 카카오톡으로 문의해 주세요.';
      }
    } else {
      r.base = s.prices[state.slot];
    }
    var label = (room ? room.name + ' · ' : '') + slot.name + (slot.time ? ' (' + slot.time + ')' : '') + (r.day ? ' · ' + r.day.name : '');
    r.lines.push({ name: '대관료', detail: label, amount: r.base });

    // 추가 인원
    var key = state.slot === 'flex' ? 'flex' : 'normal';
    if (s.perPerson && people > s.basePeople) {
      var n = people - s.basePeople, fee = s.perPerson[key] != null ? s.perPerson[key] : s.perPerson.normal;
      r.lines.push({ name: '추가 인원', detail: n + '명 × ' + won(fee), amount: n * fee });
    }
    // 시간 추가
    if (s.perHour && hours > 0) {
      var hf = s.perHour[key];
      r.lines.push({ name: '시간 추가', detail: hours + '시간 × ' + won(hf), amount: hours * hf });
    }
    // 옵션
    s.options.forEach(function (o) {
      if (state.options[o.id]) r.lines.push({ name: o.name, detail: '유료 옵션', amount: o.price });
    });

    r.total = r.base == null ? null : r.lines.reduce(function (a, l) { return a + (l.amount || 0); }, 0);
    return r;
  }

  /* ---------- 화면 갱신 ---------- */
  function update() {
    var s = D.spaces[state.space];
    var r = calc();

    // 날짜·인원 도움말
    $('rsv-day').textContent = r.dateStr ? DOW[new Date(r.dateStr + 'T00:00:00').getDay()] + '요일' + (r.day ? ' · ' + r.day.name + ' 요금' : '') : '';
    var ph = '';
    if (r.people > s.maxPeople) ph = '최대 ' + s.maxPeople + '인까지 이용할 수 있어요.';
    else if (r.room && r.people > r.room.people) ph = r.room.name + '은 ' + r.room.people + '인 방이에요. 인원이 많으면 더 큰 방이나 전체 대관을 골라 주세요.';
    else if (s.basePeople) ph = '기준 ' + s.basePeople + '인, 최대 ' + s.maxPeople + '인';
    else ph = s.people;
    $('rsv-people-help').textContent = ph;
    if (s.perHour) $('rsv-hours-help').textContent = '1시간 추가 ' + won(s.perHour[state.slot === 'flex' ? 'flex' : 'normal']);

    // 요약
    $('sum-space').textContent = s.floor + ' ' + s.name;
    $('sum-lines').innerHTML = r.lines.map(function (l) {
      return '<div><dt>' + esc(l.name) + '<small>' + esc(l.detail) + '</small></dt><dd>' + (l.amount == null ? '-' : won(l.amount)) + '</dd></div>';
    }).join('');
    $('sum-total').textContent = r.total == null ? '-' : won(r.total);
    $('sum-deposit').textContent = won(D.deposit);
    $('sum-pay').textContent = r.total == null ? '-' : won(r.total + D.deposit);
    $('sum-msg').textContent = r.msg;
    $('sum-copied').hidden = true;
  }

  /* ---------- 카카오톡으로 보낼 글 ---------- */
  function message() {
    var s = D.spaces[state.space], r = calc();
    var t = ['[서초시그니처파티룸 예약 신청]',
      '공간: ' + s.floor + ' ' + s.name,
      r.room ? '방: ' + r.room.name : null,
      '시간대: ' + r.slot.name + (r.slot.time ? ' (' + r.slot.time + ')' : ''),
      '날짜: ' + (r.dateStr ? r.dateStr + ' (' + DOW[new Date(r.dateStr + 'T00:00:00').getDay()] + ')' : '미정'),
      '인원: ' + r.people + '명',
      r.hours ? '시간 추가: ' + r.hours + '시간' : null];
    var opts = s.options.filter(function (o) { return state.options[o.id]; }).map(function (o) { return o.name; });
    if (opts.length) t.push('옵션: ' + opts.join(', '));
    t.push('예상 대관료: ' + (r.total == null ? '문의' : won(r.total)));
    t.push('청소 보증금: ' + won(D.deposit) + ' (이용 후 환불)');
    var note = $('rsv-note').value.trim();
    if (note) t.push('요청사항: ' + note);
    return t.filter(Boolean).join('\n');
  }

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (ok, fail) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? ok() : fail(); } catch (e) { fail(e); }
      document.body.removeChild(ta);
    });
  }

  $('rsv-send').addEventListener('click', function () {
    var win = window.open(D.kakao, '_blank');
    if (win) win.opener = null;
    copy(message()).then(function () {
      $('sum-copied').textContent = '예약 내용이 복사되었어요. 열린 카카오톡 채팅창에 붙여 넣어 보내 주세요.';
      $('sum-copied').hidden = false;
    }, function () {
      $('sum-copied').textContent = '자동 복사가 되지 않았어요. 카카오톡 채팅창에 공간·날짜·시간대·인원을 적어 보내 주세요.';
      $('sum-copied').hidden = false;
    });
    if (!win) location.href = D.kakao;
  });

  /* ---------- 입력 연결 ---------- */
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.name === 'space') { state.space = t.value; setupSpace(); return; }
    if (t.name === 'room') { state.room = t.value; renderOptions(); }
    if (t.name === 'slot') { state.slot = t.value; }
    if (t.closest && t.closest('#rsv-options')) { state.options[t.value] = t.checked; }
    update();
  });
  ['rsv-date', 'rsv-people', 'rsv-hours', 'rsv-note'].forEach(function (id) { $(id).addEventListener('input', update); });
  document.querySelectorAll('.stepper__btn').forEach(function (b) {
    b.addEventListener('click', function () {
      var input = $(b.dataset.target || 'rsv-people');
      var v = (parseInt(input.value, 10) || 0) + (+b.dataset.step);
      var min = +input.min || 0, max = input.max ? +input.max : 999;
      input.value = Math.min(max, Math.max(min, v));
      update();
    });
  });

  $('year').textContent = today.getFullYear();
  setupSpace();
})();
