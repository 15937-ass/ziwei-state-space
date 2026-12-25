import fs from 'node:fs';
import assert from 'node:assert/strict';
import {experiment,verification,verifyWitnesses,compactRecord} from './stop_e155.mjs';
const get=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const raw=get('E147_runs_1.json')[2].input,p=get('E047.json'),t=get('E051_fixture.json'),e=get('E100.json'),a=get('E151_query.json'),m=get('E155.json');
const r=experiment(raw,p,t,e,a),v=verification(raw,p,t,e),w=verifyWitnesses(raw,p,t,e,r.records);
const check=process.argv.includes('--check');
if(check){
 assert.equal(r.summary.failures,0);assert(v.passed);assert(w.pass);
 for(const k of ['summary','aggregate','legacy','lu'])assert.deepStrictEqual(r[k],m[k]);
 assert.deepStrictEqual(v,m.verification);assert.deepStrictEqual(w,m.witness);
 for(const permission of ['table','observed'])for(const budget of [3,6,10]){
  assert.deepStrictEqual({permission,budget,records:r.records.filter(x=>x.permission===permission&&x.budget===budget).map(compactRecord)},get('E155_'+permission+'_'+budget+'.json'));
 }
}
if(process.argv.includes('--emit'))process.stdout.write(JSON.stringify({summary:r.summary,aggregate:r.aggregate,verification:v,witness:w})+'\n');else console.log(JSON.stringify({summary:r.summary,verification:v.passed,witness:w.pass},null,2));
