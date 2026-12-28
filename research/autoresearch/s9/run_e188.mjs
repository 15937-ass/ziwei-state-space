import fs from "node:fs";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {runE184} from "./e184_retrieval_v2.mjs";
import {runE185} from "./e185_representation_v2.mjs";

const read = name => JSON.parse(fs.readFileSync(new URL("../"+name,import.meta.url),"utf8"));
const gitBlobSha = text => createHash("sha1").update("blob "+Buffer.byteLength(text)+"\0"+text).digest("hex");
const fixture=read("E188_fixture.json"), sourceAudit=read("E188_source_audit.json");
for (const [path,sha] of Object.entries(fixture.inputs)) {
  const text=fs.readFileSync(new URL("../"+path,import.meta.url),"utf8");
  assert.equal(gitBlobSha(text),sha,"input blob mismatch: "+path);
}
const e184Fixture=read("E184_fixture.json"),e184Audit=read("E184_audit.json"),e184Expected=read("E184_runs.json");
const e185Fixture=read("E185_fixture.json"),e185Audit=read("E185_audit.json"),e182=read("E182_fixture.json");
const e184=runE184(e184Fixture,e184Audit,e184Expected,fixture.e184.authorizedAnchorRegistry,fixture.samePageUnrelatedSentence.excerpt);
const e185=runE185(e185Fixture,e185Audit,e182);
const gates={
  e184NativeFirstDiffOne:e184.checks.legacyDiff.length===1 && e184.checks.legacyDiff[0].path==="$[16].direct[0].needs[0].question",
  e184StrictReplayAfterQuestionPatch:e184.checks.strictDiff.length===0,
  e184All23Questions:e184.runs.length===23,
  e184FakeAnchorRejected:e184.checks.controls.fakeNonemptyAnchor.state==="U",
  e184SamePageUnrelatedSentenceRejected:e184.checks.controls.samePageRealUnrelatedSentence.state==="U",
  e184EmptyReceiptRejected:e184.checks.controls.emptyReceipt.state==="U",
  e184WrongCaseRejected:e184.checks.controls.wrongCase.state==="X",
  e184RestoredEvidenceReturnsT:e184.checks.controls.restored.e4m1.state==="T" && e184.checks.controls.restored.a9j5.state==="T",
  e184UnlicensedOriginalPositionRemainsU:e184.checks.controls.unlicensedCandidate.state==="U" && !!e184.checks.controls.unlicensedCandidate.needs[0].question,
  e184SameQuestionDifferentEvidence:e184.checks.sameQuestionDifferentEvidence.sameQuestion && e184.checks.sameQuestionDifferentEvidence.sameScope && e184.checks.sameQuestionDifferentEvidence.before.some(x=>x.key==="r_a9j5"&&x.state==="U") && e184.checks.sameQuestionDifferentEvidence.after.some(x=>x.key==="r_a9j5"&&x.state==="T"),
  e185All252OracleCells:e185.checks.oracleCells===252 && e185.checks.oracleDiffs.length===0,
  e185OrderAndDuplicateStable:e185.checks.invariance.reorderedKeys===36 && e185.checks.invariance.duplicateKeys===36 && e185.checks.invariance.duplicateStates===36,
  e185ConflictsPreserved:e185.checks.invariance.conflict.samples===8 && e185.checks.invariance.conflict.retainedBoth===8 && e185.checks.invariance.conflict.oracleC===8,
  e185PositionGapExplicit:e185.checks.position.roleMatchedPairs===0 && e185.checks.ceilings.no_position.exact.groups===36,
  e185NoFoldRuleSelection:e185.checks.noFoldUsed===true && e185.checks.globalBankForeignCandidates.length===3,
  e185WholeCaseHoldoutRecomputed:e185.checks.loo.role.caseProfile.covered===16 && e185.checks.loo.role.caseProfile.correct===0
};
const checks={experiment:"E188",passed:Object.values(gates).every(Boolean),gates,provenance:fixture.source,e184:e184.checks,e185:e185.checks,execution:sourceAudit.execution};
assert.equal(checks.passed,true,"E188 gate failed: "+JSON.stringify(gates));
const runs={experiment:"E188",e184:e184.runs,e185:e185.runs};
fs.writeFileSync(new URL("../E188_runs.json",import.meta.url),JSON.stringify(runs,null,2)+"\n");
fs.writeFileSync(new URL("../E188_checks.json",import.meta.url),JSON.stringify(checks,null,2)+"\n");
console.log(JSON.stringify({experiment:"E188",passed:checks.passed,e184Queries:e184.runs.length,e185Samples:e185.checks.samples,oracleCells:e185.checks.oracleCells,gates}));

