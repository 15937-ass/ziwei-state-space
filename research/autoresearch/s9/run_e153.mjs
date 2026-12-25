import fs from 'node:fs';
import assert from 'node:assert/strict';
import {scoreLive153,scoreLocal153} from './score_e153.mjs';
import {scoreComparisons153,scoreNegative152} from './compare_e153.mjs';
import {scoreExtended as core149} from './score_e149_core.mjs';
import {scoreE149Live} from './score_e149_live.mjs';
import {scoreWorking} from './score_e150_working.mjs';
import {scoreExtended as score150} from './score_e150.mjs';
import {scoreCross} from './score_e151.mjs';
import {scoreQuery} from './query_e151.mjs';
import {scoreMinimal} from './minimal_e151.mjs';
import * as prefix from './example_a_e153.mjs';
import * as cross from './cross_period_e153.mjs';
import * as finance from './finance_across.mjs';
import * as audit from './answer_audit.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const f=read('E051_fixture.json'),g=read('E125_fixture.json'),e=read('E100.json'),p=read('E047.json'),shards=[1,2,3,4].map(n=>read('E147_runs_'+n+'.json')),raw=shards[0][2].input,first=read('E153_first.json');
const live=scoreLive153(raw,p,f,g,e,first),local=scoreLocal153(raw,f,g,e),oldRepair=read('E153_repair_first.json'),repair={live,local,replay:{live:audit.strictRecordEqual(live,oldRepair.live),local:audit.strictRecordEqual(local,oldRepair.local)}};
const comparison={comparison:scoreComparisons153(raw,p,f,g,e,first),negative152:scoreNegative152(read('E152_negative_ke_first.json'),f,p,read('s9/E143_rules.json'),read('E143_criteria.json'))};
const old=[['E149_core.json',core149(f,p,read('E147.json'),read('E148.json'))],['E149_live.json',scoreE149Live(raw,g,e,f)],['E150_working.json',scoreWorking(shards[0],p,g,e,f)],['E150_extended.json',score150(shards.flat(),p,g,e,f)],['E151_first.json',scoreCross(raw,p,f,e)],['E151_query.json',scoreQuery(raw,p,f,e)],['E151_minimal.json',scoreMinimal(raw,p,f,e)]];
function redirect(file,exportName,mods){
 const src=fs.readFileSync(new URL('./'+file,import.meta.url),'utf8'),deps={};
 for(const m of src.matchAll(/^import\s*\{([^}]+)\}\s*from\s*'\.\/([^']+)';\s*$/gm)){const mod=mods[m[2]];if(!mod)throw Error('missing dependency '+m[2]);for(const x of m[1].split(',').map(x=>x.trim())){const [a,b]=x.split(/\s+as\s+/);deps[b??a]=mod[a];}}
 return new Function(...Object.keys(deps),'"use strict";\n'+src.replace(/^import .*;\s*$/gm,'').replace(/^export (function|const|class|let) /gm,'$1 ')+'\nreturn '+exportName+';')(...Object.values(deps));
}
const mods={'example_a_e150.mjs':prefix,'cross_period_e151.mjs':cross,'finance_across.mjs':finance,'answer_audit.mjs':audit};
const newRuns=[['score_e150.mjs',redirect('score_e150.mjs','scoreExtended',mods)(shards.flat(),p,g,e,f)],['score_e151.mjs',redirect('score_e151.mjs','scoreCross',mods)(raw,p,f,e)],['query_e151.mjs',redirect('query_e151.mjs','scoreQuery',mods)(raw,p,f,e)],['minimal_e151.mjs',redirect('minimal_e151.mjs','scoreMinimal',mods)(raw,p,f,e)]];
const tally=(file,x,archive)=>({file,passed:x.summary.passed,checks:x.summary.checks??x.summary.runs,...(archive?{equal:audit.strictRecordEqual(x,read(file))}:{}),...(x.summary.deletions===undefined?{}:{deletions:x.summary.deletions,deletionsPassed:x.summary.deletionsPassed})});
const regression={frozen:old.map(([file,x])=>tally(file,x,true)),redirected:newRuns.map(([file,x])=>tally(file,x,false)),negative152:comparison.negative152,execution:"V8 strict Function import adapter; native Node CLI not executed in this chat"};
const result=read('E153.json');
if(process.argv.includes('--check')){
 assert.deepStrictEqual(repair,read('E153_repair.json'));assert.deepStrictEqual(comparison,read('E153_comparisons.json'));assert.deepStrictEqual(regression,read('E153_regression.json'));
 assert(live.checks.every(x=>x.pass)&&local.checks.every(x=>x.pass)&&comparison.negative152.every(x=>x.pass));
 assert(regression.frozen.every(x=>x.equal&&x.passed===x.checks)&&regression.redirected.every(x=>x.passed===x.checks));
 assert.deepStrictEqual(result.summary.live,live.summary);assert.deepStrictEqual(result.summary.local,local.summary);assert.deepStrictEqual(result.summary.comparison,comparison.comparison.summary);
}
if(process.argv.includes('--emit'))process.stdout.write(JSON.stringify({result,repair,comparison,regression})+'\n');else console.log(JSON.stringify(result,null,2));
