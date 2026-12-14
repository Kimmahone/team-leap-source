import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const {approvedRows,fromCatalog,mergeCatalog}=createRequire(import.meta.url)('../fetch-news.js');
const approved=fromCatalog();
const history=JSON.parse(fs.readFileSync(path.join(root,'news-history.json'),'utf8'));
assert.deepEqual(history,mergeCatalog(approved,history),'검토 목록과 출처를 검증한 자동 수록분만 배포');
assert.ok(approved.length);
const [row]=approved;
for(const bad of [
  {...row,license:'KOGL-4'}, {...row,source:''},
  {...row,link:'https://news.naver.com/old-result'}, {...row,link:'https://www.moe.go.kr.evil.test/boardCnts/view.do'},
  {...row,link:'http://www.moe.go.kr/boardCnts/view.do'}, {...row,description:'<img src=x>'},
  {...row,pubDate:'2026-02-30'}
]) assert.throws(()=>approvedRows([bad]));
assert.throws(()=>approvedRows([row,row]), /중복/);
assert.throws(()=>approvedRows([]));
const read=(f)=>fs.readFileSync(path.join(root,f),'utf8');
for(const f of ['.github/workflows/update-news.yml','.github/workflows/v2-deploy.yml']){
  const wf=read(f);
  assert.doesNotMatch(wf,/NAVER_CLIENT_(?:ID|SECRET)|git add[^\n]*news-archive/);
  assert.match(wf,/node fetch-news\.js/);
}
assert.ok(!fs.existsSync(path.join(root,'news-archive/2026-08.json')));
const dash=createRequire(import.meta.url)('../news-pipeline/apply-policy-labels.cjs')(read('06. 실행계획(1)/prototype/index.html'));
assert.match(dash,/공공누리 제1유형/);
assert.match(dash,/news\.source/);
console.log(`✓ 공개자료 ${approved.length}건 · 출처·이용 조건·중복·자동화 경로 확인`);
