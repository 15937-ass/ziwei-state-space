// E061: finite query policies; public question + bounded oracle. No model or calendar.
function setup(){
 const R=Array.from({length:12},(_,i)=>i),B="子丑寅卯辰巳午未申酉戌亥",mod=x=>(x+120)%12,names=["紫微","天机","太阳","武曲","天同","廉贞","天府","太阴","贪狼","巨门","天相","天梁","七杀","破军"],qnames=["原局天机地支","原局命宫地支","大限命宫地支","流年命宫地支"];
 const charts=R.map(z=>{let c=R.map(()=>[]);[0,-1,-3,-4,-5,-8].forEach((v,i)=>c[mod(z+v)].push(names[i]));[0,1,2,3,4,5,6,10].forEach((v,i)=>c[mod(4-z+v)].push(names[i+6]));return c.map(x=>x.sort())});
 const four=(z,p)=>[0,4,8,6].map(x=>charts[z][mod(p+x)]),obs=([z,...ps])=>ps.map(p=>[p,four(z,p)]),q=r=>[mod(r[0]-1),...r.slice(1)];
 const modes={typed:[true,true,false],no_layer:[false,true,false],no_branch:[true,false,false],pooled:[true,true,true],no_layer_branch:[false,false,false],all_loss:[false,false,true]};
 const encode=(o,[typed,branch,pool])=>{const a=o.map(([p,f])=>JSON.stringify([...(branch?[p]:[]),pool?f.flat().sort():f]));return JSON.stringify(typed?a:a.sort())};
 const rows=[];for(let z of R)for(let n of R)for(let d of R)for(let y of R)rows.push([z,n,d,y]);
 const idx={};for(let [m,s] of Object.entries(modes)){let map=new Map;for(let r of rows){let k=encode(obs(r),s);if(!map.has(k))map.set(k,[]);map.get(k).push(r)}idx[m]=map}
 return {R,B,rows,qnames,q,obs,encode,modes,idx,four};
}
function session(env,mode,row,budget){
 if(!Number.isInteger(budget)||budget<0||budget>4||!Object.hasOwn(env.modes,mode))throw Error("invalid budget/mode");
 const key=env.encode(env.obs(row),env.modes[mode]),answers=env.q(row),used=new Set;
 const publicInput={mode,observation:JSON.parse(key).map(JSON.parse),allowed_queries:env.qnames.slice(),budget,branch_order:env.B,observation_schema:{layer_order:env.modes[mode][0]?["原局","大限","流年"]:null,absolute_branch_present:env.modes[mode][1],branch_encoding:"0..11",four_cell_offsets:env.modes[mode][2]?null:[0,4,8,6],pooled:env.modes[mode][2],complete_main_star_lists:true},target:["紫微地支","原局命宫地支","大限命宫地支","流年命宫地支"]};
 return {publicInput,ask(name){const i=env.qnames.indexOf(name);if(i<0||used.has(i)||used.size>=budget)throw Error("illegal query");used.add(i);return env.B[answers[i]];}};
}
function run(){
 const H="3e80aab805ee550c5e44a44c7d5ea2aa9e05d847",e=setup(),{R,B,rows,qnames,q,obs,encode,modes,idx,four}=e;
 const req=(a,s)=>{if(!a)throw Error(s)},held=r=>r[0]===2||r[0]===8;
 const ids=[0,1,2,3],pop=m=>ids.filter(i=>m&(1<<i)).length,subsets=Array.from({length:16},(_,i)=>i).sort((a,b)=>pop(a)-pop(b)||a-b);
 const val=(r,i)=>i===0?(r[0]+11)%12:r[i],part=(rs,i)=>{let m=new Map;for(let r of rs){let v=val(r,i);if(!m.has(v))m.set(v,[]);m.get(v).push(r)}return [...m.values()]};
 const permutations=(xs)=>xs.length?xs.flatMap((x,i)=>permutations(xs.filter((_,j)=>i!==j)).map(p=>[x,...p])):[[]];
 const perms=permutations(ids);
 // Dynamic programming minimizes worst depth; tie-break expected total queries across current uniform candidates.
 function optimal(rs,mask){
   if(rs.length<=1)return {depth:0,total:0,i:null};
   let best=null;
   for(let i of ids){if(!(mask&(1<<i)))continue;let p=part(rs,i);if(p.length<2)continue;
     let children=p.map(s=>optimal(s,mask^(1<<i)));
     let item={depth:1+Math.max(...children.map(c=>c.depth)),total:rs.length+children.reduce((a,c)=>a+c.total,0),i};
     if(!best||item.depth<best.depth||item.depth===best.depth&&item.total<best.total)best=item;
   }
   req(best,"unresolvable distinct states");return best;
 }
 function greedy(rs,mask){let best=null;for(let i of ids){if(!(mask&(1<<i)))continue;let p=part(rs,i);if(p.length<2)continue;let score=p.reduce((a,s)=>a+s.length*s.length,0);if(!best||score<best.score)best={i,score}}return best?.i??null}
 function fixed(rs){let mask=subsets.find(m=>new Set(rs.map(r=>ids.filter(i=>m&(1<<i)).map(i=>val(r,i)).join(","))).size===rs.length);req(mask!==undefined,"fixed");return ids.filter(i=>mask&(1<<i))}
 function evaluate(rs,policy,order){
   // Walk only observable answer partitions; no true target supplied to policy.
   let leaves=[];
   function walk(c,mask,depth){
     if(c.length<=1){leaves.push([c[0],depth]);return}
     let i=policy==="optimal"?optimal(c,mask).i:policy==="greedy"?greedy(c,mask):order.find(j=>mask&(1<<j));
     req(i!==null&&i!==undefined&&!!(mask&(1<<i)),"action");
     for(let p of part(c,i))walk(p,mask^(1<<i),depth+1);
   }
   walk(rs,15,0);req(leaves.length===rs.length,"leaf coverage");return leaves;
 }
 const mk=()=>({runs:0,total_queries:0,max:0,resolved_by_budget:[0,0,0,0,0],held_runs:0,held_total_queries:0,held_resolved_by_budget:[0,0,0,0,0]});
 function add(s,ls){for(let [r,d] of ls){s.runs++;s.total_queries+=d;s.max=Math.max(s.max,d);for(let b=d;b<=4;b++)s.resolved_by_budget[b]++;if(held(r)){s.held_runs++;s.held_total_queries+=d;for(let b=d;b<=4;b++)s.held_resolved_by_budget[b]++}}}
 let metrics={},witness=null;
 for(let [mode,map] of Object.entries(idx)){
   let s={keys:map.size,fixed:mk(),optimal:mk(),greedy:mk(),uniform_random_order:mk(),adaptive_worst_better_keys:0,greedy_worst_worse_keys:0,greedy_total_worse_keys:0};
   for(let [key,rs] of map){
     let f=fixed(rs),o=optimal(rs,15),a=evaluate(rs,"fixed",f),b=evaluate(rs,"optimal"),g=evaluate(rs,"greedy");
     req(Math.max(...b.map(x=>x[1]))===o.depth&&b.reduce((v,x)=>v+x[1],0)===o.total,"DP replay");
     req(o.depth<=f.length,"fixed upper bound");
     if(o.depth<f.length){s.adaptive_worst_better_keys++;if(!witness)witness={mode,observation:JSON.parse(key).map(JSON.parse),candidate_count:rs.length,fixed_queries:f.map(i=>qnames[i]),optimal_first:qnames[o.i],optimal_worst:o.depth,optimal_depths:b.map(x=>x[1])}}
     if(Math.max(...g.map(x=>x[1]))>o.depth)s.greedy_worst_worse_keys++;
     if(g.reduce((v,x)=>v+x[1],0)>o.total)s.greedy_total_worse_keys++;
     add(s.fixed,a);add(s.optimal,b);add(s.greedy,g);
     for(let order of perms)add(s.uniform_random_order,evaluate(rs,"random",order));
   }
   for(let [p,m] of Object.entries(s).filter(([k,v])=>typeof v==="object")){
     let factor=p==="uniform_random_order"?24:1;req(m.runs===20736*factor&&m.held_runs===3456*factor&&m.resolved_by_budget[4]===m.runs,"denominator");
     m.mean_queries=m.total_queries/m.runs;m.held_mean_queries=m.held_total_queries/m.held_runs;
     m.ambiguous_by_budget=m.resolved_by_budget.map(x=>m.runs-x);
   }
   metrics[mode]=s;
 }
 // Consistency controls: corrupt a query answer to a value absent in current candidate projection.
 // A contradiction is not forced into a best candidate; missing answer leaves state untouched.
 let controls={empty_initial:{n:0,pass:0},masked_conflicts:{},corrupt_answer:{n:0,pass:0},missing_answer:{n:0,pass:0},public_interface:{n:0,pass:0}};
 for(let [mode,map] of Object.entries(idx)){
   let c={n:0,empty:0,nonempty:0};
   for(let z of R)for(let p of R)for(let alt of R){if(alt===z)continue;
     let a=four(z,p),b=four(alt,p);if(JSON.stringify(a)===JSON.stringify(b))continue;
     let k=encode([[p,a],[p,a],[p,b]],modes[mode]);c.n++;if(!map.has(k))c.empty++;else c.nonempty++;
   }controls.masked_conflicts[mode]=c;
   for(let rs of map.values()){
     let i=ids.find(j=>new Set(rs.map(r=>val(r,j))).size<12);
     if(i!==undefined){let bad=R.find(v=>!rs.some(r=>val(r,i)===v));controls.corrupt_answer.n++;if(rs.filter(r=>val(r,i)===bad).length===0)controls.corrupt_answer.pass++;}
     // null means unavailable, not a branch or negative fact.
     let apply=(c,j,v)=>v===null?c:c.filter(r=>val(r,j)===v);
     controls.missing_answer.n++;if(apply(rs,0,null)===rs)controls.missing_answer.pass++;
   }
 }
 controls.empty_initial={n:controls.masked_conflicts.typed.n,pass:controls.masked_conflicts.typed.empty};
 for(let mode of Object.keys(modes)){let row=[2,0,1,3],s=session(e,mode,row,1);let ok=s.publicInput.observation.length===3&&s.ask(qnames[0])==="丑";for(let k of [qnames[0],qnames[1],"紫微锚点ID"]){let rejected=false;try{s.ask(k)}catch{rejected=true}ok=ok&&rejected}controls.public_interface.n++;if(ok)controls.public_interface.pass++}
 req(controls.empty_initial.n===controls.empty_initial.pass&&controls.corrupt_answer.n===controls.corrupt_answer.pass&&controls.missing_answer.n===controls.missing_answer.pass&&controls.public_interface.n===controls.public_interface.pass,"controls");
 return {experiment:"E061",input_commit:H,states:20736,heldout_pair:["寅","申"],heldout_rows:3456,layout_groups:6,query_fields:qnames,metrics,witness,controls,model:{evaluated:false,interface:"session: publicInput + budgeted ask; no independent model runner",holdout:"same predesignated E060 slice; not sealed blind evaluation"},limits:["equal cost, equal weight finite abstract states","DP worst-case optimal, tie-break local expected sum, not claimed globally mean-optimal","fixed minimal separating subset lexicographic tie-break, early stop on singleton; random exact all 24 orders with early stop, may spend on uninformative queries","corruption tests detect impossible observed answers only; plausible false answers may remain undetected","no calendar or properties, no model score"]};
}
export {setup,session,run};
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){const r=run();if(process.argv.includes('--check')){const expected=JSON.parse(readFileSync(new URL('./E061.json',import.meta.url),'utf8'));if(JSON.stringify(r)!==JSON.stringify(expected))throw Error('result mismatch');console.log('E061 replay OK')}else console.log(JSON.stringify(r,null,2))}
