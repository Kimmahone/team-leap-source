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
    "            '<div class=\"news-card-desc\">' + esc(news.description) + '</div>' +\n",
    "            '<div class=\"news-card-desc\">' + esc(news.description) + '</div>' +\n            (news.license === 'KOGL-1' ? '<div class=\"map-note\">공공누리 제1유형' + (news.originalTitle !== news.title ? ' · 원제 ' + esc(news.originalTitle) : ' · 출처표시') + '</div>' : '') +\n"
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
const fs = require('node:fs');
const path = require('node:path');
function statusData(){
  const file=path.join(__dirname,'.policy-check.json');
  return fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
}
function dateString(ms){return new Date(ms+9*3600000).toISOString().slice(0,10);}
function inPeriod(pubDate,days,now=Date.now()){
  if(!days)return true;
  const day=String(pubDate).slice(0,10);
  return day>=dateString(now-(days-1)*86400000)&&day<=dateString(now);
}
function collectionNotice(state,rows,now=Date.now()){
  const recent=rows.filter(r=>inPeriod(r.pubDate,7,now)).length;
  const tail=recent?'최근 7일 수록 자료 '+recent+'건':'최근 7일 새로 발표된 수록 자료가 없습니다. 이전 자료는 계속 볼 수 있습니다.';
  if(!state)return '<div class="news-stale">수록 자료 기준 · '+tail+'</div>';
  const delay=state.day<dateString(now-2*86400000);
  const warn=delay||state.failed.length;
  const lead=delay?'자동 확인 지연 · 마지막 시도 '+state.day:
    state.failed.length?state.day+' 확인 지연 · '+state.failed.join(', ')+' 확인 불가. 확인된 자료만 표시합니다.':
    state.day+' 공식 발표 목록 확인 완료'+(state.added?' · 신규 수록 '+state.added+'건':'');
  return '<div class="news-stale'+(warn?' news-stale-hard':'')+'"'+(warn?'':' style="background:var(--card);border-color:var(--line);color:var(--ink)"')+'><b>'+lead+'</b> · '+tail+'</div>';
}
module.exports = function policyLabels(html,state=statusData()) {
  for (const [before,after] of edits) {
    if (!before || !html.includes(before) || html.indexOf(before)!==html.lastIndexOf(before)) throw Error('공식 정책자료 표시 위치를 찾지 못했습니다.');
    html=html.replace(before,()=>after);
  }
  // On the news page keep the tools in normal flow so wrapping never covers the heading.
  html=html.replace('</style>', '@media screen and (min-width:721px){.main:has(> #view-news:not([hidden])) > .top-tools{position:static;flex-wrap:wrap;justify-content:flex-end;margin-bottom:16px}}\n</style>');
  const start=html.indexOf('  function newsStaleDays() {');
  const end=html.indexOf('  window.dashboardNewsExport =',start);
  const filter=html.indexOf('  function withinDays(pubDate, days) {');
  const next=html.indexOf('  function withinTopic(',filter);
  if(start<0||end<0||filter<0||next<0||!(filter<next&&next<start&&start<end))throw Error('뉴스 기간 또는 상태 표시 위치 변경');
  if(state && (!/^\d{4}-\d\d-\d\d$/.test(state.day)||!Number.isInteger(state.added)||!Array.isArray(state.failed)||!state.failed.every(x=>/^(교육부|농림축산식품부|보건복지부) (목록|상세)$/.test(x))))throw Error('상태값 확인 필요');
  html=html.slice(0,filter)+[dateString,inPeriod,collectionNotice].join('\n')+
       '\n  function withinDays(pubDate,days){return inPeriod(pubDate,days);}\n'+html.slice(next,start)+
       '  function newsStaleNote(){return collectionNotice('+JSON.stringify(state)+',NEWS_ALL);}\n'+html.slice(end);
  html=html.replace('최신 뉴스·이슈 분석·이슈페이퍼 세 갈래입니다.','공식 정책자료·이슈 분석·이슈페이퍼를 볼 수 있습니다.')
    .replace('선택한 기간·주제에 해당하는 기사가 없습니다.', '선택한 기간과 주제에 맞는 공식 자료가 없습니다.')
    .replace('수집한 기사를 세어 만든 최근 30일 분석·최근 7일 요약','공식 자료가 있는 기간만 발행 · 30일 분석과 7일 요약')
    .replace('제목·날짜·출처·원문 링크와 자체 요약을 싣습니다.', '발표 기관과 날짜, 원문 링크, 자체 요약 또는 주제 안내를 싣습니다.');
  if(!/^<!doctype html>/i.test(html.trimStart())||html.indexOf('news.license')<html.indexOf('class="news-card-desc"'))throw Error('출처 표기 위치 오류');
  return html;
};

module.exports.collectionNotice=collectionNotice;
module.exports.inPeriod=inPeriod;
