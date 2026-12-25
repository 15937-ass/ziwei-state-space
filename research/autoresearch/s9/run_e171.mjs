import fs from 'node:fs';
import assert from 'node:assert/strict';
import {scopedBorrow,consumeScoped} from './scoped_borrow.mjs';
import {borrowExperiment} from './borrow_query_e171.mjs';
const get=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const x=borrowExperiment(get('E167_fixture.json'),scopedBorrow,consumeScoped);
if(process.argv.includes('--check')){const j=get('E171.json'),r=get('E171_runs.json'),p=[];for(const name of j.files.filter(n=>n.startsWith('E171_pool_'))){const z=get(name);assert.equal(z.offset,p.length);p.push(...z.pool);}assert.deepEqual(x.summary,j.summary);assert.deepEqual(x.stats,j.stats);assert.deepEqual(x.pool,p);assert.deepEqual({questions:x.questions,runs:x.runs,controls:x.controls,witnesses:x.witnesses,cleanWitness:x.cleanWitness},r);assert.deepEqual({first:x.first,firstFault:x.firstFault},get('E171_first.json'));}
console.log(JSON.stringify(process.argv.includes('--emit')?x:x.summary));
