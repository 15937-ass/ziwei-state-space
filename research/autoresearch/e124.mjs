// E124: case-local temporal source checks, not prediction.
import {readFileSync,writeFileSync} from 'node:fs';
function run(f){
 const mod=x=>(x+12)%12, idx=s=>f.stems.indexOf(s), area=p=>[p,mod(p+4),mod(p+8),mod(p+6)], rows=[];
 const build=(w,variant)=>{
   const r=Object.entries(f.natal).map(([name,site])=>({name,site,layer:"N",period:"N"}));
   for(const [layer,stem] of [["N",f.natalStem],["D",w.decadeStem],["Y",w.yearStem]]){
     if((variant==="hide_year_stem"&&layer==="Y")||(variant==="hide_decade_stem"&&layer==="D"))continue;
     const j=idx(stem),carrier=f.mutagen[j][3],period=layer==="N"?"N":w.id;
     r.push({name:carrier+"忌",site:f.natal[carrier]??null,layer,period});
     if(layer!=="N"){
       r.push({name:"流曲",site:variant==="old_qu"&&layer==="Y"?f.oldQu[j]:f.flowRows[j][6],layer,period});
       r.push({name:"流羊",site:f.flowRows[j][3],layer,period});
     }
   }
   if(variant==="hide_year_root"){} // roots are separately masked below
   if(variant==="duplicate")r.push(...r.map(x=>({...x})));
   if(variant==="wrong_period")for(const x of r)if(x.layer==="Y"&&x.name==="流曲")x.period="other";
   return r;
 };
 const evalQ=(w,v,r,q,mode)=>{
   const [id,layer,name,relation]=q;
   const missing=layer==="Y"&&v==="hide_year_stem"||layer==="D"&&v==="hide_decade_stem";
   const center=v==="hide_year_root"?null:mod(w.yearRoot-4);
   const candidates=r.filter(x=>x.name===name&&(mode!=="typed"||x.layer===layer&&x.period===(layer==="N"?"N":w.id)));
   if(mode==="pool")return candidates.length?"T":"U";
   if(mode==="typed"&&(missing||(v==="wrong_period"&&id==="year_flowqu")))return "U";
   if(relation==="meet"&&center===null)return "U";
   if(!candidates.length)return mode==="typed"?"F":"U";
   const test=site=>relation==="sameWu"?site===f.natal.武曲:area(center).includes(site);
   return candidates.some(x=>x.site!==null&&test(x.site))?"T":candidates.some(x=>x.site===null)?"U":"F";
 };
 const variants=["as_is","hide_year_stem","hide_decade_stem","hide_year_root","duplicate","wrong_period","old_qu"];
 for(const w of f.windows)for(const v of variants){
   const facts=build(w,v),queries=Object.fromEntries(f.queries.map(q=>[q[0],Object.fromEntries(["typed","located","pool"].map(m=>[m,evalQ(w,v,facts,q,m)]))]));
   rows.push({window:w.id,variant:v,finance:{natal:mod(f.natalRoot-4),decade:mod(w.decadeRoot-4),year:v==="hide_year_root"?null:mod(w.yearRoot-4)},queries,unresolved:{flowqu_inherits_decade_ji:"U",actual_loss:"U",calendar:Icalendar(w.id)},natalClaims:["service_mode","self_start","hard_accumulation","effort","limited_sources"],facts:[...new Map(facts.map(x=>[JSON.stringify(x),x])).values()]});
 }
 function Icalendar(id){return id==="I"?"CONFLICT_1971_1972":"SOURCE_LABEL_ONLY"}
 const base=rows.filter(r=>r.variant==="as_is"), modes=["typed","located","pool"], stats={sourceGroups:1,windows:2,variants:variants.length,queriesPerRow:f.queries.length,derivedQueries:rows.length*f.queries.length,baseMatches:Object.fromEntries(modes.map(m=>[m,base.reduce((n,r,i)=>n+Object.values(r.queries).filter((x,j)=>x[m]===f.manual[i][j]).length,0)])),duplicates:0,oldQuChanges:0};
 for(const w of f.windows){const a=rows.find(r=>r.window===w.id&&r.variant==="as_is"),d=rows.find(r=>r.window===w.id&&r.variant==="duplicate"),o=rows.find(r=>r.window===w.id&&r.variant==="old_qu");if(JSON.stringify(a.queries)===JSON.stringify(d.queries))stats.duplicates++;if(a.queries.year_flowqu.typed!==o.queries.year_flowqu.typed)stats.oldQuChanges++}
 if(stats.baseMatches.typed!==14||stats.duplicates!==2||stats.oldQuChanges!==2)throw Error("manual/controls "+JSON.stringify(stats));
 // independent geometry check by explicit palace names, not evaluator
 const B=[..."子丑寅卯辰巳午未申酉戌亥"], check=[["申","子","辰","寅"],["午","戌","寅","子"]];
 for(let i=0;i<base.length;i++){if(JSON.stringify(area(base[i].finance.year).map(x=>B[x]))!==JSON.stringify(check[i]))throw Error("geometry");}
 return {experiment:"E124",input_commit:f.input_commit,stats,rows,geometry:{firstDecadeFinance:"卯",secondDecadeFinance:"寅",yearDomains:check,quWuSeparation:"未与子不在彼此四正",firstYearFlowQu:"壬→子；己限流曲巳、原文曲未，均不与子构成四正",secondGreedJi:"癸原局贪狼忌寅，不是戊限贪狼化忌",secondYang:"戊限羊午、壬年羊子"},limits:["only structural predicates; no event score","no general carrier-transfer rule","no calendrical certification","old flow table negative control only","manual source contract not independent labels"]};
}
const f=JSON.parse(readFileSync(new URL('./E124_fixture.json',import.meta.url),'utf8')); const out=run(f); const p=new URL('./E124.json',import.meta.url); if(process.argv.includes('--check')){if(JSON.stringify(out)!==JSON.stringify(JSON.parse(readFileSync(p,'utf8'))))throw Error('replay mismatch');console.log(out.stats)}else writeFileSync(p,JSON.stringify(out,null,2)+'\n');
