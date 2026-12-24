import fs from 'node:fs';
import assert from 'node:assert/strict';
import {scoreScoped,compactScoped} from './scoped_borrow.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const full=scoreScoped(read('E141_fixture.json')),result=compactScoped(full);
const {answers,prefixes,checks,...main}=result;
if(process.argv.includes('--check')){
 assert(full.checks.every(c=>c.pass));
 assert.deepStrictEqual(main,read('E145.json'));
 assert.deepStrictEqual(answers,read('E145_answers.json'));
 assert.deepStrictEqual(prefixes,read('E145_prefixes.json'));
 assert.deepStrictEqual(checks,read('E145_checks.json'));
}
if(process.argv.includes('--full'))process.stdout.write(JSON.stringify(full)+'\n');
else if(process.argv.includes('--emit'))process.stdout.write(JSON.stringify(result)+'\n');
else console.log(JSON.stringify({summary:result.summary,failures:result.checks.filter(c=>!c.pass)},null,2));
