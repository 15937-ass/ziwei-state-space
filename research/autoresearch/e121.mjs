import fs from 'node:fs';
const dir=new URL('.',import.meta.url);
function run(f){
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),assert=(b,m)=>{if(!b)throw Error(m)},AND=xs=>xs.includes("F")?"F":xs.every(x=>x==="T")?"T":"U";
 function base(c,mode){return Object.fromEntries([["primary","T"],["ziwu",[0,6].includes(c.center)?"T":"F"],...f.actions.map(a=>[a,"U"]),["purpleGate",mode==="partial"?"T":"U"]])}
 function oracle(c,mode){
  const rows=["initial","positive","adverse","scopeCheck"].flatMap(k=>c[k]);const sites=[c.center,(c.center+4)%12,(c.center+6)%12,(c.center+8)%12],s=new Set(rows.filter(x=>sites.includes(x[1])).map(x=>x[0])),closed=c.closed;
  const check=(k,b)=>b?"T":closed.includes(k)?"F":"U";
  const groups=[["三台","八座"],["台辅","封诰"],["天官","天福"],["恩光","天贵"]].map(g=>g.every(n=>s.has(n)));
  const good=["禄","权","科"].map(k=>[...s].some(n=>n.endsWith(k)&&n!=="禄存"));
  const mal=["铃星","火星","擎羊","陀罗"].some(n=>s.has(n)),bad=mal||[...s].some(n=>n.endsWith("忌")||n==="地空");
  return {...base(c,mode),good:check("good",mode==="full"?good.every(Boolean):good.some(Boolean)),aux:check("aux",["左辅","右弼","天魁","天钺","文昌","文曲"].some(n=>s.has(n))),pairs:mode==="full"?check("pairs",groups.every(Boolean)):groups.some(Boolean)?"T":c.center===0?"F":"U",wu:check("wu",s.has("天巫")),clean:bad?"F":"U",purple:check("purple",s.has("紫微")),malefic:check("malefic",mal),tanJi:check("tanJi",rows.some(x=>x[0]==="贪狼忌"&&x[1]===c.center)),purpleGate:mode==="full"?(mal?"F":"U"):"T"};
 }
 function update(x,a,v,mode){let n={...x,[a]:v};if(n.malefic==="T"||n.tanJi==="T")n.clean="F";if(mode==="full"&&n.malefic==="T")n.purpleGate="F";return n;}
 function judge(x,targets){
  const status=Object.fromEntries(f.rules.map(r=>[r.id,AND(r.requires.map(k=>x[k]))]));
  const claims=Object.fromEntries(targets.map(n=>{const paths=f.rules.filter(r=>r.claims.includes(n)),support=paths.filter(r=>status[r.id]==="T").map(r=>r.id),pending=paths.filter(r=>status[r.id]==="U").map(r=>r.id);return [n,{state:support.length?"supported":pending.length?"pending":"unsupported",support,pending,failed:paths.filter(r=>status[r.id]==="F").map(r=>r.id)}]}));
  return {status,claims};
 }
 const relevant=t=>f.rules.filter(r=>r.claims.some(n=>t.includes(n))).map(r=>r.id);
 function select(x,asked,t,mode,policy){
  if(policy!=="adaptive")return f.orders[policy].find(a=>!asked.includes(a)&&x[a]==="U");
  const old=judge(x,t),live=relevant(t).filter(k=>old.status[k]==="U"),pending=t.filter(n=>old.claims[n].state==="pending");
  const choices=f.actions.filter(a=>!asked.includes(a)&&x[a]==="U");
  // Uniform hypothetical values are a heuristic only. No true value or case identity enters this function.
  const scores=choices.map(a=>{
   const vals=a==="clean"?["F","U"]:["T","F","U"];
   const branches=vals.map(v=>{const n=judge(update(x,a,v,mode),t);return {claim:pending.filter(k=>n.claims[k].state!=="pending").length,path:live.filter(k=>n.status[k]!=="U").length}});
   const claim=branches.reduce((z,b)=>z+b.claim,0)/vals.length,path=branches.reduce((z,b)=>z+b.path,0)/vals.length;
   return {a,claim,path,branches};
  });
  scores.sort((a,b)=>b.claim-a.claim||b.path-a.path||f.actions.indexOf(a.a)-f.actions.indexOf(b.a));
  return scores[0]?.a;
 }
 function trace(c,mode,target,policy,duplicate=false){
  const full=oracle(c,mode),ref=judge(full,target),rel=relevant(target);let x=base(c,mode),asked=[],history=[];
  const snapshot=(a,v)=>{const j=judge(x,target);return {cost:history.length,action:a,reply:v,facts:{...x},...j,confirmed:target.filter(n=>j.claims[n].state!=="pending"&&j.claims[n].state===ref.claims[n].state).length,supported:target.filter(n=>j.claims[n].state==="supported"&&ref.claims[n].state==="supported").length,unanswered:target.filter(n=>ref.claims[n].state==="supported"&&j.claims[n].state!=="supported").length,wrongSupported:target.filter(n=>j.claims[n].state==="supported"&&ref.claims[n].state!=="supported").length,wrongUnsupported:target.filter(n=>j.claims[n].state==="unsupported"&&ref.claims[n].state!=="unsupported").length,missedFailedPaths:rel.filter(k=>ref.status[k]==="F"&&j.status[k]!=="F").length,missedStrict:rel.includes("T")&&ref.status.T==="F"&&j.status.T!=="F"}};
  history.push(snapshot(null,null));
  for(let i=1;i<=8;i++){
   if(target.every(n=>history.at(-1).claims[n].state!=="pending"))break;
   if(duplicate&&i===1){history.push(snapshot("repeat_primary","T"));continue;}
   const a=select(x,asked,target,mode,policy);if(!a)break;
   asked.push(a);x=update(x,a,full[a],mode);history.push(snapshot(a,full[a]));
  }
  return {ref,history,firstStrict:history.find(h=>h.status.T==="F")?.cost??null,firstChanged:history.find(h=>h.cost>0&&target.some(n=>h.claims[n].state!==history[0].claims[n].state))?.cost??null,completed:target.every(n=>history.at(-1).claims[n].state!=="pending"),finalCost:history.at(-1).cost};
 }
 let records=[],oracles=[],checks=0;
 for(const [i,c] of f.cases.entries())for(const mode of f.modes){
  const x=oracle(c,mode);oracles.push({case:i,mode,x});
  for(const [goal,target] of Object.entries(f.targets))for(const p of ["fixed","adverse_first","adaptive","adaptive_duplicate"]){
   const tr=trace(c,mode,target,p==="adaptive_duplicate"?"adaptive":p,p==="adaptive_duplicate");
   for(let k=1;k<tr.history.length;k++){const a=tr.history[k-1],b=tr.history[k];assert(b.wrongSupported===0&&b.wrongUnsupported===0,"false decision");assert(target.every(n=>a.claims[n].state==="pending"||a.claims[n].state===b.claims[n].state),"nonmonotonic");checks++}
   records.push({case:i,mode,goal,policy:p,...tr});
  }
 }
 let summaries={};
 for(const [goal,t] of Object.entries(f.targets)){
  summaries[goal]={};for(const p of ["fixed","adverse_first","adaptive","adaptive_duplicate"]){
   const rows=records.filter(r=>r.goal===goal&&r.policy===p);
   summaries[goal][p]={completionCost:rows.map(r=>r.completed?r.finalCost:null),firstStrict:rows.map(r=>r.firstStrict),firstChanged:rows.map(r=>r.firstChanged),budgets:f.budgets.map(b=>{const hs=rows.map(r=>r.history[Math.min(b,r.history.length-1)]);return {budget:b,confirmed:hs.reduce((z,h)=>z+h.confirmed,0),n:rows.length*t.length,supported:hs.reduce((z,h)=>z+h.supported,0),supportDenom:rows.reduce((z,r)=>z+t.filter(n=>r.ref.claims[n].state==="supported").length,0),unanswered:hs.reduce((z,h)=>z+h.unanswered,0),wrongSupported:hs.reduce((z,h)=>z+h.wrongSupported,0),wrongUnsupported:hs.reduce((z,h)=>z+h.wrongUnsupported,0),missedFailedPaths:hs.reduce((z,h)=>z+h.missedFailedPaths,0),missedStrict:hs.filter(h=>h.missedStrict).length,spent:hs.reduce((z,h)=>z+h.cost,0),complete:hs.filter(h=>t.every(n=>h.claims[n].state!=="pending")).length}})};
  }
 }
 const duplicate=records.filter(r=>r.policy==="adaptive_duplicate").map(r=>{const original=records.find(q=>q.case===r.case&&q.mode===r.mode&&q.goal===r.goal&&q.policy==="adaptive");const n=Math.min(original.history.length,r.history.length-1);for(let i=0;i<n;i++){assert(eq(original.history[i].facts,r.history[i+1].facts),"repeat changed evidence");assert(eq(original.history[i].claims,r.history[i+1].claims),"repeat changed claim");}return {case:r.case,mode:r.mode,goal:r.goal,matchedSteps:n}});
 // Post-hoc oracle lower bound: enumerate subsets of the eight independent query types, not a policy, no hidden inputs in actual selection.
 const bounds=[];for(const [i,c] of f.cases.entries())for(const mode of f.modes)for(const [goal,t] of Object.entries(f.targets)){
  const full=oracle(c,mode),ref=judge(full,t);let best=9,witness=[];
  for(let mask=0;mask<256;mask++){const as=f.actions.filter((a,k)=>mask&(1<<k));if(as.length>best)continue;let x=base(c,mode);for(const a of as)x=update(x,a,full[a],mode);const j=judge(x,t);if(t.every(n=>j.claims[n].state===ref.claims[n].state)){if(as.length<best){best=as.length;witness=[]}witness.push(as)}}
  bounds.push({case:i,mode,goal,min:best,witness});
 }
 return {experiment:"E121",input_commit:f.input_commit,stats:{cases:2,sourceGroups:1,derivedTasks:8,policies:4,trajectories:records.length,transitionChecks:checks,duplicateControls:duplicate.length},oracles,summaries,records,duplicate,bounds,limits:["predicate oracle abstracts away actual palace reads and rule compilation costs","E120 scope and bundled semantic readings inherited, not adjudicated","pending-to-unsupported is candidate exclusion, no supported-to-unsupported path observed; no independent expert or reality score","adaptive heuristic scores hypothetical branches uniformly, not calibrated probabilities; oracle lower bound not an executable strategy"]};
}
const f=JSON.parse(fs.readFileSync(new URL('E121_fixture.json',dir),'utf8'));
const out=JSON.stringify(run(f),null,2)+'\n';
if(process.argv.includes('--check')){if(out!==fs.readFileSync(new URL('E121.json',dir),'utf8'))throw Error('result mismatch');console.log('E121 check passed')}else process.stdout.write(out);
