import fs from 'node:fs';
import assert from 'node:assert/strict';
import {experiment,summarizeChecks,scopeBoundary,packGroup} from './transfer_e157.mjs';
const get=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const data={p:get('E047.json'),t:get('E051_fixture.json'),e:get('E100.json'),b:get('s9/E143_rules.json'),c:get('E143_criteria.json'),n:get('E142_fixture.json'),l:get('E156_boundaries.json'),raw:get('E147_runs_1.json')};
const x=experiment(data),v=summarizeChecks(x),boundary=scopeBoundary(data),m=get('E157.json');
if(process.argv.includes('--check')){
 assert.deepStrictEqual(x.summary,m.summary);assert.deepStrictEqual(v.summary,m.validation);assert.deepStrictEqual(v.perTopic,m.perTopic);assert.deepStrictEqual(v.grouping,m.grouping);assert.deepStrictEqual(x.groups,m.groups);assert.deepStrictEqual(x.aggregate,m.aggregate);assert.deepStrictEqual(x.paired,m.paired);
 assert.deepStrictEqual({total:boundary.total,reproduced:boundary.reproduced},m.scopeBoundary);
 assert.deepStrictEqual({pairs:x.pairs,negative:x.negative,validation:v,boundary},get('E157_checks.json'));
 assert.equal(x.summary.wrongStable,0);assert.equal(x.summary.negativePassed,x.summary.negative);assert.equal(v.summary.prefixPassed,v.summary.prefixGroups);assert.equal(v.summary.semanticPromotions,0);assert.equal(v.summary.paired-v.summary.pairedPassed,4);assert.equal(boundary.reproduced,4);
 assert(x.paired.every(q=>q.less===0&&q.more===0&&q.newMissConflict===0&&q.newMissSupport===0));
 for(const f of m.files){assert.deepStrictEqual(packGroup(x.records.filter(r=>r.topic===f.topic&&r.permission===f.permission&&r.group===f.group)),get(f.path));}
}
if(process.argv.includes('--emit'))process.stdout.write(JSON.stringify({summary:x.summary,validation:v.summary,aggregate:x.aggregate,paired:x.paired,boundary:{total:boundary.total,reproduced:boundary.reproduced}})+'\n');else console.log(JSON.stringify({summary:x.summary,validation:v.summary,paired:x.paired},null,2));
