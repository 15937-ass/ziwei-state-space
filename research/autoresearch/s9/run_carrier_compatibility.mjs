import fs from 'node:fs';
import assert from 'node:assert/strict';
import {scoreCompatibility} from './score_compatibility.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const result=scoreCompatibility(read('E051_fixture.json'),read('E047.json'),read('E147.json'));
const {generic,...main}=result;
if(process.argv.includes('--check')){
 assert(result.checks.every(c=>c.pass));
 assert.deepStrictEqual(main,read('E148.json'));
 for(let k=0;k<4;k++)assert.deepStrictEqual(generic.slice(k*539,k*539+539),read('E148_generic_'+(k+1)+'.json'));
}
if(process.argv.includes('--emit')||process.argv.includes('--full'))process.stdout.write(JSON.stringify(result)+'\n');
else console.log(JSON.stringify({summary:result.summary,failures:result.checks.filter(c=>!c.pass)},null,2));
