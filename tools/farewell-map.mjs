import {geoArea, geoConicConformal, geoPath} from 'd3';
import map from '../src/data/game-data.json' with {type:'json'};
import {sharedEdges, softenedLandPath, softenPoint} from '../src/map-geometry.js';

// Match the game's coastline, projection and shared borders.
const land = structuredClone(map.land);
if (geoArea(land) > 2 * Math.PI) {
  for (const polygon of land.geometry.coordinates) for (const ring of polygon) ring.reverse();
}
const saved = map.layout.projection;
const project = geoConicConformal().parallels(saved.parallels).rotate(saved.rotate)
  .scale(saved.scale).translate(saved.translate);
const coast = softenedLandPath(land, project, {geoPath});
const cells = sharedEdges(map.layout.cells);
const [[left, top], [right, bottom]] = geoPath(project).bounds(land);
const viewBox = [left-20, top-22, right-left+48, bottom-top+44].join(' ');
const landmarks = ['양평','낙양','장안','성도','건업','운남'];
const labels = map.places.filter(place => landmarks.includes(place.ko)).map(place => {
  const [x,y] = softenPoint(project(place.coord));
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="4"/><text y="${place.ko === '양평' ? 30 : -10}">${place.ko}</text></g>`;
}).join('');

export function winnerMap(ids, count) {
  const held = new Set(ids);
  const occupied = map.places.filter(p => held.has(p.id));
  if (held.size !== count || occupied.length !== count || ids.length !== count) {
    throw Error('종료 기록의 영토 수와 지도 자료가 일치하지 않습니다.');
  }
  const paths = cells.map(cell => `<path fill="${held.has(cell.id) ? '#d5b47a' : '#505f54'}" d="${cell.path}"/>`).join('');
  return {
    names: occupied.map(p => p.ko).sort((a,b) => a.localeCompare(b,'ko')),
    total: cells.length,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">
      <defs><clipPath id="land"><path d="${coast}"/></clipPath></defs>
      <g clip-path="url(#land)" stroke="#253027" stroke-width="1.2">${paths}</g>
      <path d="${coast}" fill="none" stroke="#ddd0ae" stroke-width="1.5"/>
      <g font-family="Malgun Gothic, sans-serif" font-size="29" text-anchor="middle" font-weight="bold" fill="#fff5db" stroke="#273229" stroke-width="5" paint-order="stroke">${labels}</g>
    </svg>`
  };
}
