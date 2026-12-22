// E050, finite source-constrained dependency model, not a production chart engine.
import {readFileSync} from "node:fs";
function run(){
 const B=[..."子丑寅卯辰巳午未申酉戌亥"],mod=x=>(x%12+12)%12,req=(x,msg)=>{if(!x)throw Error(msg)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const N=Array.from({length:12},(_,i)=>i),T=N.slice(0,10),lu=[2,3,5,6,5,6,8,9,11,0];
 const rules=[
 ["左辅",["m"],x=>mod(4+x.m)],["右弼",["m"],x=>mod(10-x.m)],
 ["文昌",["h"],x=>mod(10-x.h)],["文曲",["h"],x=>mod(4+x.h)],
 ["天魁",["g"],x=>[1,0,11,11,1,0,1,6,3,3][x.g]],
 ["天钺",["g"],x=>[7,8,9,9,7,8,7,2,5,5][x.g]],
 ["禄存",["g"],x=>lu[x.g]],["天马",["b"],x=>[2,11,8,5][x.b%4]],
 ["擎羊",["g"],x=>mod(lu[x.g]+1)],["陀罗",["g"],x=>mod(lu[x.g]-1)],
 ["火星",["b","h"],x=>mod([2,3,1,9][x.b%4]+x.h)],
 ["铃星",["b","h"],x=>mod([10,10,3,10][x.b%4]+x.h)],
 ["地空",["h"],x=>mod(11-x.h)],["地劫",["h"],x=>mod(11+x.h)]];
 const range={m:12,h:12,g:10,b:12};
 const valid=(k,v)=>Number.isInteger(v)&&v>=0&&v<range[k];
 function place(x){
   if(Object.keys(range).some(k=>Object.hasOwn(x,k)&&!valid(k,x[k]))||
      valid("g",x.g)&&valid("b",x.b)&&x.g%2!==x.b%2)return {status:"INVALID_INPUT",stars:{}};
   return {status:"OK",stars:Object.fromEntries(rules.map(([name,needs,f])=>[name,needs.every(k=>valid(k,x[k]))?f(x):null]))};
 }
 const rows=[],yearPairs=Array.from({length:60},(_,i)=>[i%10,i%12]);
 req(new Set(yearPairs.map(x=>x.join(","))).size===60,"year pairs");
 let invalidPairs=0,acceptedPairs=0;
 for(const g of T)for(const b of N){const validYear=yearPairs.some(p=>p[0]===g&&p[1]===b);const p=place({g,b});req((p.status==="OK")===validYear,"year pair mismatch");if(validYear)acceptedPairs++;else invalidPairs++;}
 const controls={month_pair:0,hour_pairs:0,lu_neighbors:0,horse_fire_bell_trine:0,all_in_range:0,oracle_matches:0,missing_fields:0,missing_unknown_outputs:0,missing_known_outputs:0,missing_mismatch:0,invalid_values:0};
 const left=[4,5,6,7,8,9,10,11,0,1,2,3],right=[10,9,8,7,6,5,4,3,2,1,0,11],kong=[11,10,9,8,7,6,5,4,3,2,1,0],jie=[11,0,1,2,3,4,5,6,7,8,9,10];
 const stemRows=["丑未寅","子申卯","亥酉巳","亥酉午","丑未巳","子申午","丑未申","午寅酉","卯巳亥","卯巳子"];
 const groups=[["申子辰","寅","戌","寅"],["寅午戌","丑","卯","申"],["巳酉丑","卯","戌","亥"],["亥卯未","酉","戌","巳"]];
 function oracle(x){
   const [k,y,l]=[...stemRows[x.g]].map(c=>B.indexOf(c));
   const group=groups.find(r=>r[0].includes(B[x.b]));
   const shift=(p,h)=>B.indexOf(B.concat(B)[B.indexOf(p)+h]);
   return [left[x.m],right[x.m],right[x.h],left[x.h],k,y,l,B.indexOf(group[3]),mod(l+1),mod(l-1),shift(group[1],x.h),shift(group[2],x.h),kong[x.h],jie[x.h]];
 }
 for(const [g,b] of yearPairs)for(const m of N)for(const h of N){
   const x={m,h,g,b},v=place(x).stars,vec=rules.map(r=>v[r[0]]);
   req(eq(vec,oracle(x)),"oracle mismatch");controls.oracle_matches++;controls.all_in_range+=vec.every(p=>N.includes(p))?1:0;
   req(mod(v["左辅"]+v["右弼"])===2,"month mirror");controls.month_pair++;
   req(mod(v["文昌"]+v["文曲"])===2&&mod(v["地空"]+v["地劫"])===10&&mod(v["地劫"]-v["文曲"])===7&&mod(v["地空"]-v["文昌"])===1,"hour identities");controls.hour_pairs++;
   req(mod(v["擎羊"]-v["禄存"])===1&&mod(v["禄存"]-v["陀罗"])===1,"lu neighbors");controls.lu_neighbors++;
   for(const bb of N.filter(i=>i%4===b%4)){const q=place({...x,b:bb}).stars;req(["天马","火星","铃星"].every(s=>v[s]===q[s]),"trine invariant");controls.horse_fire_bell_trine++;}
   for(const k of Object.keys(range)){const y={...x};delete y[k];const q=place(y).stars;controls.missing_fields++;for(const [name,needs] of rules){const expected=needs.includes(k)?null:v[name];if(expected===null)controls.missing_unknown_outputs++;else controls.missing_known_outputs++;if(q[name]!==expected)controls.missing_mismatch++;}}
   rows.push({x,v});
 }
 for(const k of Object.keys(range))for(const bad of [-1,range[k],1.5,"0",null]){req(place({[k]:bad}).status==="INVALID_INPUT","invalid accepted");controls.invalid_values++;}
 req(controls.missing_mismatch===0,"missing dependency error");
 const encodings={all:rules.map(r=>r[0]),month:["左辅","右弼"],hour:["文昌","文曲","地空","地劫"],stem:["天魁","天钺","禄存","擎羊","陀罗"],branch_group:["天马","火星","铃星"],kui_yue:["天魁","天钺"],lu:["禄存"]};
 const stats={};
 for(const [name,ss] of Object.entries(encodings)){
   const buckets=new Map();
   for(const r of rows){const key=ss.map(s=>r.v[s]).join(",");if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(r.x);}
   const targets={month:x=>x.m,hour:x=>x.h,stem:x=>x.g,branch:x=>x.b,trine:x=>x.b%4,all_inputs:x=>[x.m,x.h,x.g,x.b].join(",")};
   const unique_rows={},max_exact={};
   for(const [target,fn] of Object.entries(targets)){let u=0,cap=0;for(const a of buckets.values()){const counts=new Map();for(const x of a){const k=fn(x);counts.set(k,(counts.get(k)||0)+1);}if(counts.size===1)u+=a.length;cap+=Math.max(...counts.values());}unique_rows[target]=u;max_exact[target]=cap;}
   const histogram={};for(const a of buckets.values())histogram[a.length]=(histogram[a.length]||0)+1;
   stats[name]={stars:ss,keys:buckets.size,histogram,unique_rows,max_exact};
 }
 const a=place({m:0,h:0,g:0,b:0}),b=place({m:0,h:0,g:0,b:4}),c=place({m:0,h:0,g:0,b:8});
 req(eq(a,b)&&eq(b,c),"three way collision");req(stats.all.keys===2880&&stats.all.unique_rows.branch===0,"branch capacity");
 const examples={jia_year:place({g:0}).stars,ji_year:place({g:5}).stars,ren_chen_mao:place({g:8,b:4,h:3}).stars,collision_years:["甲子","甲辰","甲申"],collision_vector:Object.fromEntries(Object.entries(a.stars).map(([k,v])=>[k,B[v]]))};
 req(examples.jia_year["天魁"]===1&&examples.jia_year["天钺"]===7&&examples.ji_year["禄存"]===6&&examples.ji_year["擎羊"]===7&&examples.ji_year["陀罗"]===5&&examples.ren_chen_mao["火星"]===5&&examples.ren_chen_mao["铃星"]===1,"source examples");
 return {experiment:"E050",input_commit:"b40aac5570e7f671d08b4b99fa56e8f98bd19995",scope:"abstract effective lunar month and birth hour/year tokens; natal only",source:{title:"王亭之《中州派紫微斗数初级讲义》",sha256:"7ebafc8e3477430e2f8e69c6925ecc373d3c28966955f7035078c4949b7475a2",pdf_pages:[19,20,21,22,29],printed_pages:"37–44,57–58"},contract_blob:"58d50f9f2463033b9c2e5f1d3cbacf6b9385b669",rules:rules.map(([star,dependencies])=>({star,dependencies})),input_count:rows.length,year_pairs:{accepted:acceptedPairs,rejected:invalidPairs},controls,stats,examples};
}
const out=run();
if(process.argv.includes("--check")){if(JSON.stringify(out)!==JSON.stringify(JSON.parse(readFileSync(new URL("./E050.json",import.meta.url),"utf8"))))throw Error("E050 mismatch");console.log("E050 OK")}else console.log(JSON.stringify(out,null,2));
