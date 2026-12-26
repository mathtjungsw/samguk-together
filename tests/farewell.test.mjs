import test from 'node:test';
import assert from 'node:assert/strict';
import {cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';

test('종료 빌드는 이전 전장과 시험 파일을 제외하고 시즌별 지도와 도시 목록을 생성한다', async t => {
  const dir = await mkdtemp(join(process.cwd(), 'node_modules', 'samguk-archive-'));
  t.after(() => rm(dir, {recursive:true, force:true}));
  for (const file of ['farewell', 'tools/build.mjs', 'tools/build-farewell.mjs', 'tools/farewell-map.mjs',
    'src/map-geometry.js', 'src/data/game-data.json', 'firebase-config.json', 'package.json']) {
    await cp(file, join(dir,file), {recursive:true});
  }
  await writeFile(join(dir,'firebase-config.json'), JSON.stringify({siteClosed:true}));
  const out = join(dir, 'dist');
  await mkdir(out);
  await writeFile(join(out, 'qa-auth.html'), 'stale preview');
  const build = spawnSync(process.execPath, ['tools/build.mjs'], {cwd:dir, encoding:'utf8'});
  assert.equal(build.status, 0, build.stderr);
  const champions = JSON.parse(await readFile('farewell/champions.json'));
  const expectedPages = champions.map(c => `season-${c.season}.html`);
  assert.deepEqual((await readdir(out)).sort(), ['index.html','farewell.js','farewell.css','media','.nojekyll','version.json',...expectedPages].sort());
  const home = await readFile(join(out,'index.html'), 'utf8');
  for (const {season,winners} of champions) {
    assert.ok(home.includes(`href="./season-${season}.html"`));
    const page = await readFile(join(out,`season-${season}.html`), 'utf8');
    const svg = await readFile(join(out,'media',`season-${season}.svg`), 'utf8');
    const count = winners.reduce((sum,w) => sum + w.territories, 0);
    assert.equal((svg.match(/fill="#d5b47a"/g) || []).length, count);
    assert.equal((page.match(/<li>/g) || []).length, count);
    assert.ok(page.includes(winners[0].name));
    assert.doesNotMatch(page, /{{|firebaseio|<script/i);
  }
});
