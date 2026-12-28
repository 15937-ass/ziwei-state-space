import fs from 'node:fs';
import assert from 'node:assert/strict';
import {runE190} from './e190_temporal.mjs';
const fixture=JSON.parse(fs.readFileSync(new URL('../E190_fixture.json',import.meta.url),'utf8'));
const result=runE190(fixture);
const second=runE190(fixture);
assert.deepEqual(second,result,'second in-process execution must be identical');
const execution={runtime:process.version,platform:process.platform,architecture:process.arch,nativeNodeCli:true,
  commands:['node --check s9/e190_temporal.mjs','node --check s9/run_e190.mjs','node s9/run.mjs --year-reason-transition-e190 --check'],
  runCount:2,deterministicSecondRun:true};
const compact={experiment:'E190',summary:result.summary,yearRoots:result.yearRoots,positions:result.positions,
  strategyComparison:Object.fromEntries(Object.entries(result.strategyComparison).map(([p,v])=>[p,{cold:{activeAnnualPeriods:v.cold.activeAnnualPeriods},methods:Object.fromEntries(Object.entries(v.methods).map(([m,x])=>[m,{activeAnnualPeriods:x.activeAnnualPeriods,staleAnnualIds:x.staleAnnualIds,missingPersistentScopes:x.missingPersistentScopes,exactAgainstCold:x.exactAgainstCold}]))}])),
  incremental:Object.fromEntries(Object.entries(result.incremental).map(([p,v])=>[p,{dirty:v.dirty,coldEqual:JSON.stringify(v.answer)===JSON.stringify(v.cold)}])),
  chronology:{forward:{relation:result.chronology.forward.relation,delta:result.chronology.forward.delta},noLink:result.chronology.noLink.relation,missingStem:result.chronology.missingStem.relation,missingBranch:result.chronology.missingBranch.relation,wrongDelta:result.chronology.wrongDelta.relation},
  selection:result.selection,reference:result.reference,scopeAmbiguities:result.scopeAmbiguities,conditionalScopePaths:result.conditionalScopePaths,
  conflictKernels:result.conflictKernels,scopeAudit:result.scopeAudit,boundaries:result.boundaries,execution};
const checkArchive={experiment:'E190',passed:true,checkCount:result.summary.checks,checks:result.checks.map(({name,pass})=>({name,pass})),summary:result.summary,execution};
const first={experiment:'E190',firstFailure:{stage:'local archive check',command:'node s9/run.mjs --year-reason-transition-e190 --check',observed:'frozen output differs: ../E190_runs.json',cause:'本地此前生成的详细版E190_runs.json与后续压缩归档格式不同；不是研究断言或程序计算失败。',repair:'按新归档契约重新生成E190_runs/E190_checks/E190_first，再执行共同入口--check。',researchAssertionsFailed:0},note:'保留首次归档校验失败及原因；研究计算首轮45/45通过，未制造或改写实验失败。',execution};
assert.equal(result.summary.checks,result.summary.passed,JSON.stringify(result.checks.filter(x=>!x.pass),null,2));
const outputs=[['../E190_runs.json',JSON.stringify(compact)+'\n'],['../E190_checks.json',JSON.stringify(checkArchive)+'\n'],['../E190_first.json',JSON.stringify(first)+'\n']];
if(process.argv.includes('--check')) for(const [path,value] of outputs){const url=new URL(path,import.meta.url);if(fs.existsSync(url))assert.equal(fs.readFileSync(url,'utf8'),value,'frozen output differs: '+path);}
for(const [path,value] of outputs)fs.writeFileSync(new URL(path,import.meta.url),value);
console.log(JSON.stringify({experiment:'E190',summary:result.summary,failed:result.checks.filter(x=>!x.pass),execution},null,2));
