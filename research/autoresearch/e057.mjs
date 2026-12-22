// E057: research only, no canonical chart or date calculation.
import fs from 'node:fs';
const fixture=JSON.parse(fs.readFileSync(new URL('./E057_fixture.json',import.meta.url),'utf8'));
function run(f){
 const N=f.branches.map((_,i)=>i),Q=N.map(x=>x+1),mod=x=>(x%12+12)%12,req=(x,m)=>{if(!x)throw Error(m)},valid=(x,lo,hi)=>Number.isInteger(x)&&x>=lo&&x<=hi,branch=x=>valid(x,0,11),month=x=>valid(x,1,12),length=x=>f.month_lengths.includes(x);
 const tally=()=>({n:0,pass:0}),count=(t,ok)=>{t.n++;t.pass+=Number(ok)};
 const natal=(b,h)=>month(b)&&branch(h)?mod(b+1-h):null;
 const dj=(y,b,h)=>branch(y)&&month(b)&&branch(h)?mod(y-b+1+h):null;
 const fromNatal=(y,m)=>branch(y)&&branch(m)?mod(y+2-m):null;
 const resolve=(y,b,h,m)=>{
  if(!branch(y))return {status:"UNKNOWN"};
  const a=dj(y,b,h),c=fromNatal(y,m);
  if(a!==null&&c!==null&&a!==c)return {status:"CONFLICT"};
  const p=a??c;return p===null?{status:"UNKNOWN"}:{status:"KNOWN",site:p};
 };
 const monthly=(j,q,ordinary)=>branch(j)&&month(q)&&ordinary===true?mod(j+q-1):null;
 const daily=(p,i,L,ordinary)=>branch(p)&&length(L)&&valid(i,1,L)&&ordinary===true?mod(p+i-1):null;
 const walk=(p,n,dir)=>{for(let i=0;i<n;i++)p=dir===1?(p===11?0:p+1):(p===0?11:p-1);return p};
 const doujun=tally(),natalIdentity=tally(),yearStep=tally(),monthStep=tally(),dayStep=tally(),monthAdvance=tally(),withinDay=tally(),boundary={same_year:{"29":tally(),"30":tally()},new_year:{"29":tally(),"30":tally()}},sourceExamples=tally(),missing={year:tally(),month:tally(),hour:tally(),resolvedNatal:tally(),contradictoryNatal:tally(),targetMonth:tally(),unknownMonthType:tally(),targetDay:tally(),monthLength:tally(),nonordinary:tally(),day30Invalid:tally()},neg={doujun_wrong_month_sign:0,doujun_wrong_hour_sign:0,doujun_off_by_one:0,month_wrong_direction:0,day_wrong_direction:0,month_boundary_naive_plus_one:0,year_boundary_naive_plus_one:0,day_boundary_naive_plus_one:0};
 const observed=new Map(),dayObs=new Map(),dayObs29=new Map();
 for(const y of N)for(const b of Q)for(const h of N){
  const m=natal(b,h),j=dj(y,b,h),w=walk(walk(y,b-1,-1),h,1);
  count(doujun,j===w);count(natalIdentity,fromNatal(y,m)===j);count(yearStep,dj(mod(y+1),b,h)===mod(j+1));
  neg.doujun_wrong_month_sign+=Number(mod(y+b-1+h)!==j);neg.doujun_wrong_hour_sign+=Number(mod(y-b+1-h)!==j);neg.doujun_off_by_one+=Number(mod(j+1)!==j);
  const key=[y,j].join(",");if(!observed.has(key))observed.set(key,[]);observed.get(key).push([b,h,m]);
  count(missing.year,resolve(null,b,h,m).status==="UNKNOWN");count(missing.month,resolve(y,null,h,null).status==="UNKNOWN");count(missing.hour,resolve(y,b,null,null).status==="UNKNOWN");count(missing.resolvedNatal,resolve(y,null,null,m).site===j);
  for(const bad of N.filter(x=>x!==m))count(missing.contradictoryNatal,resolve(y,b,h,bad).status==="CONFLICT");
  for(const q of Q){
   const p=monthly(j,q,true);
   count(monthStep,p===walk(j,q-1,1));
   neg.month_wrong_direction+=Number(mod(j-q+1)!==p);
   count(missing.targetMonth,monthly(j,null,true)===null);count(missing.unknownMonthType,monthly(j,q,null)===null);
   const newYear=q===12,j2=newYear?dj(mod(y+1),b,h):j,q2=newYear?1:q+1,p2=monthly(j2,q2,true);
   count(monthAdvance,p2===mod(p+(newYear?2:1)));
   if(newYear)neg.year_boundary_naive_plus_one+=Number(p2!==mod(p+1));else neg.month_boundary_naive_plus_one+=Number(p2!==mod(p+1));
   for(const L of f.month_lengths){
    const last=daily(p,L,L,true),next=daily(p2,1,L,true);
    const delta=mod((newYear?2:1)-(L-1));
    count(boundary[newYear?"new_year":"same_year"][String(L)],next===mod(last+delta));
    neg.day_boundary_naive_plus_one+=Number(next!==mod(last+1));
    count(missing.targetDay,daily(p,null,L,true)===null);count(missing.monthLength,daily(p,1,null,true)===null);count(missing.nonordinary,daily(p,1,L,false)===null);
    if(L===29)count(missing.day30Invalid,daily(p,30,L,true)===null);
    for(let i=1;i<=L;i++){
     const a=daily(p,i,L,true);count(dayStep,a===walk(p,i-1,1));neg.day_wrong_direction+=Number(mod(p-i+1)!==a);
     if(i<L)count(withinDay,daily(p,i+1,L,true)===mod(a+1));
    }
   }
  }
 }
 for(const p of N){for(let i=1;i<=30;i++){const k=[p,daily(p,i,30,true)].join(",");dayObs.set(k,(dayObs.get(k)??0)+1)}for(let i=1;i<=29;i++){const k=[p,daily(p,i,29,true)].join(",");dayObs29.set(k,(dayObs29.get(k)??0)+1)}}
 for(const [actual,expected] of [[dj(0,5,3),11],[dj(1,5,3),0],[dj(2,5,3),1],[monthly(7,3,true),9],[monthly(8,1,true),8],[daily(9,15,29,true),11],[daily(9,13,29,true),9],[daily(9,25,30,true),9]])count(sourceExamples,actual===expected);
 const hist=a=>{const h={};for(const x of a)h[x]=(h[x]??0)+1;return h};
 const ambiguity={given_year_and_doujun:{inputs:doujun.n,observations:observed.size,candidates:hist([...observed.values()].map(x=>x.length)),natal_unique:[...observed.values()].filter(x=>new Set(x.map(t=>t[2])).size===1).length},given_month_origin_and_day_site_30:{inputs:360,observations:dayObs.size,candidates:hist(dayObs.values())},given_month_origin_and_day_site_29:{inputs:348,observations:dayObs29.size,candidates:hist(dayObs29.values())}};
 req([doujun,natalIdentity,yearStep,monthStep,dayStep,monthAdvance,withinDay,sourceExamples,...Object.values(missing),...Object.values(boundary.same_year),...Object.values(boundary.new_year)].every(t=>t.n===t.pass),"regression");
 req(doujun.n===1728&&monthStep.n===20736&&dayStep.n===1223424&&ambiguity.given_year_and_doujun.natal_unique===144,"denominator");
 return {experiment:f.experiment,input_commit:f.input_commit,doujun,natalIdentity,yearStep,monthStep,dayStep,monthAdvance,withinDay,boundary,sourceExamples,missing,negative:neg,ambiguity,limitations:["resolved ordinary month ordinals only","29/30 lengths crossed synthetically, no actual calendar","hour origin wording, leap month mapping, year/day boundaries and canonical engine unverified","stem and branch of calendar period not inferred from palace site","no Lean compile"]};
}
const result=run(fixture);
if(process.argv.includes('--check')){const saved=JSON.parse(fs.readFileSync(new URL('./E057.json',import.meta.url),'utf8'));if(JSON.stringify(saved)!==JSON.stringify(result))throw Error('E057 mismatch');console.log('E057 OK');}else console.log(JSON.stringify(result,null,2));
