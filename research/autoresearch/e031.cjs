// node e031.cjs > E031.replay.json
const fs=require("node:fs");
const c=JSON.parse(fs.readFileSync("E031_config.json","utf8"));
function experiment(p,g,c){
 const index=new Map(p.map(x=>[x[0],x[2]])),graph=new Map(g.map(x=>[x.source_rule_id,x.antecedent_rule_ids]));
 if(index.size!==888||c.cases.filter(x=>x.type==="positive").some(x=>JSON.stringify(x.target)!==JSON.stringify(graph.get(x.id))))throw Error("input mismatch");
 const norm=s=>s.replace(/前格|前述|[\p{P}\s]/gu,"");
 const grams=s=>{s=norm(s);return [...new Set([...s,...Array.from({length:Math.max(0,s.length-1)},(_,i)=>s.slice(i,i+2))])]};
 const sim=(a,b)=>{const B=new Set(b);return a.length&&b.length?Math.round(1e9*a.filter(x=>B.has(x)).length/Math.sqrt(a.length*b.length)):0};
 const arms=["child","prefix","wrong_prefix","outcome_visible"];
 const prepared=[...index].map(([id,t])=>({id,cond:grams(t),full:grams(t+(c.outcome_glosses[id]||""))}));
 const results=[];
 for(const q of c.cases)for(const arm of arms){
  const qs=(arm==="child"?[q.child]:arm==="wrong_prefix"?q.wrong:q.before).map(x=>grams(x+(arm==="outcome_visible"?q.outcome:"")));
  // Prefix is a retrieval query, not asserted truth; keep all candidates and same rank budget.
  const scores=prepared.map(x=>({id:x.id,score:Math.max(...qs.map(y=>sim(y,arm==="outcome_visible"?x.full:x.cond)))}));
  const bins=new Map();for(const x of scores){if(!bins.has(x.score))bins.set(x.score,[]);bins.get(x.score).push(x.id)}
  const order=[...bins].sort((a,b)=>b[0]-a[0]);let off=0;const ranks={};for(const [s,ids] of order){for(const id of (q.target||q.documentary||[]))if(ids.includes(id))ranks[id]=[off,ids.length,s];off+=ids.length}
  const r={id:q.id,group:q.group,type:q.type,arm,ranks,topScore:order[0][0],topTie:order[0][1].length,topIds:order[0][0]>0?[...order[0][1]].sort():[],metrics:{}};
  for(const K of c.k){let edges=0,complete=1;const ties=new Map();for(const id of q.target||[]){const [a,b]=ranks[id];const n=Math.max(0,Math.min(b,K-a));edges+=n/b;const key=a+":"+b;ties.set(key,(ties.get(key)||0)+1)}for(const [key,m] of ties){const [a,b]=key.split(":").map(Number),n=Math.max(0,Math.min(b,K-a));for(let i=0;i<m;i++)complete*=n<=i?0:(n-i)/(b-i)}r.metrics[K]={expectedEdges:q.type==="positive"?edges:null,expectedFull:q.type==="positive"?complete:null}}
  // Boundary labels are human annotations, not an automatic classifier. This is an oracle gate upper bound.
  r.naiveOffers=arm!=="child"&&r.topScore>0;
  r.annotatedGate=q.scope==="reset"?"NO_LINK":q.scope==="ambiguous"?"UNKNOWN":r.topScore>0?"CANDIDATES_ONLY":"UNKNOWN";
  results.push(r);
 }
 const summary={};for(const arm of arms){const a=results.filter(r=>r.arm===arm),pos=a.filter(r=>r.type==="positive");summary[arm]={positiveQueries:pos.length,edges:6,metrics:Object.fromEntries(c.k.map(K=>[K,{edges:pos.reduce((s,r)=>s+r.metrics[K].expectedEdges,0),full:pos.reduce((s,r)=>s+r.metrics[K].expectedFull,0)}])),negative_nonzero_candidates:a.filter(r=>r.type==="negative"&&r.topScore>0).length,unknown_nonzero_candidates:a.filter(r=>r.type==="unknown"&&r.topScore>0).length,annotated_gate_negatives:a.filter(r=>r.type==="negative"&&r.annotatedGate==="NO_LINK").length,annotated_gate_unknown:a.filter(r=>r.type==="unknown"&&r.annotatedGate==="UNKNOWN").length,perGroup:Object.fromEntries([...new Set(pos.map(r=>r.group))].map(group=>[group,pos.filter(r=>r.group===group).reduce((s,r)=>s+r.metrics[8].expectedEdges,0)]))}}
 return {pool:index.size,groups:4,positive:5,edges:6,negative:4,unknown:1,summary,results};
}
const p=fs.readFileSync("p09.jsonl","utf8").trim().split("\n").map(JSON.parse);
const g=JSON.parse(fs.readFileSync(process.argv[2]||"../../knowledge/wp08/CAREER_ANTECEDENT_DEPENDENCY_GRAPH_65_v0.1.json","utf8")).records;
console.log(JSON.stringify(experiment(p,g,c),null,2));
