import {applyCommand, adjacent, refreshIndexes} from '../../src/engine.js';
import {createSeasonWorld} from '../../src/seasons.js';

// A fictional practice position, independent of archived seasons and live accounts.
export function frontlineWorld(at) {
  let s = createSeasonWorld(5, at, 'frontline-practice');
  for (const [uid, name] of [['practice-ruler','연습 군주'],['rival','북방 군주'],['ally','강동 군주']]) {
    for (const type of ['register','start']) {
      s = applyCommand(s, uid, {id:`preview-${type}-${uid}`, type, name, at, baseRevision:s.revision});
    }
  }
  const goal = 'luoyang';
  const origins = adjacent(goal).slice(0,2);
  const own = 'practice-ruler';
  const occupied = s.territories;
  for (const city of Object.values(occupied)) city.protectionUntil=0;
  for (const id of origins) occupied[id].owner=own;
  occupied[goal].owner='rival';
  for (const city of Object.values(occupied).filter(t=>!t.owner && !origins.includes(t.id)).slice(0,30)) city.owner='rival';
  refreshIndexes(s);
  s.campaign.bounty = {id:'practice-bounty',target:'rival',at,until:at+7200000,players:{},cities:{},paid:0};
  s.history['preview-loss']={id:'preview-loss',type:'start',actor:'rival',previousOwner:own,to:goal,at,text:'북방 군주가 낙양을 차지했습니다.'};
  return {world:s, uid:own, goal, origins};
}
