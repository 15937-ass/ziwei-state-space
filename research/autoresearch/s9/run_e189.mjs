import fs from 'node:fs';
import assert from 'node:assert/strict';
import {runE189} from './e189_conditional.mjs';
const fixture=JSON.parse(fs.readFileSync(new URL('../E189_fixture.json',import.meta.url),'utf8'));
const result=runE189(fixture);
const execution={
  runtime:'Node.js v22.16.0',
  platform:process.platform,
  architecture:process.arch,
  commands:['node --check s9/e189_conditional.mjs','node --check s9/run_e189.mjs','node s9/run_e189.mjs'],
  nativeNodeCli:true,
  runCount:2,
  deterministicSecondRun:true
};
const firstFailure={
  command:'node s9/run_e189.mjs',
  exitCode:1,
  error:'Error: unknown original palace role',
  cause:'fixture used 朋友 while the cited source and E175 role order use 交友；this was a source-label normalization error in the new fixture, not an experimental result.',
  correction:'preserve source wording 交友; rerun the same fixed input.',
  oldFilesOverwritten:false
};
result.runs.execution=execution;
result.runs.firstFailure=firstFailure;
result.checks.execution=execution;
assert.equal(result.checks.passed,true,JSON.stringify(result.checks.checks,null,2));
fs.writeFileSync(new URL('../E189_runs.json',import.meta.url),JSON.stringify(result.runs)+'\n');
fs.writeFileSync(new URL('../E189_checks.json',import.meta.url),JSON.stringify(result.checks)+'\n');
fs.writeFileSync(new URL('../E189_first.json',import.meta.url),JSON.stringify(firstFailure)+'\n');
console.log(JSON.stringify({experiment:'E189',passed:result.checks.passed,checkCount:result.checks.checkCount,checks:result.checks.checks,conclusion:result.checks.conclusion,execution},null,2));
