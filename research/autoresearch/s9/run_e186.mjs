import fs from 'node:fs';
import assert from 'node:assert/strict';
import { experiment } from './clip_scope_e186.mjs';

const root = new URL('../', import.meta.url);
const read = n => JSON.parse(fs.readFileSync(new URL(n, root),'utf8'));
const write = (n, value) => fs.writeFileSync(new URL(n, root),JSON.stringify(value,null,2)+'\n');
const fixture = read('E186_fixture.json');
const audit = read('E186_audit.json');
const out = experiment(fixture,audit);
const result = {
  experiment:'E186',
  summary:{
    ...out.summary,
    inputCommit:fixture.inputCommit,
    sourceGroups:audit.sourceGroups,
    independentSemanticSourceGroups:audit.independentSemanticSourceGroups,
    conclusion:'No universal geometry-to-risk license; preserve geometry and text permission as separate gates. Local statements remain case-scoped.'
  },
  hypotheses:{
    A:'Complete sheep/tuo flank plus any Hua Ji emits the same generic risk.',
    B:'The general clause applies only to a directly centered fourteen-main-star Hua Ji with complete flank and an explicit compatible time scope.',
    C:'Geometry is computed independently; semantic output requires exact general or local textual permission and remains bounded to that text.'
  },
  sourceBoundary:{
    sourceGroups:audit.sourceGroups,
    independentSemanticSourceGroups:audit.independentSemanticSourceGroups,
    originalLiteralDistinction:'Pages 49 and 114 read 所来; only Figure 7 explicitly says 所夹.',
    timeScope:'Figure 7 base-chart scope is inferred from case context; Example A is N flank + D auxiliary Hua Ji; E177 is Y flank + borrowed D main-star Hua Ji.'
  }
};
if(process.argv.includes('--write')){
  write('E186_runs.json',out.runs);
  write('E186_checks.json',{summary:out.summary,checks:out.checks});
  write('E186.json',result);
}
if(process.argv.includes('--check')){
  assert.deepStrictEqual(out.runs,read('E186_runs.json'));
  assert.deepStrictEqual(out.checks,read('E186_checks.json').checks);
  assert.deepStrictEqual(result,read('E186.json'));
  assert.equal(out.summary.failed,0);
}
console.log(JSON.stringify({summary:out.summary,checks:out.checks},null,2));
