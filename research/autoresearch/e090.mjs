function run(hua,grade,prev){
 const mod=x=>(x%12+12)%12, names=["天马","火星","铃星","天伤","天使","孤辰","寡宿","蜚廉","破碎"], fields=["z","y","month","hour","sex"], R=n=>Array.from({length:n},(_,i)=>i), req=(v,m)=>{if(!v)throw Error(m)};
 const list={"太阳":prev.source.sun.emitters.map(n=>names.indexOf(n)),"太阴":prev.source.moon.emitters.map(n=>names.indexOf(n))};
 const by={}, witnesses={}; 
 function placement(x){const {y,month,hour,sex}=x,b=y==null?null:y%12,m=month==null||hour==null?null:mod(2+month-hour),f=b==null||sex==null?null:b%2===sex,c=b==null?null:3*Math.floor(mod(b+1)/3);return [b==null?null:[2,11,8,5][b%4],b==null||hour==null?null:mod([2,3,1,9][b%4]+hour),b==null||hour==null?null:mod([10,10,3,10][b%4]+hour),m==null||f==null?null:mod(m-(f?7:5)),m==null||f==null?null:mod(m-(f?5:7)),c==null?null:mod(c+2),c==null?null:mod(c-2),b==null?null:mod(8-3*Math.floor(b/3)+b%3),b==null?null:mod(5-4*(b%3))]}
 function center(star,z){if(z==null)return null;let i=grade.stars.indexOf(star);return mod(i<6?z+grade.geometry.zi_offsets[i]:grade.geometry.fu_anchor_constant-z+grade.geometry.fu_offsets[i-6])}
 function hit(p,q,rel){return p==null||q==null?null:rel.includes(mod(q-p))}
 function summary(){return {n:0,gate:0,old_any:0,new_any:0,new_only:0,gate_old_any:0,gate_new_any:0,gate_new_only:0,bell_only_wrong:0,gate_bell_only_wrong:0,missing:{},hist:Array(10).fill(0),gate_hist:Array(10).fill(0),old_count_hist:Array(4).fill(0),set_count:0}}
 function tri(v){return v.includes(true)?true:v.includes(null)?null:false}
 const rels={same:[0],four:[0,4,6,8]};let checked=0;
 for(const star of Object.keys(list)){by[star]={};for(const [r,rel] of Object.entries(rels)){const t=summary(),sets=new Set(),mask=list[star],old=mask.filter(i=>i<3);by[star][r]=t;
 for(const z of R(12))for(const y of R(60))for(const month of R(12))for(const hour of R(12))for(const sex of R(2)){
 const x={z,y,month,hour,sex},p=center(star,z),v=placement(x),h=v.map(q=>hit(p,q,rel)),present=mask.filter(i=>h[i]),count=present.length,o=old.filter(i=>h[i]).length,gate=grade.raw_primary[grade.stars.indexOf(star)][p]==="庙"&&(star==="太阳"||hua.rows[y%10][0]===star);t.n++;t.gate+=+gate;t.old_any+=+(o>0);t.new_any+=+(count>0);t.new_only+=+(o===0&&count>0);t.hist[count]++;t.old_count_hist[o]++;if(gate){t.gate_hist[count]++;t.gate_old_any+=+(o>0);t.gate_new_any+=+(count>0);t.gate_new_only+=+(o===0&&count>0);}
 const wrong=star==="太阴"&&h[2]&&!count;t.bell_only_wrong+=+wrong;t.gate_bell_only_wrong+=+(wrong&&gate);sets.add(present.join(","));
 if(o===0&&count>0&&gate&&!witnesses[star+"/"+r+"/new"])witnesses[star+"/"+r+"/new"]={x,p,positions:v,present:present.map(i=>names[i])};
 if(wrong&&gate&&!witnesses[star+"/"+r+"/bell"])witnesses[star+"/"+r+"/bell"]={x,p,positions:v,present:[]};
 for(const f of fields){const a={...x,[f]:null},q=center(star,a.z),u=placement(a),val=tri(mask.map(i=>hit(q,u[i],rel))),row=t.missing[f]??={true:0,false:0,unknown:0};row[val===null?"unknown":String(val)]++;req(val===null||val===(count>0),"unsound");checked++}
 const allowed=rel.map(d=>mod(p+d));req(mask.filter(i=>allowed.includes(v[i])).join()===present.join(),"relation mismatch");
 }
 t.set_count=sets.size;req(t.new_any-t.old_any===t.new_only,"monotonic count");req(t.hist.reduce((a,b)=>a+b,0)===t.n,"hist");req(t.gate_hist.reduce((a,b)=>a+b,0)===t.gate,"gate hist");
 if(r==="four"){req(t.n===prev.counts[star].n*24,"n");req(t.gate===prev.counts[star].gate*24,"gate");req(t.gate_old_any===prev.counts[star][star==="太阳"?"horse_fire_bell":"horse_fire"]*24,"old baseline")}
 }}
 return {names,by,witnesses,checks:checked,domain:{charts:207360,star_views:414720,relation_views:829440,month:"zero-based effective month; M=2+month-hour mod12",year:"60 paired stem/branch tokens",z:"independent abstract anchor; not birth-day linked"}}
}
import fs from 'node:fs';
import crypto from 'node:crypto';
const refs={"E051_fixture.json":"88154189cc2348e49ffdb7bce38751695e0957d7","E053_fixture.json":"3a92c45935eeb1593de708238cc4b2b3277b4ede","E086.json":"b7a0f978360ba80a74f9acc308ba4372b8bdbee6","E089.json":"123e379c538f931168cff3cf8c8b1e8afe7c56d0","E052.json":"89a039dc838a403d8b22321af6d97093be284c5f","e050.mjs":"f9765e2e87145938785b3691ed456b94b39dc1ab","e089.mjs":"f954d468693e95293ae2a48eabf190144c07674d"};
const input={};for(const [p,h] of Object.entries(refs)){const b=fs.readFileSync(new URL(p,import.meta.url));if(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!==h)throw Error('input mismatch '+p);if(p.endsWith('.json'))input[p]=JSON.parse(b.toString('utf8'));}
const expected=JSON.parse(fs.readFileSync(new URL('E090.json',import.meta.url),'utf8'));
const actual=run(input['E051_fixture.json'],input['E053_fixture.json'],input['E086.json']);
if(process.argv.includes('--check')){for(const [k,v] of Object.entries(actual))if(JSON.stringify(v)!==JSON.stringify(expected[k]))throw Error('E090 mismatch '+k);console.log('E090 OK');}else console.log(JSON.stringify(actual,null,2));
