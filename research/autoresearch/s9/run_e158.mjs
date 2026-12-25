import fs from 'node:fs';
import assert from 'node:assert/strict';
import {mainExperiment} from './conflict_e158.mjs';
import {replayArchive,summarizeReplay} from './replay_e158.mjs';
const get=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const d={p:get('E047.json'),t:get('E051_fixture.json'),e:get('E100.json'),b:get('s9/E143_rules.json'),c:get('E143_criteria.json'),n:get('E142_fixture.json')},legacy=get('E157_checks.json'),m=get('E158.json');
const x=mainExperiment(d),rs=m.replayFiles.map(f=>replayArchive(get(f.source),d,legacy)),y=summarizeReplay(rs);
const classification=Object.fromEntries(['row','bundle'].map(mode=>{const counts={};for(const r of x.controls){const k=r.answer.repairs[mode].classification;counts[k]=(counts[k]??0)+1;}return [mode,counts]}));
const summary={main:{...x.summary,classification},replay:y};
if(process.argv.includes('--check')){
 assert.deepStrictEqual(summary.main,m.main);assert.deepStrictEqual(y,m.replay);
 assert.equal(x.summary.passed,56);assert.equal(x.summary.controlsPassed,x.summary.controls);assert.equal(x.summary.attacksPassed,x.summary.attacks);assert.equal(x.summary.adopted,0);assert.equal(y.passed,92);assert.equal(y.fieldsPassed,y.fields);assert.equal(y.blockedPassed,8);assert.equal(y.legacyFailed,4);
 for(const f of m.mainFiles){const records=(f.type==='major'?x.records:x.controls).filter(r=>r.base===f.base&&r.permission===f.permission);assert.deepStrictEqual({base:f.base,permission:f.permission,type:f.type,records},get(f.path));}
 assert.deepStrictEqual({baseline:x.baseline,attacks:x.attacks},get('E158_baseline.json'));
 for(let j=0;j<rs.length;j++)assert.deepStrictEqual(rs[j],get(m.replayFiles[j].path));
}
if(process.argv.includes('--emit'))process.stdout.write(JSON.stringify(summary)+'\n');else console.log(JSON.stringify(summary,null,2));
