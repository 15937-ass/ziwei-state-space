import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { experiment, pack, eval175 } from './same_time_replay_e183.mjs';
import { bindOld182, score175, natalControls } from './e183_acceptance.mjs';
import { prefix as oldPrefix, evaluate as oldEvaluate, reference as oldReference, experiment as legacyE175 } from './lu_ma_e175.mjs';
import { experiment as legacyE182 } from './cross_case_deletion_e182.mjs';
const get=n=>JSON.parse(fs.readFileSync(new URL('../'+n,import.meta.url),'utf8'));
function canon(x){return Array.isArray(x)?x.map(canon):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;}
const same=(a,b)=>JSON.stringify(canon(a))===JSON.stringify(canon(b));
function gitBlobSha(s){const b=Buffer.from(s,'utf8');return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');}
const fixture=get('E183_fixture.json');
const dependencyMeta=fixture.dependencies.map(d=>{
 const content=fs.readFileSync(new URL('./'+d.file,import.meta.url),'utf8');
 const imports=[...content.matchAll(/from ['"]\.\/([^'"]+)['"]/g)].map(m=>m[1]);
 return {...d,imports,unchanged:gitBlobSha(content)===d.sha&&same(imports,d.imports)};
});
const input={e175:get('E175_fixture.json'),e180:get('E180_runs_0.json'),e182:get('E182_fixture.json'),dependencyMeta};
const refs={old175:{prefix:oldPrefix,evaluate:oldEvaluate,reference:oldReference},old182:bindOld182(input.e182,legacyE182),runSource:fs.readFileSync(new URL('./run.mjs',import.meta.url),'utf8')};
const x=experiment(input,refs);
const legacy=legacyE175(get('E167_fixture.json'),get('E171_runs.json'),get('E167_runs.json'));
const legacyChecks=[
 {pass:same(legacy.fixture,get('E175_fixture.json')),label:'E175 fixture regenerated'},
 {pass:legacy.summary.scoredFields===77&&legacy.scores.reduce((n,z)=>n+z.answers.length,0)===77,label:'E175 original 77 scored fields'},
 {pass:same({main:legacy.main,cost:legacy.cost},get('E175_runs.json')),label:'E175 original main/cost regression'},
 {pass:same({rows:legacy.rows,later:legacy.later,scores:legacy.scores,checks:legacy.checks},get('E175_controls.json')),label:'E175 original controls regression'}
];
assert(legacyChecks.every(z=>z.pass),'E175 legacy 77-field regression');
x.checks.push(...legacyChecks);
x.summary.checks+=legacyChecks.length;x.summary.passed+=legacyChecks.length;x.summary.e175ScoredFields=77;x.summary.e175LegacyChecks=legacy.summary.checks;
x.first.e175Legacy77={scoredFields:77,checks:legacy.summary.checks,passed:legacy.summary.passed,methods:legacy.summary.methods,fixtureSame:true,mainCostSame:true,controlsSame:true};
const coverage=score175(eval175,get('E175_runs.json'),get('E175_controls.json'));
const natal=natalControls(eval175,input.e175,oldPrefix);
assert(coverage.fields===77&&coverage.exact===77,'E183 actual new-entry E175 77 fields');
assert(natal.every(r=>same(r.actual,r.expected)),'E183 natal anchor missing/conflict/restore');
if(process.argv.includes('--check')){
 const acceptance=get('E183_acceptance.json');
 assert.deepEqual(coverage,acceptance.coverage.after);
 assert.deepEqual(natal,acceptance.natal.after);
 assert.deepEqual(x.summary,get('E183.json').summary);
 assert.deepEqual(x.first,get('E183_first.json'));
 assert.deepEqual(x.checks,get('E183_checks.json'));
 for(const [name,value] of Object.entries(pack(x)))assert.deepEqual(value,get(name));
}
console.log(JSON.stringify(x.summary));
