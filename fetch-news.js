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
    if(row.auto===true && (!/^https:\/\/www\.korea\.kr\/briefing\/pressReleaseView\.do\?newsId=\d{9}$/.test(url.href)||! /^(?:교육부|농림축산식품부|보건복지부)·대한민국 정책브리핑$/.test(source)||title!==originalTitle))throw Error('자동 수록 출처 확인 필요');
    return {title, originalTitle, link:url.href, description, pubDate, source, license:row.license,...(row.auto===true?{auto:true}:{})};
  }).sort((a,b)=>b.pubDate.localeCompare(a.pubDate)||a.link.localeCompare(b.link));
}
function fromCatalog() { return approvedRows(JSON.parse(fs.readFileSync(CATALOG,'utf8'))); }

function mergeCatalog(manual,previous) {
  const pinned=new Set(manual.map(r=>r.link));
  return approvedRows([...manual,...previous.filter(r=>r.auto===true&&!pinned.has(r.link))]);
}
function save(file,data){
  const next=JSON.stringify(data,null,2)+'\n';
  if(fs.existsSync(file)&&fs.readFileSync(file,'utf8')===next)return;
  const tmp=file+'.'+process.pid+'.tmp';
  fs.writeFileSync(tmp,next,{flag:'wx'});fs.renameSync(tmp,file);
}
async function main(){
  const manual=fromCatalog(),prev=fs.existsSync(HISTORY)?JSON.parse(fs.readFileSync(HISTORY,'utf8')):[];
  let rows=mergeCatalog(manual,prev);
  const dry=process.argv.includes('--dry');
  const live=process.argv.includes('--refresh')||(!dry&&process.env.GITHUB_ACTIONS==='true'&&['main','v2'].includes(process.env.GITHUB_REF_NAME));
  if(live){
    const today=new Date(Date.now()+9*3600000).toISOString().slice(0,10);
    const {collect}=require('./news-pipeline/collect-policy.cjs');
    const {additions,failed,lists,checked,excluded}=await collect(rows,today);
    rows=approvedRows([...rows,...additions]);
    const status={day:today,lists,checked,excluded,added:additions.length,failed};
    if(!dry)save(path.join(__dirname,'news-pipeline','.policy-check.json'),status);
    console.log('공식 발표 목록 '+lists+'/3 · 원문 확인 '+checked+' · 제외 '+excluded+' · 신규 '+additions.length);
    if(failed.length)console.log('::warning::공식 자료 확인 지연 ('+failed.join(', ')+'). 기존 수록 자료를 유지합니다.');
  }
  if(dry)return console.log('공공누리 제1유형 '+rows.length+'건 · 파일 변경 없음');
  save(HISTORY,rows);
  // 월요일 예약이 누락되거나 발표가 늦게 확인된 경우 다음 일일 작업에서 보완한다.
  if(process.env.GITHUB_ACTIONS==='true'&&process.env.GITHUB_REF_NAME==='v2'&&process.env.JOB==='daily'){
    require('node:child_process').execFileSync(process.execPath,[path.join(__dirname,'news-pipeline','build-weekly-brief.mjs'),'--rule','--backfill','2'],{stdio:'inherit'});
  }
  console.log('공공누리 제1유형 '+rows.length+'건 · 원문 링크와 출처 유지');
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={approvedRows,fromCatalog,mergeCatalog};
