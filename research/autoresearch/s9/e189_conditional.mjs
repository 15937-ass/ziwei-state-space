const BRANCHES = [...'子丑寅卯辰巳午未申酉戌亥'];
const STEMS = [...'甲乙丙丁戊己庚辛壬癸'];
const LU = [2,3,5,6,5,6,8,9,11,0];
const flowStarsForStem = stem => { const i=STEMS.indexOf(stem); if(i<0) throw new Error('unknown stem'); const lu=LU[i]; return {lu,yang:mod(lu+1),tuo:mod(lu-1)}; };
// Reused E175 palace-role order: life -> siblings -> spouse -> children -> finance -> health -> migration -> friends -> career -> property -> fortune -> parents.
const ROLES = ['命宫','兄弟宫','夫妻宫','子女宫','财帛宫','疾厄宫','迁移宫','交友宫','官禄宫','田宅宫','福德宫','父母宫'];
const mod = x => (x % 12 + 12) % 12;
const site = branch => BRANCHES.indexOf(branch);
const branch = n => BRANCHES[mod(n)];
const roleAt = (root, physicalSite) => ROLES[mod(root - physicalSite)];
const four = root => [root, mod(root+4), mod(root+6), mod(root+8)];
// E177 physical-position contract: no view/display position is substituted for the physical branch.
const physicalRelation = (a,b) => {
  if (a == null || b == null) return 'unknown';
  const d = mod(a-b);
  if (d===0) return 'same';
  if (d===6) return 'opposite';
  if (d===4 || d===8) return 'trine';
  if (d===1 || d===11) return 'adjacent';
  return 'outside';
};
const clone = x => JSON.parse(JSON.stringify(x));
const equal = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const factKey = r => JSON.stringify([r.chart,r.layer,r.period,r.name,r.site]);

function deriveNatalRoot(prior) {
  const roleIndex = ROLES.indexOf(prior.originalBadPalace.role+'宫');
  if (roleIndex < 0) throw new Error('unknown original palace role');
  return mod(prior.originalBadPalace.site + roleIndex);
}
function validateDecade(a) {
  return a && a.layer==='D' && a.period==='D辛酉' && a.stem==='辛' && a.root===site('酉') && a.branch==='酉';
}
function buildAuditFacts(f) {
  const chart=f.strategyView.chartToken, target=f.auditOnly.target;
  const flow=flowStarsForStem(f.strategyView.conditionedDecade.stem);
  return [
    {id:'P-QISHA-CHEN',chart,layer:'P',period:'fixed',name:'七杀',site:target.site,value:'T',basis:'direct_text',source:'初级讲义印刷218页'},
    {id:'P-TUO-CHEN',chart,layer:'P',period:'fixed',name:'陀罗',site:target.site,value:'T',basis:'direct_text',source:'初级讲义印刷218页'},
    {id:'D-TUO-SHEN',chart,layer:'D',period:'D辛酉',name:'流陀',site:flow.tuo,value:'T',basis:'direct_text_and_stem_table',source:'初级讲义印刷218页、39–40页'},
    {id:'D-YANG-XU',chart,layer:'D',period:'D辛酉',name:'流羊',site:flow.yang,value:'T',basis:'direct_text_and_stem_table',source:'初级讲义印刷218页、39–40页'}
  ];
}
function evidence(rows,chart,layer,period,name) {
  const all=rows.filter(r=>r.chart===chart&&r.layer===layer&&r.period===period&&r.name===name&&Number.isInteger(r.site)&&r.site>=0&&r.site<12&&['T','F','C'].includes(r.value)&&typeof r.source==='string'&&r.source.trim());
  const positive=all.filter(r=>r.value==='T'), negative=all.filter(r=>r.value==='F'||r.value==='C');
  const sites=[...new Set(positive.map(r=>r.site))];
  if(negative.length && (positive.length || negative.some(r=>r.value==='C'))) return {state:'C',rows:all};
  if(sites.length>1) return {state:'C',rows:all};
  if(sites.length===0) return {state:'U',rows:all};
  return {state:'T',rows:[positive[0]]};
}
function evaluateRelations(rows,anchor) {
  if(!validateDecade(anchor)) return {first:{state:'U',relation:'unknown',expected:'opposite',reason:'decade_anchor_not_authorized'},second:{state:'U',relation:'unknown',expected:'opposite',reason:'decade_anchor_not_authorized'},combined:'U'};
  const pTuo=evidence(rows,anchor.chart,'P','fixed','陀罗');
  const dTuo=evidence(rows,anchor.chart,'D',anchor.period,'流陀');
  const dYang=evidence(rows,anchor.chart,'D',anchor.period,'流羊');
  const pair=(left,right,expected) => {
    if(left.state==='C'||right.state==='C') return {state:'C',relation:'conflict',expected,reason:'conflicting_scoped_fact'};
    if(left.state!=='T'||right.state!=='T') return {state:'U',relation:'unknown',expected,reason:'missing_or_nonunique_scoped_fact'};
    const relation=physicalRelation(left.rows[0].site,right.rows[0].site);
    return {state:relation===expected?'T':'C',relation,expected,left:left.rows[0].id,right:right.rows[0].id};
  };
  const first=pair(pTuo,dTuo,'opposite');
  const second=pair(pTuo,dYang,'opposite');
  return {first,second,combined:first.state==='C'||second.state==='C'?'C':first.state==='T'&&second.state==='T'?'T':'U'};
}
function blindSelect(view) {
  if(view.visibleChartFacts.length!==0) throw new Error('fixture unexpectedly contains chart facts');
  const candidates=BRANCHES.map((b,i)=>({branch:b,site:i,decadeRole:roleAt(view.conditionedDecade.site,i)}));
  return {selected:null,candidates,decision:'U',reason:'no strategy-eligible target-cell semantic facts or ranking rule'};
}
function mutateAndEvaluate(base,mutator,anchor) { const x=clone(base); mutator(x); return evaluateRelations(x,anchor); }

export function runE189(f) {
  const view=f.strategyView, target=f.auditOnly.target, decade=view.conditionedDecade;
  const natalRoot=deriveNatalRoot(view.priorCondition);
  const decadeAnchor={chart:view.chartToken,layer:'D',period:decade.period,root:decade.site,stem:decade.stem,branch:decade.branch};
  const baseFacts=buildAuditFacts(f);
  const blind=blindSelect(view);
  const tSite=target.site;
  const natalRole=roleAt(natalRoot,tSite);
  const recomputedRole=roleAt(decadeAnchor.root,tSite);
  const limitOnly={decadeLifeBranch:branch(decadeAnchor.root),decadeLifeRole:roleAt(decadeAnchor.root,decadeAnchor.root),targetRole:null,decision:'U'};
  const relationBase=evaluateRelations(baseFacts,decadeAnchor);
  const stemFlow=flowStarsForStem(decadeAnchor.stem);
  const relSwap={
    first:physicalRelation(tSite,8),second:physicalRelation(tSite,10),
    sourceLiteralExpected:['opposite','opposite'],
    swappedInterpretationExpected:['trine','opposite']
  };
  const swappedRows=clone(baseFacts);
  swappedRows.find(x=>x.name==='流陀').site=10;
  swappedRows.find(x=>x.name==='流羊').site=8;
  const swappedPositionResult=evaluateRelations(swappedRows,decadeAnchor);
  const noNatalTuo=mutateAndEvaluate(baseFacts,x=>{x.splice(x.findIndex(r=>r.id==='P-TUO-CHEN'),1);},decadeAnchor);
  const noLimitTuo=mutateAndEvaluate(baseFacts,x=>{x.splice(x.findIndex(r=>r.id==='D-TUO-SHEN'),1);},decadeAnchor);
  const noLimitYang=mutateAndEvaluate(baseFacts,x=>{x.splice(x.findIndex(r=>r.id==='D-YANG-XU'),1);},decadeAnchor);
  const noBoth=mutateAndEvaluate(baseFacts,x=>{x.splice(x.findIndex(r=>r.id==='D-TUO-SHEN'),1);x.splice(x.findIndex(r=>r.id==='D-YANG-XU'),1);},decadeAnchor);
  const wrongPeriod=clone(baseFacts).map(r=>r.layer==='D'?{...r,period:'D辛卯'}:r);
  const wrongPeriodResult=evaluateRelations(wrongPeriod,{...decadeAnchor,period:'D辛卯',root:3,branch:'卯'});
  const wrongDecade=clone(baseFacts).map(r=>r.layer==='D'?{...r,period:'D甲申'}:r);
  const wrongDecadeResult=evaluateRelations(wrongDecade,{...decadeAnchor,period:'D甲申',root:8,stem:'甲',branch:'申'});
  const wrongLayer=clone(baseFacts).map(r=>r.layer==='D'?{...r,layer:'Y',period:'Y辛酉'}:r);
  const wrongLayerResult=evaluateRelations(wrongLayer,decadeAnchor);
  const duplicate=clone(baseFacts);duplicate.push({...duplicate.find(r=>r.id==='D-TUO-SHEN')});
  const duplicateResult=evaluateRelations(duplicate,decadeAnchor);
  const reversed=evaluateRelations(clone(baseFacts).reverse(),decadeAnchor);
  const conflict=clone(baseFacts);conflict.push({...conflict.find(r=>r.id==='D-TUO-SHEN'),id:'D-TUO-SHEN-CONFLICT',value:'F'});
  const conflictResult=evaluateRelations(conflict,decadeAnchor);
  const noSource=clone(baseFacts).map(r=>r.id==='D-TUO-SHEN'?{...r,source:' '}:r);
  const noSourceResult=evaluateRelations(noSource,decadeAnchor);
  const foreign=clone(baseFacts).map(r=>r.id==='D-TUO-SHEN'?{...r,chart:'FOREIGN'}:r);
  const foreignResult=evaluateRelations(foreign,decadeAnchor);

  const affected=four(site('巳')).filter(x=>x!==site('巳'));
  const listedAffected=view.priorCondition.affectedPalaces.map(x=>x.site).sort((a,b)=>a-b);
  const natalRoles=Object.fromEntries(view.priorCondition.affectedPalaces.map(x=>[x.branch,roleAt(natalRoot,x.site)]));
  const decadeRoleMap=BRANCHES.map((b,i)=>({branch:b,site:i,role:roleAt(decadeAnchor.root,i)}));
  const roleEdges=baseFacts.map(r=>({identity:factKey(r),sourceLayer:r.layer,sourcePeriod:r.period,physicalSite:r.site,viewSite:r.site,sourceRole:r.layer==='P'?roleAt(natalRoot,r.site):roleAt(decadeAnchor.root,r.site),targetLayer:'D',targetPeriod:decadeAnchor.period,targetSite:tSite,targetRole:recomputedRole,basis:r.basis}));
  const literalReference={natalRoot:0,affected:[1,9,11],targetSite:4,natalTargetRole:'官禄宫',decadeRoot:9,decadeTargetRole:'疾厄宫',pTuoSite:4,dTuoSite:8,dYangSite:10,physicalRelations:['trine','opposite']};
  const targetInDecadeFour= four(decadeAnchor.root).includes(tSite);
  const prefixes=[
    {id:'P217-observation-1',page:217,eligible:true,visible:['丁巳为交友宫','原局最坏宫位条件'],targetKnown:false},
    {id:'P217-observation-2',page:217,eligible:true,visible:['受影响位置酉、亥、丑','辛酉大限命宫条件'],targetKnown:false},
    {id:'P218-observation-3',page:218,eligible:false,visible:['丙辰目标','七杀陀罗','辛酉大限流陀申、流羊戌'],targetKnown:true,reason:'author answer text; audit only'}
  ];
  const checks={
    natalRootFromFriendsRole:natalRoot===0,
    natalRootBranchIsZi:branch(natalRoot)==='子',
    affectedPalacesMatchFourDirections:equal(affected.slice().sort((a,b)=>a-b),listedAffected),
    affectedSetDoesNotIncludeCenter:!affected.includes(site('巳')),
    explicitDecadeAnchorValid:validateDecade(decadeAnchor),
    xinStemTableDerivation:stemFlow.lu===9&&stemFlow.yang===10&&stemFlow.tuo===8&&stemFlow.yang===site('戌')&&stemFlow.tuo===site('申'),
    decadeLifeAtYou:roleAt(decadeAnchor.root,decadeAnchor.root)==='命宫',
    natalRoleAtTargetIsCareer:natalRole==='官禄宫',
    recomputedDecadeRoleAtTargetIsHealth:recomputedRole==='疾厄宫',
    sourceExplicitTargetRoleMatchesRecomputed:recomputedRole==='疾厄宫',
    targetRoleEdgePreservesPhysicalAndTemporalIdentity:roleEdges.filter(e=>e.identity.includes('陀罗')).every(e=>e.physicalSite===4&&e.viewSite===4)&&roleEdges.every(e=>e.targetRole==='疾厄宫'&&e.targetPeriod==='D辛酉'),
    sourceRolesMatchIndependentReference:roleEdges.find(e=>e.identity.includes('P')&&e.identity.includes('陀罗'))?.sourceRole==='官禄宫'&&roleEdges.find(e=>e.identity.includes('D')&&e.identity.includes('流陀'))?.sourceRole==='兄弟宫'&&roleEdges.find(e=>e.identity.includes('D')&&e.identity.includes('流羊'))?.sourceRole==='父母宫',
    literalReferenceReproduced:natalRoot===literalReference.natalRoot&&equal(affected.slice().sort((a,b)=>a-b),literalReference.affected)&&tSite===literalReference.targetSite&&natalRole===literalReference.natalTargetRole&&decadeAnchor.root===literalReference.decadeRoot&&recomputedRole===literalReference.decadeTargetRole&&relationBase.first.relation===literalReference.physicalRelations[0]&&relationBase.second.relation===literalReference.physicalRelations[1],
    inheritedNatalRoleWouldDiffer:natalRole!==recomputedRole,
    decadeOnlyCannotAssignTargetRole:limitOnly.targetRole===null&&limitOnly.decision==='U',
    targetNotInDecadeFourDirections:!targetInDecadeFour,
    blindTargetHidden:!JSON.stringify(view).includes('辰')&&!JSON.stringify(view).includes('七杀')&&!JSON.stringify(view).includes('陀罗')&&!JSON.stringify(view).includes('流陀')&&!JSON.stringify(view).includes('流羊'),
    blindSelectorDoesNotChoose:blind.selected===null&&blind.candidates.length===12,
    noGridFacts: view.visibleChartFacts.length===0,
    noUniqueRanking:blind.decision==='U',
    firstLiteralOppositeConflictsWithPhysical:relationBase.first.state==='C'&&relationBase.first.relation==='trine',
    secondLiteralOppositeMatchesPhysical:relationBase.second.state==='T'&&relationBase.second.relation==='opposite',
    swappedRelationInterpretationWouldMatch:relSwap.first==='trine'&&relSwap.second==='opposite',
    swappedFlowPositionsChangesRelations:swappedPositionResult.first.relation==='opposite'&&swappedPositionResult.second.relation==='trine',
    removingNatalTuoBlocksBoth:noNatalTuo.first.state==='U'&&noNatalTuo.second.state==='U',
    removingLimitTuoLeavesOnlySecond:noLimitTuo.first.state==='U'&&noLimitTuo.second.state==='T',
    removingLimitYangLeavesOnlyFirst:noLimitYang.first.state==='C'&&noLimitYang.second.state==='U',
    removingBothBlocksBoth:noBoth.first.state==='U'&&noBoth.second.state==='U',
    wrongPeriodRejected:wrongPeriodResult.first.state==='U'&&wrongPeriodResult.second.state==='U',
    wrongDecadeRejected:wrongDecadeResult.first.state==='U'&&wrongDecadeResult.second.state==='U',
    wrongLayerRejected:wrongLayerResult.first.state==='U'&&wrongLayerResult.second.state==='U',
    duplicateDoesNotChangeResult:equal(duplicateResult,relationBase),
    orderDoesNotChangeResult:equal(reversed,relationBase),
    conflictPreserved:conflictResult.first.state==='C',
    noSourceRejected:noSourceResult.first.state==='U',
    foreignChartRejected:foreignResult.first.state==='U',
    noBirthCycleInferred:f.strategyView.birthCycle==='U',
    noAnnualPrediction:!baseFacts.some(r=>r.layer==='Y'),
    sourceGroupSingle:f.sourceVersions.e187.figure7GridSemanticFacts===0&&f.strategyView.sourceGroup==='WTZ-CENTRAL',
    allTwelveDecadeRolesUnique:new Set(decadeRoleMap.map(x=>x.role)).size===12,
    prefixDoesNotLeakTarget:prefixes.filter(x=>x.eligible).every(x=>!x.targetKnown),
    targetOnlyAppearsInAuditPrefix:prefixes.at(-1).eligible===false&&prefixes.at(-1).targetKnown
  };
  const runs={
    experiment:'E189',
    blindSelection:{input:view,output:blind,prefixes},
    conditionedReplay:{
      natalRoot:{branch:branch(natalRoot),site:natalRoot,derivedFrom:'丁巳=交友宫'},
      decadeAnchor:decadeAnchor,
      targetAuditOnly:target,
      palaceRoleComparison:{targetBranch:target.branch,natalRole,decadeOnly:limitOnly,recomputedDecadeRole:recomputedRole,decadeRoleMap},
      affectedPalaceRoles:natalRoles,
      fourDirectionChecks:{center:'巳',computed:affected.map(branch),sourceListed:view.priorCondition.affectedPalaces.map(x=>x.branch)},
      targetOutsideDecadeFourDirections:!targetInDecadeFour,
      physicalRelations:relationBase,
      stemTableDerivation:stemFlow,
      physicalRoleEdges:roleEdges,
      relationWordSwapControl:relSwap,
      swappedFlowPositionControl:{rows:swappedRows,result:swappedPositionResult},
      mutations:{noNatalTuo,noLimitTuo,noLimitYang,noBoth,wrongPeriodResult,wrongDecadeResult,wrongLayerResult,duplicateResult,reversed,conflictResult,noSourceResult,foreignResult}
    }
  };
  const checksFile={experiment:'E189',passed:Object.values(checks).every(Boolean),checkCount:Object.keys(checks).length,checks,sourceBoundaries:{figure7GridSemanticFacts:0,authorAnswerExcluded:true,sourceGroups:1,independentSemanticSourceGroups:0,birthCycle:'U',annualPrediction:'U'},conclusion:{conditionalRoleMapping:'SUPPORTED',blindTargetSelection:'UNIDENTIFIABLE',physicalRelationText:'PARTIAL_CONFLICT',semanticMeaningOf相冲:'U'}};
  return {runs,checks:checksFile};
}
