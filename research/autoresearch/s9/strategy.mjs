import {canonical,same,judge,deriveObservations} from './core.mjs';
import {openTopic} from './adapters.mjs';

export const protocol={budget:2,primary:"group pooled positive path recall, equally weighted eligible groups",tie:"menu order",candidate:"mean number of unresolved relevant paths resolved over declared replies including U",earlyStop:"all relevant paths resolved or no remaining relevant unknown/conflicted check",cost:"one abstract predicate query, not a palace/tool cost",globalFixed:"lexical order for E128; original fixed order for career/finance",refuteFirst:"S,C,M for E128 (qualification before base); inherited adverse_first otherwise"};
const alph128={C:["bright","dark","U"],S:["harmonious","isolated","U"],M:["fallen_ji","auspicious","U"]};
const value=v=>({v,evidence:[]});
const unique=x=>[...new Set(x)];
const permutations=a=>a.length===0?[[]]:a.flatMap((x,i)=>permutations(a.filter((_,j)=>i!==j)).map(y=>[x,...y]));
const known=x=>x==="T"||x==="F";
const sum=(a,k)=>a.reduce((n,x)=>n+x[k],0);
const key=x=>JSON.stringify(canonical(x));
function semanticCases(f){
 const rules=f.rules.map(r=>({id:r.id,source:"E128 p52",requires:Object.entries(r.requires).map(([a,v])=>a+"="+v),claims:[r.claim]})),targets=rules.flatMap(r=>r.claims);
 const encode=(obs,a,reply)=>{const n={...obs};for(const v of alph128[a].filter(v=>v!=="U"))n[a+"="+v]=value(reply==="U"?"U":reply===v?"T":"F");return n};
 const init=Object.fromEntries(Object.entries(alph128).flatMap(([a,vs])=>vs.filter(v=>v!=="U").map(v=>[a+"="+v,value("U")])));
 return f.probes.map(p=>({id:p.id,topic:"E128",mode:"given_categories",goal:"all",rules,targets,actions:f.actions,initial:init,alph:alph128,apply:encode,derive:x=>x,ask:a=>p[a],keys:a=>alph128[a].filter(v=>v!=="U").map(v=>a+"="+v),orders:{author:["C","S","M"],fixed:["C","M","S"],refute:["S","C","M"]}}));
}
function topicCases(topic,f){
 const out=[];
 for(const [i,c] of f.cases.entries())for(const mode of f.modes)for(const [goal,targets] of Object.entries(f.targets)){
  const o=openTopic(topic,c,mode,f,topic,{legacyClosure:false}),a=f.actions;
  out.push({id:topic+"_"+i+"_"+mode+"_"+goal,topic,mode,goal,rules:f.rules,targets,actions:a,initial:o.initial,alph:Object.fromEntries(a.map(k=>[k,["T","F","U"]])),apply:(obs,k,v)=>({...obs,[k]:typeof v==="string"?value(v):v}),derive:x=>deriveObservations(x,o.model.derivations),ask:o.ask,keys:k=>[k],orders:{author:f.orders.fixed,fixed:f.orders.fixed,refute:f.orders.adverse_first}});
 }
 return out;
}
function current(c,obs){const facts=c.derive(obs),out=judge(c.rules,facts,c.targets);return {facts,status:out.status,claims:out.claims}}
function relevant(c){return c.rules.filter(r=>r.claims.some(k=>c.targets.includes(k)))}
function legal(c,obs,asked){
 const j=current(c,obs),live=relevant(c).filter(r=>["U","C"].includes(j.status[r.id]));
 return c.actions.filter(a=>!asked.includes(a)&&c.keys(a).some(k=>["U","C"].includes(j.facts[k]?.v??"U")&&live.some(r=>r.requires.includes(k))));
}
function replyValue(v){return typeof v==="string"?v:v.v}
function choose(c,obs,asked,policy){
 const avail=legal(c,obs,asked);if(!avail.length)return null;
 if(policy.order)return avail.slice().sort((a,b)=>policy.order.indexOf(a)-policy.order.indexOf(b))[0];
 const now=current(c,obs),rel=relevant(c),live=rel.filter(r=>now.status[r.id]==="U"),pending=c.targets.filter(k=>now.claims[k].state==="pending");
 const scores=avail.map(a=>{
  const vs=policy.id==="original"&&c.topic==="E128"?c.alph[a].filter(v=>v!=="U"):c.alph[a];
  const hypo=vs.map(v=>{const j=current(c,c.apply(obs,a,v));return {paths:live.filter(r=>known(j.status[r.id])).length,claims:pending.filter(k=>j.claims[k].state!=="pending").length}});
  return {a,paths:sum(hypo,"paths")/vs.length,claims:sum(hypo,"claims")/vs.length};
 });
 scores.sort((a,b)=>(policy.id==="original"&&c.topic!=="E128"?b.claims-a.claims:0)||b.paths-a.paths||c.actions.indexOf(a.a)-c.actions.indexOf(b.a));
 return scores[0].a;
}
function reference(c){let x={...c.initial};for(const a of c.actions)x=c.apply(x,a,c.ask(a));return current(c,x)}
function metrics(c,j,ref){
 const rel=relevant(c).map(r=>r.id),pos=rel.filter(k=>ref.status[k]==="T"),neg=rel.filter(k=>ref.status[k]==="F");
 const coexist=s=>c.topic==="E128"&&(s.S==="T"||s.A==="T")&&(s.T==="T"||s.M==="T");
 return {positive:pos.length,recall:pos.filter(k=>j.status[k]==="T").length,refutations:neg.length,missedRefutations:neg.filter(k=>j.status[k]!=="F").length,strongAssert:rel.filter(k=>j.status[k]==="T"&&ref.status[k]!=="T").length,falseBlock:rel.filter(k=>j.status[k]==="F"&&ref.status[k]!=="F").length,conflicts:rel.filter(k=>j.status[k]==="C").length,missedConflicts:rel.filter(k=>ref.status[k]==="C"&&j.status[k]!=="C").length,coexistence:Number(coexist(j.status)),missedCoexistence:Number(coexist(ref.status)&&!coexist(j.status)),pending:c.targets.filter(k=>j.claims[k].state==="pending").length};
}
function trajectory(c,policy){
 // Isolate the selector from the case id and answer callback; compute full reference only after action selection.
 const {id,ask,...publicCase}=c,asked=[],rawHistory=[];let obs={...publicCase.initial};
 function snap(action,reply){const j=current(publicCase,obs);return {cost:asked.length,action,reply,visible:Object.fromEntries(Object.entries(j.facts).map(([k,v])=>[k,v.v])),status:j.status,j,legal:legal(publicCase,obs,asked)}}
 rawHistory.push(snap(null,null));
 for(let i=0;i<publicCase.actions.length;i++){
  const a=choose(publicCase,obs,asked,policy);if(!a)break;
  const reply=ask(a);asked.push(a);obs=publicCase.apply(obs,a,reply);rawHistory.push(snap(a,replyValue(reply)));
 }
 const ref=reference(c),history=rawHistory.map(h=>({cost:h.cost,action:h.action,reply:h.reply,visible:h.visible,status:h.status,metrics:metrics(publicCase,h.j,ref),legal:h.legal}));
 return {id,history,full:ref.status,stop:history.at(-1).legal.length?"budget":"no_relevant_checks"};
}
function aggregate(traces,b){
 const hs=traces.map(t=>t.history[Math.min(b,t.history.length-1)]),keys=Object.keys(hs[0].metrics);
 const m=Object.fromEntries(keys.map(k=>[k,sum(hs.map(h=>h.metrics),k)]));
 return {...m,cost:sum(hs,"cost"),zeroPositive:hs.filter(h=>h.metrics.positive===0).length,ratio:m.positive?m.recall/m.positive:null};
}
function groupKey(c){
 const j=current(c,c.initial);
 return key({topic:c.topic,mode:c.mode,goal:c.goal,targets:c.targets,rules:c.rules,actions:c.actions,alph:c.alph,initial:j.facts,cost:1});
}
function firstFork(traces){
 for(let i=0;i<traces.length;i++)for(let j=i+1;j<traces.length;j++){
  const a=traces[i],b=traces[j],x=a.history,y=b.history;
  if(x.length>=3&&y.length>=3&&x[1].action===y[1].action&&x[1].reply!==y[1].reply&&x[2].action!==y[2].action)return {a:a.id,b:b.id,first:x[1].action,replies:[x[1].reply,y[1].reply],second:[x[2].action,y[2].action],cost2:[x[2].metrics,y[2].metrics]};
 }
 return null;
}
function bestFixed(rows){
 return rows.slice().sort((a,b)=>b.budgets[2].recall-a.budgets[2].recall||a.budgets[2].missedRefutations-b.budgets[2].missedRefutations||a.budgets[2].strongAssert-b.budgets[2].strongAssert||a.budgets[2].cost-b.budgets[2].cost||a.id.localeCompare(b.id))[0];
}
function conditionalUpper(fixed,actions){
 // hindsight per first-reply stratum; score only, never delivered to a selector.
 const byFirst=[];
 for(const a of actions){
  const rows=fixed.filter(r=>r.order[0]===a),parts=new Map();
  for(const t of rows[0].traces){const reply=t.history[1]?.reply??"no_action";if(!parts.has(reply))parts.set(reply,[]);parts.get(reply).push(t.id);}
  const branches=[...parts.entries()].map(([reply,ids])=>{
   const opts=rows.map(r=>({order:r.order,metrics:aggregate(r.traces.filter(t=>ids.includes(t.id)),2)})).sort((a,b)=>b.metrics.recall-a.metrics.recall||a.order.join().localeCompare(b.order.join()));
   return {reply,ids,bestRecall:opts[0].metrics.recall,bestOrders:opts.filter(x=>x.metrics.recall===opts[0].metrics.recall).map(x=>x.order)};
  });
  byFirst.push({first:a,branches,recall:sum(branches,"bestRecall")});
 }
 return {byFirst,max:Math.max(...byFirst.map(x=>x.recall))};
}
export function runStrategy(f128,f121,f122,old128){
 const all=[...semanticCases(f128),...topicCases("career",f121),...topicCases("finance",f122)],groups=new Map();
 for(const c of all){const k=groupKey(c);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(c)}
 const results=[],excluded=[],controls=[];
 for(const cases of groups.values()){
  const c=cases[0],ids=cases.map(x=>x.id),avail=legal(c,c.initial,[]);
  const differing=avail.filter(a=>unique(cases.map(k=>replyValue(k.ask(a)))).length>1);
  if(cases.length<2||!differing.length){excluded.push({topic:c.topic,mode:c.mode,goal:c.goal,ids,visible:Object.fromEntries(Object.entries(current(c,c.initial).facts).map(([k,v])=>[k,v.v])),reason:cases.length<2?"no matched initial group":"no different first reply",differing});continue;}
  const policies=[{id:"author",order:c.orders.author},{id:"global_fixed",order:c.orders.fixed},{id:"refute_first",order:c.orders.refute},{id:"original"},{id:"candidate"}];
  function evaluate(p){const traces=cases.map(k=>trajectory(k,p));return {id:p.id,order:p.order??null,traces,budgets:[0,1,2,c.actions.length].map(b=>aggregate(traces,b))}}
  const named=policies.map(evaluate),fixed=permutations(c.actions).map(a=>evaluate({id:a.join(","),order:a}));
  const cand=named.find(x=>x.id==="candidate"),best=bestFixed(fixed),sameFirst=bestFixed(fixed.filter(x=>x.order[0]===cand.traces[0].history[1]?.action)),fork=firstFork(cand.traces),upper=conditionalUpper(fixed,c.actions);
  const b=cand.budgets[2],base=best.budgets[2],passes=!!fork&&b.recall>base.recall&&b.missedRefutations<=base.missedRefutations&&b.strongAssert<=base.strongAssert&&b.falseBlock<=base.falseBlock&&b.cost<=base.cost;
  const oldChecks=c.topic==="E128"?[...fixed.map(p=>[p.order.join(""),p]),["adaptive",named.find(p=>p.id==="original")]].flatMap(([name,p])=>p.budgets.map((x,i)=>{const o=old128.summaries[name][i];return {name,budget:i,pass:x.recall===o.recall&&x.positive===o.positives&&x.strongAssert===o.unsupported&&x.coexistence===o.conflicts}})):[];
  controls.push(...oldChecks);
  for(const p of [...named,...fixed])for(const t of p.traces){const end=t.history.at(-1);controls.push({id:"full_"+p.id+"_"+t.id,pass:same(end.status,t.full)&&t.history.every(h=>h.metrics.strongAssert===0&&h.metrics.falseBlock===0)});}
  // same visible input => same choice: use only actual observation prefixes, compare against each other, not hidden reference.
  for(const p of named.filter(x=>!x.order)){
   const seen=new Map();let pass=true;
   for(const t of p.traces)for(let i=0;i<t.history.length-1;i++){const h=t.history[i],k=key({visible:h.visible,asked:t.history.slice(1,i+1).map(x=>x.action),legal:h.legal}),a=t.history[i+1].action;if(seen.has(k)&&seen.get(k)!==a)pass=false;seen.set(k,a)}
   controls.push({id:"visible_choice_"+p.id,pass,distinctPrefixes:seen.size});
  }
  results.push({topic:c.topic,ids,differing,named,fixed,best:best.id,bestSameFirst:sameFirst?.id??null,fork,upper,passes});
 }
 return {protocol,groups:{total:groups.size,eligible:results.length,excluded},results,controls,decision:results.length&&results.every(g=>g.passes)?"retain_development_candidate":"stop_sorting"};
}
