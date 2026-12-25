import fs from 'node:fs';
import assert from 'node:assert/strict';
import {experiment,boundaries,compactRun} from './limit_year_e156.mjs';
import {packRuns,groupRuns} from './archive_e156.mjs';
const get=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const prior=get('E047.json'),t=get('E051_fixture.json'),x=experiment(prior,t),bd=boundaries(prior,t,x.runs),m=get('E156.json');
const groups=groupRuns(x.runs),comparison={eitherGateDiff:x.runs.filter(r=>JSON.stringify(r.answer.methods.A)!==JSON.stringify(r.answer.eitherGate)).length,fullNative:x.runs.filter(r=>r.id.endsWith(':full')&&r.answer.geometry?.native==='T').length,noKeIntro:x.runs.filter(r=>r.answer.ids.includes('INTRO_PERIOD_CHANG')&&r.input.anchors.natal?.stem!=='戊').length};
if(process.argv.includes('--check')){
 assert.equal(x.summary.passed,x.summary.runs);assert.equal(x.summary.pairsPassed,x.summary.pairs);assert.equal(x.summary.regressionPassed,x.summary.regression);assert.equal(x.summary.adversarialPassed,x.summary.adversarial);assert(bd.summary.allPass);assert.equal(groups.disagreements.length,0);
 assert.deepStrictEqual(x.summary,m.summary);assert.deepStrictEqual(bd.summary,m.boundarySummary);assert.deepStrictEqual(groups,m.groups);assert.deepStrictEqual(comparison,m.comparison);assert.deepStrictEqual(x.legality,m.legality);assert.deepStrictEqual(x.witnesses,m.witnesses);
 for(const layer of ['N','D','Y'])for(const permission of ['observed','derived'])assert.deepStrictEqual(packRuns(x.runs.filter(r=>r.input.question.layer===layer&&r.permission===permission),compactRun),get('E156_'+layer+'_'+permission+'.json'));
 assert.deepStrictEqual({pairs:x.pairs,regression:x.regression,adversarial:x.adversarial},get('E156_pairs.json'));
 assert.deepStrictEqual({summary:bd.summary,minimal:bd.minimal,traces:bd.traces,attacks:bd.attacks},get('E156_boundaries.json'));
 for(const permission of ['observed','derived'])assert.deepStrictEqual({permission,tests:bd.tests.filter(q=>q.permission===permission)},get('E156_boundary_'+permission+'.json'));
}
if(process.argv.includes('--emit'))process.stdout.write(JSON.stringify({summary:x.summary,boundary:bd.summary,groups,comparison,legality:x.legality})+'\n');else console.log(JSON.stringify({summary:x.summary,boundary:bd.summary,groups,comparison},null,2));
