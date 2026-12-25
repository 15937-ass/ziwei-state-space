import fs from 'node:fs';
import assert from 'node:assert/strict';
import {openPositionCompatibility} from './position_compatibility_e153.mjs';
import {revisionExperiment} from './revision_e170.mjs';
const get=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const out=revisionExperiment(get('E167_fixture.json'),get('E051_fixture.json'),openPositionCompatibility);
if(process.argv.includes('--check')){const x=get('E170.json'),r=get('E170_runs.json'),p=[];for(const name of x.files.filter(n=>n.startsWith('E170_pool_'))){const a=get(name);assert.equal(a.offset,p.length);p.push(...a.pool);}assert.deepEqual(out.summary,x.summary);assert.deepEqual(out.stats,x.stats);assert.deepEqual(out.runs,r.runs);assert.deepEqual(out.scenarios,r.scenarios);assert.deepEqual(out.pool,p);assert.deepEqual({first:out.first,unorderable:out.unorderable},get('E170_first.json'));}
console.log(JSON.stringify(process.argv.includes('--emit')?out:out.summary));
