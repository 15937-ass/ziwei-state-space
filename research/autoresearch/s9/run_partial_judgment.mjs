import fs from 'node:fs';
import assert from 'node:assert/strict';
import {scorePartial} from './partial_judgment.mjs';
import {compactPartial} from './partial_judgment_report.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const full=scorePartial(read('E142_fixture.json')),result=compactPartial(full);
if(process.argv.includes('--check')){assert(full.checks.every(x=>x.pass));assert.deepStrictEqual(result,read('E142.json'));}
if(process.argv.includes('--full'))process.stdout.write(JSON.stringify(full)+'\n');else if(process.argv.includes('--emit'))process.stdout.write(JSON.stringify(result)+'\n');else console.log(JSON.stringify({summary:result.summary,failures:result.checks.filter(x=>!x.pass),decision:result.decision},null,2));
