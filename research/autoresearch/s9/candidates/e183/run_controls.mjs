import fs from 'node:fs';
import * as candidate from './same_time_replay_e183_candidate.mjs';
import { eval175 as oldEval175 } from '../../same_time_replay_e183.mjs';
const read=n=>JSON.parse(fs.readFileSync(new URL('../../../'+n,import.meta.url),'utf8'));
const inputs={e175:read('E175_fixture.json'),e180:read('E180_runs_0.json'),e182:read('E182_fixture.json'),e175Runs:read('E175_runs.json'),e175Controls:read('E175_controls.json')};

function runCandidateControls(api,oldEval175,e175,e180,e182,e175Runs,e175Controls){
 const clone=x=>JSON.parse(JSON.stringify(x));
 const canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
 const stable=x=>JSON.stringify(canon(x));
 const permutations=xs=>xs.length<2?[xs]:xs.flatMap((x,i)=>permutations([...xs.slice(0,i),...xs.slice(i+1)]).map(p=>[x,...p]));
 const scopes=v=>v==='N8'?[['N','N8']]:v==='D甲寅'?[['N','N8'],['D','D甲寅']]:[['N','N8'],['D','D甲寅'],['Y',v]];
 const physical=a=>JSON.stringify([a.chart,a.layer,a.period,a.root,a.stem,a.cycle??null,a.branch??null]);
 function oracleEligible(a,c){
  const stems='甲乙丙丁戊己庚辛壬癸',branches='子丑寅卯辰巳午未申酉戌亥';
  if(!a||a.chart!==c||typeof a.period!=='string'||!a.period.trim()||typeof a.source!=='string'||!a.source.trim()||!Number.isInteger(a.root)||a.root<0||a.root>11||!stems.includes(a.stem))return 'bad';
  if(a.layer==='N')return a.period!=='N8'?'bad':c==='figure8'&&(a.root!==11||a.stem!=='戊')?'conflict':'ok';
  if(a.layer==='D')return a.period==='D'+a.stem+branches[a.root]?'ok':'bad';
  if(a.layer==='Y')return Number.isInteger(a.cycle)&&a.cycle>=0&&a.cycle<60&&a.root===a.cycle%12&&a.stem===stems[a.cycle%10]&&a.branch===branches[a.root]&&({Y1980:56,Y1981:57})[a.period]===a.cycle?'ok':'bad';
  return 'bad';
 }
 function oracle(anchors,c,v){
  const map={},valid=[];
  for(const [layer,period] of scopes(v)){
   const groups=new Map();let conflict=false;
   for(const a of anchors){
    if(!a||a.chart!==c||a.layer!==layer||a.period!==period)continue;
    const q=oracleEligible(a,c);if(q==='conflict'){conflict=true;continue;}if(q!=='ok')continue;
    const pk=physical(a);if(!groups.has(pk))groups.set(pk,new Map());groups.get(pk).set(stable(a),a);
   }
   const normalized=[...groups.values()].map(g=>[...g.values()]);
   for(const g of normalized)valid.push(...g);
   map[layer+'|'+period]={state:conflict||groups.size>1?'C':groups.size===1?'T':'U'};
  }
  return {map,valid};
 }
 const oracleTarget=(o,t)=>!!t&&!!t.source?.trim()&&o.valid.some(a=>physical(a)===physical(t)&&a.source===t.source);
 const prefix=(f,j)=>api.stage(f,j),vector=z=>[z.limit.state,z.annual.state,z.double,z.originalActivation.state,z.natalKeActivation.state];
 const compact=z=>({targetOK:z.targetOK,states:vector(z),acceptedRows:z.acceptedRows,rejectedRows:z.rejectedRows,anchorStates:z.anchorStates,evidence:[z.limit,z.annual,z.originalActivation,z.natalKeActivation].flatMap(x=>x.evidence||[]).map(stable).sort()});
 const checks=[],failures=[],ck=(name,pass,detail={})=>{checks.push({name,pass,detail});if(!pass)failures.push({name,detail});};
 let permutationTotal=0,oldDifferentSourceFailures=0;const permutationGroups={};
 for(const kind of ['different-source','exact-duplicate','blank-source']){
  let groupCount=0;
  for(const j of [1,2,3]){
   const base=prefix(e175,j),duplicate=clone(base.target);
   if(kind==='different-source')duplicate.source='independent source B';
   if(kind==='blank-source')duplicate.source=' ';
   const all=permutations([...base.anchors,duplicate]);let baseline=null,orderDiff=0,oracleDiff=0;
   for(const anchors of all){
    const p={...base,anchors},z=api.eval175(p),o=oracle(anchors,p.chart,p.target.period),as=api.anchorState(anchors,p.chart,p.target.period);
    if(Object.keys(o.map).some(k=>o.map[k].state!==as.map[k].state)||o.valid.length!==as.valid.length||oracleTarget(o,p.target)!==z.targetOK)oracleDiff++;
    const q=compact(z);if(baseline===null)baseline=q;else if(stable(baseline)!==stable(q))orderDiff++;
    if(kind==='different-source'&&!oldEval175(p).targetOK)oldDifferentSourceFailures++;
   }
   ck(kind+' prefix '+j,all.length===[6,24,24][j-1]&&orderDiff===0&&oracleDiff===0,{permutations:all.length,orderDiff,oracleDiff,anchorCount:base.anchors.length+1});
   groupCount+=all.length;
  }
  permutationGroups[kind]=groupCount;permutationTotal+=groupCount;
 }
 ck('old evaluator 27/54 reproduction',oldDifferentSourceFailures===27,{failures:oldDifferentSourceFailures,denominator:54});
 const onlyOther=prefix(e175,2),other=clone(onlyOther.target);other.source='independent source B';onlyOther.anchors.push(other);
 onlyOther.anchors=onlyOther.anchors.filter(a=>!(api.samePhysical(a,onlyOther.target)&&a.source===onlyOther.target.source));
 const onlyResult=api.eval175(onlyOther),onlyState=api.anchorState(onlyOther.anchors,'figure8',onlyOther.target.period);
 ck('other source cannot impersonate removed target',!onlyResult.targetOK&&onlyState.map['Y|Y1980'].state==='T'&&onlyResult.limit.state==='T'&&onlyResult.annual.state==='U',{targetOK:onlyResult.targetOK,physical:onlyState.map['Y|Y1980'].state,limit:onlyResult.limit.state,annual:onlyResult.annual.state});
 const both=prefix(e175,2),other2=clone(both.target);other2.source='independent source B';both.anchors.push(other2);
 const bothB={...both,target:other2},resultA=api.eval175(both),resultB=api.eval175(bothB);
 ck('both valid receipts can independently be target',resultA.targetOK&&resultB.targetOK&&stable(vector(resultA))===stable(vector(resultB)),{targetA:resultA.targetOK,targetB:resultB.targetOK});
 const withdraw=clone(both);withdraw.anchors=withdraw.anchors.filter(a=>!(api.samePhysical(a,withdraw.target)&&a.source===withdraw.target.source));
 const restore=clone(withdraw);restore.anchors.push(clone(withdraw.target));
 ck('receipt withdrawal and restoration',!api.eval175(withdraw).targetOK&&api.eval175(restore).targetOK,{withdrawTarget:api.eval175(withdraw).targetOK,restoredTarget:api.eval175(restore).targetOK});
 const noYear=prefix(e175,2);noYear.anchors=noYear.anchors.filter(a=>a.layer!=='Y');const noYearResult=api.eval175(noYear);
 ck('independent limit survives missing year anchor',!noYearResult.targetOK&&noYearResult.limit.state==='T'&&noYearResult.annual.state==='U',{targetOK:noYearResult.targetOK,limit:noYearResult.limit.state,annual:noYearResult.annual.state});
 const foreign=prefix(e175,2);foreign.target.chart='other-chart';
 ck('foreign target denied without erasing independent limit',!api.eval175(foreign).targetOK&&api.eval175(foreign).limit.state==='T',{targetOK:api.eval175(foreign).targetOK,limit:api.eval175(foreign).limit.state});
 const wrongYear=prefix(e175,2);wrongYear.anchors=wrongYear.anchors.map(a=>a.layer==='Y'?{...a,cycle:57,root:9,stem:'辛',branch:'酉'}:a);wrongYear.target=clone(wrongYear.anchors.find(a=>a.layer==='Y'));
 const wrongYearAs=api.anchorState(wrongYear.anchors,'figure8','Y1980');
 ck('wrong-cycle anchor rejected',wrongYearAs.map['Y|Y1980'].state==='U'&&!api.eval175(wrongYear).targetOK,{state:wrongYearAs.map['Y|Y1980'].state,targetOK:api.eval175(wrongYear).targetOK});
 const case8=e182.cases.find(x=>x.id==='figure8'),natal=clone(e175.anchors.find(a=>a.layer==='N'));
 const natalCases=[['base',clone(e175.anchors),'T'],['missing',e175.anchors.filter(a=>a.layer!=='N').map(clone),'U'],['source lost',e175.anchors.map(a=>a.layer==='N'?{...a,source:' '}:clone(a)),'U'],['conflicting identity',[...clone(e175.anchors),{...natal,root:10}],'C'],['wrong root only',e175.anchors.map(a=>a.layer==='N'?{...a,root:10}:clone(a)),'C'],['wrong stem only',e175.anchors.map(a=>a.layer==='N'?{...a,stem:'甲'}:clone(a)),'C'],['restored',clone(e175.anchors),'T']];
 const natalResults=[];
 for(const [name,anchors,expected] of natalCases){
  const p2=api.stage(e175,2),p3=api.stage(e175,3);p2.anchors=clone(anchors);p3.anchors=clone(anchors);
  const z2=api.eval175(p2),z3=api.eval175(p3),six2=api.eval180(e180,e180.steps[2],anchors,e182),six6=api.eval180(e180,e180.steps[6],anchors,e182);
  const want2={limit:expected,annual:expected,activation:'X',solarJi:'X',changJi:'X',limitFlank:'X'},want6={limit:expected,annual:'X',activation:expected,solarJi:expected,changJi:expected,limitFlank:'T'};
  let directParity=true;
  for(const cl of case8.claims)for(const [step,view,six] of [[e180.steps[2],'Y1980',six2],[e180.steps[6],'Y1981',six6]]){
   const active=api.active(e180,step,anchors),single=api.evalClaim(case8,cl,e182.clauses,active.rows,active.anchors,view),k=cl.id==='annual1980'?'annual':cl.id;
   if(single.state!==six.details[k].state)directParity=false;
  }
  const e175Parity=z2.limit.state===expected&&z2.annual.state===expected&&z2.natalKeActivation.state===expected&&z3.limit.state===expected&&z3.originalActivation.state===expected&&z3.natalKeActivation.state===expected;
  const ok=api.anchorState(anchors,'figure8','Y1980').map['N|N8'].state===expected&&e175Parity&&stable(six2.states)===stable(want2)&&stable(six6.states)===stable(want6)&&directParity;
  ck('natal '+name+' across eval175/evalClaim/eval180',ok,{expected,e175Y1980:vector(z2),e175Y1981:vector(z3),sixY1980:six2.states,sixY1981:six6.states,directParity});
  natalResults.push({name,expected,sixY1980:six2.states,sixY1981:six6.states});
 }
 const evidenceCases=[['original natal 天马',1,2,'limit','limit'],['甲寅限流禄',2,2,'limit','limit'],['庚申年流禄',5,2,'annual','annual1980'],['庚申年流马',6,2,'annual','annual1980'],['原局禄存',3,6,'originalActivation','activation']];
 const evidenceResults=[];
 for(const [name,rawIndex,stepIndex,field,claimId] of evidenceCases){
  const step=e180.steps[stepIndex],mutated=clone(e180);mutated.raw[rawIndex].basis='derived';
  const ms=mutated.steps[stepIndex],target=e175.anchors.find(a=>a.layer==='Y'&&a.period===ms.period);
  const z=api.eval175({chart:e175.chart,anchors:e175.anchors,rows:ms.active.map(i=>mutated.raw[i]),target});
  const six=api.eval180(mutated,ms,e175.anchors,e182),active=api.active(mutated,ms,e175.anchors),cl=case8.claims.find(x=>x.id===claimId);
  const single=api.evalClaim(case8,cl,e182.clauses,active.rows,active.anchors,ms.period),k=claimId==='annual1980'?'annual':claimId;
  ck('observed-only '+name,z[field].state==='U'&&six.states[k]==='U'&&six.details[k].state==='U'&&single.state==='U',{derived:[z[field].state,six.states[k],single.state]});
  const missing={...step,active:step.active.filter(i=>i!==rawIndex)},missing175=api.eval175({chart:e175.chart,anchors:e175.anchors,rows:missing.active.map(i=>e180.raw[i]),target}),missing180=api.eval180(e180,missing,e175.anchors,e182);
  const restored175=api.eval175({chart:e175.chart,anchors:e175.anchors,rows:step.active.map(i=>e180.raw[i]),target}),restored180=api.eval180(e180,step,e175.anchors,e182);
  ck('missing/restore '+name,missing175[field].state==='U'&&missing180.states[k]==='U'&&restored175[field].state==='T'&&restored180.states[k]==='T',{missing:[missing175[field].state,missing180.states[k]],restored:[restored175[field].state,restored180.states[k]]});
  evidenceResults.push({name,derived:[z[field].state,six.states[k],single.state],missing:[missing175[field].state,missing180.states[k]],restored:[restored175[field].state,restored180.states[k]]});
 }
 const step6=e180.steps[6],target6=e175.anchors.find(a=>a.period==='Y1981'),y81=api.eval175({chart:e175.chart,anchors:e175.anchors,rows:step6.active.map(i=>e180.raw[i]),target:target6}),y81Six=api.eval180(e180,step6,e175.anchors,e182);
 ck('辛酉年禄 table-derived retained',y81.originalActivation.state==='T'&&y81Six.states.activation==='T'&&e180.raw[7].basis==='derived',{basis:e180.raw[7].basis,eval175:y81.originalActivation.state,eval180:y81Six.states.activation});
 let scoreFields=0,scoreExact=0,scoreRows=0;
 const scoreItems=[e175Runs.main[1],e175Runs.main[2],...e175Controls.rows];
 for(let i=0;i<scoreItems.length;i++){
  const item=scoreItems[i],z=api.eval175(item.input),score=e175Controls.scores[i];
  if(score.name!==(item.name??item.input.target.period))failures.push({name:'E175 score row name',i});
  for(const q of score.answers){const got=q.target.startsWith('D')?z.limit.state:z.annual.state;scoreFields++;if(got===q.expected)scoreExact++;}
  scoreRows++;
 }
 ck('E175 frozen 77 fields',scoreFields===77&&scoreExact===77,{fields:scoreFields,exact:scoreExact,rows:scoreRows});
 let keyCases=0,keyPass=0;
 for(const j of [1,2,3]){
  const p=api.stage(e175,j),baseResult=api.eval175(p),keys=Object.keys(p.target),expected=vector(baseResult);
  for(let shift=0;shift<keys.length;shift++){
   const q=clone(p),rot=[...keys.slice(shift),...keys.slice(0,shift)];q.target=Object.fromEntries(rot.map(k=>[k,p.target[k]]));
   if(stable(vector(api.eval175(q)))===stable(expected))keyPass++;keyCases++;
  }
 }
 ck('E175 frozen 22 key orders',keyCases===22&&keyPass===22,{cases:keyCases,passed:keyPass});
 let sixFields=0,sixExact=0,rowOrderChecks=0,unreleasedChecks=0;
 for(let i=0;i<e180.steps.length;i++){
  const step=e180.steps[i],z=api.eval180(e180,step,e175.anchors,e182),expected=Object.fromEntries(Object.entries(step.answer).map(([k,index])=>[k,e180.clauses[index].state]));
  for(const [k,v] of Object.entries(expected)){sixFields++;if(z.states[k]===v)sixExact++;}
  const reversed=api.eval180(e180,{...step,active:[...step.active].reverse()},e175.anchors,e182);rowOrderChecks++;
  if(stable(z.states)!==stable(reversed.states))failures.push({name:'E180 row order',step:i});
  const ix=e180.raw.findIndex((_,k)=>!step.active.includes(k));
  if(ix>=0){const extra=api.eval180(e180,step,e175.anchors,e182,[...step.active,ix]);unreleasedChecks++;if(stable(z.states)!==stable(extra.states)||!extra.rejected.some(x=>x.index===ix&&x.reason==='NOT_RELEASED'))failures.push({name:'E180 unreleased',step:i,index:ix});}
 }
 ck('E180 frozen 21x6',sixFields===126&&sixExact===126,{fields:sixFields,exact:sixExact,rowOrderChecks,unreleasedChecks});
 const historicalStep=e180.steps.find(s=>s.label==='reveal old year'),currentStep=e180.steps.find(s=>s.label==='remaining limits');
 const historicalActive=api.active(e180,historicalStep,e175.anchors),currentActive=api.active(e180,currentStep,e175.anchors);
 const historical=api.eval182(case8,e182.clauses,historicalActive.all,e175.anchors,'Y1980'),current=api.eval182(case8,e182.clauses,currentActive.all,e175.anchors,'Y1981');
 const historicalStates=Object.fromEntries(Object.entries(historical.claims).map(([k,v])=>[k,v.state])),currentStates=Object.fromEntries(Object.entries(current.claims).map(([k,v])=>[k,v.state]));
 const expectedHistorical={limit:'T',annual1980:'T',activation:'X',solarJi:'X',changJi:'X',limitFlank:'X'},expectedCurrent={limit:'T',annual1980:'X',activation:'T',solarJi:'T',changJi:'T',limitFlank:'STRUCTURE_ONLY'};
 ck('E182 historical/current two-view regression',stable(historicalStates)===stable(expectedHistorical)&&stable(currentStates)===stable(expectedCurrent),{historical:historicalStates,current:currentStates});
 const summary={runtime:'V8 adapter via functions.exec; not native Node',permutation:{total:permutationTotal,groups:permutationGroups,legacyFailures:oldDifferentSourceFailures,legacyDenominator:54},natalCases:natalCases.length,evidenceCases:evidenceCases.length,E175:{fields:scoreFields,exact:scoreExact,keyOrders:keyCases,keyPass},E180:{fields:sixFields,exact:sixExact,rowOrderChecks,unreleasedChecks},E182:{historical:historicalStates,current:currentStates},checks:checks.length,passed:checks.filter(x=>x.pass).length,failed:failures.length};
 return {summary,checks,natalResults,evidenceResults,failures};
}
const result=runCandidateControls(candidate,oldEval175,...Object.values(inputs));
console.log(JSON.stringify(result,null,2));
if(result.summary.failed)process.exitCode=1;
