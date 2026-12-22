// E059: source geometry and policy contrast only; no actual dates.
import fs from 'node:fs';
const fixture=JSON.parse(fs.readFileSync(new URL('./E059_fixture.json',import.meta.url),'utf8'));
function run(f){
 const N=f.branches.map((_,i)=>i),T=f.stems.map((_,i)=>i),mod=x=>(x%12+12)%12,valid=x=>Number.isInteger(x)&&N.includes(x),age=a=>Number.isInteger(a)&&a>=1&&a<=f.ages,sex=s=>f.sex.includes(s),req=(v,m)=>{if(!v)throw Error(m)},tally=()=>({n:0,pass:0}),count=(t,v)=>{t.n++;t.pass+=Number(v)};
 const small=(b,s,a)=>valid(b)&&sex(s)&&age(a)?mod(f.smallStarts[b%4]+(s==="male"?1:-1)*(a-1)):null;
 const year=(b,a)=>valid(b)&&age(a)?mod(b+a-1):null; // conditional nominal age and year branch advancing together, not calendar conversion
 const decade=(m,k,d,a)=>a>=k?mod(m+d*Math.floor((a-k)/10)):null;
 const hour=h=>valid(h)?h:null, hs=(s,h)=>T.includes(s)&&valid(h)?(2*(s%5)+h)%10:null;
 const groups=[{bs:[0,4,8],p:10},{bs:[1,5,9],p:7},{bs:[2,6,10],p:4},{bs:[3,7,11],p:1}];
 const smallWalk=tally(),smallStep=tally(),smallCycle=tally(),hourGeometry=tally(),hourStem=tally(),sourceExamples=tally(),unknown={smallBirth:tally(),smallSex:tally(),smallAge:tally(),hourBranch:tally(),hourStem:tally()},invalid=tally(),policy=tally();
 const neg={small_vs_year:{n:0,equal:0,different:0},small_wrong_decade_direction:{n:0,equal:0,different:0},small_vs_decade:{n:0,equal:0,different:0},hour_relative_day:{n:0,equal:0,different:0},hour_reverse:{n:0,equal:0,different:0},minute_policy:{n:0,equal:0,different:0}};
 const add=(t,a,b)=>{t.n++;t[a===b?"equal":"different"]++};
 const hist={},obs=new Map();
 for(const b of N)for(const s of f.sex){
  const start=groups.find(g=>g.bs.includes(b)).p,dir=s==="male"?1:-1;let p=start;
  for(let a=1;a<=f.ages;a++){
   const x=small(b,s,a);count(smallWalk,x===p);p=mod(p+dir);
   if(a<f.ages)count(smallStep,small(b,s,a+1)===mod(x+dir));
   if(a+12<=f.ages)count(smallCycle,small(b,s,a+12)===x);
   count(unknown.smallBirth,small(null,s,a)===null);count(unknown.smallSex,small(b,null,a)===null);count(unknown.smallAge,small(b,s,null)===null);
   add(neg.small_vs_year,x,year(b,a));
   const dd=dir*(b%2===0?1:-1); // legal sexagenary parity, abstract direction contrast only
   add(neg.small_wrong_decade_direction,x,mod(start+dd*(a-1)));
   for(const m of N)for(const k of f.bureaus)if(a>=k)add(neg.small_vs_decade,x,decade(m,k,dd,a));
   if(a<=12){const key=[s,a,x].join("|");obs.set(key,(obs.get(key)??0)+1)}
  }
 }
 for(const n of obs.values())hist[n]=(hist[n]??0)+1;
 for(const p of N)for(const h of N){
  count(hourGeometry,hour(h)===h);add(neg.hour_relative_day,hour(h),mod(p+h));add(neg.hour_reverse,hour(h),mod(-h));count(unknown.hourBranch,hour(null)===null);
 }
 for(const s of T)for(const h of N){
  let x=[0,2,4,6,8][s%5];for(let i=0;i<h;i++)x=(x+1)%10;
  count(hourStem,hs(s,h)===x);count(unknown.hourStem,hs(null,h)===null&&hour(h)===h);
 }
 for(const [b,s,a,p] of [[2,"male",1,4],[3,"female",1,1],[0,"male",1,10],[5,"female",1,7],[0,"male",2,11],[0,"female",2,9]])count(sourceExamples,small(b,s,a)===p);
 // PDF112 explicit example: daily origin 午, noon hour remains 午, day stem 壬 gives 丙.
 count(sourceExamples,hour(6)===6&&hs(8,6)===2&&mod(6+6)!==6);
 for(const a of [0,-1,1.5,121,null])count(invalid,small(0,"male",a)===null);
 for(const h of [-1,12,1.5,null])count(invalid,hour(h)===null&&hs(0,h)===null);
 // Policy comparison only: offset from supplied civil/solar date label, NOT calendrical output.
 for(let minute=0;minute<1440;minute++){
  const late=minute>=1380,required=0,old=late?1:0;
  add(neg.minute_policy,required,old);
  count(policy,required===0&&old===(minute>=1380?1:0));
 }
 req([smallWalk,smallStep,smallCycle,hourGeometry,hourStem,sourceExamples,invalid,policy,...Object.values(unknown)].every(x=>x.n===x.pass),"regression");
 req(smallWalk.n===2880&&neg.hour_relative_day.different===132&&neg.minute_policy.different===60&&obs.size===96&&hist[3]===96,"denominator");
 return {experiment:f.experiment,input_commit:f.input_commit,smallWalk,smallStep,smallCycle,hourGeometry,hourStem,sourceExamples,unknown,invalid,policy,negative:neg,small_inverse:{inputs:288,observations:obs.size,candidates:hist},limitations:["no actual dates or official engine, minute policy is declarative contrast only","nominal age/year co-step conditional not date conversion","#981 open; v1.1 absent in pinned branch; active production not independently verified","intercalary month and childhood scope not resolved","no Lean compile"]};
}
const result=run(fixture);
if(process.argv.includes('--check')){const saved=JSON.parse(fs.readFileSync(new URL('./E059.json',import.meta.url),'utf8'));if(JSON.stringify(saved)!==JSON.stringify(result))throw Error('E059 mismatch');console.log('E059 OK');}else console.log(JSON.stringify(result,null,2));
