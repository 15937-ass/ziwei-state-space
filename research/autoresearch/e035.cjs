const fs=require('node:fs');
function run(c){
 const rows=c.rows.map(([id,theme,star,context,condition,target,page,group,claim,status])=>({id,theme,star,context,condition,target,printed_page:page,pdf_page:Math.ceil(page/2),group,claim,status}));
 const ok=rows.filter(r=>r.status==="eligible"); const by=Object.fromEntries(rows.map(r=>[r.id,r]));
 const summarize=theme=>{let a=ok.filter(r=>r.theme===theme);let contexts={};for(let r of a){let key=r.context+"|"+r.condition;(contexts[key]??=[]).push(r.star)}let both=Object.entries(contexts).filter(([k,v])=>v.includes("TY")&&v.includes("TYI")).map(([k])=>k);return {eligible:a.length,groups:[...new Set(a.map(r=>r.group))].length,single_focal:a.filter(r=>["TY","TYI"].includes(r.star)).length,system_focal:a.filter(r=>r.star.includes("+")).length,context_cells:Object.keys(contexts).length,both_single_star_cells:both,complete_two_star_two_context_rectangles:both.length*(both.length-1)/2}};
 function rank(A){let M=A.map(r=>r.slice()),k=0;for(let j=0;j<M[0].length&&k<M.length;j++){let p=k;for(let i=k+1;i<M.length;i++)if(Math.abs(M[i][j])>Math.abs(M[p][j]))p=i;if(Math.abs(M[p][j])<1e-9)continue;[M[k],M[p]]=[M[p],M[k]];let v=M[k][j];M[k]=M[k].map(x=>x/v);for(let i=0;i<M.length;i++)if(i!==k){let q=M[i][j];M[i]=M[i].map((x,l)=>x-q*M[k][l])}k++}return k}
 const grid=[[0,0],[0,1],[1,0],[1,1]]; // star/category x artificial context, not charts
 const features=(v,interaction)=>grid.map(([s,t])=>[1,v[s],t,...(interaction?[v[s]*t]:[])]);
 const rand=seed=>{let x=seed>>>0;let next=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296};return [next(),next()]};
 const codes=[["star_dummy",[0,1]],["source_direction",[1,-1]],["shuffled_direction",[-1,1]],...[11,29,47].map(s=>["random_"+s,rand(s)]),["constant_control",[1,1]]];
 const ranks=codes.map(([name,values])=>({name,values,additive:rank(features(values,false)),interaction:rank(features(values,true)),joint_additive_with_star:rank(features(values,false).map((r,i)=>r.concat(features([0,1],false)[i]))),joint_interaction_with_star:rank(features(values,true).map((r,i)=>r.concat(features([0,1],true)[i])))}));
 const pairs=c.pairs.map(p=>{let a=by[p.a],b=by[p.b];if(!a||!b||a.theme!==b.theme||a.status!=="eligible"||b.status!=="eligible")throw Error("bad pair "+p.id);return {...p,observed:a.target===b.target?"same":"different"}});
 return {experiment:c.experiment,counts:{rows:rows.length,eligible:ok.length,excluded:rows.length-ok.length,distinct_target_groups:new Set(ok.map(r=>r.group)).size,author_work_groups:1,independent_expert_targets:0,shared_target_families_across_themes:0},themes:{wealth:summarize("wealth"),career:summarize("career")},rows,pairs,ranks,decision:"NO_TRAINING: two-star direction recoding is algebraically equivalent to star name under intercept and matched interaction capacity; no complete documented cross-pair rectangles or common target across themes; local textual condition dependence only."}
}
const cfg=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'E035.config.json'),'utf8'));
const r=run(cfg); const rev=run({...cfg,rows:cfg.rows.slice().reverse()});
if(JSON.stringify(r.ranks)!==JSON.stringify(rev.ranks)||JSON.stringify(r.counts)!==JSON.stringify(rev.counts))throw Error('reversal invariant');
if(r.ranks.slice(0,6).some(x=>x.additive!==3||x.interaction!==4||x.joint_additive_with_star!==3||x.joint_interaction_with_star!==4)||r.ranks[6].additive!==2||r.ranks[6].interaction!==2)throw Error('rank check');
r.validation={reverse_input_invariant:true,rank_checks_pass:true};
console.log(JSON.stringify(r,null,2));
