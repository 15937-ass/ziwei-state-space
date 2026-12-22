// E060: finite multi-layer identification. No model score or birth input.
function run(){
 const H="ab1c389c17da5e5acadaa6b4df279a6dd11d3ee8",B="子丑寅卯辰巳午未申酉戌亥";
 const mod=x=>(x+120)%12,range=Array.from({length:12},(_,i)=>i),names=["紫微","天机","太阳","武曲","天同","廉贞","天府","太阴","贪狼","巨门","天相","天梁","七杀","破军"];
 const charts=range.map(z=>{let c=range.map(()=>[]);[0,-1,-3,-4,-5,-8].forEach((v,i)=>c[mod(z+v)].push(names[i]));[0,1,2,3,4,5,6,10].forEach((v,i)=>c[mod(4-z+v)].push(names[i+6]));return c.map(x=>x.sort())});
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),require=(v,s)=>{if(!v)throw Error(s)};
 require(charts.every(c=>c.flat().length===14&&new Set(c.flat()).size===14),"layout");
 const four=(z,p)=>[0,4,8,6].map(x=>charts[z][mod(p+x)]);
 const rows=[];for(let z of range)for(let n of range)for(let d of range)for(let y of range)rows.push([z,n,d,y]);
 const obs=([z,...ps])=>ps.map(p=>[p,four(z,p)]);
 const modes={typed:[true,true,false],no_layer:[false,true,false],no_branch:[true,false,false],pooled:[true,true,true],no_layer_branch:[false,false,false],all_loss:[false,false,true]};
 function key(o,[typed,branch,pool]){
   const a=o.map(([p,f])=>JSON.stringify([...(branch?[p]:[]),pool?f.flat().sort():f]));
   return JSON.stringify(typed?a:a.sort());
 }
 const idx={}; for(let [mode,spec] of Object.entries(modes)){let m=new Map;rows.forEach((r,i)=>{let k=key(obs(r),spec);if(!m.has(k))m.set(k,[]);m.get(k).push(i)});idx[mode]=m}
 const inc=(o,k,n=1)=>o[k]=(o[k]||0)+n, maskOrder=Array.from({length:16},(_,i)=>i).sort((a,b)=>pop(a)-pop(b)||a-b);
 function pop(a){let n=0;while(a){n+=a&1;a>>=1}return n}
 // Queries expose a named star's absolute branch or one layer's Ming branch. No anchor ID is sent.
 const q=r=>[mod(r[0]-1),...r.slice(1)],qnames=["原局天机地支","原局命宫地支","大限命宫地支","流年命宫地支"];
 const proj=(r,m)=>q(r).filter((_,i)=>m&(1<<i)).join(",");
 const held=r=>r[0]===2||r[0]===8;
 const metrics={},witnesses={};
 for(let [mode,m] of Object.entries(idx)){
   let s={keys:m.size,ambiguous_keys:0,candidates_per_row:{},unique_target_rows:[0,0,0,0],full_unique_rows:0,minimum_instance_queries:{},minimum_fixed_guarantee_queries_by_key:{},heldout_rows:0,heldout_unique:0,heldout_minimum_queries:{},within_one_query_rows:0,max_candidates:0};
   for(let ids of m.values()){
     let rs=ids.map(i=>rows[i]);s.max_candidates=Math.max(s.max_candidates,rs.length);if(rs.length>1)s.ambiguous_keys++;else s.full_unique_rows++;
     inc(s.candidates_per_row,rs.length,rs.length);
     for(let j=0;j<4;j++)if(new Set(rs.map(r=>r[j])).size===1)s.unique_target_rows[j]+=rs.length;
     const partitions=maskOrder.map(mask=>{let p=new Map;rs.forEach(r=>{let k=proj(r,mask);p.set(k,(p.get(k)||0)+1)});return [mask,p]});
     let fixed=partitions.find(([mask,p])=>p.size===rs.length);require(fixed,"finite queries must resolve");
     inc(s.minimum_fixed_guarantee_queries_by_key,pop(fixed[0]));
     for(let r of rs){
       const best=partitions.find(([mask,p])=>p.get(proj(r,mask))===1);require(best,"minimum absent");const cost=pop(best[0]);
       inc(s.minimum_instance_queries,cost);if(cost<=1)s.within_one_query_rows++;
       if(held(r)){s.heldout_rows++;if(rs.length===1)s.heldout_unique++;inc(s.heldout_minimum_queries,cost)}
     }
     if(rs.length>1&&(!witnesses[mode]||rs.length>witnesses[mode].count)){let r=rs[0];witnesses[mode]={count:rs.length,states:rs.slice(0,4).map(r=>r.map(i=>B[i])),first_observation:obs(r).map(([p,f])=>[B[p],f]),guaranteed_query_subset:qnames.filter((_,i)=>fixed[0]&(1<<i))}}
   }
   require(Object.values(s.candidates_per_row).reduce((a,b)=>a+b,0)===rows.length&&s.heldout_rows===3456,"coverage");
   metrics[mode]=s;
 }
 // Independent typed inverse: intersect anchor candidates for each observation, not using the joint index.
 let direct=0;for(let r of rows){let o=obs(r);let hits=range.filter(z=>o.every(([p,f])=>eq(four(z,p),f))).map(z=>[z,...o.map(x=>x[0])]);let indexed=idx.typed.get(key(o,modes.typed)).map(i=>rows[i]);require(eq(hits,indexed),"typed inverse");direct++}
 // Cross-layer conflict: same absolute point; replace Y's local record with a different legal local view.
 let attempted=0,nontrivial=0,typed_conflicts=0,accepted={};for(let mode of Object.keys(modes))accepted[mode]=0;
 let conflict_examples={};
 for(let z of range)for(let p of range)for(let alt of range){if(alt===z)continue;attempted++;let a=four(z,p),b=four(alt,p);if(eq(a,b))continue;nontrivial++;let o=[[p,a],[p,a],[p,b]];if(idx.typed.has(key(o,modes.typed)))continue;typed_conflicts++;
 for(let [mode,spec] of Object.entries(modes)){let ids=idx[mode].get(key(o,spec));if(ids){accepted[mode]++;if(!conflict_examples[mode])conflict_examples[mode]={source_anchors:[B[z],B[alt]],branch:B[p],observed:[a,a,b],candidate:rows[ids[0]].map(i=>B[i])}}}
 }
 require(typed_conflicts===nontrivial&&accepted.typed===0,"conflict");
 // Verify half-turn relation, and no branch/no layer symmetry lower bounds.
 require(rows.every(r=>key(obs(r),modes.no_branch)===key(obs(r.map(x=>mod(x+6))),modes.no_branch)),"half-turn");
 require(rows.every(r=>key(obs(r),modes.no_layer)===key(obs([r[0],r[2],r[1],r[3]]),modes.no_layer)),"layer permutation");
 return {experiment:"E060",input_commit:H,states:rows.length,independent_anchor_groups:6,heldout_pair:["寅","申"],heldout_rows:3456,query_fields:qnames,metrics,witnesses,direct_typed_inverse:{n:direct,pass:direct},conflicts:{attempted,nontrivial,typed_conflicts,accepted_after_projection:accepted,examples:conflict_examples},model:{evaluated:false,reason:"no independent sealed model runner; holdout pair is a designated algorithm slice, not blind model test"},limits:["abstract independent Ming origins, not valid actual dates","main stars only; four cells use offsets 0,4,8,6; empty cell known, absent observation not false","equal-weight finite states, not people","instance minimum uses candidate-specific hindsight, fixed guarantee is nonadaptive per observation; neither measures learned policy","no birth engine, complete dynamic transformations, properties or real predictions"]};
}
export {run};
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
if(process.argv[1] && fileURLToPath(import.meta.url)===process.argv[1]){const r=run();if(process.argv.includes('--check')){const expected=JSON.parse(readFileSync(new URL('./E060.json',import.meta.url),'utf8'));if(JSON.stringify(r)!==JSON.stringify(expected))throw Error('result mismatch');console.log('E060 replay OK')}else console.log(JSON.stringify(r,null,2))}
