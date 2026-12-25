import fs from 'node:fs';
import assert from 'node:assert/strict';
import {runArchive} from './stop_goal_e159.mjs';
import {runExampleA} from './stop_goal_e159_example_a.mjs';
import {firstFault,verifySaved} from './stop_goal_e159_controls.mjs';
import {key} from './conflict_reference_e158.mjs';
const get=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const d={p:get('E047.json'),t:get('E051_fixture.json'),e:get('E100.json'),b:get('s9/E143_rules.json'),c:get('E143_criteria.json'),n:get('E142_fixture.json')},m=get('E159.json');
const groups=m.files.manifest.map(p=>runArchive(get(p),d)),a=['table','observed'].map(permission=>runExampleA(get('E147_runs_1.json')[2].input,d,get('E155_'+permission+'_10.json')));
const compact=g=>({...g,records:g.records.map(r=>({...r,certificate:r.certificate.map(cs=>Object.fromEntries(Object.entries(cs).map(([k,v])=>[k,{leaves:v.leaves,pending:v.pending,classes:Object.fromEntries(Object.entries(v.fields).map(([f,z])=>[f,{n:z.classes,alternative:z.alternative?.choices??null}]))}])))}))});
const first=firstFault(get('E157_first.json'),d),witnesses=groups.flatMap((g,j)=>verifySaved(get(m.files.manifest[j]),d,g));
function aggregate(records){const map={};for(const r of records.flatMap(x=>x.metrics)){const k=[r.goal,r.budget,r.policy].join('/');const v=map[k]??={n:0,paid:0,fields:0,miss:0,unanswered:0,falseStable:0,missedC:0,missedSupport:0,missedConflictFields:0,internal:0};v.n++;for(const k of ['paid','fields','miss','unanswered','falseStable','missedC','missedSupport','missedConflictFields'])v[k]+=r[k];v.internal+=r.internalLeaves??r.internalLocalWorlds;}return map;}
const aggregate157=aggregate(groups.flatMap(g=>g.records)),aggregate155=aggregate(a.flatMap(g=>g.records));
const eq=(x,y)=>assert.equal(key(x),key(y));
if(process.argv.includes('--check')){
 const saved=m.files.batch.flatMap(p=>get(p).groups);eq(groups.map(compact),saved);
 for(let j=0;j<a.length;j++){const {input,program,...old}=get(m.files.example[j]);eq(a[j],old);}
 const controls=get(m.files.controls);eq(first,controls.first);eq(witnesses,controls.witnesses);
 eq(aggregate157,m.aggregate);eq(aggregate155,m.exampleAggregate);
 assert.equal(groups.length,22);assert.equal(groups.reduce((n,g)=>n+g.cases,0),206);assert.equal(a.reduce((n,g)=>n+g.records.length,0),24);
 assert.equal(groups.flatMap(g=>g.errors).concat(a.flatMap(g=>g.errors)).length,0);assert.ok(first.pass&&witnesses.every(w=>w.pass)&&a.flatMap(g=>g.witnesses).every(w=>w.pass));
 for(const g of a){const old=get('E155_'+g.permission+'_10.json');for(const r of g.records){const o=old.records.find(x=>x.policy==='direct'&&x.label===r.label);for(let j=0;j<o.paid;j++){const v=r.returns[j][1];eq(Array.isArray(v)?v.map(x=>[x.chart,x.layer,x.period,x.name,x.site,x.value,x.source]):v,o.steps[j].returned);}}}
}
const result={summary:m.summary,aggregate:aggregate157,exampleAggregate:aggregate155};
if(process.argv.includes('--emit'))process.stdout.write(JSON.stringify(result)+'\n');else console.log(JSON.stringify(result,null,2));
