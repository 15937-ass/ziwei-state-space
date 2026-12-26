import fs from 'node:fs';
import assert from 'node:assert/strict';
import {experiment,pack} from './stop_luma_e179.mjs';
const get=n=>JSON.parse(fs.readFileSync(new URL('../'+n,import.meta.url),'utf8'));
const x=experiment(get('E175_fixture.json'),get('E177_fixture.json'),get('E051_fixture.json'));
if(process.argv.includes('--check')){
 assert.deepEqual(x.summary,get('E179.json').summary);
 assert.deepEqual(x.fixtures,get('E179_fixture.json'));
 assert.deepEqual({first:x.first,control:x.control},get('E179_first.json'));
 for(const [n,v] of Object.entries(pack(x)))assert.deepEqual(v,get(n));
}
console.log(JSON.stringify(x.summary));
