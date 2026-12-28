import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { runBudgetGrid,runSourceFrameOnly,runSourceInjectionControls,runAdversarialControls,runLegalOrderWitness,makeSyntheticCells } from './e187_receipt_engine.mjs';
import { runE186ScopeBridge,runNewScopeControls,buildScopeCases } from './e187_scope_bridge.mjs';

const here=dirname(fileURLToPath(import.meta.url));
const root=resolve(here,'..');
const fixture=JSON.parse(await fs.readFile(resolve(root,'E187_v2_fixture.json'),'utf8'));
const write=(name,x)=>fs.writeFile(resolve(root,name),JSON.stringify(x,null,2)+'\n');
const grid=runBudgetGrid(fixture);
const source=runSourceFrameOnly(fixture);
const sourceInjection=runSourceInjectionControls(fixture);
const legalOrderWitness=runLegalOrderWitness(fixture);
const adversarial=runAdversarialControls(fixture);
const scope=runE186ScopeBridge();
const scopeControls=runNewScopeControls();
const get=(method,mode,budget)=>grid.find(x=>x.method===method&&x.mode===mode&&x.budget===budget);
const budget7C=get('C','autonomous',7),budget8C=get('C','autonomous',8);
const autoA=get('A','autonomous',12),autoB=get('B','autonomous',12),autoC=get('C','autonomous',12);
const given=grid.filter(x=>x.mode==='given_start'&&x.budget===12);

// Exact failure-path replay from the frozen legacy branch logic; this does not overwrite or alter old outputs.
const synthetic=makeSyntheticCells(fixture);
const prefix=[0,1,2,3,4,5,6];
const prefixFacts=synthetic.filter(c=>prefix.includes(c.site)).flatMap(c=>c.facts);
const oldFire=prefixFacts.find(f=>f.star==='火星'),oldBell=prefixFacts.find(f=>f.star==='铃星');
const oldTrine=Boolean(oldFire&&oldBell&&[4,8].includes(((oldFire.site-9)%12+12)%12)&&[4,8].includes(((oldBell.site-9)%12+12)%12));
const legacyTrinePredicate=(center,a,b)=>{
  const d1=((a.site-center)%12+12)%12,d2=((b.site-center)%12+12)%12;
  return a.chart_id==='F7-ANON-01'&&b.chart_id==='F7-ANON-01'&&Number.isInteger(a.site)&&Number.isInteger(b.site)&&a.kind==='malefic'&&b.kind==='malefic'&&d1!==d2&&[4,8].includes(d1)&&[4,8].includes(d2);
};
const legacyPairObserved=fixture.flank_pair.sites.every(site=>prefix.includes(site)&&fixture.candidate_cells.find(c=>c.site===site)?.facts.some(f=>f.kind==='malefic_marker'));
const legacyFlankCenter=synthetic.find(c=>c.site===5)?.facts.some(f=>f.kind==='transformation'&&f.star==='天机'&&f.value==='化忌');
const legacyReplay={
  source:{path:'s9/e187_seq_core.mjs',blob_sha:'fcc059fd11d3d77f098f02b19b3590bbcaf320b3',line_refs:{flankPair:[36,39],trine:[41,45],withdraw:[46],runC:[67,77]}},
  budget7_false_confirmation:{observedSites:prefix,targetDerivedFromObservedFacts:oldTrine,targetReceiptPresent:false,legacyFirstAffectedConfirmation:oldTrine?{site:9,step:null}:null,failedTargetRead:true,mechanism:'runC sets affected before target read and retains it when read returns null'},
  zero_budget_no_receipt:{budget:0,syntheticFactsPassedDirectly:true,legacyTrineAccepted:legacyTrinePredicate(9,{chart_id:'F7-ANON-01',site:5,kind:'malefic'},{chart_id:'F7-ANON-01',site:1,kind:'malefic'}),observerReceipts:0},
  revoked_withdrawal_permission:{permissionPresent:false,legacyWithdrawalStillMarkedLegal:true,mechanism:'withdraw() unconditionally logs legal=true'},
  marker_prefilled_pair:{centerHuaJiObserved:legacyFlankCenter,leftAndRightMarkersObserved:legacyPairObserved,prefilledPair:fixture.flank_pair,legacyPairDerived:Boolean(legacyFlankCenter&&legacyPairObserved),mechanism:'flankPair checks marker presence then returns prefilled members without star-identity witnesses'}
};

const nonidentifiability={
  shared_visible_prefix:{figure7_frame:true,general_procedure:true,usable_grid_fact_tuples:0,author_answer_in_strategy_input:false},
  feasible_completions:[
    {label:'completion-A',status:'SYNTHETIC_NOT_ASSERTED_AS_REAL_CHART',candidate_first_site:5,description:'一种满足可见宫格框架的假设补全，使 site 5 成为可检验的起点。'},
    {label:'completion-B',status:'SYNTHETIC_NOT_ASSERTED_AS_REAL_CHART',candidate_first_site:9,description:'另一种同样不违反当前可见框架的假设补全，使 site 9 成为可检验的起点。'}
  ],
  same_prefix_legal_actions:legalOrderWitness.map(x=>({first_action:`OBSERVE_CELL(${x.sites[0]})`,cost:1,legal:x.allActionsLegal})),
  alternative_legal_sequences:legalOrderWitness,
  conclusion:'当前策略可见输入不能区分两个补全，也没有授权的优先级规则决定先查 site 5 还是 site 9；这不是两起点等价排名的证明。',
  missing_evidence:{
    grid_fact_gap:'图七印刷218页高清原图/原始排版，能独立读取候选起点的星曜、四化、羊陀/火铃星名—地支—宫格元组。',
    ranking_rule_gap:'若多个起点仍成立，还需明确的选查准则、作者在看到下游结果前的决策轨迹，或可独立核验的同类分叉实例。高清图只补事实，不必然补排名规则。'
  }
};

const checks=[];const ck=(id,pass,detail=null)=>checks.push({id,pass:Boolean(pass),detail});
ck('all_budget_runs_present',grid.length===78,{runs:grid.length,expected:78});
ck('budget_accounting_all_runs',grid.every(r=>r.cost+r.remaining===r.budget));
ck('same_budget_and_target_contract',grid.every(r=>r.budget>=0&&r.budget<=12&&(r.firstDirectConfirmation?.site===9||r.firstDirectConfirmation===null)));
ck('same_input_permissions_within_mode',grid.every(r=>r.auditInputHash===grid.find(x=>x.mode===r.mode).auditInputHash&&JSON.stringify(r.auditPermissions)===JSON.stringify(['OBSERVE_CELL','DERIVE_FLANK_PAIR','DERIVE_TRINE','WITHDRAW_START_ORDER'])));
ck('budget7_derivable_not_confirmed',Boolean(budget7C.firstDerivableTarget)&&budget7C.firstDirectConfirmation===null&&budget7C.observations===7,{derived:budget7C.firstDerivableTarget,direct:budget7C.firstDirectConfirmation,observations:budget7C.observations});
ck('budget8_direct_confirmation_recovered',Boolean(budget8C.firstDirectConfirmation)&&budget8C.firstDirectConfirmation.afterObservationCount===8,{direct:budget8C.firstDirectConfirmation,observations:budget8C.observations});
ck('autonomous_target_stop_costs',autoA.firstDirectConfirmation?.afterObservationCount===10&&autoB.firstDirectConfirmation?.afterObservationCount===10&&autoC.firstDirectConfirmation?.afterObservationCount===8,{A:autoA.cost,B:autoB.cost,C:autoC.cost});
ck('given_start_same_target_stop',given.length===3&&given.every(x=>x.firstDirectConfirmation?.site===9)&&given.find(x=>x.method==='A').cost===10&&given.find(x=>x.method==='B').cost===10&&given.find(x=>x.method==='C').cost===5,given.map(x=>({method:x.method,cost:x.cost,confirmation:x.firstDirectConfirmation})));
ck('cold_recalculation_matches_incremental',grid.filter(r=>r.method!=='A').every(r=>r.coldChecks.every(x=>x.coldFlank===x.incrementalFlank&&x.coldTrine===x.incrementalTrine)));
ck('zero_budget_no_receipt_rejected',adversarial.zero_budget_no_receipt.flank===0&&adversarial.zero_budget_no_receipt.trine===0&&adversarial.zero_budget_no_receipt.cost===0);
ck('permission_revoke_and_restore',adversarial.permission_restore.denied&&adversarial.permission_restore.restored);
ck('unauthorized_withdrawal_noop',!adversarial.unauthorized_withdrawal.legal&&adversarial.unauthorized_withdrawal.unchanged);
ck('observe_permission_revoke_restore',adversarial.observe_permission_restore.denied&&adversarial.observe_permission_restore.costAfterDenied===0&&adversarial.observe_permission_restore.restored&&adversarial.observe_permission_restore.costAfterRestore===1);
ck('flank_permission_revoke_restore',adversarial.flank_permission_restore.denied&&adversarial.flank_permission_restore.restored);
ck('hidden_identity_rejected',!adversarial.hidden_identity.flank);
ck('hidden_source_rejected',!adversarial.hidden_source.flank);
ck('marker_and_prefilled_pair_not_witness',Boolean(fixture.flank_pair)&&!adversarial.marker_prefilled_pair.flank);
ck('wrong_chart_same_site_rejected',!adversarial.wrong_chart_same_site.flank&&adversarial.wrong_chart_same_site.rejected.some(x=>x.reason==='WRONG_CHART_CELL'));
ck('wrong_cell_rejected',!adversarial.wrong_cell.flank&&adversarial.wrong_cell.rejected.some(x=>x.reason==='WRONG_CELL'));
ck('wrong_period_rejected',!adversarial.wrong_period.flank&&adversarial.wrong_period.rejected.some(x=>x.reason==='WRONG_TIME_SCOPE'));
ck('wrong_layer_rejected',!adversarial.wrong_layer.flank&&adversarial.wrong_layer.rejected.some(x=>x.reason==='WRONG_TIME_SCOPE'));
ck('same_id_conflict_quarantined',!adversarial.same_id_conflict.flank&&adversarial.same_id_conflict.conflicts.length>0);
ck('identical_duplicate_deduplicated',adversarial.identical_duplicate.flank&&adversarial.identical_duplicate.duplicates.length>0);
ck('left_flank_deletion_blocks',!adversarial.delete_left_flank.flank);
ck('right_flank_deletion_blocks',!adversarial.delete_right_flank.flank);
ck('fire_deletion_blocks_trine',!adversarial.delete_fire.trine);
ck('bell_deletion_blocks_trine',!adversarial.delete_bell.trine);
ck('figure8_unknown_branch_foreign',!adversarial.figure8_unknown_branch.trine&&adversarial.figure8_unknown_branch.rejected.some(x=>x.reason==='WRONG_CHART'));
ck('figure8_same_site_foreign',!adversarial.figure8_synthetic_same_site.trine&&adversarial.figure8_synthetic_same_site.rejected.some(x=>x.reason==='WRONG_CHART'));
ck('restore_recovers_pattern',!adversarial.restoration.before&&adversarial.restoration.after);
ck('withdrawal_vs_deletion_distinct',adversarial.withdrawal_vs_deletion.withdrawalFactsUnchanged&&adversarial.withdrawal_vs_deletion.orderChanged&&!adversarial.withdrawal_vs_deletion.deletionFlank);
ck('source_channels_no_semantic_result',source.combinedEmptyRun.length===3&&source.combinedEmptyRun.every(x=>x.observations===12&&!x.flank&&!x.trine&&!x.firstDirectConfirmation));
ck('source_empty_denominator_combined_once',source.combined_denominator===1);
ck('single_source_injection_isolated',!sourceInjection.text_only.authorAnswerVisibleToStrategy&&sourceInjection.figure_only.visibleStar==='天机'&&sourceInjection.figure_only.flank===0&&sourceInjection.figure_only.trine===0&&sourceInjection.aligned.independentSourceGroups===0);
ck('observer_api_hides_answers_sources_and_fingerprints',!sourceInjection.observerSurface.forbiddenVisible&&!sourceInjection.observerSurface.receiptFields.includes('id')&&!sourceInjection.observerSurface.receiptFields.includes('witnessId')&&!sourceInjection.observerSurface.receiptFields.includes('sourceGroup'));
ck('legacy_budget7_bug_reproduced',legacyReplay.budget7_false_confirmation.targetDerivedFromObservedFacts&&legacyReplay.budget7_false_confirmation.targetReceiptPresent===false&&legacyReplay.budget7_false_confirmation.legacyFirstAffectedConfirmation.site===9&&legacyReplay.budget7_false_confirmation.legacyFirstAffectedConfirmation.step===null);
ck('legacy_zero_budget_no_receipt_bug_reproduced',legacyReplay.zero_budget_no_receipt.legacyTrineAccepted);
ck('legacy_unauthorized_withdraw_bug_reproduced',legacyReplay.revoked_withdrawal_permission.legacyWithdrawalStillMarkedLegal);
ck('legacy_marker_pair_bug_reproduced',legacyReplay.marker_prefilled_pair.legacyPairDerived);
ck('E186_18_scenarios_revalidated',scope.summary.scenarios===18&&scope.summary.failed===0,scope.summary);
ck('E186_positive_controls_preserved',scope.scenarios.filter(x=>x.id.startsWith('baseline:')).every(x=>x.result.localText.state==='T'));
ck('E186_cross_period_borrowed_rule_stays_U',scope.scenarios.find(x=>x.id==='baseline:o3').result.generalRule.state==='U');
ck('E186_scope_withdrawal_blocks_residue',scopeControls.checks.withdrawal_blocks_local&&scopeControls.checks.delete_blocks_local);
ck('E186_scope_period_role_and_receipt_revalidated',scopeControls.checks.wrong_period_blocks_local&&scopeControls.checks.wrong_role_blocks_local&&scopeControls.checks.stale_receipt_blocks_local);
ck('E186_source_registry_preserves_single_source_group',Object.values(scope.sourceRegistry).every(x=>x.sourceGroup==='WTZ-CENTRAL')&&scope.summary.independentSemanticSourceGroups===0);
ck('E186_case_chart_role_and_layer_preserved',Object.values(scope.caseMetadata).every(x=>x.chart&&x.sourceGroup==='WTZ-CENTRAL'&&x.palaceRole&&x.timeLayer));
ck('E186_duplicate_and_counterevidence',scopeControls.checks.duplicate_preserves&&scopeControls.checks.counterevidence_conflicts);
ck('E186_restore_recovers',scopeControls.checks.restoration_recovers);
ck('E186_all_three_case_mutation_matrix',scopeControls.checks.all&&Object.keys(scopeControls.checks.perCase).length===24,scopeControls.checks.perCase);
ck('nonidentifiability_two_completions',nonidentifiability.feasible_completions.length===2&&nonidentifiability.same_prefix_legal_actions.every(x=>x.legal)&&nonidentifiability.alternative_legal_sequences.every(x=>x.allActionsLegal&&x.cost===5&&x.visibleFactCount===0));
ck('grid_gap_and_rank_gap_separated',Boolean(nonidentifiability.missing_evidence.grid_fact_gap&&nonidentifiability.missing_evidence.ranking_rule_gap));

const failed=checks.filter(x=>!x.pass);
const runs={experiment:'E187',continuation:'S9 戊续二 · receipt-based observer and E186 scope join',baseline_head:fixture.baseline_head,source_metadata:fixture.source_metadata,source_references:{e186_input_commit:'fe3bf9c7779af6c173ec7cf2b5af54d12c0deb66',e186_fixture_blob:'71b4ebffa4d7985e0d20de598844bbab321cd944',e186_audit_blob:'93553c55babe16ee2d97716fb7a084ae76fd22a4',e186_runs_blob:'39936e92258d6c411f36f9107b351db4a5359f2c',e186_checks_blob:'51d5f3256fb3b4a455c75e018797559cafb67f73'},environment:{node:process.version,platform:process.platform,arch:process.arch},budget_grid:{input_status:'SYNTHETIC_WITNESS_CONTROL_ONLY_NOT_SOURCE_GROUNDED',target:'derived from observed star positions; not supplied to strategy',stop_rule:'stop only after direct receipt of first derived affected center',runs:grid.length,modes:['given_start','autonomous'],budgets:[0,1,2,3,4,5,6,7,8,9,10,11,12],methods:['A','B','C'],rows:grid},source_channels:source,source_single_injection:sourceInjection,adversarial_controls:adversarial,legacy_failure_replay:legacyReplay,e186_scope_bridge:scope,e186_scope_controls:scopeControls,nonidentifiability_witness:nonidentifiability};
const checkDoc={experiment:'E187',baseline_head:fixture.baseline_head,summary:{checks:checks.length,passed:checks.filter(x=>x.pass).length,failed:failed.length,budgetRuns:grid.length,e186Scenarios:scope.summary.scenarios,adversarialControls:Object.keys(adversarial).length},checks};
const checkpoint={experiment:'E187',status:failed.length===0?'MECHANISM_AND_NONIDENTIFIABILITY_GATES_PASS':'ENGINEERING_GATE_REMAINS',baseline_head:fixture.baseline_head,scope:{budget_grid_runs:grid.length,methods:['A','B','C'],budgets:'0..12',budget7:'relation derivable; direct target confirmation absent',budget8:'target receipt confirms at observation 8',given_start_costs:Object.fromEntries(given.map(x=>[x.method,x.cost])),autonomous_costs:{A:autoA.cost,B:autoB.cost,C:autoC.cost}},e186:{scenarios:scope.summary.scenarios,passed:scope.summary.passed,failed:scope.summary.failed,positive_controls:{figure7:scope.scenarios.find(x=>x.id==='baseline:o1').result.candidate,exampleA:scope.scenarios.find(x=>x.id==='baseline:o2').result.candidate,yearFortuneGeneralRule:scope.scenarios.find(x=>x.id==='baseline:o3').result.generalRule.state}},source:{figure7_grid_semantic_facts:0,figure8_branch:'U',text_only_author_answer_excluded:true,nonidentifiability_witness:true,ranking:'UNIDENTIFIED'},conclusion:'机制门通过；现有来源不足以独立恢复图七图格事实，也不足以识别起点优先级。可按组长允许的严格不可辨识结论评估结题，不宣称识图成功或排名。',failed_checks:failed};
await write('E187_v2_runs.json',runs);
await write('E187_v2_checks.json',checkDoc);
await write('E187_v2_checkpoint.json',checkpoint);
console.log(JSON.stringify({environment:runs.environment,summary:checkDoc.summary,failed,autonomous:{A:autoA.cost,B:autoB.cost,C:autoC.cost,budget7:{derived:budget7C.firstDerivableTarget,direct:budget7C.firstDirectConfirmation},budget8:{derived:budget8C.firstDerivableTarget,direct:budget8C.firstDirectConfirmation}},given_start:given.map(x=>({method:x.method,cost:x.cost})),e186:scope.summary,scopeControls:scopeControls.checks,source:source.combinedEmptyRun,legacyReplay},null,2));
if(failed.length) process.exitCode=1;
