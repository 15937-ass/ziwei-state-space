import fs from 'node:fs';
import assert from 'node:assert/strict';
import {primary,controls,traceControls} from './integration_e163.mjs';
import {revisions} from './revision_e163.mjs';
import {openInduction} from './induction_e160.mjs';
import {key} from './natal_ke_e161.mjs';
const get=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const d={p:get('E047.json'),t:get('E051_fixture.json'),e:get('E100.json'),b:get('s9/E143_rules.json'),c:get('E143_criteria.json'),n:get('E142_fixture.json')};
const raw=get('E147_runs_1.json')[2].input,ar=get('E159_case_a_observed.json'),ex=get('E162_legal_mao.json'),zero=get('E158_major_ziForm_observed.json').records[0],m=get('E163.json');
const z=primary(raw,ar,ex,d),f=get('E163_finance.json'),e=get('E163_examination.json'),c=controls(raw,ar,ex,d,zero),tc=traceControls(raw,ar,ex,d),sc=get('E163_controls.json');
const fp=f.traceFiles.flatMap(n=>get(n).tracePool),rev=revisions(f,fp,e,d),pub=get('E160.json'),pr=pub.runs.filter(r=>r.chart==='B').map(old=>{const x=openInduction(pub.inputs[1],old.q,d.p,d.t);return {q:old.q,pass:x.consume(x.answer).pass&&key(x.answer)===key(old.answer),answer:x.answer};});
const eq=(a,b)=>assert.equal(key(a),key(b));
if(process.argv.includes('--check')){
 const {program,traceFiles,...fm}=f,{program:ep,...em}=e;
 eq(z.finance,{...fm,tracePool:fp});eq(z.examination,em);eq(c,sc.controls);eq(tc,sc.traceControls);
 eq(rev,get('E163_revisions.json'));eq(pr,get('E163_public_regression.json').records);
 assert.ok(rev.pass&&pr.every(r=>r.pass)&&c.every(r=>r.pass)&&tc.every(r=>r.pass&&r.genuine));
 const rows=z.finance.runs.concat(z.examination.runs);
 assert.equal(rows.length,594);assert.equal(z.finance.checks.concat(z.examination.checks).filter(r=>r.pass).length,1188);
 assert.ok(rows.every(r=>r.firstDifference===-1&&['paid','miss','missState','missConflict','falseStable','strongWrong','omittedUsable'].every(k=>r.metrics.direct[k]===r.metrics.common[k])));
}
if(process.argv.includes('--emit'))process.stdout.write(JSON.stringify(m.summary)+'\n');else console.log(JSON.stringify(m.summary,null,2));
