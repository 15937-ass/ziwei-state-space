import fs from 'node:fs';
const dir=new URL('.',import.meta.url);
function run(f){
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),assert=(v,m)=>{if(!v)throw Error(m)},AND=xs=>xs.includes("F")?"F":xs.every(x=>x==="T")?"T":"U";
 function base(c){return {xiang:c.main==="天相"?"T":"F",liang:c.main==="天梁"?"T":"F",sihai:[5,11].includes(c.center)?"T":"F",...Object.fromEntries(f.actions.map(a=>[a,"U"]))}}
 function oracle(c,mode){
  const p=c.center,at=(n,s)=>c.rows.some(r=>r[0]===n&&r[1]===s),opp=(p+6)%12,scope=[p,(p+4)%12,opp,(p+8)%12],b=v=>v?"T":"F";
  const lu=c.rows.find(r=>r[0]==="禄存")?.[1],ma=c.rows.find(r=>r[0]==="天马")?.[1];
  return {...base(c),opposite_wupo:b(["武曲","武曲科","武曲权","武曲禄","武曲忌"].some(n=>at(n,opp))&&["破军","破军权","破军禄"].some(n=>at(n,opp))),wu_trans:b(scope.some(s=>at("武曲科",s)||at("武曲权",s))),auspicious:mode==="single_auspicious"&&scope.some(s=>at("天魁",s)||at("天钺",s))?"T":"U",luma:b([p,opp].includes(lu)&&[p,opp].includes(ma)),opposite_tiantong:b(at("天同",opp)),same_horse:b(at("天马",p)),firebell_flank:b((at("火星",(p+11)%12)&&at("铃星",(p+1)%12))||(at("铃星",(p+11)%12)&&at("火星",(p+1)%12))),heavy_adverse:"U"};
 }
 function judge(x,t){const status=Object.fromEntries(f.rules.map(r=>[r.id,AND(r.requires.map(k=>x[k]))]));const claims=Object.fromEntries(t.map(n=>{const paths=f.rules.filter(r=>r.claims.includes(n)),support=paths.filter(r=>status[r.id]==="T").map(r=>r.id),pending=paths.filter(r=>status[r.id]==="U").map(r=>r.id);return [n,{state:support.length?"supported":pending.length?"pending":"unsupported",support,pending,failed:paths.filter(r=>status[r.id]==="F").map(r=>r.id)}]}));return {status,claims};}
 const relevant=t=>f.rules.filter(r=>r.claims.some(n=>t.includes(n))).map(r=>r.id);
 function select(x,asked,t,policy){
  if(policy!=="adaptive")return f.orders[policy].find(a=>!asked.includes(a)&&x[a]==="U");
  const old=judge(x,t),live=relevant(t).filter(k=>old.status[k]==="U"),pending=t.filter(n=>old.claims[n].state==="pending"),choices=f.actions.filter(a=>!asked.includes(a)&&x[a]==="U");
  const scores=choices.map(a=>{const vals=["T","F","U"];const branches=vals.map(v=>{const n=judge({...x,[a]:v},t);return {claim:pending.filter(k=>n.claims[k].state!=="pending").length,path:live.filter(k=>n.status[k]!=="U").length}});return {a,claim:branches.reduce((z,b)=>z+b.claim,0)/vals.length,path:branches.reduce((z,b)=>z+b.path,0)/vals.length};});
  scores.sort((a,b)=>b.claim-a.claim||b.path-a.path||f.actions.indexOf(a.a)-f.actions.indexOf(b.a));return scores[0]?.a;
 }
 function trace(c,mode,t,policy,duplicate=false){
  const full=oracle(c,mode),ref=judge(full,t),rel=relevant(t),decidable=t.filter(n=>ref.claims[n].state!=="pending");let x=base(c),asked=[],history=[];
  function snap(action,reply){const j=judge(x,t);return {cost:history.length,action,reply,facts:{...x},...j,confirmed:decidable.filter(n=>j.claims[n].state===ref.claims[n].state).length,supported:t.filter(n=>j.claims[n].state==="supported"&&ref.claims[n].state==="supported").length,unanswered:t.filter(n=>ref.claims[n].state==="supported"&&j.claims[n].state!=="supported").length,wrongSupported:t.filter(n=>j.claims[n].state==="supported"&&ref.claims[n].state!=="supported").length,wrongUnsupported:t.filter(n=>j.claims[n].state==="unsupported"&&ref.claims[n].state!=="unsupported").length,missedFailedPaths:rel.filter(k=>ref.status[k]==="F"&&j.status[k]!=="F").length};}
  history.push(snap(null,null));for(let i=1;i<=8;i++){if(t.every(n=>history.at(-1).claims[n].state!=="pending"))break;if(duplicate&&i===1){history.push(snap("repeat_primary",c.main));continue;}const a=select(x,asked,t,policy);if(!a)break;asked.push(a);x={...x,[a]:full[a]};history.push(snap(a,full[a]));}
  const minMatch=history.find(h=>t.every(n=>h.claims[n].state===ref.claims[n].state))?.cost??null;
  return {ref,history,decidable:decidable.length,firstMatch:minMatch,stop:history.at(-1).cost,stopReason:t.every(n=>history.at(-1).claims[n].state!=="pending")?"all_resolved":asked.length===f.actions.length?"exhausted_unknown":"budget_or_unknown"};
 }
 let records=[],oracles=[],checks=0;
 for(const [i,c] of f.cases.entries())for(const mode of f.modes){
  const x=oracle(c,mode);oracles.push({case:i,mode,x,full:judge(x,f.claims)});
  for(const [goal,t] of Object.entries(f.targets))for(const p of ["fixed","adverse_first","adaptive","adaptive_duplicate"]){
   const tr=trace(c,mode,t,p==="adaptive_duplicate"?"adaptive":p,p==="adaptive_duplicate");
   for(let k=1;k<tr.history.length;k++){const a=tr.history[k-1],b=tr.history[k];assert(b.wrongSupported===0&&b.wrongUnsupported===0,"false decision");assert(t.every(n=>a.claims[n].state==="pending"||a.claims[n].state===b.claims[n].state),"nonmonotonic");checks++;}
   records.push({case:i,mode,goal,policy:p,...tr});
  }
 }
 const summaries={};for(const [goal,t] of Object.entries(f.targets)){summaries[goal]={};for(const p of ["fixed","adverse_first","adaptive","adaptive_duplicate"]){const rows=records.filter(r=>r.goal===goal&&r.policy===p);summaries[goal][p]={firstMatch:rows.map(r=>r.firstMatch),stop:rows.map(r=>r.stop),stopReasons:rows.map(r=>r.stopReason),budgets:f.budgets.map(b=>{const hs=rows.map(r=>r.history[Math.min(b,r.history.length-1)]);return {budget:b,confirmed:hs.reduce((z,h)=>z+h.confirmed,0),n:rows.reduce((z,r)=>z+r.decidable,0),unknown:rows.reduce((z,r)=>z+t.length-r.decidable,0),supported:hs.reduce((z,h)=>z+h.supported,0),supportDenom:rows.reduce((z,r)=>z+t.filter(n=>r.ref.claims[n].state==="supported").length,0),unanswered:hs.reduce((z,h)=>z+h.unanswered,0),wrongSupported:hs.reduce((z,h)=>z+h.wrongSupported,0),wrongUnsupported:hs.reduce((z,h)=>z+h.wrongUnsupported,0),missedFailedPaths:hs.reduce((z,h)=>z+h.missedFailedPaths,0),spent:hs.reduce((z,h)=>z+h.cost,0)}})};}}
 const dup=records.filter(r=>r.policy==="adaptive_duplicate").map(r=>{const a=records.find(q=>q.case===r.case&&q.mode===r.mode&&q.goal===r.goal&&q.policy==="adaptive"),n=Math.min(a.history.length,r.history.length-1);for(let i=0;i<n;i++)assert(eq(a.history[i].claims,r.history[i+1].claims),"duplicate");return {case:r.case,mode:r.mode,goal:r.goal,matchedSteps:n};});
 const a=f.cases[0],b=f.cases[1],normal=oracle(a,"single_auspicious"),mask={...normal,auspicious:"U"},j=judge(normal,f.claims),m=judge(mask,f.claims);
 assert(j.claims.savings.state==="supported"&&m.claims.savings.state==="pending"&&m.claims.volatility.state==="supported","mask");
 const scope={A_natal_luma:normal.luma,A_observe_shen_luma:oracle({...a,center:8},"single_auspicious").luma,B_natal_luma:oracle(b,"single_auspicious").luma,B_has_Tianfu_outside:b.rows.some(([n,p])=>n==="天府"&&p!==b.center),warning:"change observation only, not a valid new full natal or time chart; do not transfer other predicates"};
 assert(scope.A_natal_luma==="F"&&scope.A_observe_shen_luma==="T"&&scope.B_natal_luma==="F","scope");
 // Manual direct branch evidence independently checked from source, not independent semantic gold.
 const checkExpected=[["volatility","supported"],["savings","supported"],["circulation","unsupported"],["severe_loss","pending"]];for(const [k,v] of checkExpected)assert(j.claims[k].state===v,"A ref");
 const bj=judge(oracle(b,"single_auspicious"),f.claims);for(const k of ["service_mode","self_start","effort","limited_sources","hard_accumulation"])assert(bj.claims[k].state==="supported","B ref");
 return {experiment:"E122",input_commit:f.input_commit,stats:{sourceCases:2,sourceGroups:1,derivedTasks:8,trajectories:records.length,transitionChecks:checks,duplicateControls:dup.length,manualReferenceChecks:9},oracles,summaries,records,dup,controls:{scope,mask:{before:{savings:j.claims.savings,volatility:j.claims.volatility},after:{savings:m.claims.savings,volatility:m.claims.volatility}}},limits:["two known public cases, same author and purpose; no held-out expert labels","new domain rule compilation required, thresholds not solved; only inference algorithm transfers","severe_loss in B not covered by selected rule catalogue, unsupported not denial","same scope and time required; no real dynamic chart or outcome verification","condition query abstract cost; full oracle and branch scoring are not independent semantic supervision"]};
}
const f=JSON.parse(fs.readFileSync(new URL('E122_fixture.json',dir),'utf8'));
const out=JSON.stringify(run(f),null,2)+'\n';
if(process.argv.includes('--check')){if(out!==fs.readFileSync(new URL('E122.json',dir),'utf8'))throw Error('result mismatch');console.log('E122 check passed')}else process.stdout.write(out);
