import {build} from 'esbuild';
import {cp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {buildFarewell} from './build-farewell.mjs';
const config=JSON.parse(await readFile('firebase-config.json','utf8'));
// Pages publishes this entire directory, including anything left by a previous build.
const repo=dirname(dirname(fileURLToPath(import.meta.url)));
if(process.cwd()!==repo) throw Error('삼국 온라인 프로젝트 폴더에서 빌드해 주세요.');
await rm(join(repo,'dist'),{recursive:true,force:true});
await mkdir('dist',{recursive:true});
if(config.siteClosed){
  await buildFarewell();
}else{
await cp('public','dist',{recursive:true});
await build({entryPoints:['src/app.js'],outfile:'dist/app.js',bundle:true,format:'esm',target:['es2022'],minify:true,sourcemap:true,legalComments:'linked',logLevel:'info'});
await build({entryPoints:['src/battle-estimate.worker.js'],outfile:'dist/battle-estimate.js',bundle:true,format:'esm',target:['es2022'],minify:true,legalComments:'linked',logLevel:'info'});
const assets=['app.js','battle-estimate.js','style.css','map-style.css','expansion.css','heroes.css','seasons.css','readiness-layout.css','field-ui.css'];
const hashes=new Map();for(const asset of assets)hashes.set(asset,createHash('sha256').update(await readFile('dist/'+asset)).digest('hex').slice(0,12));
const buildId=createHash('sha256').update(JSON.stringify([...hashes])).digest('hex').slice(0,12);
let html=await readFile('dist/index.html','utf8');for(const [asset,hash] of hashes)html=html.replace('./'+asset,'./'+asset+'?v='+(asset==='app.js'?buildId:hash));await writeFile('dist/index.html',html);
await writeFile('dist/version.json',JSON.stringify({id:buildId}));
await writeFile('dist/.nojekyll','');
await cp('LICENSE','dist/LICENSE.txt');
await writeFile('dist/credits.html','<!doctype html><meta charset="utf-8"><title>지도 자료 출처</title><h1>삼국 · 함께 천하 — 지도 자료</h1><p>역사 지명·위치는 CHGIS, 외곽은 Historical Basemaps by André Ourednik and contributors를 참고했습니다. 게임용 구획은 직접 조정했습니다.</p><p><a href="https://chgis.hudci.org/tgw/">CHGIS Temporal Gazetteer</a> · <a href="https://github.com/aourednik/historical-basemaps">Historical Basemaps</a> · <a href="LICENSE.txt">GPL-3.0 라이선스</a></p><p>외곽은 한 말기 자료의 근사치이며 특정 연도의 삼국 국경을 그대로 재현하지 않습니다. 원작 게임 이미지·텍스처는 사용하지 않았습니다.</p>');
console.log(config.enabled?'Firebase 전장 연결을 포함해 빌드했습니다.':'연습 전장을 빌드했습니다. Firebase 설정 후 다시 빌드하면 온라인 입장이 활성화됩니다.');
}
