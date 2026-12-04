/* Builds the public policy archive from independently reviewed, licensed metadata.
   Deliberately offline: no search API, no implicit publisher rights, no backfill
   from the former news-history.json. Review the license on each original page. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const CATALOG = path.join(__dirname, 'news-pipeline', 'public-sources.json');
const HISTORY = path.join(__dirname, 'news-history.json');
const PATHS = new Map([
  ['www.moe.go.kr', /^\/boardCnts\/view(?:Renew)?\.do$/],
  ['www.korea.kr', /^\/briefing\/(?:pressRelease|policyBriefing)View\.do$/],
  ['www.mafra.go.kr', /^\/home\/\d+\/subview\.do$/],
  ['www.gbe.kr', /^\/news\/na\/ntt\/selectNttInfo\.do$/],
  ['www.gb.go.kr', /^\/Main\/page\.do$/],
]);

function approvedRows(rows) {
  if (!Array.isArray(rows) || !rows.length) throw Error('공공자료 승인 목록이 비어 있거나 배열이 아닙니다.');
  const unique = new Set();
  return rows.map((row, i) => {
    if (!row || row.license !== 'KOGL-1') throw Error(`${i+1}번: 원문별 공공누리 제1유형 확인 필요`);
    const {title, originalTitle, description, source, link, pubDate} = row;
    if (![title, originalTitle, description, source, link, pubDate].every(v => typeof v==='string' && v.trim()===v && v)) throw Error(`${i+1}번: 필수 출처 필드 누락`);
    if (description.length > 350 || /[<>]/.test([title,originalTitle,description,source].join(' '))) throw Error(`${i+1}번: 텍스트 메타데이터만 허용`);
    const url = new URL(link);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hash || !PATHS.get(url.hostname)?.test(url.pathname)) throw Error(`${i+1}번: 허용된 공공기관의 원문 URL이 아님`);
    if (unique.has(url.href)) throw Error(`${i+1}번: 원문 링크 중복`);
    unique.add(url.href);
    if (!/^\d{4}-\d\d-\d\d$/.test(pubDate) || !Number.isFinite(Date.parse(pubDate)) || new Date(pubDate).toISOString().slice(0,10)!==pubDate) throw Error(`${i+1}번: 발행일 오류`);
    return {title, originalTitle, link:url.href, description, pubDate, source, license:row.license};
  }).sort((a,b)=>b.pubDate.localeCompare(a.pubDate)||a.link.localeCompare(b.link));
}
function fromCatalog() { return approvedRows(JSON.parse(fs.readFileSync(CATALOG,'utf8'))); }
function main() {
  const rows=fromCatalog(), next=JSON.stringify(rows,null,2)+'\n';
  if (process.argv.includes('--dry')) return console.log(`공공누리 1유형 승인 자료 ${rows.length}건 · 파일 변경 없음`);
  if (!fs.existsSync(HISTORY)||fs.readFileSync(HISTORY,'utf8')!==next) {
    const tmp=`${HISTORY}.${process.pid}.tmp`;
    fs.writeFileSync(tmp,next,{flag:'wx'});
    fs.renameSync(tmp,HISTORY);
  }
  console.log(`공공누리 1유형 승인 자료 ${rows.length}건 · 원문 링크와 출처 유지`);
}
if(require.main===module) main();
module.exports={approvedRows,fromCatalog};
