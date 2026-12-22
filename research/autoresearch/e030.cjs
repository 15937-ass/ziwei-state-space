// E030 replay: node e030.cjs > E030.replay.json (cwd research/autoresearch)
const fs=require("node:fs");
const config=JSON.parse(fs.readFileSync("E030_config.json","utf8"));
function experiment(g,p09,config){
 const {scopeById,stars,roles,syntax,k}=config;const vocab=[...new Set([...stars,...roles,...syntax])].sort((a,b)=>b.length-a.length||a.localeCompare(b));
 const starSet=new Set(stars),roleSet=new Set(roles),syntaxSet=new Set(syntax);
 const tokens=(s)=>{s=s.replace(/[\s，。；、：,.（）()【】\[\]「」『』]/g,"");let found=[],unknown="";while(s.length){const v=vocab.find(x=>s.startsWith(x));if(v){found.push(v);s=s.slice(v.length)}else{unknown+=s[0];s=s.slice(1)}}return {found:found.filter(t=>!["前格","前述"].includes(t)),unknown}};
 const sorted=a=>[...new Set(a)].sort();
 const grams=a=>{const out=[];for(const v of a){out.push(...v);for(let i=0;i<v.length-1;i++)out.push(v.slice(i,i+2))}return sorted(out)};
 const features=(t,method)=>method==="lex"?grams(t):method==="stars"?sorted(t.filter(x=>starSet.has(x))):sorted(t.filter(x=>starSet.has(x)||roleSet.has(x)||syntaxSet.has(x)).map(x=>(starSet.has(x)?"star:":roleSet.has(x)?"role:":"syntax:")+x));
 const sim=(a,b)=>{if(!a.length||!b.length)return 0;const B=new Set(b),n=a.filter(x=>B.has(x)).length;return Math.round(1e9*n/Math.sqrt(a.length*b.length))};
 const ids=new Set(p09.map(x=>x[0]));if(ids.size!==888||p09.length!==888||g.length!==65||g.some(x=>x.antecedent_rule_ids.some(i=>!ids.has(i))))throw Error("input coverage");
 const records=p09.map(x=>({id:x[0],tokens:tokens(x[2]).found})); // index sees no labels, pages or order as ranking feature
 const queries=g.map(x=>{const t=tokens(x.source_condition_text);return {id:x.source_rule_id,parents:[...x.antecedent_rule_ids],tokens:t.unknown?[]:t.found,excluded:!!t.unknown,unknown:t.unknown,scope:scopeById[x.source_rule_id]}});
 const nEdge=queries.reduce((n,q)=>n+q.parents.length,0);
 const oracleSet=new Set(queries.flatMap(q=>q.parents));const pools={all:records,oracle:records.filter(x=>oracleSet.has(x.id))};
 // Union source scope proxies, explicit dependency components, exact token sequences. No fit/heldout claim.
 const uf=new Map(queries.map(q=>[q.id,q.id]));const root=x=>uf.get(x)===x?x:root(uf.get(x));const union=(a,b)=>{const x=root(a),y=root(b);if(x!==y)uf.set(y,x)};
 for(let i=0;i<queries.length;i++)for(let j=0;j<i;j++){const a=queries[i],b=queries[j];if(a.scope===b.scope||a.parents.includes(b.id)||b.parents.includes(a.id)||a.parents.some(x=>b.parents.includes(x)))union(a.id,b.id)}
 const groupSizes=()=>Object.values(queries.reduce((o,q)=>(o[root(q.id)]=(o[root(q.id)]||0)+1,o),{})).sort((a,b)=>b-a);
 const pre=groupSizes();
 for(let i=0;i<queries.length;i++)for(let j=0;j<i;j++)if(JSON.stringify(queries[i].tokens)===JSON.stringify(queries[j].tokens))union(queries[i].id,queries[j].id);
 const post=groupSizes();const rows=[];
 for(const [poolName,pool] of Object.entries(pools))for(const method of ["random","lex","stars","roles"]){
   const prepared=pool.map(p=>({id:p.id,f:method==="random"?[]:features(p.tokens,method)}));
   for(const q of queries){const f=method==="random"?[]:features(q.tokens,method);
     const scores=prepared.map(p=>({id:p.id,score:sim(f,p.f)}));
     const byScore=new Map();for(const s of scores){if(!byScore.has(s.score))byScore.set(s.score,[]);byScore.get(s.score).push(s.id)}
     const bins=[...byScore].sort((a,b)=>b[0]-a[0]);const rank={};let offset=0;for(const [s,bin] of bins){for(const id of bin)if(q.parents.includes(id))rank[id]=[offset,bin.length,s];offset+=bin.length}
     const info=f.length>0&&bins[0][0]>0;const top={};for(const K of k){const edge=q.parents.reduce((sum,id)=>{const [before,tie]=rank[id];return sum+Math.max(0,Math.min(tie,K-before))/tie},0);
       let full=1;const byTie=new Map();for(const id of q.parents){const [before,tie]=rank[id];const key=before+"_"+tie;byTie.set(key,(byTie.get(key)||0)+1)}
       for(const [key,need] of byTie){const [before,tie]=key.split("_").map(Number),available=Math.max(0,Math.min(tie,K-before));let chance=1;for(let i=0;i<need;i++)chance*=available<=i?0:(available-i)/(tie-i);full*=chance}
       top[K]={edge,full};}
     rows.push({pool:poolName,method,id:q.id,info,group:root(q.id),ranks:rank,top});
   }
 }
 const summary={};
 for(const pool of Object.keys(pools))for(const method of ["random","lex","stars","roles"]){
   const rs=rows.filter(r=>r.pool===pool&&r.method===method),active=rs.filter(r=>r.info);
   summary[pool+"_"+method]={pool_size:pools[pool].length,informative:active.length,metrics:Object.fromEntries(k.map(K=>[K,{expected_edges:rs.reduce((s,r)=>s+r.top[K].edge,0),expected_full:rs.reduce((s,r)=>s+r.top[K].full,0),abstain_zero_expected_edges:active.reduce((s,r)=>s+r.top[K].edge,0),abstain_zero_expected_full:active.reduce((s,r)=>s+r.top[K].full,0)}]))};
 }
 const eqs=new Map();for(const q of queries){const key=JSON.stringify(q.tokens);if(!eqs.has(key))eqs.set(key,[]);eqs.get(key).push(q)}
 const cap=[...eqs].map(([key,qs])=>{const counts={};for(const q of qs){const p=JSON.stringify([...q.parents].sort());counts[p]=(counts[p]||0)+1}return {tokens:JSON.parse(key),n:qs.length,distinct_parent_sets:Object.keys(counts).length,best_constant_exact:Math.max(...Object.values(counts)),ids:qs.map(q=>q.id)}});
 const matchGraph=g.filter(x=>p09.find(y=>y[0]===x.source_rule_id)?.[2]===x.source_condition_text).length;
 return {n_queries:queries.length,n_edges:nEdge,full_pool:records.length,oracle_pool:oracleSet.size,raw_condition_agreement:matchGraph,excluded:queries.filter(q=>q.excluded).map(q=>({id:q.id,unparsed:q.unknown})),empty_query:queries.filter(q=>!q.tokens.length).map(q=>q.id),source_scope_proxy_groups:pre,merged_groups:post,exact_input_classes:cap,constant_lookup_ceiling:cap.reduce((s,x)=>s+x.best_constant_exact,0),summary,rows};
}
const g=JSON.parse(fs.readFileSync(process.argv[2]||"../../knowledge/wp08/CAREER_ANTECEDENT_DEPENDENCY_GRAPH_65_v0.1.json","utf8")).records;
const p=fs.readFileSync("p09.jsonl","utf8").trim().split("\n").map(JSON.parse);
console.log(JSON.stringify(experiment(g,p,config),null,2));
