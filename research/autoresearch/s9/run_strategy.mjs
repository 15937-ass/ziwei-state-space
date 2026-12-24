import fs from 'node:fs';
import assert from 'node:assert/strict';
import {runStrategy} from './strategy.mjs';
import {canonical} from './core.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const result={experiment:"E133",input_commit:"f150eaa8f1c7c9b2dbe55d348b10378a09513541",...runStrategy(...["E128_fixture.json","E121_fixture.json","E122_fixture.json","E128.json"].map(read))};
if(process.argv.includes('--check')){assert.deepEqual(canonical(result),canonical(read('E133.json')));assert(result.controls.every(x=>x.pass));}
if(process.argv.includes('--emit'))process.stdout.write(JSON.stringify(result)+"\n");else console.log(JSON.stringify({groups:result.groups,results:result.results.map(g=>({named:g.named.map(p=>({id:p.id,budgets:p.budgets})),best:g.best,bestSameFirst:g.bestSameFirst,fork:g.fork,upper:g.upper,passes:g.passes})),controls:{n:result.controls.length,pass:result.controls.filter(x=>x.pass).length},decision:result.decision},null,2));
