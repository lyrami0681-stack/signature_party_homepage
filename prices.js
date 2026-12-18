/* =========================================================
   서초시그니처파티룸 요금 데이터 — 요금은 이 파일 한 곳에서만 고칩니다.
   첫 페이지의 요금 카드·전체 요금표와 예약 페이지의 금액 계산이 모두 이 데이터를 씁니다.
   출처: 이전 홈페이지 요금 표 (참고 자료로만 사용)
   확인 필요: 공개 전 회사 담당자가 금액·시간대를 한 번 더 확인 (특히 4층 금·토 시간제 '문의', 4층 '낮 1시간 추가' 표기)
   금액 단위: 원. null = 요금표에 '문의'로 표시된 칸
   ========================================================= */
window.SSP_DATA = {
  deposit: 100000,                                  // 모든 공간 청소 보증금 (이용 후 시설 확인을 거쳐 환불)
  kakao: 'https://pf.kakao.com/_xiGLxkn/chat',
  phone: '1577-2123',

  spaces: {
    /* ---------- 2층 ---------- */
    suite: {
      floor: '2층', floorTag: '2F', name: '시그니처 스위트', label: '2층 파티룸',
      area: '13평', people: '6~12인 기준, 최대 20인', maxPeople: 20,
      card: {
        price: 90000, from: true,
        basis: '3시간 기준 · 그린룸(6인)',
        breakdownTitle: '방별 3시간 요금',
        breakdownNote: '모닝·낮·저녁·12시간 요금은 전체 요금표에서 확인하세요.'
      },
      features: ['그린룸 · 우드룸 · 블랙룸, 전체 대관 가능', '각 방 98인치 모니터', '프라이빗 단독 이용', '라운지형 파티 공간'],
      rooms: [
        { id: 'green', name: '그린룸', people: 6 },
        { id: 'wood',  name: '우드룸', people: 10 },
        { id: 'black', name: '블랙룸', people: 12 },
        { id: 'all',   name: '전체 대관', people: 20 }
      ],
      slots: [
        { id: '3h',      name: '3시간',  time: '' },
        { id: 'morning', name: '모닝',   time: '8~12시' },
        { id: 'day',     name: '낮',     time: '12~18시' },
        { id: 'evening', name: '저녁',   time: '18~24시' },
        { id: '12h',     name: '12시간', time: '' }
      ],
      prices: {                                     // prices[방][시간대]
        green: { '3h': 90000,  morning: 100000, day: 150000, evening: 150000, '12h': 300000 },
        wood:  { '3h': 120000, morning: 150000, day: 200000, evening: 200000, '12h': 400000 },
        black: { '3h': 150000, morning: 170000, day: 250000, evening: 250000, '12h': 500000 },
        all:   { '3h': 300000, morning: 350000, day: 400000, evening: 500000, '12h': 800000 }
      },
      options: [
        { id: 'jacuzzi', name: '자쿠지', price: 50000, rooms: ['green', 'black'], note: '그린룸·블랙룸 이용 시' }
      ]
    },

    /* ---------- 4층 ---------- */
    convention: {
      floor: '4층', floorTag: '4F', name: '시그니처 컨벤션', label: '4층 컨벤션',
      area: '55평', people: '15인 기준, 최대 60인', maxPeople: 60, basePeople: 15,
      card: {
        price: 350000, from: true,
        basis: '기본 6시간 · 월~목 오전·낮 기준',
        sub: '시간제(기본 3시간) 이용 가능',
        breakdownTitle: '요일별 6시간 요금',
        breakdownNote: '오전 9~15시 · 낮 12~18시 · 밤 18~24시'
      },
      features: ['200인치 LED 스크린', '음향·마이크 사용 가능', '넓은 테이블 세팅 가능', '세미나·강의·연회·북콘서트'],
      days: [
        { id: 'weekday', name: '월~목', dows: [1, 2, 3, 4] },
        { id: 'fri',     name: '금',    dows: [5] },
        { id: 'sat',     name: '토',    dows: [6] },
        { id: 'sun',     name: '일',    dows: [0] }
      ],
      slots: [
        { id: 'am',    name: '오전',   time: '9~15시, 6시간' },
        { id: 'day',   name: '낮',     time: '12~18시, 6시간' },
        { id: 'night', name: '밤',     time: '18~24시, 6시간' },
        { id: 'flex',  name: '시간제', time: '기본 3시간' }
      ],
      prices: {                                     // prices[시간대][요일]
        am:    { weekday: 350000, fri: 350000, sat: 400000, sun: 400000 },
        day:   { weekday: 350000, fri: 400000, sat: 450000, sun: 400000 },
        night: { weekday: 450000, fri: 500000, sat: 550000, sun: 500000 },
        flex:  { weekday: 300000, fri: null,   sat: null,   sun: 400000 }
      },
      perPerson: { normal: 10000, flex: 20000 },     // 기준 인원 초과 1인당
      perHour:   { normal: 50000, flex: 100000 },    // 1시간 추가
      options: []
    },

    /* ---------- 6층 ---------- */
    rooftop: {
      floor: '6층', floorTag: '6F', name: '시그니처 루프탑', label: '6층 루프탑',
      area: '40평', people: '6인 기준, 최대 30인', maxPeople: 30, basePeople: 6,
      card: {
        price: 200000, from: true,
        basis: '데이(11~17시) 또는 밤(18~24시) 기준',
        breakdownTitle: '시간대별 요금',
        breakdownNote: ''
      },
      features: ['루프탑 단독 대관', '반려견과 함께 이용 가능', '포토존·바비큐 파티·카페 행사', '도심 야외 파티 공간'],
      slots: [
        { id: 'day',      name: '데이',   time: '11~17시' },
        { id: 'night',    name: '밤',     time: '18~24시' },
        { id: 'allnight', name: '올나잇', time: '19시~다음 날 8시' }
      ],
      prices: { day: 200000, night: 200000, allnight: 300000 },
      perPerson: { normal: 15000 },
      options: [
        { id: 'bbq',  name: '바비큐', price: 50000, note: '숯, 장작, 토치, 그릴, 집게, 가위, 일회용품 제공' },
        { id: 'room', name: '룸',     price: 50000, note: '80인치 모니터, 냉난방기, 소파, 컴퓨터 제공' }
      ]
    }
  },

  order: ['suite', 'convention', 'rooftop']
};

/* 공통 도우미 */
window.SSP_FMT = function (n) { return n == null ? '문의' : n.toLocaleString('ko-KR'); };

/* 요금 카드·요금표 그리기 — 첫 페이지와 공간 상세 페이지가 같은 모양을 씁니다 */
window.SSP_RENDER = (function () {
  var D = window.SSP_DATA, fmt = window.SSP_FMT;
  var CHECK = '<svg class="pcard__check" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var PLUS = '<svg class="pcard__plus" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg>';
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function won(n) { return n == null ? '문의' : fmt(n) + '원'; }
  function row(label, value) { return '<li><span>' + esc(label) + '</span><b>' + esc(value) + '</b></li>'; }

  function breakdown(id, s) {
    var items = '';
    if (id === 'suite') {
      s.rooms.forEach(function (r) { items += row(r.name + ' · ' + r.people + '인', won(s.prices[r.id]['3h'])); });
    } else if (id === 'convention') {
      s.days.forEach(function (d) {
        var vals = ['am', 'day', 'night'].map(function (k) { return s.prices[k][d.id]; }).filter(function (v) { return v != null; });
        items += row(d.name, vals.length ? fmt(Math.min.apply(null, vals)) + '원부터' : '문의');
      });
    } else {
      s.slots.forEach(function (t) { items += row(t.name + ' ' + t.time, won(s.prices[t.id])); });
    }
    var note = s.card.breakdownNote;
    if (id === 'convention') {
      var f = s.prices.flex, parts = [];
      s.days.forEach(function (d) { parts.push(d.name + ' ' + won(f[d.id])); });
      note = '시간제(기본 3시간): ' + parts.join(' · ') + '<br>' + esc(note);
    } else { note = esc(note); }
    return '<p class="pcard__label">' + esc(s.card.breakdownTitle) + '</p><ul class="pcard__rows">' + items + '</ul>' +
      (note ? '<p class="pcard__note">' + note + '</p>' : '');
  }

  function extras(s) {
    var list = [];
    if (s.perPerson) {
      list.push('기준 ' + s.basePeople + '인 초과 1인당 ' + won(s.perPerson.normal) + (s.perPerson.flex ? ' (시간제 ' + won(s.perPerson.flex) + ')' : ''));
    }
    if (s.perHour) {
      list.push('1시간 추가 ' + won(s.perHour.normal) + (s.perHour.flex ? ' (시간제 ' + won(s.perHour.flex) + ')' : ''));
    }
    s.options.forEach(function (o) { list.push(o.name + ' ' + won(o.price) + (o.note && o.rooms ? ' (' + o.note + ')' : '')); });
    list.push('청소 보증금 ' + won(D.deposit) + ' (이용 후 환불)');
    return '<p class="pcard__label">추가 요금 · 별도 비용</p><ul class="pcard__extras">' +
      list.map(function (t) { return '<li>' + PLUS + '<span>' + esc(t) + '</span></li>'; }).join('') + '</ul>';
  }

  // 요금 카드 1장 (idPrefix: 카드 id 앞부분, 기본 'price-')
  function card(id, idPrefix) {
    var s = D.spaces[id], c = s.card;
    return '<article class="pcard" id="' + (idPrefix == null ? 'price-' : idPrefix) + id + '">' +
      '<div class="pcard__head"><p class="pcard__floor">' + esc(s.floorTag) + ' · ' + esc(s.floor) + '</p><h3 class="pcard__name">' + esc(s.name) + '</h3></div>' +
      '<p class="pcard__price"><span class="pcard__won">₩</span>' + fmt(c.price) + (c.from ? '<span class="pcard__from">부터</span>' : '') + '</p>' +
      '<div class="pcard__basis"><p>' + esc(c.basis) + '</p>' + (c.sub ? '<p>' + esc(c.sub) + '</p>' : '') + '</div>' +
      '<div class="pcard__break">' + breakdown(id, s) + '</div>' +
      '<ul class="pcard__feats">' + s.features.map(function (f) { return '<li>' + CHECK + '<span>' + esc(f) + '</span></li>'; }).join('') + '</ul>' +
      '<div class="pcard__extra">' + extras(s) + '</div>' +
      '<a class="pcard__btn" href="reserve.html?space=' + id + '">예약하기</a>' +
      '</article>';
  }

  // 시간대별 전체 요금표 1개 (withTitle: 표 위에 공간 이름 표시)
  function table(id, withTitle) {
    var s = D.spaces[id], t = '';
    if (id === 'suite') {
      t = '<thead><tr><th scope="col">방</th>' + s.slots.map(function (x) { return '<th scope="col">' + esc(x.name) + (x.time ? '<small>' + esc(x.time) + '</small>' : '') + '</th>'; }).join('') + '</tr></thead><tbody>' +
        s.rooms.map(function (r) { return '<tr><th scope="row">' + esc(r.name) + ' <small>' + r.people + '인</small></th>' + s.slots.map(function (x) { return '<td>' + fmt(s.prices[r.id][x.id]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody>';
    } else if (id === 'convention') {
      t = '<thead><tr><th scope="col">시간대</th>' + s.days.map(function (d) { return '<th scope="col">' + esc(d.name) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        s.slots.map(function (x) { return '<tr><th scope="row">' + esc(x.name) + ' <small>' + esc(x.time) + '</small></th>' + s.days.map(function (d) { return '<td>' + fmt(s.prices[x.id][d.id]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody>';
    } else {
      t = '<thead><tr><th scope="col">시간대</th><th scope="col">요금</th></tr></thead><tbody>' +
        s.slots.map(function (x) { return '<tr><th scope="row">' + esc(x.name) + ' <small>' + esc(x.time) + '</small></th><td>' + fmt(s.prices[x.id]) + '</td></tr>'; }).join('') + '</tbody>';
    }
    return (withTitle === false ? '' : '<h3 class="ptable__title">' + esc(s.floor + ' ' + s.name) + '</h3>') +
      '<div class="table-scroll"><table class="ptable' + (id === 'rooftop' ? ' ptable--sm' : '') + '"><caption class="sr-only">' + esc(s.floor + ' ' + s.name) + ' 요금 (단위: 원)</caption>' + t + '</table></div>';
  }

  return { card: card, table: table, esc: esc };
})();
