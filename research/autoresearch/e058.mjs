// E058: research only; no canonical chart or date calculation.
import fs from 'node:fs';
const fixture=JSON.parse(fs.readFileSync(new URL('./E058_fixture.json',import.meta.url),'utf8'));
function run(f){
 const N=f.branches.map((_,i)=>i),T=f.stems.map((_,i)=>i),mod=x=>(x%12+12)%12,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),req=(x,m)=>{if(!x)throw Error(m)},valid=x=>Number.isInteger(x)&&N.includes(x),stem=x=>T.includes(x);
 const tally=()=>({n:0,pass:0}),count=(t,ok)=>{t.n++;t.pass+=Number(ok)};
 const charts=N.flatMap(z=>N.map(h=>{const c={};f.stars.forEach((s,i)=>c[s]=mod(i<6?z+f.zi[i]:4-z+f.fu[i-6]));c["文昌"]=mod(10-h);c["文曲"]=mod(4+h);return c}));
 const selected=(layer,input)=>{const x=input[f.sourceFields[layer]];return stem(x)?x:null};
 const flow=s=>{if(!stem(s))return null;const [k,v]=f.noble[s],l=f.lu[s];return {"流魁":k,"流钺":v,"流禄":l,"流羊":mod(l+1),"流陀":mod(l-1),"流昌":f.chang[s],"流曲":f.qu[s]}};
 const walk=(p,s,dir)=>{for(let i=0;i<s;i++){do{p=mod(p+dir)}while([1,4,7,10].includes(p))}return p};
 const derive=(layer,input,chart)=>{
  if(!f.scopes.includes(layer))return null;
  const s=selected(layer,input);if(s===null)return null;
  return {stem:s,marks:f.rows[s].map((carrier,i)=>({layer,kind:f.kinds[i],carrier,site:valid(chart[carrier])?chart[carrier]:null,source:"RESEARCH_TABLE"})),flow:flow(s)};
 };
 const horse=(layer,b)=>["DECADE","YEAR"].includes(layer)&&valid(b)?f.horse[b%4]:null;
 // Separate research derivation from explicit snapshot observations. No inferred join from a scope list.
 const binding=(target,layer,scopeKinds,explicit,kind,carrier)=>{
  const a=explicit.filter(r=>r.target===target&&r.layer===layer&&r.carrier===carrier&&r.kind!=null);
  if(a.some(r=>r.kind!==kind)&&a.some(r=>r.kind===kind))return "CONFLICT";
  if(a.some(r=>r.kind===kind))return "PRESENT";
  return "UNKNOWN";
 };
 const stemSelect=tally(),marks=tally(),flowCheck=tally(),horseCheck=tally(),missingStem=tally(),missingSite=tally(),layerInvariant=tally(),explicitBinding=tally(),scopeOnly=tally(),wrongTarget=tally(),wrongLayer=tally(),conflictingBinding=tally(),horseUnknown=tally(),hourStem=tally(),examples=tally();
 const neg={n:0,wrong_stem_changes_marks:0,wrong_stem_changes_flow:0,wrong_stem_same_marks:0,wrong_stem_same_flow:0},overlay={n:0,raw:0,dedup_without_layer:0,groups_with_loss:0,multi_kind_same_carrier_groups:0,distinct_flow_entities:0,pooled_flow_name_site:0};
 for(const s of T){
  const a=flow(s);count(flowCheck,a["流昌"]===walk(5,s,1)&&a["流曲"]===walk(9,s,-1)&&mod(a["流羊"]-a["流禄"])===1&&mod(a["流禄"]-a["流陀"])===1&&valid(a["流魁"])&&valid(a["流钺"]));
  for(const h of N){const formula=(2*(s%5)+h)%10;let p=[0,2,4,6,8][s%5];for(let i=0;i<h;i++)p=(p+1)%10;count(hourStem,formula===p)}
 }
 for(const b of N)for(const layer of f.scopes){
  if(["DECADE","YEAR"].includes(layer)){
   const expected=[{bs:[0,4,8],p:2},{bs:[1,5,9],p:11},{bs:[2,6,10],p:8},{bs:[3,7,11],p:5}].find(g=>g.bs.includes(b)).p;count(horseCheck,horse(layer,b)===expected);
  }else count(horseUnknown,horse(layer,b)===null);
 }
 for(const layer of f.scopes)for(const s of T)for(const other of T){
  const input={decade_palace_stem:other,year_stem:other,month_stem:other,day_stem:other,hour_stem:other,unrelated_palace_stem:other,[f.sourceFields[layer]]:s};
  count(stemSelect,selected(layer,input)===s);
  const masked={...input,[f.sourceFields[layer]]:null};count(missingStem,derive(layer,masked,charts[0])===null);
  const a=derive(layer,input,charts[0]),bad=derive(layer,{...input,[f.sourceFields[layer]]:other},charts[0]);neg.n++;
  const same=eq(a.marks,bad.marks),sameFlow=eq(a.flow,bad.flow);neg.wrong_stem_changes_marks+=Number(!same);neg.wrong_stem_same_marks+=Number(same);neg.wrong_stem_changes_flow+=Number(!sameFlow);neg.wrong_stem_same_flow+=Number(sameFlow);
  for(const chart of charts){
   const before=JSON.stringify(chart),x=derive(layer,input,chart);
   count(layerInvariant,before===JSON.stringify(chart)&&x.marks.every(r=>r.layer===layer&&r.source==="RESEARCH_TABLE"));
   for(const [i,r] of x.marks.entries()){
    count(marks,r.carrier===f.rows[s][i]&&r.kind===f.kinds[i]&&r.site===chart[r.carrier]);
    const obscured={...chart};delete obscured[r.carrier];const o=derive(layer,input,obscured).marks[i];count(missingSite,o.site===null&&o.kind===r.kind&&o.carrier===r.carrier);
   }
  }
  for(const [i,carrier] of f.rows[s].entries()){
   const kind=f.kinds[i],rec={target:"A",layer,kind,carrier},otherLayer=f.scopes.find(x=>x!==layer);
   count(explicitBinding,binding("A",layer,f.kinds,[rec],kind,carrier)==="PRESENT");
   count(scopeOnly,binding("A",layer,f.kinds,[],kind,carrier)==="UNKNOWN");
   count(wrongTarget,binding("A",layer,f.kinds,[{...rec,target:"B"}],kind,carrier)==="UNKNOWN");
   count(wrongLayer,binding("A",layer,f.kinds,[{...rec,layer:otherLayer}],kind,carrier)==="UNKNOWN");
   count(conflictingBinding,binding("A",layer,f.kinds,[rec,{...rec,kind:f.kinds[(i+1)%4]}],kind,carrier)==="CONFLICT");
  }
 }
 for(let i=0;i<f.scopes.length;i++)for(let j=i+1;j<f.scopes.length;j++)for(const a of T)for(const b of T){
  const l=f.scopes[i],r=f.scopes[j],u=derive(l,{[f.sourceFields[l]]:a},charts[0]),v=derive(r,{[f.sourceFields[r]]:b},charts[0]),all=[...u.marks,...v.marks];
  const set=new Set(all.map(x=>x.kind+"|"+x.carrier+"|"+x.site)),typed=new Set(all.map(x=>x.layer+"|"+x.kind+"|"+x.carrier+"|"+x.site));req(typed.size===8,"typed marks lost");
  overlay.n++;overlay.raw+=8;overlay.dedup_without_layer+=set.size;overlay.groups_with_loss+=Number(set.size<8);
  overlay.multi_kind_same_carrier_groups+=Number(u.marks.some(x=>v.marks.some(y=>x.carrier===y.carrier&&x.kind!==y.kind)));
  overlay.distinct_flow_entities+=14;const F=new Set([...Object.entries(u.flow),...Object.entries(v.flow)].map(x=>x.join("|")));overlay.pooled_flow_name_site+=F.size;
 }
 const get=(s,k)=>f.rows[s][f.kinds.indexOf(k)];
 count(examples,get(4,"禄")==="贪狼"&&get(4,"权")==="太阴"&&get(4,"科")==="太阳"&&get(4,"忌")==="天机"&&flow(4)["流禄"]===5&&flow(4)["流羊"]===6&&horse("DECADE",4)===2);
 count(examples,get(6,"科")==="天府"&&get(6,"权")==="武曲"&&get(0,"科")==="武曲");
 count(examples,["YEAR","MONTH","DAY"].map(l=>derive(l,{[f.sourceFields[l]]:8},charts[0]).marks.find(x=>x.kind==="忌")).every(x=>x.carrier==="武曲"));
 count(examples,(2*(8%5)+6)%10===2&&get(2,"忌")==="廉贞"&&flow(2)["流羊"]===6);
 req([stemSelect,marks,flowCheck,horseCheck,missingStem,missingSite,layerInvariant,explicitBinding,scopeOnly,wrongTarget,wrongLayer,conflictingBinding,horseUnknown,hourStem,examples].every(t=>t.pass===t.n),"regression");
 req(marks.n===288000&&overlay.n===1000&&neg.wrong_stem_changes_marks===450,"denominator");
 return {experiment:f.experiment,input_commit:f.input_commit,stemSelect,marks,flowCheck,horseCheck,horseUnknown,hourStem,missingStem,missingSite,layerInvariant,explicitBinding,scopeOnly,wrongTarget,wrongLayer,conflictingBinding,examples,negative:neg,overlay,limitations:["abstract resolved stems and branches only; no production engine","flow star tables transcribed from source rules; not independent engine diff","horse checked for decade/year only; smaller scopes unknown","observed binding separate from research calculation; no automatic production promotion","no temporal force or prediction semantics","no Lean compilation"]};
}
const result=run(fixture);
if(process.argv.includes('--check')){const saved=JSON.parse(fs.readFileSync(new URL('./E058.json',import.meta.url),'utf8'));if(JSON.stringify(saved)!==JSON.stringify(result))throw Error('E058 mismatch');console.log('E058 OK');}else console.log(JSON.stringify(result,null,2));
