import fs from 'node:fs';
import assert from 'node:assert/strict';
import {experiment,pack} from './dependency_update_e180.mjs';
const get=n=>JSON.parse(fs.readFileSync(new URL('../'+n,import.meta.url),'utf8'));
const x=experiment(get('E175_fixture.json'),get('E179_fixture.json'));
if(process.argv.includes('--check')){
 assert.deepEqual(x.summary,get('E180.json').summary);
 assert.deepEqual({first:x.first,consensus:x.consensus},get('E180_first.json'));
 for(const [n,v] of Object.entries(pack(x)))assert.deepEqual(v,get(n));
}
console.log(JSON.stringify(x.summary));
