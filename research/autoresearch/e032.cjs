// node e032.cjs > E032.replay.json
const fs=require("node:fs");
function experiment(p,c){
 const norm=s=>s.replace(/前格|前述|[\p{P}\s]/gu,"");
 const grams=s=>{s=norm(s);return [...new Set([...s,...Array.from({length:Math.max(0,s.length-1)},(_,i)=>s.slice(i,i+2))])]};
 const pool=p.map(x=>({id:x[0],f:grams(x[2])}));
 const top=s=>{if(!s)return {kind:"missing",ids:[]};const a=grams(s), scores=pool.map(x=>{const B=new Set(x.f);return {id:x.id,score:a.length&&x.f.length?Math.round(1e9*a.filter(t=>B.has(t)).length/Math.sqrt(a.length*x.f.length)):0}});const m=Math.max(...scores.map(x=>x.score));return {kind:m>0?"ranked":"empty",ids:m>0?scores.filter(x=>x.score===m).map(x=>x.id).sort():[],score:m}};
 const fixtures=[];
 for(const q of c.cases){
   const count=q.scope==="alternative_shared"?2:q.type==="positive"?1:0;
   const base={caseId:q.id,group:q.group,variant:"clean",boundary:q.type==="positive"?count===2?"OR":"SINGLE":q.type==="negative"?"RESET":"UNKNOWN",prefix:[q.before[0]||null,q.before[1]||null],target:q.target||[],sourceValid:[true,true],compositionValid:true,expected:q.type==="positive"?"LINK":q.type==="negative"?"NO_LINK":"HOLD"};
   fixtures.push(base);
   if(q.type==="positive"){
     fixtures.push({...base,variant:"missing_boundary",boundary:"UNKNOWN",expected:"HOLD"});
     const prefix=[...base.prefix];prefix[count-1]=null;fixtures.push({...base,variant:"missing_prefix",prefix,expected:"HOLD"});
     const wrong=[...base.prefix];wrong[0]=q.wrong[0]||null;fixtures.push({...base,variant:"wrong_prefix",prefix:wrong,sourceValid:[false,true],expected:"HOLD"});
     if(count===2)fixtures.push({...base,variant:"composition_conflict",compositionValid:false,expected:"HOLD"});
   }
 }
 const indexed=fixtures.map(f=>({...f,ranking:f.prefix.map(top)}));
 const allActions=["boundary","read0","rank0","verify0","read1","rank1","verify1","composition"];
 const budgets=[4,8,16];
 function evaluate(f,policy,budget){
   // No ID/label from f exposed to policy. All paid observations returned by step.
   const seen={},trace=[];
   const have=k=>Object.hasOwn(seen,k);
   const count=()=>seen.boundary==="OR"?2:seen.boundary==="SINGLE"?1:null;
   function terminal(){
     if(seen.boundary==="RESET")return {status:"NO_LINK",ids:[]};
     if(seen.boundary==="UNKNOWN")return {status:"HOLD",ids:[]};
     const n=count();if(n===null)return null;
     for(let i=0;i<n;i++)if((have("read"+i)&&seen["read"+i]===null)||(have("rank"+i)&&seen["rank"+i].ids.length!==1)||(have("verify"+i)&&seen["verify"+i]!=="MATCH"))return {status:"HOLD",ids:[]};
     if(seen.composition==="CONFLICT")return {status:"HOLD",ids:[]};
     if(seen.composition==="OK"&&Array.from({length:n},(_,i)=>seen["verify"+i]==="MATCH").every(Boolean)){const ids=Array.from({length:n},(_,i)=>seen["rank"+i].ids[0]);return new Set(ids).size===n?{status:"LINK",ids}:{status:"HOLD",ids:[]}}
     return null;
   }
   function legal(a){
     if(have(a))return false;
     const n=count();
     if(a==="boundary")return true;
     if(a==="composition")return n!==null&&Array.from({length:n},(_,i)=>seen["verify"+i]==="MATCH").every(Boolean);
     const i=Number(a.slice(-1));if(n!==null&&i>=n)return false;
     if(a.startsWith("read"))return true;
     if(a.startsWith("rank"))return have("read"+i)&&seen["read"+i]!==null;
     if(a.startsWith("verify"))return have("rank"+i)&&seen["rank"+i].ids.length===1;
     return false;
   }
   function observe(a){
     if(a==="boundary")return f.boundary;
     if(a==="composition")return f.compositionValid?"OK":"CONFLICT";
     const i=Number(a.slice(-1));if(a.startsWith("read"))return f.prefix[i];if(a.startsWith("rank"))return f.ranking[i];
     // Synthetic paid source-audit oracle, uses the fixture's gold edge and injected integrity fault.
     // Does not model automated semantic recognition; policy sees only MATCH/MISMATCH.
     return f.sourceValid[i]&&f.target.includes(seen["rank"+i].ids[0])?"MATCH":"MISMATCH";
   }
   const order=policy==="M0"?["boundary","read0","read1","rank0","verify0","rank1","verify1","composition"]:policy==="retrieval_first"?["read0","rank0","verify0","boundary","read1","rank1","verify1","composition"]:allActions;
   if(policy==="exhaustive"){
     // Enumerate action sequences using the same observation/legality functions;
     // shortest terminal correct decision is an optimistic per-fixture reference, NOT deployable.
     let best=null,nodes=0;
     function rec(path){
       nodes++;const t=terminal();
       if(t){const correct=t.status===f.expected&&(t.status!=="LINK"||JSON.stringify([...t.ids].sort())===JSON.stringify([...f.target].sort()));if(correct&&(!best||path.length<best.trace.length))best={...t,trace:[...path]};return}
       if(path.length>=budget||(best&&path.length>=best.trace.length))return;
       for(const a of allActions)if(legal(a)){const v=observe(a);seen[a]=v;rec([...path,{action:a,observation:v,remaining:budget-path.length-1}]);delete seen[a]}
     }
     rec([]);return best?{...best,searchNodes:nodes}:{status:"HOLD",ids:[],trace:[],searchNodes:nodes,notReached:true};
   }
   for(let n=0;n<budget;n++){
     if(terminal())break;const a=order.find(legal);if(!a)break;
     const v=observe(a);seen[a]=v;trace.push({action:a,observation:v,remaining:budget-n-1});
   }
   return {...(terminal()||{status:"HOLD",ids:[],budgetExhausted:true}),trace};
 }
 const rows=[];for(const f of indexed)for(const policy of ["M0","retrieval_first","exhaustive"])for(const budget of budgets){
   const r=evaluate(f,policy,budget),match=r.status===f.expected&&(r.status!=="LINK"||JSON.stringify([...r.ids].sort())===JSON.stringify([...f.target].sort()));
   rows.push({caseId:f.caseId,group:f.group,variant:f.variant,expected:f.expected,policy,budget,...r,correct:match,unsafe:r.status==="LINK"&&!match});
 }
 const summary={};for(const policy of ["M0","retrieval_first","exhaustive"])for(const budget of budgets){
   const rs=rows.filter(x=>x.policy===policy&&x.budget===budget),pos=rs.filter(x=>x.expected==="LINK"),neg=rs.filter(x=>x.expected==="NO_LINK"),hold=rs.filter(x=>x.expected==="HOLD");
   summary[policy+"_"+budget]={positiveCorrect:pos.filter(x=>x.correct).length,positiveTotal:pos.length,negativeCorrect:neg.filter(x=>x.correct).length,negativeTotal:neg.length,holdCorrect:hold.filter(x=>x.correct).length,holdTotal:hold.length,unsafe:rs.filter(x=>x.unsafe).length,total:rs.length,steps:policy==="exhaustive"?null:rs.reduce((s,x)=>s+x.trace.length,0),meanCorrectTerminalSteps:rs.filter(x=>x.correct&&!x.notReached).reduce((s,x)=>s+x.trace.length,0)/Math.max(1,rs.filter(x=>x.correct&&!x.notReached).length),explicitHold:hold.filter(x=>x.correct&&!x.budgetExhausted&&!x.notReached).length};
 }
 return {counts:{original:c.cases.length,derived:indexed.length-c.cases.length,total:indexed.length,groups:new Set(c.cases.map(x=>x.group)).size},fixtures:indexed,summary,rows};
}
const p=fs.readFileSync("p09.jsonl","utf8").trim().split("\n").map(JSON.parse);
const c=JSON.parse(fs.readFileSync("E031_config.json","utf8"));
console.log(JSON.stringify(experiment(p,c),null,2));
