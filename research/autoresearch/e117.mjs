import fs from 'node:fs';
function run(f,e116,e49,e100){
 const R=Array.from({length:12},(_,i)=>i),mod=x=>(x%12+12)%12,key=JSON.stringify,eq=(a,b)=>key(a)===key(b),U=a=>[...new Set(a)].sort((a,b)=>a-b);
 const b=e116.rows.find(x=>x.id==="B").full,a=e116.rows.find(x=>x.id==="A").full;
 if(!eq(b.roots,[[4],R,[3],[0]])||b.n!==12||!eq(a.roots,[[9],[8],[10],[11]])||a.n!==1)throw Error("E116 regression");
 const byStar={"左辅":[0,p=>mod(p-4)],"右弼":[0,p=>mod(10-p)],"文昌":[1,p=>mod(10-p)],"文曲":[1,p=>mod(p-4)]};
 const walk=(p,n,d)=>{while(n--)p=mod(p+d);return p};
 const table=(m,h)=>({"左辅":walk(4,m,1),"右弼":walk(10,m,-1),"文昌":walk(10,h,-1),"文曲":walk(4,h,1)});
 const universe=R.flatMap(m=>R.map(h=>[m,h,walk(walk(2,m,1),h,-1)]));let checks=0;
 function calc(obs,allowed=R){
  const roots=[R,R];for(const v of obs){const [i,inv]=byStar[v.star];roots[i]=roots[i].filter(x=>x===inv(v.p))}
  const sol=roots[0].flatMap(m=>roots[1].map(h=>[m,h,mod(2+m-h)])).filter(x=>allowed.includes(x[2]));
  const ref=universe.filter(([m,h,M])=>allowed.includes(M)&&obs.every(v=>table(m,h)[v.star]===v.p));if(!eq(sol,ref))throw Error("first divergence "+key(obs));checks++;
  const targets=U(sol.map(x=>x[2]));return {jointCount:sol.length,targets,status:!sol.length?"conflict":targets.length===1?"unique":"multiple"};
 }
 function subsetRows(obs){let rows=[];for(let mask=0;mask<1<<obs.length;mask++){const selected=obs.filter((_,i)=>mask>>i&1);rows.push({mask,ids:selected.map(v=>v.id),...calc(selected)})}return rows}
 function minimal(rows){const good=rows.filter(x=>x.status==="unique");return good.filter(x=>!good.some(y=>y.mask!==x.mask&&(y.mask&x.mask)===y.mask)).map(x=>({ids:x.ids,target:x.targets[0],deletions:x.ids.map(id=>({removed:id,targets:rows.find(r=>eq(r.ids,x.ids.filter(v=>v!==id))).targets}))}))}
 const B=f.B.obs,F=f.F.obs;
 for(const v of F){const p="子丑寅卯辰巳午未申酉戌亥"[v.p];if(!e49.cells[p].other.includes(v.star))throw Error("figure5 fixture")}
 const sb=subsetRows(B),sf=subsetRows(F),full=sb.at(-1),fullF=sf.at(-1);
 const copied=[...B,...B],copy=calc(copied);if(!eq(copy,{jointCount:full.jointCount,targets:full.targets,status:full.status}))throw Error("copy");
 const flow=[];for(const v of B.filter(x=>["文昌","文曲"].includes(x.star)))for(const [layer,g] of Object.entries(f.B.stems)){const predicted=e100.table[v.star==="文昌"?0:1][g];flow.push({id:v.id,layer,observed:v.p,predicted,compatible:predicted===v.p})}
 const forcedFlowCases=[];for(const L of ["N","D","Y"])for(const Q of ["N","D","Y"]){const ass={C:L,Q};const valid=Object.entries(ass).every(([id,layer])=>layer==="N"||flow.find(v=>v.id===id&&v.layer===layer).compatible);const admitted=B.filter(x=>x.id==="L"||x.id==="R"||ass[x.id]==="N");forcedFlowCases.push({ass,flowCompatible:valid,result:valid?calc(admitted):{status:"conflict",targets:[],jointCount:0}})}
 const scenarios=[
 {id:"base_no_aux",...calc([]),scope:"E116 twelve natal candidates, no layer inference"},
 {id:"confirmed_natal_month_pair_only",...calc(B.filter(v=>["L","R"].includes(v.id)))},
 {id:"confirmed_natal_hour_pair_only",...calc(B.filter(v=>["C","Q"].includes(v.id)))},
 {id:"conditional_all_natal",...calc(B)},
 {id:"open_layer_unresolved",...calc([]),scope:"not a closed alternative domain; no natal constraint asserted"},
 {id:"duplicate_conditional",...copy},
 {id:"wrong_star_shift",...calc(B.map(v=>v.id==="R"?{...v,p:7}:v))}
 ];
 const bor=f.F.borrow,Q=F.find(v=>v.id==="Q"),L=F.find(v=>v.id==="L"),R0=F.find(v=>v.id==="R");
 const proper=calc([{...bor,p:bor.donor},Q]),wrong=calc([bor,Q]),wrongAll=calc([L,bor,Q]);
 const predicted=fullF.targets.map(m=>mod(m-2));const holdoutPass=eq(predicted,[f.F.holdout.p]);if(!holdoutPass)throw Error("holdout");
 return {experiment:"E117",input_commit:f.input_commit,baseRegression:{A:a.n,B:b.n},checks,B:{subsets:sb,minimalSupports:minimal(sb),scenarios,flow,forcedFlowCases,closedDomainNote:"assume natal L/R, C/Q in natal or E100 D/Y only; closed domain is conditional, not proof of origin",openDomainNote:"unsupported other sources remain unknown; cannot infer natal identity from matching arithmetic"},figure5:{subsets:sf,minimalSupports:minimal(sf),holdout:{predictedSpouse:predicted,expected:f.F.holdout.p,pass:holdoutPass},borrow:{proper,wrong,wrongAll,donor:R0.p,view:bor.p}},privacy:"Only candidate natal palace projections and abstract cardinalities; no inferred month/hour, personal birth information or event narrative."};
}
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
const r=run(read('./E117_fixture.json'),read('./E116.json'),read('./E049_fixture.json'),read('./E100.json'));
if(process.argv.includes('--check')){if(JSON.stringify(r)!==JSON.stringify(read('./E117.json')))throw Error('result mismatch');console.log('E117 OK')}else console.log(JSON.stringify(r,null,2));
