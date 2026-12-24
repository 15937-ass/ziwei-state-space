// E125: local pair eligibility, not effect or event prediction.
import {readFileSync,writeFileSync} from 'node:fs';
function run(f){
 const mod=x=>(x+12)%12,branches=[..."子丑寅卯辰巳午未申酉戌亥"],idx=s=>f.stems.indexOf(s),sameName={"流昌":"文昌","流曲":"文曲"},rel=(a,b)=>{if(a==null||b==null)return "unknown";const d=mod(a-b);return d===0?"same":d===6?"opposite":d===4||d===8?"trine":"outside"};
 const variants=["as_is","hide_year_stem","hide_decade_stem","hide_chang","hide_qu","hide_year_root","duplicate","wrong_period"];
 const rows=[];
 for(const c of f.cases)for(const v of variants){
   const natal=Object.fromEntries(Object.entries(c.natal).filter(([name])=>!(v==="hide_chang"&&name==="文昌"||v==="hide_qu"&&name==="文曲")));
   const records=[];
   for(const layer of ["D","Y"]){
     if(v==="hide_year_stem"&&layer==="Y"||v==="hide_decade_stem"&&layer==="D")continue;
     const g=idx(c.stems[layer]),carrier=f.mutagen[g][3];
     records.push({kind:"ji",layer,name:carrier,site:natal[carrier]??null,period:c.id});
     for(const [name,j] of [["流昌",5],["流曲",6]])records.push({kind:"flow",layer,name,site:f.flow[g][j],period:v==="wrong_period"&&layer==="Y"?"other":c.id});
   }
   if(v==="duplicate")records.push(...records.map(r=>({...r})));
   const get=(kind,layer,name)=>records.find(r=>r.kind===kind&&r.layer===layer&&r.name===name&&r.period===c.id);
   const root=v==="hide_year_root"?null:c.roots.Y,finance=root==null?null:mod(root-4);
   const pairs=c.pairs.map(([a,x,b,y])=>{
     const ji=get("ji",a,x),fl=get("flow",b,y),r=rel(ji?.site,fl?.site),known=r!=="unknown",same=x===sameName[y],inArea=finance==null||fl?.site==null?"U":rel(finance,fl.site)==="outside"?"F":"T";
     const sameEligible=known?(same&&r!=="outside"?"T":"F"):"U";
     const diffCo=known?(!same&&r==="same"?"T":"F"):"U";
     // Hypothesis P: a higher-layer marked carrier may be projected onto a same-name year flow even without a spatial meeting. No source authorization.
     const projection=ji&&fl?(a==="D"&&b==="Y"&&same?"T":"F"):"U";
     // Keep independent mutagen identity; a projection cannot become an assigned Ji.
     const assignedToFlow="not_assigned_by_table";
     return {pair:a+x+":"+b+y,jiSite:ji?.site??null,flowSite:fl?.site??null,relation:r,inYearFinanceArea:inArea,sameNameMeeting:sameEligible,differentNameColocation:diffCo,unlicensedProjection:projection,assignedToFlow,semantic:"not_inferred"};
   });
   rows.push({case:c.id,variant:v,finance,borrowSource:c.borrow?.source??null,natalMode:c.natalMode,pairs,records:[...new Map(records.map(r=>[JSON.stringify(r),r])).values()]});
 }
 const base=rows.filter(r=>r.variant==="as_is"),manual=f.manual.map(([id,p,r,s,d])=>{const a=base.find(x=>x.case===id).pairs.find(x=>x.pair===p);return {case:id,pair:p,pass:a.relation===r&&a.sameNameMeeting===(s?"T":"F")&&a.differentNameColocation===(d?"T":"F")}});
 const dup=f.cases.map(c=>{const a=rows.find(r=>r.case===c.id&&r.variant==="as_is"),b=rows.find(r=>r.case===c.id&&r.variant==="duplicate");return JSON.stringify(a.pairs)===JSON.stringify(b.pairs)});
 const masks=rows.filter(r=>r.variant==="wrong_period").flatMap(r=>r.pairs);
 const stats={sourceCases:2,conservativeSourceGroups:1,rows:rows.length,pairQueries:rows.reduce((n,r)=>n+r.pairs.length,0),manualRelations:manual.filter(x=>x.pass).length,manualTotal:manual.length,duplicateInvariant:dup.filter(Boolean).length,wrongPeriodUnknown:masks.filter(x=>x.relation==="unknown"&&x.unlicensedProjection==="U").length,wrongPeriodTotal:masks.length};
 if(stats.manualRelations!==6||stats.duplicateInvariant!==2||stats.wrongPeriodUnknown!==6)throw Error(JSON.stringify(stats));
 return {experiment:"E125",input_commit:f.input_commit,stats,manual,rows,sourceInterpretation:{A:"书中明示异名同度加强已有年文曲忌；另有同名三合候选及未被作者逐项讨论的异名同度，不得当作独立验证或反例",B:"书中明示流曲与武曲双化忌，但大限原文曲忌未与年流曲子不冲会，且年武曲忌已由壬干独立产生；同名无空间投射仅是假设",intro:"215同名冲会例及216异名双忌同宫、异名羊陀引动例；支持作用加强或引动，不给一般载星复制算法",career:"原文个例解释职业未动摇，非通用充分条件"},limits:["no independent semantic labels","no actual event scoring","same-name spatial eligibility is not causal effect","no projection authorized","no formal natal or calendrical calculation"]};
}
const f=JSON.parse(readFileSync(new URL('./E125_fixture.json',import.meta.url),'utf8'));const out=run(f);const p=new URL('./E125.json',import.meta.url);if(process.argv.includes('--check')){if(JSON.stringify(out)!==JSON.stringify(JSON.parse(readFileSync(p,'utf8'))))throw Error('replay mismatch');console.log(out.stats)}else writeFileSync(p,JSON.stringify(out,null,2)+'\n');
