// Run from the checkout. This process supplies the actual app's age gate and keyword control.
'use strict';
const fs = module.require('node:fs'), assert = module.require('node:assert/strict');
const {createHash} = module.require('node:crypto');
const local = module.require('node:module').createRequire(process.cwd() + '/package.json');
const {listAll,listByAge,ageDistance} = local('./lib/figures.ts');
const {scoreAllByKeywordHybrid} = local('./lib/keyword-match.ts');
const {selectRerankPool} = local('./lib/matching.ts');
const {RERANK_TOP_K} = local('./lib/match-config.ts');
const {FACET_TYPES,facetText} = local('./lib/types.ts');
const {resolve} = module.require('node:path');
const pins = {
  'lib/figures-data.ts':'1a33b7b45b48bc054f0eb0d1504bfd7ac312a07f41f678ff032acfa9e97eaa90',
  'evals/match.json':'f87962a57990f65a8765afdcd141bbdd1c3b9f5a965d04f4810f1787d8aa2a1e',
  'evals/match-124-2026-08-17.json':'f8dbc9554276e2c617e02cbde16ec4571e4397d8491e6457248741f28c58630c',
  'evals/new-three-12-2026-10-03.json':'acb9830130d99d362d81706ea88baa58a3116a77b892b11f408242277e29c189'
};
function pinned(file) {
  const bytes=fs.readFileSync(resolve(file));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),pins[file],file);
  return bytes;
}
function selectCases(split) {
  if(!['base','extra','october'].includes(split)) throw Error('Unknown split');
  const base=JSON.parse(pinned('evals/match.json')).cases;
  if(split==='base') return base;
  const rest=JSON.parse(pinned(split==='extra'?'evals/match-124-2026-08-17.json':'evals/new-three-12-2026-10-03.json')).cases;
  const cases=rest.filter(c=>!base.some(b=>b.feeling===c.feeling && b.age===c.age));
  assert.equal(cases.length,split==='extra'?20:9);
  return cases;
}
async function data(split) {
  assert.equal(process.env.PERSISTENCE,'memory');
  assert.equal(process.env.LLM_PROVIDER,'stub');
  assert.equal(process.env.RETRIEVAL_MODE,'keyword');
  pinned('lib/figures-data.ts');
  const all=await listAll();
  const ids=all.map(s=>s.figureKey);
  assert.equal(all.length,63);assert.equal(new Set(ids).size,63);
  const catalog=all.map(s=>({id:s.figureKey,themes:s.themes,anti:s.antiThemes,shape:s.shapeSentences,facets:FACET_TYPES.map(f=>facetText(s.facets,f))}));
  const rows=[];
  for(const c of selectCases(split)){
    const input={age:c.age,feeling:c.feeling};
    const gated=await listByAge(c.age);
    const pool=gated.length?gated:all;
    const scores=scoreAllByKeywordHybrid(input,pool);
    const kw=scores.map(s=>s.stage.figureKey);
    const shortlist=selectRerankPool(input,pool).map(s=>s.figureKey);
    assert.deepEqual(new Set(shortlist),new Set(kw.slice(0,RERANK_TOP_K)));
    const gold=c.expect==='miss'?[]:[c.expect,...(c.accept||[])];
    for (const g of gold) assert.ok(ids.includes(g));
    rows.push({input, gold, hard:!!c.hard, wrong:c.plausibleWrong, semantic:!!c.semantic,
      kw, shortlist,
      eligible:pool.map(s=>ids.indexOf(s.figureKey)),
      distance:pool.map(s=>ageDistance(s,c.age))});
  }
  return {catalog,rows};
}
if (require.main === module) data(process.argv[2]).then(d=>process.stdout.write(JSON.stringify(d)));
module.exports={data,selectCases};
