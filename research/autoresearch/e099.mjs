// E099 source-conditional finite structures; run node e099.mjs --check.
import {readFileSync} from "node:fs";
function run(old93,old89,lu,blobs){
 const mod=x=>(x%12+12)%12,N=Array.from({length:12},(_,i)=>i),assert=(x,m)=>{if(!x)throw Error(m)},key=x=>JSON.stringify(x);
 const names=[["太岁","晦气","丧门","贯索","官符","小耗","岁破","龙德","白虎","天德","吊客","病符"],["将星","攀鞍","岁驿","息神","华盖","劫煞","灾煞","天煞","指背","咸池","月煞","亡神"],["博士","力士","青龙","小耗","将军","奏书","飞廉","喜神","病符","大耗","伏兵","官符"]];
 const start=[0,9,6,3],rows=[],ring=(a,d)=>N.map(i=>mod(a+d*i));
 let illegal=0,stepChecks=0,reverseChange=[0,0,0];
 for(let g=0;g<10;g++)for(let b=0;b<12;b++){if(g%2!==b%2){illegal++;continue}for(let sex=0;sex<2;sex++){
 const d=g%2===sex?1:-1,anchors=[b,start[b%4],lu[g]],dirs=[1,1,d],p=anchors.map((a,i)=>ring(a,dirs[i]));
 p.forEach((v,j)=>{let x=anchors[j];for(let k=0;k<12;k++){assert(v[k]===x,"step");stepChecks++;x=mod(x+dirs[j]);if(v[k]!==mod(anchors[j]-dirs[j]*k))reverseChange[j]++}assert(new Set(v).size===12&&x===anchors[j],"permutation")});
 rows.push({g,b,sex,d,p});
 }}
 assert(rows.length===120&&illegal===60,"domain");
 const group=(rs,fn)=>{let m=new Map();for(const r of rs){const k=key(fn(r));if(!m.has(k))m.set(k,[]);m.get(k).push(r)}return m};
 const summary=m=>{let hist={};for(const a of m.values())hist[a.length]=(hist[a.length]||0)+1;return {classes:m.size,hist}};
 const stats=names.map((ns,j)=>{
 const all=group(rows,r=>r.p[j]),v=[...all.values()].map(a=>a[0].p[j]),fullSet=new Set(v.map(key));let masks=0,groups=0,singleShiftValid=0,singleShiftConflict=0,fixedOtherConflict=0;const single=[];
 for(let i=0;i<12;i++){
 const poss=new Set(v.map(p=>p[i]));single.push({name:ns[i],positions:poss.size});
 for(const p of v){if(poss.has(mod(p[i]+1)))singleShiftValid++;else singleShiftConflict++;const q=p.slice();q[i]=mod(q[i]+1);assert(!fullSet.has(key(q)),"fixed other shift");fixedOtherConflict++}
 }
 for(let mask=0;mask<4096;mask++){
 const idx=N.filter(i=>mask&(1<<i)),g=group(v,p=>idx.map(i=>p[i]));groups+=g.size;
 for(const a of g.values())for(const p of a){masks++;assert(a.every(q=>idx.every(i=>q[i]===p[i])),"mask");for(const i of N){const cand=new Set(a.map(q=>q[i]));if(cand.size===1)assert(cand.has(p[i]),"consensus")}}
 }
 return {family:j,weighted:summary(all),single,maskChecks:masks,maskGroups:groups,singleShiftValid,singleShiftConflict,fixedOtherConflict,fullShiftAllValid:v.filter(p=>fullSet.has(key(p.map(x=>mod(x+1))))).length};
 });
 const partial=[];
 for(let m=0;m<8;m++){const fields=["g","b","sex"].filter((_,i)=>m&(1<<i)),g=group(rows,r=>fields.map(f=>r[f]));let known=[0,0,0],unknown=[0,0,0];for(const a of g.values())for(let j=0;j<3;j++)for(let i=0;i<12;i++){let vals=new Set(a.map(r=>r.p[j][i]));(vals.size===1?known:unknown)[j]+=a.length}partial.push({fields,groups:g.size,known,unknown})}
 const overlap=[
 ["E093 劫杀/将前劫煞",r=>old93.rows[r.b].positions[0],r=>r.p[1][5]],
 ["E093 华盖/将前华盖",r=>old93.rows[r.b].positions[2],r=>r.p[1][4]],
 ["E093 咸池/将前咸池",r=>old93.rows[r.b].positions[3],r=>r.p[1][9]],
 ["E093 龙德/太岁龙德",r=>old93.rows[r.b].positions[4],r=>r.p[0][7]],
 ["E093 天德/太岁天德",r=>old93.rows[r.b].positions[6],r=>r.p[0][9]],
 ["E093 大耗/博士大耗",r=>old93.rows[r.b].positions[1],r=>r.p[2][9]],
 ["E089 蜚廉/博士飞廉",r=>old89.stats.year_lookup[r.b].positions[2],r=>r.p[2][6]],
 ["太岁小耗/博士小耗",r=>r.p[0][5],r=>r.p[2][3]],
 ["太岁病符/博士病符",r=>r.p[0][11],r=>r.p[2][8]],
 ["太岁官符/博士表官符（口诀官府）",r=>r.p[0][4],r=>r.p[2][11]]
 ].map(([label,a,b])=>({label,same:rows.filter(r=>a(r)===b(r)).length,n:rows.length}));
 const joint=summary(group(rows,r=>r.p));
 assert(key(stats.map(x=>x.weighted.classes))===key([12,4,16])&&joint.classes===96&&joint.hist[1]===72&&joint.hist[2]===24,"independent counts");
 assert(overlap.slice(0,5).every(x=>x.same===120),"cross batch identity");
 assert(stats.every(x=>x.fixedOtherConflict===x.weighted.classes*12),"negative");
 return {experiment:"E099",input_commit:"7037b4933c8cfe368cec46b85c58c0c395397220",input_blobs:blobs,source:{book:"王亭之《中州派紫微斗数初级讲义》",sha256:"7ebafc8e3477430e2f8e69c6925ecc373d3c28966955f7035078c4949b7475a2",pages:[27,28],printed:"54–55",sections:[39,40,41],figure:30,inspection:"project PDF text and page images, local sha256sum and 160dpi visual crop",notes:["第39诀给年支与顺序，太岁从所给年支起顺布为结构释读，未在本两页明写方向。","第40诀图30明示流年年支，起点申子辰子、巳酉丑酉、寅午戌午、亥卯未卯；年支输入仅作类型化抽象，不将图直接视为生年或与原局合并；顺布为口诀序列释读。","劫灾天三煞、月煞亡展开为劫煞灾煞天煞、月煞亡神，属简称释读。","第41诀及表明确生年禄存起，阳男阴女顺阴男阳女逆；表末官符、口诀官府异文保留，飞廉/蜚廉及同名异族不合并。"]},names,anchors:{taishui:"given branch",jiangqian:start,boshi:lu},rows,controls:{illegalPairs:illegal,stepChecks,reverseChange},stats,partial,joint,overlap,limits:["120合法抽象生年干支×性别，不是真实历法；前两环仅对所给年支的条件计算，联合是假设同一支的结构对照，不声明三组本命部署。","同位置是确定性同源关系，不是独立命理证据；不裁决名称语义、方向异文、实际层级部署。","两次JS执行同结果，Python独立重算排列类、联合类及固定其余错移，Node CLI尚未独立运行；无正式引擎、独立模型或语义、现实验证。"]};
}
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const lu=read("e050.mjs").match(/lu=\[([0-9,]+)\]/)[1].split(",").map(Number);
const result=run(JSON.parse(read("E093.json")),JSON.parse(read("E089.json")),lu,{"e050.mjs":"f9765e2e87145938785b3691ed456b94b39dc1ab","E093.json":"a0ac8d353002c8f438dfdd76057b9b867c9c6236","E089.json":"123e379c538f931168cff3cf8c8b1e8afe7c56d0"});
if(process.argv.includes("--check")){if(JSON.stringify(result)!==JSON.stringify(JSON.parse(read("E099.json"))))throw Error("E099 mismatch");console.log("E099 OK")}else console.log(JSON.stringify(result,null,2));
