import fs from 'node:fs';
import assert from 'node:assert/strict';
import {scoreFinance,compactFinance} from './finance_across.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const full=scoreFinance(read('E141_fixture.json'),read('E125_fixture.json'),read('E100.json')),result=compactFinance(full);
const {runs,...main}=result;
if(process.argv.includes('--check')){
 assert(full.checks.every(c=>c.pass));
 assert.deepStrictEqual(main,read('E147.json'));
 for(let k=0;k<4;k++)assert.deepStrictEqual(runs.slice(k*8,k*8+8),read('E147_runs_'+(k+1)+'.json'));
}
if(process.argv.includes('--emit')||process.argv.includes('--full'))process.stdout.write(JSON.stringify(result)+'\n');
else console.log(JSON.stringify({summary:result.summary,failures:result.checks.filter(c=>!c.pass)},null,2));
