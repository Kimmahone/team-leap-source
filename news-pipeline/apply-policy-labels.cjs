// Generated HTML's official policy section: leave unrelated dashboard source and stats untouched.
const edits = [
  [
    "/* 최신 뉴스, 네이버 자동 분석, BIG Kinds 정밀 분석은 출처와 갱신 주기가 달라\n",
    "/* 최신 뉴스, 공식 정책자료 분석, BIG Kinds 정밀 분석은 출처와 갱신 주기가 달라\n"
  ],
  [
    "      <span class=\"desc\">최신 보도와 과거 자료를 구분해 정책 관심의 변화를 살펴봅니다</span>\n",
    "      <span class=\"desc\">재사용 조건을 확인한 공공기관 발표와 과거 별도 분석 자료를 살펴봅니다</span>\n"
  ],
  [
    "      <button type=\"button\" data-news-view=\"latest\" aria-pressed=\"true\">최신 뉴스</button>\n",
    "      <button type=\"button\" data-news-view=\"latest\" aria-pressed=\"true\">공식 정책자료</button>\n"
  ],
  [
    "        <h2>최신 뉴스 &amp; 뉴스 히스토리</h2>\n        <div class=\"news-freshness\" aria-label=\"최근 수집 기사 기준일\">\n          <span aria-hidden=\"true\"></span><small>최근 수집 기사</small><b id=\"news-asof\">확인 중</b>\n",
    "        <h2>공식 정책자료 모음</h2>\n        <div class=\"news-freshness\" aria-label=\"최근 수록 자료 기준일\">\n          <span aria-hidden=\"true\"></span><small>최근 수록 자료</small><b id=\"news-asof\">확인 중</b>\n"
  ],
  [
    "        제목 · 언론사 · 발행일 · 원문 링크 · <b>검색 API 제공 요약문</b>만 보관하고 본문은 외부 링크로 연결합니다.\n",
    "        <b>공공누리 제1유형(출처표시)</b>을 원문에서 확인한 텍스트 자료만 선별합니다. 제목·날짜·출처·원문 링크와 자체 요약을 싣습니다. 사진·첨부는 보관하지 않습니다.\n"
  ],
  [
    "        '아직 이번 주 뉴스를 싣지 않았습니다.<br>' +\n        '<span style=\"font-size:12px;\">뉴스는 <code>news-history.json</code> 을 채운 뒤 사이트를 다시 구우면 올라옵니다.</span></div>';\n",
    "        '아직 수록된 공식 정책자료가 없습니다.</div>';\n"
  ],
  [
    "            '<div class=\"news-card-date\">' + esc(dateStr) + '</div>' +\n",
    "            '<div class=\"news-card-date\">' + esc(dateStr) + (news.source ? ' · ' + esc(news.source) : '') + '</div>' +\n"
  ],
  [
    "",
    "            (news.license === 'KOGL-1' ? '<div class=\"map-note\">공공누리 제1유형 · 원제: ' + esc(news.originalTitle) + '</div>' : '') +\n"
  ],
  [
    "   최신 뉴스(news-history.json)는 매일 자동수집하고, 분석과 페이퍼는 3일마다\n   생성합니다. BIG Kinds 정밀 분석 이력과 네이버 자동 분석의 출처를 표시합니다.\n",
    "   승인된 공식 자료(news-history.json)를 바탕으로, 분석과 페이퍼는 3일마다\n   생성합니다. BIG Kinds 정밀 분석 이력과 공식 정책자료 분석의 출처를 표시합니다.\n"
  ],
  [
    "    ['기사 목록', nAsof ? nAsof + ' 까지' : '수집분', '네이버 뉴스 검색 API (자동 수집)'],\n",
    "    ['기사 목록', nAsof ? nAsof + ' 까지' : '수집분', '공공누리 제1유형을 확인한 공식 발표 (선별 수록)'],\n"
  ]
];
module.exports = function policyLabels(html) {
  for (const [before,after] of edits) {
    if (!html.includes(before)) throw Error('공식 정책자료 표시 위치를 찾지 못했습니다.');
    html=html.replace(before,()=>after);
  }
  return html;
};
