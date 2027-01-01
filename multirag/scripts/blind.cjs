// External synthetic challenge for the offline comparison and the provider arms.
// This file intentionally has no role in the 104-case primary decision.
'use strict';
const assert = module.require('node:assert/strict');
const {createHash} = module.require('node:crypto');
const {readFileSync} = module.require('node:fs');
const local = module.require('node:module').createRequire(process.cwd()+'/package.json');
const {selectCases} = module.require('./fixtures.cjs');
const {listAll, listByAge, ageDistance} = local('./lib/figures.ts');
const {scoreAllByKeywordHybrid} = local('./lib/keyword-match.ts');
const {selectRerankPool} = local('./lib/matching.ts');
const {FACET_TYPES,facetText} = local('./lib/types.ts');
function selectBlind() {
  const bytes = readFileSync(__dirname+'/blind-pairs.json');
  assert.equal(createHash('sha256').update(bytes).digest('hex'),
      '7b9d16ceb6258b4212064c280bdf20257ff4a2e847e4c861f7a1ffcbc110ad16');
  const cases = JSON.parse(bytes).cases;
  const previous = new Set(['base','extra','october'].flatMap(selectCases).map(c=>c.feeling.trim().toLowerCase()));
  assert.equal(cases.length,20);
  assert.equal(new Set(cases.map(c=>c.expect)).size,20);
  assert.equal(new Set(cases.map(c=>c.confusionGroup)).size,10);
  for (const c of cases) {
    const text=c.feeling.trim().toLowerCase();
    assert.ok(!previous.has(text) && text.length>=10 && text.length<=1000);
    previous.add(text);
    assert.ok(c.hard && c.expect!==c.plausibleWrong && c.expect!=='miss');
    assert.ok(Number.isInteger(c.age) && c.age>=18 && c.age<=100);
    assert.ok(cases.some(other=>other.expect===c.plausibleWrong && other.plausibleWrong===c.expect &&
             other.age===c.age && other.confusionGroup===c.confusionGroup));
  }
  return cases;
}
async function fixture() {
  process.env.PERSISTENCE='memory';
  const all=await listAll();
  const catalog=all.map(s=>({id:s.figureKey,themes:s.themes,anti:s.antiThemes,
    shape:s.shapeSentences,facets:FACET_TYPES.map(f=>facetText(s.facets,f))}));
  const rows=[];
  for(const c of selectBlind()) {
    const input={age:c.age,feeling:c.feeling};
    const pool=await listByAge(c.age);
    const kw=scoreAllByKeywordHybrid(input,pool).map(item=>item.stage.figureKey);
    assert.ok(kw.includes(c.expect) && kw.includes(c.plausibleWrong));
    assert.deepEqual(new Set(kw.slice(0,6)),new Set(selectRerankPool(input,pool).map(s=>s.figureKey)));
    rows.push({input, gold:[c.expect], hard:true, wrong:c.plausibleWrong, semantic:false,
      kw, shortlist:selectRerankPool(input,pool).map(s=>s.figureKey), eligible:pool.map(s=>all.indexOf(s)),distance:pool.map(s=>ageDistance(s,c.age))});
  }
  return {rows,catalog};
}
if(require.main===module) fixture().then(d=>process.stdout.write(JSON.stringify(d)));
module.exports={selectBlind};
