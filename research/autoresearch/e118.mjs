import fs from 'node:fs';
function run(f,e92,fx){
 const R=Array.from({length:12},(_,i)=>i),B="子丑寅卯辰巳午未申酉戌亥",mod=x=>(x%12+12)%12,key=JSON.stringify,eq=(a,b)=>key(a)===key(b),uniq=a=>[...new Set(a)].sort(),walk=(p,n,d)=>{while(n--)p=mod(p+d);return p};
 const T=R.map(()=>R.map(()=>[]));for(const l of f.csv.split("\n")){const [id,name]=l.split(",");for(const s of f.idx[id])T[B.indexOf(s[0])][B.indexOf(s[1])]=name.replace("独坐","").match(/../gu).sort()}
 const idx=(star,z)=>T[z].findIndex(a=>a.includes(star));
 const domains={"哭虚":R.map(b=>[mod(6-b),mod(6+b)]),"日月":R.map(z=>[mod(z-3),mod(5-z)]),"昌曲":R.map(h=>[mod(10-h),mod(4+h)])};
 const ref={"哭虚":e92.rows.map(x=>x.positions.slice(0,2)),"日月":R.map(z=>[idx("太阳",z),idx("太阴",z)]),"昌曲":R.map(h=>[walk(10,h,-1),walk(4,h,1)])};
 if(!eq(domains,ref))throw Error("pair placement");
 const rel=(p,c)=>p.map(x=>mod(x-c)),visible=d=>[0,4,6,8].includes(d);
 const reference=(p,c)=>{let ring=R.map(i=>walk(c,i,1));return p.map(x=>ring.indexOf(x))};
 const cls=d=>{if(!d.every(visible))return "not_both_visible";let a=[...d].sort((x,y)=>x-y);if(a[0]===a[1])return "same_site";if(eq(a,[0,6]))return "self_opposite";if(eq(a,[4,8]))return "two_trines";if(a.includes(6))return "trine_opposite";if(a.includes(0))return "self_trine";throw Error("class")};
 const enc={names_count:r=>[r.pair,r.count],distance:r=>[r.pair,r.count,Math.min(mod(r.p[1]-r.p[0]),mod(r.p[0]-r.p[1]))],absolute_no_center:r=>[r.pair,r.count,r.p],unordered_relative:r=>[r.pair,[...r.d].sort((a,b)=>a-b)],ordered_relative:r=>[r.pair,r.d]};
 const metrics=(rows)=>Object.fromEntries(Object.entries(enc).map(([name,fn])=>{let map=new Map();for(const r of rows){let k=key(fn(r));if(!map.has(k))map.set(k,[]);map.get(k).push(r)}
 const score=target=>{let max=0,amb=0,uniqueRows=0;for(const b of map.values()){let counts={};for(const r of b){let k=key(target(r));counts[k]=(counts[k]??0)+1}max+=Math.max(...Object.values(counts));amb+=Number(Object.keys(counts).length>1);if(Object.keys(counts).length===1)uniqueRows+=b.length;}return {maxCorrect:max,ambiguousBuckets:amb,uniqueRows}};return [name,{buckets:map.size,ordered:score(r=>r.d),category:score(r=>r.category)}]}));
 const rows=[];let agreement=0,halfTurn=0,swapLegal=0,swapChanges=0,wrongCenter=0,missingConditional=0,missingOpen=0;
 for(const [pair,ps] of Object.entries(domains))for(const p of ps)for(const c of R){
  const d=rel(p,c);if(!eq(d,reference(p,c)))throw Error("first divergence "+key([pair,p,c]));agreement++;
  const rotated=p.map(x=>mod(x+6));if(!ps.some(x=>eq(x,rotated))||!eq(d,rel(rotated,mod(c+6))))throw Error("rotation");halfTurn++;
  const swapped=[p[1],p[0]];if(ps.some(x=>eq(x,swapped))){swapLegal++;swapChanges+=Number(!eq(d,rel(swapped,c)))}
  wrongCenter+=Number(!eq(d,rel(p,mod(c+1))));
  const masked=ps.filter(x=>x[0]===p[0]);const targets=uniq(masked.map(x=>key(rel(x,c))));missingConditional+=Number(targets.length===1);
  const open=R.map(q=>rel([p[0],q],c));missingOpen+=Number(uniq(open.map(key)).length>1);
  rows.push({pair,p,c,d,count:d.filter(visible).length,category:cls(d)});
 }
 const both=rows.filter(r=>r.count===2),examples=fx.examples.map(x=>{const row=rows.find(r=>r.pair===x.pair&&eq(r.p,x.p)&&r.c===x.c);if(!row)throw Error("source pair not legal "+x.id);return {...x,d:row.d,count:row.count,category:row.category}});
 const byPair=Object.fromEntries(Object.keys(domains).map(p=>{const a=both.filter(r=>r.pair===p);return[p,{n:a.length,metrics:metrics(a),categoryCounts:Object.fromEntries(uniq(a.map(r=>r.category)).map(k=>[k,a.filter(r=>r.category===k).length]))}]}));
 const collisions=Object.fromEntries(["names_count","distance","absolute_no_center","unordered_relative"].map(name=>{const fn=enc[name];for(const a of both){const b=both.find(b=>eq(fn(a),fn(b))&&!eq(a.d,b.d));if(b)return[name,{a,b}]}return[name,null]}));
 return {experiment:"E118",input_commit:fx.input_commit,sourceExamples:examples,stats:{rows:rows.length,bothVisible:both.length,agreement,halfTurn,swapLegal,swapChanges,wrongCenter,missingConditional,missingOpen},metrics:metrics(both),byPair,collisions,rows,limits:"All rows are public abstract pair-local domains, not full calendar charts; no semantic rank is scored. Missing partner can be inferred only within an explicitly common natal pair formula domain, not from an untyped observation."};
}
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
const r=run(read('./E112_fixture.json'),read('./E092.json'),read('./E118_fixture.json'));
if(process.argv.includes('--check')){if(JSON.stringify(r)!==JSON.stringify(read('./E118.json')))throw Error('result mismatch');console.log('E118 OK')}else console.log(JSON.stringify(r,null,2));
