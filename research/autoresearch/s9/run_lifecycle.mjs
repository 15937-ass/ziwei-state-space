import fs from 'node:fs';
import assert from 'node:assert/strict';
import {lifecycleScore} from './lifecycle_regression.mjs';
import {score} from './regression.mjs';
import {canonical} from './core.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
const names=["E120_fixture.json","E121_fixture.json","E122_fixture.json","E123_fixture.json","E124_fixture.json","E120.json","E121.json","E122.json"];
const input=Object.fromEntries(names.map(p=>[p,read('../'+p)]));
const fixture=read('../E132_fixture.json');
const res=lifecycleScore(fixture,input),old=score(input),oldEqual=JSON.stringify(old)===JSON.stringify(read('./E131_working.json'));
const first=res.stats.recompute.errors[0]??res.controls.find(x=>!x.pass)??null;
const result={experiment:"E132",input_commit:fixture.input_commit,stats:res.stats,controls:res.controls,runs:res.runs,legacy:{exact:oldEqual,stats:old.stats,controls:old.checks.length,temporal:old.temporal.flatMap(x=>x.q).length},firstFailure:first};
if(process.argv.includes('--check')) {assert.deepEqual(canonical(result),canonical(read('../E132.json')));assert.equal(first,null);assert.equal(oldEqual,true);}
if(process.argv.includes('--emit'))process.stdout.write(JSON.stringify(result)+"\n");else console.log(JSON.stringify({stats:Object.fromEntries(Object.entries(res.stats).map(([k,v])=>[k,{total:v.total,match:v.match,byKind:v.byKind}])),controls:{n:res.controls.length,pass:res.controls.filter(x=>x.pass).length},legacy:oldEqual,first},null,2));
