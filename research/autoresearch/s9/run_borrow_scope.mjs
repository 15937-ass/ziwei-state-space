import fs from 'node:fs';
import assert from 'node:assert/strict';
import {scoreBorrow} from './borrow_scope.mjs';
import {compactBorrow} from './borrow_scope_report.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const full=scoreBorrow(read('E141_fixture.json')),result=compactBorrow(full);
if(process.argv.includes('--check')){assert(full.checks.every(x=>x.pass));assert.deepStrictEqual(result,read('E141.json'));}
if(process.argv.includes('--full'))process.stdout.write(JSON.stringify(full)+'\n');else if(process.argv.includes('--emit'))process.stdout.write(JSON.stringify(result)+'\n');else console.log(JSON.stringify({summary:result.summary,openings:result.openings,failures:result.checks.filter(x=>!x.pass),decision:result.decision},null,2));
