import fs from 'node:fs';
const dir=new URL('.',import.meta.url);
function run(f){
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),assert=(v,m)=>{if(!v)throw Error(m)},AND=xs=>xs.includes("F")?"F":xs.every(x=>x==="T")?"T":"U";
 const names=f.claims, modes=["full","partial"], rules=f.sourceRules, methods=["strict","direct","incremental"];
 const stages=["initial","positive","adverse","scopeCheck"];
 function facts(center,rows,closed,mode){
  const sites=[center,(center+4)%12,(center+6)%12,(center+8)%12], set=new Set(rows.filter(x=>sites.includes(x[1])).map(x=>x[0]));
  const at=(name,p)=>rows.some(x=>x[0]===name&&x[1]===p),check=(name,v)=>v?"T":closed.includes(name)?"F":"U";
  const goodKinds=["禄","权","科"].map(k=>[...set].some(n=>n.endsWith(k)&&n!=="禄存"));
  const group=[["三台","八座"],["台辅","封诰"],["天官","天福"],["恩光","天贵"]];
  const found=group.map(g=>g.every(n=>set.has(n)));
  // For B incomplete group transcription, partial rule remains unknown even after closure. No absent conclusion from hidden observations.
  const pairAll=found.every(Boolean),pairAny=found.some(Boolean),partialUnknown=!closed.includes("pairAny");
  const mal=[...set].some(n=>["铃星","火星","擎羊","陀罗"].includes(n));
  const adverse=mal||[...set].some(n=>n.endsWith("忌")||n==="地空");
  const x={primary:check("primary",at("贪狼",center)),ziwu:[0,6].includes(center)?"T":"F",good:check("good",mode==="full"?goodKinds.every(Boolean):goodKinds.some(Boolean)),aux:check("aux",["左辅","右弼","天魁","天钺","文昌","文曲"].some(n=>set.has(n))),pairs:mode==="full"?check("pairs",pairAll):pairAny?"T":partialUnknown?"U":"F",wu:check("wu",set.has("天巫")),clean:adverse?"F":"U",purple:check("purple",set.has("紫微")),malefic:check("malefic",mal),tanJi:check("tanJi",at("贪狼忌",center)),purpleGate:mode==="full"?(mal?"F":"U"):"T"};
  return {x,sites,goodKinds,found,scopeStars:[...set].sort()};
 }
 function evalRule(r,x){return AND(r.requires.map(k=>x[k]));}
 function outputs(active,status){
  return Object.fromEntries(names.map(n=>{let rr=active.filter(r=>r.claims.includes(n)),support=rr.filter(r=>status[r.id]==="T").map(r=>r.id),pending=rr.filter(r=>status[r.id]==="U").map(r=>r.id),failed=rr.filter(r=>status[r.id]==="F").map(r=>r.id);return [n,{state:support.length?"supported":pending.length?"pending":"unsupported",support,pending,failed}]}));
 }
 function evaluate(c,mode,variant){
  let rows=[],closed=["primary"],prevX={},cache={},out=[];
  for(const stage of stages){
   let add=c[stage].map(x=>x.slice());if(variant==="mask"||variant==="duplicate")add=add.filter(x=>!["恩光","天贵"].includes(x[0]));
   if(variant==="duplicate"&&stage==="scopeCheck")add.push(...c.adverse.map(x=>x.slice()),...c.positive.filter(x=>!["恩光","天贵"].includes(x[0])).map(x=>x.slice()));
   rows=[...new Map([...rows,...add].map(x=>[JSON.stringify(x),x])).values()];
   if(stage==="scopeCheck"){closed.push(...c.closed);if(c.center===0&&variant==="normal")closed.push("pairAny");if(variant!=="normal"){closed=closed.filter(x=>x!=="pairs"&&x!=="pairAny");}}
   const info=facts(c.center,rows,closed,mode),x=info.x,change=Object.keys(x).filter(k=>x[k]!==prevX[k]);
   const statuses=Object.fromEntries(rules.map(r=>[r.id,evalRule(r,x)]));
   const updated=rules.filter(r=>r.requires.some(k=>change.includes(k))||cache[r.id]===undefined);
   for(const r of updated)cache[r.id]=evalRule(r,x);
   assert(eq(statuses,cache),"incremental mismatch");
   const strict=rules.filter(r=>["G","T","P","W","K"].includes(r.id));
   const res={strict:outputs(strict,statuses),direct:outputs(rules,statuses),incremental:outputs(rules,cache)};
   assert(eq(res.direct,res.incremental),"output mismatch");
   out.push({stage,added:add,changed:change,checks:{strict:strict.length,direct:rules.length,incremental:updated.length},facts:info,ruleStatus:statuses,outputs:res});
   prevX=x;
  }
  return out;
 }
 const records=[];
 for(const [i,c] of f.cases.entries())for(const mode of modes)for(const variant of i===0?["normal","mask","duplicate"]:["normal"]){const trace=evaluate(c,mode,variant);records.push({case:i,mode,variant,trace});}
 const normal=records.filter(r=>r.variant==="normal"), controls=records.filter(r=>r.variant!=="normal");
 const get=(r,stage,method,claim)=>r.trace.find(s=>s.stage===stage).outputs[method][claim].state;
 const final=normal.map(r=>({case:r.case,mode:r.mode,claims:Object.fromEntries(methods.map(m=>[m,Object.fromEntries(names.map(n=>[n,get(r,"scopeCheck",m,n)]))]))}));
 // Manual reference: conservative source-check claims G,W,K, and rejected strict T; no scoring unadjudicated political targets.
 const reference=[{case:0,expected:{external_work:"supported",commercial_preferred:"supported",competition:"unsupported",cross_group_reliance:"unsupported"}},{case:1,expected:{external_work:"supported",commercial_preferred:"unsupported",competition:"supported",cross_group_reliance:"unsupported"}}];
 let score={};for(const m of methods){let correct=0,n=0,unanswered=0,unsupportedRetained=0,overWithdrawn=0;for(const r of normal){let exp=reference[r.case].expected;for(const [claim,gold] of Object.entries(exp)){n++;let got=get(r,"scopeCheck",m,claim);correct+=got===gold;unanswered+=gold==="supported"&&got!=="supported";unsupportedRetained+=gold==="unsupported"&&got==="supported";overWithdrawn+=gold==="supported"&&get(r,"positive",m,claim)==="supported"&&got!=="supported";}}score[m]={correct,n,unanswered,unsupportedRetained,overWithdrawn,politicalUnscored:normal.length*3};}
 const paired=normal.flatMap(r=>r.trace.map(s=>({case:r.case,mode:r.mode,stage:s.stage,agree:names.filter(n=>eq(s.outputs.direct[n],s.outputs.incremental[n])).length,strictDifferences:names.filter(n=>s.outputs.strict[n].state!==s.outputs.direct[n].state)})));
 const controlChecks=modes.map(mode=>{let a=controls.find(r=>r.mode===mode&&r.variant==="mask"),b=controls.find(r=>r.mode===mode&&r.variant==="duplicate");let x=normal.find(r=>r.case===0&&r.mode===mode);let finalMask=a.trace.at(-1),finalDup=b.trace.at(-1);assert(eq(finalMask.outputs,finalDup.outputs),"duplicate");return {mode,maskEqualDuplicate:true,normalMediation:get(x,"scopeCheck","direct","political_mediation"),maskMediation:get(a,"scopeCheck","direct","political_mediation"),externalHeld:get(a,"scopeCheck","direct","external_work")==="supported",noStrictSupport:finalMask.ruleStatus.T==="F"};});
 const strictCounter=normal.filter(r=>r.trace.find(s=>s.stage==="adverse").ruleStatus.T==="F").length;
 const first=paired.find(r=>r.strictDifferences.length);
 return {experiment:"E120",input_commit:f.input_commit,stats:{sourceCases:2,sourceGroups:1,normalTraces:normal.length,normalStageRows:paired.length,claimAgreement:paired.reduce((n,r)=>n+r.agree,0),claimDenominator:paired.length*names.length,strictBlockedByAdverse:strictCounter,strictBlockedDenominator:normal.length,negativeControls:controlChecks.length,fullVsPartialFinalMediation:final.filter(r=>r.case===0).map(r=>({mode:r.mode,state:r.claims.direct.political_mediation})),recomputeChecks:normal.flatMap(r=>r.trace).reduce((n,s)=>n+s.checks.direct,0),incrementalChecks:normal.flatMap(r=>r.trace).reduce((n,s)=>n+s.checks.incremental,0)},score,reference,first,paired,final,controlChecks,records,limits:["reference is hand-checked rule support, not independent author or real world truth; unsupported means no support in tested catalogue, not negation","two alternative bundled readings are sensitivity only, not exhaustive semantics; B incomplete pair transcription leaves partial U","political claims unscored independently, no model/semantic/real-life evaluation; stages are research reveal order not actual author actions","direct and incremental use same rules, equivalence by construction verified; no learned mechanism or weights"]};
}
const f=JSON.parse(fs.readFileSync(new URL('E120_fixture.json',dir),'utf8'));
const out=JSON.stringify(run(f),null,2)+'\n';
if(process.argv.includes('--check')){if(out!==fs.readFileSync(new URL('E120.json',dir),'utf8'))throw Error('result mismatch');console.log('E120 check passed')}else process.stdout.write(out);
