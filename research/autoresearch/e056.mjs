// E056: research only, no canonical chart or date calculation.
import fs from 'node:fs';
const fixture=JSON.parse(fs.readFileSync(new URL('./E056_fixture.json',import.meta.url),'utf8'));
function run(f){
 const N=f.branches.map((_,i)=>i),B=f.bureaus,D=f.directions,K=f.periods,mod=x=>(x%12+12)%12,eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y),req=(x,m)=>{if(!x)throw Error(m)};
 const tally=()=>({n:0,pass:0}),count=(t,ok)=>{t.n++;t.pass+=Number(ok)};
 const validBranch=x=>Number.isInteger(x)&&N.includes(x);
 const decade=(m,b,d,a)=>{
  if(!B.includes(b)||!Number.isInteger(a)||a<1)return {status:"UNKNOWN_OR_INVALID"};
  if(a<b)return {status:"PRE_START"};
  const k=Math.floor((a-b)/10);
  if(k>=K)return {status:"OUTSIDE_TEST_HORIZON"};
  if(!validBranch(m)||!D.includes(d))return {status:"UNKNOWN_OR_INVALID"};
  return {status:"ACTIVE",k,start:b+10*k,end:b+10*k+9,site:mod(m+d*k)};
 };
 const year=y=>validBranch(y)?y:null;
 const interval=tally(),groups=tally(),examples=tally(),transitions={year_only:tally(),both:tally(),pre_to_active:tally(),pre_only:tally(),outside_horizon:tally()},missing={natal:tally(),bureau:tally(),direction:tally(),age:tally(),year:tally()},invalid=tally();
 const negative={n:0,wrong_direction_detectable:0,wrong_inclusive_boundary_detectable:0,wrong_first_palace_detectable:0,wrong_year_follows_decade_direction_detectable:0,wrong_year_follows_decade_direction_n:0};
 const collision={n:0,unique_site_without_direction:0,ambiguous_site_without_direction:0};
 const status={PRE_START:0,ACTIVE:0,OUTSIDE_TEST_HORIZON:0};
 for(const m of N)for(const b of B)for(const d of D){
  // Independent reference: fill each successive 10-slot interval by walking the palace ring.
  const ref=new Map();let p=m,a=b;
  for(let k=0;k<K;k++){
   const start=a;
   for(let j=0;j<10;j++,a++)ref.set(a,{status:"ACTIVE",k,start,end:start+9,site:p});
   p=d===1?(p===11?0:p+1):(p===0?11:p-1);
  }
  count(groups,ref.size===120&&new Set([...ref.values()].map(v=>v.site)).size===12);
  for(let a=1;a<=b+120;a++){
   const v=decade(m,b,d,a),r=ref.get(a)??{status:a<b?"PRE_START":"OUTSIDE_TEST_HORIZON"};
   count(interval,eq(v,r));status[v.status]++;
   if(v.status==="ACTIVE"){
    negative.n++;
    negative.wrong_direction_detectable+=Number(decade(m,b,-d,a).site!==v.site);
    negative.wrong_first_palace_detectable+=Number(mod(v.site+d)!==v.site);
    const wrongK=Math.floor((a-b+1)/10);
    negative.wrong_inclusive_boundary_detectable+=Number(wrongK!==v.k);
    count(missing.natal,decade(null,b,d,a).status==="UNKNOWN_OR_INVALID");
    count(missing.direction,decade(m,b,null,a).status==="UNKNOWN_OR_INVALID");
    if(d===1){collision.n++;const c=new Set(D.map(s=>decade(m,b,s,a).site));if(c.size===1)collision.unique_site_without_direction++;else collision.ambiguous_site_without_direction++}
   }
   count(missing.bureau,decade(m,null,d,a).status==="UNKNOWN_OR_INVALID");
   count(missing.age,decade(m,b,d,null).status==="UNKNOWN_OR_INVALID");
   for(const y of N){
    count(missing.year,year(null)===null&&eq(decade(m,b,d,a),v)&&year(y)===y);
    if(a===b+120)continue;
    const w=decade(m,b,d,a+1),nextY=year(mod(y+1));
    let type,ok=nextY===mod(y+1)&&year(y)===y;
    if(v.status==="PRE_START"&&w.status==="PRE_START"){type="pre_only";ok=ok&&a+1<b}
    else if(v.status==="PRE_START"){type="pre_to_active";ok=ok&&w.k===0&&w.site===m&&a+1===b}
    else if(w.status==="OUTSIDE_TEST_HORIZON"){type="outside_horizon";ok=ok&&a===b+119}
    else if(w.k===v.k){type="year_only";ok=ok&&w.site===v.site&&a<v.end}
    else {type="both";ok=ok&&w.k===v.k+1&&w.site===mod(v.site+d)&&a===v.end}
    count(transitions[type],ok);
    negative.wrong_year_follows_decade_direction_n++;
    negative.wrong_year_follows_decade_direction_detectable+=Number(mod(y+d)!==nextY);
   }
  }
 }
 for(const [m,b,d,a,p,k] of [[1,4,1,4,1,0],[1,4,1,13,1,0],[1,4,1,14,2,1],[1,4,-1,14,0,1],[0,2,-1,12,11,1],[11,6,1,16,0,1]]){const v=decade(m,b,d,a);count(examples,v.site===p&&v.k===k)}
 for(const [m,b,d,a] of [[0,1,1,4],[0,7,1,4],[0,2,1,0],[0,2,1,2.5],[12,2,1,2],[0,2,0,2],[0,2,1,NaN]])count(invalid,decade(m,b,d,a).status==="UNKNOWN_OR_INVALID");
 for(const y of [-1,12,1.5,null])count(invalid,year(y)===null);
 req([interval,groups,examples,invalid,...Object.values(missing),...Object.values(transitions)].every(t=>t.n===t.pass),"regression failure");
 req(status.ACTIVE===14400&&collision.n===7200&&collision.unique_site_without_direction===1200&&negative.wrong_inclusive_boundary_detectable===1440,"denominator failure");
 return {experiment:f.experiment,input_commit:f.input_commit,groups,interval,status,transitions,missing,invalid,examples,negative,collision,limitations:["abstract integer ages, no actual calendar or engine run","pre-start is not a childhood palace assignment; beyond 12 periods out of scope","missing direction full record unknown even when candidate site invariant at k=0/6","no dynamic mutagen or flow star calculation","no Lean compilation"]};
}
const result=run(fixture);
if(process.argv.includes('--check')){const saved=JSON.parse(fs.readFileSync(new URL('./E056.json',import.meta.url),'utf8'));if(JSON.stringify(saved)!==JSON.stringify(result))throw Error('E056 mismatch');console.log('E056 OK');}else console.log(JSON.stringify(result,null,2));
