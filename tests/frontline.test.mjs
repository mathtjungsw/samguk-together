import test from 'node:test';
import assert from 'node:assert/strict';
import {frontlineState, frontlineHTML, bountyRoutesHTML, battleBrief} from '../src/frontline.js';
import {battleRecord} from '../src/field-ui.js';
import {frontlineWorld} from './fixtures/frontline-world.mjs';

const at=1800000000000;
test('내 전선은 재점령을 제외하고 요약 기록과 재배정에서 잃은 도시를 중복 없이 찾는다',()=>{
  const {world,uid,goal,origins}=frontlineWorld(at);
  const events=[world.history['preview-loss'],{type:'battle',battle:{defender:uid,won:true},to:goal},
    {type:'battle',result:{defender:uid,won:true},to:origins[0]}];
  const state=frontlineState(world,uid,at,events);
  assert.deepEqual([...state.lost],[goal]);
  assert.ok(state.contacts.has(origins[0]));
  assert.deepEqual(new Set(state.routes.get(goal)),new Set(origins));
  assert.equal((frontlineHTML(state,3,false).match(/class="front-row"/g)||[]).length,3);
  assert.match(bountyRoutesHTML(goal,state.routes),/출발지 선택/);
});
test('토벌 목표는 실행 가능한 경로만 표시하고 도시 대기·주둔·보호·호위·만료를 반영한다',()=>{
  const {world,uid,goal,origins:[a,b]}=frontlineWorld(at);
  const routes=()=>frontlineState(world,uid,at).routes.get(goal)||[];
  world.territories[a].actionReadyAt=at+500;assert.deepEqual(routes(),[b]);
  world.territories[b].units=world.territories[b].units.slice(0,1);assert.deepEqual(routes(),[]);
  world.territories[a].actionReadyAt=at;
  world.territories[goal].protectionUntil=at+1;assert.deepEqual(routes(),[]);
  world.territories[goal].protectionUntil=0;
  world.pendingBattles.guard={actor:uid};assert.deepEqual(routes(),[]);
  delete world.pendingBattles.guard;assert.deepEqual(routes(),[a]);
  world.campaign.bounty.until=at;assert.deepEqual(routes(),[]);
  world.campaign.bounty.until=at+1000;world.season.endedAt=at;assert.deepEqual(routes(),[]);
});
test('전투 요약은 점수차·동점·최소 생존·보호와 구버전 실제 전사를 구분한다',()=>{
  const r=battleRecord({score:31,defense:27,won:true,attack:[{},{},{}],policy:{grade:'근소승',loss:2},attackDead:[{}]});
  assert.match(battleBrief(r),/공격 31 대 수비 27 · 4점 차 공격 근소승 · 승자 기본 피해 2명 · 실제 전사 1명 \(보호 효과\)/);
  const tie={...r,won:false,score:27,defend:[{}],policy:{loss:3,grade:'접전승'}};
  assert.match(battleBrief(tie),/동점 · 수비 승리.*실제 전사 0명 \(최소 1명 생존\)/);
  assert.match(battleBrief({...r,policy:undefined}),/승자 전사 1명/);
});
