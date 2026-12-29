if (process.argv.includes('--same-time-replay-e183')) {
  await import('./run_e183.mjs');
  process.exit(0);
}
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {score} from './regression.mjs';
import {canonical} from './core.mjs';
if(process.argv.includes('--cross-case-deletion-e182')) {
 await import('./run_e182.mjs');
} else if(process.argv.includes('--finance-revision-e181')) {
 await import('./run_e181.mjs');
} else if(process.argv.includes('--dependency-update-e180')) {
 await import('./run_e180.mjs');
} else if(process.argv.includes('--year-reason-transition-e190-stage4')) {
 await import('./candidates/e190/run_stage4.mjs');
} else if(process.argv.includes('--year-reason-transition-e190-stage3')) {
 await import('./candidates/e190/run_stage3.mjs');
} else if(process.argv.includes('--year-reason-transition-e190-corrected')) {
 await import('./candidates/e190/run_cold.mjs');
} else if(process.argv.includes('--year-reason-transition-e190')) {
 await import('./run_e190.mjs');
} else if(process.argv.includes('--stop-luma-e179')) {
 await import('./run_e179.mjs');
} else if(process.argv.includes('--scope-luma-e178')) {
 await import('./run_e178.mjs');
} else if(process.argv.includes('--migration-e177')) {
 await import('./run_e177.mjs');
} else if(process.argv.includes('--natal-lu-e176')) {
 await import('./run_e176.mjs');
} else if(process.argv.includes('--lu-ma-e175')) {
 await import('./run_e175.mjs');
} else if(process.argv.includes('--reputation-gate-e174')) {
 await import('./run_e174.mjs');
} else if(process.argv.includes('--consensus-e173')) {
 await import('./run_e173.mjs');
} else if(process.argv.includes('--fault-budget-e172')) {
 await import('./run_e172.mjs');
} else if(process.argv.includes('--borrow-query-e171')) {
 await import('./run_e171.mjs');
} else if(process.argv.includes('--late-receipts-e170')) {
 await import('./run_e170.mjs');
} else if(process.argv.includes('--complete-transfer-e169')) {
 await import('./run_e169.mjs');
} else if(process.argv.includes('--question-reuse-e168')) {
 await import('./run_e168.mjs');
} else if(process.argv.includes('--year-transition-e167')) {
 await import('./run_e167.mjs');
} else if(process.argv.includes('--review-e166')) {
 await import('./run_e166.mjs');
} else if(process.argv.includes('--gap-e165')) {
 await import('./run_e165.mjs');
} else if(process.argv.includes('--physical-query-e164')) {
 await import('./run_e164.mjs');
} else if(process.argv.includes('--integration-e163')) {
 await import('./run_e163.mjs');
} else if(process.argv.includes('--question-switch-e162')) {
 await import('./run_e162.mjs');
} else if(process.argv.includes('--natal-ke-e161')) {
 await import('./run_e161.mjs');
} else if(process.argv.includes('--induction-e160')) {
 await import('./run_e160.mjs');
} else if(process.argv.includes('--stop-goal-e159')) {
 await import('./run_e159.mjs');
} else if(process.argv.includes('--conflict-e158')) {
 await import('./run_e158.mjs');
} else if(process.argv.includes('--transfer-e157')) {
 await import('./run_e157.mjs');
} else if(process.argv.includes('--limit-year-e156')) {
 await import('./run_e156.mjs');
} else if(process.argv.includes('--stop-e155')) {
 await import('./run_e155.mjs');
} else if(process.argv.includes('--exam-query-e154')) {
 await import('./run_e154.mjs');
} else if(process.argv.includes('--position-counterproof')) {
 await import('./run_e153.mjs');
} else if(process.argv.includes('--exam-unified-e152')) {
 await import('./run_e152.mjs');
} else if(process.argv.includes('--cross-period-marks')) {
 await import('./run_e151.mjs');
} else if(process.argv.includes('--example-a-prefix')) {
 await import('./run_e150.mjs');
} else if(process.argv.includes('--compatibility-audit')) {
 await import('./run_e149.mjs');
} else if(process.argv.includes('--carrier-compatibility')) {
 await import('./run_carrier_compatibility.mjs');
} else if(process.argv.includes('--finance-across')) {
 await import('./run_finance_across.mjs');
} else if(process.argv.includes('--exam-conditions')) {
 await import('./run_exam_conditions.mjs');
} else if(process.argv.includes('--scoped-borrow')) {
 await import('./run_scoped_borrow.mjs');
} else if(process.argv.includes('--shared-hour')) {
 await import('./run_shared_hour.mjs');
} else if(process.argv.includes('--unified-answer')) {
 await import('./run_unified_answer.mjs');
} else if(process.argv.includes('--partial-judgment')) {
 await import('./run_partial_judgment.mjs');
} else if(process.argv.includes('--borrow-scope')) {
 await import('./run_borrow_scope.mjs');
} else if(process.argv.includes('--answer-audit')) {
 await import('./run_answer_audit.mjs');
} else if(process.argv.includes('--supplement')) {
 await import('./run_supplement.mjs');
} else if(process.argv.includes('--year-applicability')) {
 await import('./run_year_applicability.mjs');
} else if(process.argv.includes('--question')) {
 await import('./run_question.mjs');
} else if(process.argv.includes('--case-replay')) {
 await import('./run_case_replay.mjs');
} else if(process.argv.includes('--answer')) {
 await import('./run_answer.mjs');
} else if(process.argv.includes('--temporal')) {
 await import('./run_temporal.mjs');
} else if(process.argv.includes('--strategy')) {
 await import('./run_strategy.mjs');
} else if(process.argv.includes('--lifecycle')) {
 await import('./run_lifecycle.mjs');
} else {
const names=["E120_fixture.json","E121_fixture.json","E122_fixture.json","E124_fixture.json","E120.json","E121.json","E122.json"];
const input=Object.fromEntries(names.map(n=>[n,JSON.parse(fs.readFileSync(new URL('../'+n,import.meta.url),'utf8'))]));
const result=score(input);
if(process.argv.includes('--check')) assert.deepEqual(canonical(result),canonical(JSON.parse(fs.readFileSync(new URL('./E131_working.json',import.meta.url),'utf8'))));
if(process.argv.includes("--emit")) process.stdout.write(JSON.stringify(result)+"\n");
else console.log(JSON.stringify({stats:result.stats,checks:result.checks,temporal:result.temporal},null,2));
}
