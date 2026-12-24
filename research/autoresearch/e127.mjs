// E127: palace-conditioned observation and claim scope, source-contract tests only.
import {readFileSync,writeFileSync} from 'node:fs';
function run(f){
 const mod=x=>(x+12)%12, idx=s=>f.stems.indexOf(s),a=f.actual,ng=idx(a.natalStem),dg=idx(a.decadeStem),domain=p=>[p,mod(p+4),mod(p+8),mod(p+6)];
 const g={natalFriend:mod(a.natalRoot-a.role),decadeFriend:mod(a.decadeRoot-a.role),ziSite:mod(a.sevenSite+2),natalZiRole:null,natalLu:f.flow[ng][2],natalYang:f.flow[ng][3],decadeYang:f.flow[dg][3],decadeTuo:f.flow[dg][4],natalJi:f.mutagen[ng][3],natalLuCarrier:f.mutagen[ng][0],decadeJi:f.mutagen[dg][3]};
 g.natalZiRole=mod(a.natalRoot-g.ziSite);
 const structureChecks=[g.natalFriend===a.sevenSite,g.decadeFriend===a.sites.天同,g.natalLu===a.sites.贪狼,g.natalYang===a.sites.擎羊,g.natalJi==="贪狼",g.natalLuCarrier==="破军",g.decadeJi==="天同",domain(a.sevenSite).includes(a.sites.破军),domain(g.decadeFriend).includes(g.decadeYang)&&domain(g.decadeFriend).includes(g.decadeTuo),g.natalZiRole===5,mod(a.sevenSite-g.ziSite)===10];
 const variants=["as_is","hide_role","hide_zi","hide_zi_adverse","hide_greed","hide_po","duplicate"],modes=["four_directions","global","scoped"],rows=[];
 function evalRule(r,x,role,mode){
   if(r.scope==="ming"&&mode==="scoped"&&role!=="ming")return role===null?"pending":"not_applicable";
   if(r.scope==="ming"&&mode==="four_directions")return "not_observed";
   const vs=r.requires.map(k=>x[k]??"U");return vs.includes("F")?"blocked":vs.includes("U")?"pending":"supported";
 }
 for(const p of f.probes)for(const v of variants){
  const x={...p.x},role=v==="hide_role"?null:p.role;
  if(v==="hide_zi")for(const k of ["ziCourt","ziNoAdverse","ziWild"])x[k]="U";
  if(v==="hide_zi_adverse")x.ziNoAdverse="U";if(v==="hide_greed")x.greedJi="U";if(v==="hide_po")x.poLu="U";
  const rs=v==="duplicate"?[...f.rules,...f.rules]:f.rules;
  const result=Object.fromEntries(modes.map(m=>[m,Object.fromEntries(rs.map(r=>[r.id,evalRule(r,x,role,m)]))]));
  rows.push({id:p.id,variant:v,role,x,result});
 }
 const base=rows.filter(r=>r.variant==="as_is"),checks=f.manual.map(([id,k,expect])=>({id,rule:k,expect,actual:base.find(r=>r.id===id).result.scoped[k]}));
 const supported=r=>Object.entries(r).filter(([k,v])=>v==="supported").map(([k])=>k);
 const wrongGlobal=base.filter(r=>r.role==="friend").flatMap(r=>supported(r.result.global).filter(k=>r.result.scoped[k]==="not_applicable").map(k=>({id:r.id,rule:k})));
 const missFour=base.filter(r=>r.role==="ming").flatMap(r=>supported(r.result.scoped).filter(k=>r.result.four_directions[k]!=="supported").map(k=>({id:r.id,rule:k})));
 const equal=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
 const duplicates=f.probes.filter(p=>equal(base.find(r=>r.id===p.id).result,rows.find(r=>r.id===p.id&&r.variant==="duplicate").result)).length;
 const special=rows.find(r=>r.id==="ming_independent"&&r.variant==="hide_zi");
 // The dynamic contract is explicitly author's general/hypothetical contrast, not a prediction from inferred nature.
 const dyn=[];for(const r of f.dynamicContract)for(const v of ["as_is","hide_nature","hide_env","hide_both"]){
 const n=["hide_nature","hide_both"].includes(v)?null:r.nature,e=["hide_env","hide_both"].includes(v)?null:r.env;
 const options=f.dynamicContract.filter(x=>(n===null||x.nature===n)&&(e===null||x.env===e));
 dyn.push({sourceNature:r.nature,variant:v,visible:{nature:n,env:e},typed:{status:n&&e?"source_contract":"pending",claims:n&&e?options.flatMap(x=>x.claims):[]},environmentOnly:{possible:options.length&&e?f.dynamicContract.filter(x=>x.env===e).flatMap(x=>x.claims):[]}});
 }
 const stats={sourceCaseCount:1,sourceHypotheticalNatureContrast:1,sourceGroups:1,probes:f.probes.length,visibilityRows:rows.length,ruleQueries:rows.length*f.rules.length,structureChecks:structureChecks.filter(Boolean).length,structureTotal:structureChecks.length,manualPass:checks.filter(x=>x.actual===x.expect).length,manualTotal:checks.length,wrongGlobal:wrongGlobal.length,missFour:missFour.length,duplicates,retainedIndependent:["G","P"].filter(k=>special.result.scoped[k]==="supported").length,withdrawnZi:special.result.scoped.ZI,dynamicRows:dyn.length,dynamicPending:dyn.filter(x=>x.typed.status==="pending").length};
 if(stats.structureChecks!==11||stats.manualPass!==11||stats.wrongGlobal!==2||stats.missFour!==3||stats.duplicates!==7||stats.retainedIndependent!==2||stats.withdrawnZi!=="pending"||stats.dynamicPending!==6)throw Error(JSON.stringify(stats));
 return {experiment:"E127",input_commit:f.input_commit,stats,geometry:g,checks,wrongGlobal,missFour,rows,dynamic:dyn,limits:["one published case plus author hypothetical, no independent gold","scope tests not legal alternative birth charts","no automatic inference of ideal versus fantasy overall; no universal priority/weight","friendship outcome only source-contract replay given nature, not predicted","scope restriction for specific Ziwei path, not a global ban on any Ziwei effect"]};
}
const f=JSON.parse(readFileSync(new URL('./E127_fixture.json',import.meta.url),'utf8'));const out=run(f);const p=new URL('./E127.json',import.meta.url);if(process.argv.includes('--check')){if(JSON.stringify(out)!==JSON.stringify(JSON.parse(readFileSync(p,'utf8'))))throw Error('replay mismatch');console.log(out.stats)}else writeFileSync(p,JSON.stringify(out,null,2)+'\n');
