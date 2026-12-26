import {adjacent, movementPlan, myPendingBattle, ownedTerritories, placeInfo, readyUnits} from './engine.js';
import {campaignEnabled} from './campaign-policy.js';
import {seasonClosed} from './season-policy.js';
import {winnerLoss} from './combat-policy.js';
import {escapeHTML as esc} from './portraits.js';

export function frontlineState(world, uid, at, unread = []) {
  const lost = new Set(), ready = [], contacts = new Set(), routes = new Map();
  const state = {lost, ready, contacts, routes};
  if (!uid || !world.players[uid]) return state;
  for (const event of unread) {
    const city = world.territories[event.to];
    if (!city || city.owner === uid) continue;
    const battle = event.result || event.battle;
    if ((event.type === 'battle' && battle?.won && battle.defender === uid) || event.previousOwner === uid) lost.add(city.id);
  }
  if (world.maintenance || seasonClosed(world, at)) return state;
  const pending = myPendingBattle(world, uid);
  const bounty = campaignEnabled(world) && world.campaign?.bounty;
  const bountyOwner = bounty && at < bounty.until && bounty.target !== uid ? bounty.target : null;
  for (const city of ownedTerritories(world, uid)) {
    const unit = readyUnits(city, at)[0];
    let canAttack = false;
    for (const destination of adjacent(city.id)) {
      const enemy = world.territories[destination]?.owner;
      if (!enemy || enemy === uid) continue;
      const eligible = !pending && unit && !movementPlan(world, uid, city.id, destination, [unit.id], at).error;
      if (eligible) canAttack = true;
      if (enemy !== bountyOwner) continue;
      contacts.add(city.id);
      if (!eligible) continue;
      if (!routes.has(destination)) routes.set(destination, []);
      routes.get(destination).push(city.id);
    }
    if (canAttack) ready.push(city.id);
  }
  return state;
}

const cityButton = (id, attr) => `<button type="button" ${attr}="${esc(id)}">${esc(placeInfo(id)?.ko || id)}</button>`;

export function frontlineHTML(state, unreadCount, partial) {
  const row = (title, ids, empty) => `<div class="front-row"><span>${title}</span><div>${Array.from(ids, id => cityButton(id,'data-front-city')).join('') || `<small>${empty}</small>`}</div></div>`;
  return `<header><strong>내 전선</strong><button type="button" data-open-my-news>내 소식 ${unreadCount}건 ›</button></header>
    ${row('잃은 도시', state.lost, '새 기록 없음')}
    ${row('출진 가능', state.ready, '공격 가능한 접경 도시 없음')}
    ${row('토벌 접경', state.contacts, '해당 도시 없음')}
    ${partial ? '<small>최근 100건에 남은 기록 기준</small>' : ''}`;
}

export function bountyRoutesHTML(id, routes) {
  const origins = routes.get(id);
  if (!origins) {
    const targets = [...routes].filter(([, cities]) => cities.includes(id));
    return targets.length ? '<strong>⚑ 토벌 목표 선택</strong>' + targets.map(([to]) => cityButton(to, 'data-bounty-target')).join('') : '';
  }
  return `<strong>⚑ ${esc(placeInfo(id).ko)} 토벌</strong><span>출발지 선택</span>
    ${origins.map(from => `<button type="button" data-bounty-from="${esc(from)}" data-bounty-to="${esc(id)}">${esc(placeInfo(from).ko)}</button>`).join('')}`;
}

export function battleBrief(r) {
  const gap = Math.abs(r.score - r.defense);
  const outcome = gap === 0 ? '동점 · 수비 승리' : `${gap}점 차 ${r.won ? '공격' : '수비'} ${r.policy?.grade || '승리'}`;
  const parts = [`공격 ${r.score} 대 수비 ${r.defense}`, outcome];
  const dead = (r.won ? r.attackDead : r.defendDead).length;
  if (Number.isInteger(r.policy?.loss)) {
    const base = r.policy.loss;
    const capped = winnerLoss((r.won ? r.attack : r.defend).length, r.policy);
    parts.push(`승자 기본 피해 ${base}명`);
    if (base !== dead) {
      const reasons = [capped < base && '최소 1명 생존', dead < capped && '보호 효과'].filter(Boolean);
      parts.push(`실제 전사 ${dead}명${reasons.length ? ' (' + reasons.join('·') + ')' : ''}`);
    }
  } else parts.push(`승자 전사 ${dead}명`);
  return parts.join(' · ');
}
