// Frozen abstraction of E154 directNext / E155 pick and classify. No chart, theme, source or observer.
export function certificate(current,worlds){
 const out={};for(const k of Object.keys(current)){
  const distinct=new Map();for(const w of worlds)if(!distinct.has(w.state[k]))distinct.set(w.state[k],w.choices);
  const possible=[...distinct.keys()].sort(),stable=possible.length===1&&possible[0]===current[k]&&!["U","X"].includes(current[k]),pending=possible.some(v=>v!==current[k]);
  out[k]={current:current[k],possible,stable,pending,reason:stable?"finite_stable":pending?"support_or_counterproof_pending":current[k]==="X"?"inapplicable":"invariant_unresolved",witnesses:pending?possible.slice(0,2).map(v=>({state:v,choices:distinct.get(v)})):[]};
 }return out;
}
export function choose(actions,cert,dependencies,policy){
 if(!actions.length)return null;
 if(policy==="full")return actions[0];
 if(!Object.values(cert).some(v=>v.pending))return null;
 if(policy==="direct")return actions[0];
 const scores=actions.map((id,index)=>({id,index,score:Object.entries(cert).filter(([k,v])=>v.pending&&(dependencies[k]??[]).includes(id)).length}));
 scores.sort((a,b)=>b.score-a.score||a.index-b.index);return scores[0].id;
}
