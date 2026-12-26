import { cp, readFile, writeFile } from 'node:fs/promises';
import {winnerMap} from './farewell-map.mjs';

const escapeHtml = value => value.replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);

export async function buildFarewell() {
  const champions = JSON.parse(await readFile('farewell/champions.json', 'utf8'));
  if (champions.map(row => row.season).join(',') !== '1,2,3,4,5') {
    throw new Error('공식 기록은 정규 시즌 1~5만 표시합니다.');
  }

  const territories = JSON.parse(await readFile('farewell/winner-territories.json', 'utf8'));
  const template = await readFile('farewell/season.html', 'utf8');
  const dateFormat = new Intl.DateTimeFormat('ko-KR', {timeZone:'Asia/Seoul', year:'numeric', month:'long', day:'numeric'});
  await cp('farewell/media', 'dist/media', { recursive: true });
  const cards = [];
  for (const { season, winners, endedAt } of champions) {
    if (!winners.length) throw new Error(`시즌 ${season} 우승자가 없습니다.`);
    const names = winners.map(({ name }) => escapeHtml(name)).join(' · ');
    const count = winners.reduce((sum,winner) => sum + winner.territories, 0);
    const {svg, names:places, total} = winnerMap(territories[season], count);
    const navigation = champions.map(row => row.season === season
      ? `<span aria-current="page">시즌 ${season}</span>`
      : `<a href="./season-${row.season}.html">시즌 ${row.season}</a>`).join(' ');
    const values = {season, names, count, total, date:dateFormat.format(endedAt), iso:new Date(endedAt).toISOString(),
      navigation, places:places.map(name => `<li>${escapeHtml(name)}</li>`).join('')};
    await writeFile(`dist/media/season-${season}.svg`, svg);
    await writeFile(`dist/season-${season}.html`, template.replace(/{{(\w+)}}/g, (_,key) => values[key]));
    cards.push(`<li><a href="./season-${season}.html"><span>시즌 ${season}</span><strong>${names}</strong><small>영토 ${count}곳</small><b>우승 영토 지도 →</b></a></li>`);
  }
  const html = await readFile('farewell/index.html', 'utf8');

  await cp('farewell/farewell.css', 'dist/farewell.css');
  await cp('farewell/farewell.js', 'dist/farewell.js');
  await writeFile('dist/index.html', html.replace('<!-- CHAMPIONS -->', () => cards.join('\n')));
  // Older open game tabs already poll this file to offer a refresh.
  await writeFile('dist/version.json', JSON.stringify({id:'closed-season-5'}));
  await writeFile('dist/.nojekyll', '');
  console.log('시즌 5 종료 대문을 빌드했습니다.');
}
