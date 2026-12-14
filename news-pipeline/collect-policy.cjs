'use strict';
// Only follow government press-release IDs. Neither a list match nor an image is a licence.
const sources = [['A00002','교육부'],['A00008','농림축산식품부'],['A00012','보건복지부']];
const base = 'https://www.korea.kr/briefing/';
const listURL = code => base+'pressReleaseList.do?pWiseMinistry=ministryNews&repCode='+code+'&repCodeType='+encodeURIComponent('정부부처');
const canonical = id => base+'pressReleaseView.do?newsId='+id;
const isTopic = title => !/대학|고등교육법|외국인 ?유학생|요양|노인|장애인 ?돌봄|의료.?돌봄|반려/.test(title) &&
  /학령[ ]?인구|학생 ?수 ?감소|지역소멸|농[산어]*촌 ?(?:유학|학교|교육)|작은 ?학교|소규모 ?학교|폐교|학교.{0,10}통폐합|교육발전특구|교육혁신선도|교육재정|지방교육재정교부금|교육기본통계|교원.{0,8}(?:정원|수급)|통학|늘봄|스쿨버스|틈새돌봄|(?:초등|학교|학생|아동|방학|방과 ?후|다함께).{0,20}돌봄|돌봄.{0,16}(?:초등|학교|학생|아동|방학)/.test(title);
function plain(s) {
  return s.replace(/<!--[\s\S]*?-->/g,' ').replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ')
    .replace(/<[^>]+>/g,' ').replace(/&(?:nbsp|amp|quot|apos|lt|gt|#(?:\d+|x[\da-f]+));/gi,m=>{
      if(m[1]!=='#')return ({nbsp:' ',amp:'&',quot:'"',apos:"'",lt:'<',gt:'>'})[m.slice(1,-1).toLowerCase()];
      let n=Number(m.slice(2,-1).replace(/^x/i,'0x'));return n>0&&n<=0x10ffff?String.fromCodePoint(n):' ';
    }).replace(/\s+/g,' ').trim();
}
function parseList(html) {
  const ids = new Map();
  for (let [,attrs,body] of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)) {
    const id=plain(attrs).match(/pressReleaseView\.do\?[^'"\s]*?\bnewsId=(\d{9})(?=[&'"\s]|$)/i)?.[1];
    if(id)ids.set(id,(ids.get(id)||'')+' '+plain(body));
  }
  if(!ids.size)throw Error('목록 형식 확인 필요');
  return [...ids].filter(([,title])=>isTopic(title)).map(([id])=>id);
}
function parseDetail(html,id,ministry,today) {
  if(!/^\d{9}$/.test(id)||!sources.some(([,m])=>m===ministry))return null;
  const text=plain(html),tight=text.replace(/\s+/g,'');
  if(!tight.includes('이자료는텍스트에한하여공공누리제1유형(출처표시)의조건에따라이용할수있습니다') ||
     /공공누리제[234]유형|공공누리가부착되지않은자료|재배포금지|무단전재금지/.test(tight))return null;
  const origin='이자료는'+ministry+'의보도자료를전재하여제공함을알려드립니다';
  if(!tight.includes(origin))return null;
  const title=plain(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'').replace(/\s*[-–|]\s*보도자료\s*\|.*$/,'').trim();
  const match=text.match(new RegExp('(20\\d{2})[.]\\s*(\\d\\d)[.]\\s*(\\d\\d)\\s*'+ministry+'(?:\\s|부처별|$)'));
  if(!match || !title || /브리핑룸|대한민국 정책브리핑/.test(title))throw Error('상세 형식 확인 필요');
  const pubDate=match.slice(1).join('-');
  if(!isTopic(title)||title.length>160||/[<>\u0000-\u001f\u202a-\u202e\u2066-\u2069]|^[=+\-@]|https?:|[\w.+-]+@[\w.-]+|\d{2,3}-\d{3,4}-\d{4}/i.test(title))return null;
  if(!Number.isFinite(Date.parse(pubDate))||new Date(pubDate).toISOString().slice(0,10)!==pubDate||pubDate>today||Date.parse(today)-Date.parse(pubDate)>31*86400000)return null;
  const topic=/통학|스쿨버스/.test(title)?'학생 이동과 통학 여건':/돌봄|늘봄/.test(title)?'학교와 지역의 돌봄':/교원/.test(title)?'교원 배치':/재정|교부금/.test(title)?'교육재정':/유학|학교|폐교/.test(title)?'지역 학교 운영':'학령인구와 지역 교육';
  return {title,originalTitle:title,source:ministry+'·대한민국 정책브리핑',pubDate,link:canonical(id),license:'KOGL-1',auto:true,
    description:topic+' 관련 '+ministry+' 발표입니다. 세부 내용과 적용 대상은 원문에서 확인하세요.'};
}
async function get(url) {
  const {fetchRetry}=await import('../open api/net.mjs');
  const res=await fetchRetry(url,{redirect:'error',headers:{Accept:'text/html','User-Agent':'TEAM-LEAP/1.0 (public education policy index)'}},{tries:2,timeoutMs:12000,baseDelay:850});
  if(!res.ok||!/^text\/html/i.test(res.headers.get('content-type')||''))throw Error('페이지 확인 불가 '+res.status);
  let chunks=[],size=0;
  for await(const c of res.body){if((size+=c.length)>2500000)throw Error('문서 크기 초과');chunks.push(c)}
  return Buffer.concat(chunks).toString('utf8');
}
async function collect(rows,today,request=get) {
  const seen=new Set(rows.map(r=>r.link)),titles=new Set(rows.map(r=>r.originalTitle.replace(/\s+/g,'')));
  const additions=[],failed=[];
  let lists=0,checked=0,excluded=0;
  for(const [code,ministry] of sources){
    try {
      const ids=parseList(await request(listURL(code))); lists++;
      for(const id of ids.slice(0,10)){
        if(seen.has(canonical(id)))continue;
        try{
          const item=parseDetail(await request(canonical(id)),id,ministry,today);
          checked++;
          if(!item){excluded++;continue;}
          const titleKey=item.originalTitle.replace(/\s+/g,'');
          if(titles.has(titleKey))continue;
          seen.add(item.link);titles.add(titleKey);additions.push(item);
        }catch(e){failed.push(ministry+' 상세');}
      }
    }catch(e){failed.push(ministry+' 목록');}
  }
  // Use a recent, already verified article to detect changes to the detail page.
  // A diagnostic request never imports old content or follows an arbitrary URL.
  const sample=rows.find(row=>row.license==='KOGL-1' && isTopic(row.originalTitle) &&
    sources.some(([,m])=>row.source===m+'·대한민국 정책브리핑') &&
    /^\d{9}$/.test(row.link.slice(-9)) && row.link===canonical(row.link.slice(-9)) &&
    row.pubDate<=today && Date.parse(today)-Date.parse(row.pubDate)<=31*86400000);
  if(lists && sample) {
    const id=sample.link.slice(-9),ministry=sample.source.split('·')[0];
    try {
      const html=await request(canonical(id));
      const verified=parseDetail(html,id,ministry,today);
      if(!verified && request===get) {
        const s=plain(html).replace(/\s+/g,'');
        console.log('승인 원문 대조 · 이용조건 '+s.includes('이자료는텍스트에한하여공공누리제1유형(출처표시)의조건에따라이용할수있습니다')+' · 전재 '+s.includes('이자료는'+ministry+'의보도자료를전재하여제공함을알려드립니다')+' · 제한 '+/공공누리제[234]유형|공공누리가부착되지않은자료|재배포금지|무단전재금지/.test(s));
      }
      if(!verified || verified.pubDate!==sample.pubDate)throw Error('승인 원문 확인 필요');
      if(request===get)console.log('공공누리 제1유형 기존 원문 재확인 완료 · '+ministry+' '+verified.pubDate);
    }catch{failed.push(ministry+' 상세');}
  }
  return {additions,failed:[...new Set(failed)],lists,checked,excluded};
}
module.exports={parseList,parseDetail,collect,isTopic};
