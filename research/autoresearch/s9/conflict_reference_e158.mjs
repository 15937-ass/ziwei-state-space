// Independent E047 table reference for E158. No E152, solver, expected labels or case metadata imports.
const B="子丑寅卯辰巳午未申酉戌亥",S="甲乙丙丁戊己庚辛壬癸",R=Array.from({length:12},(_,i)=>i),M="紫微 天机 太阳 武曲 天同 廉贞 天府 太阴 贪狼 巨门 天相 天梁 七杀 破军".split(" "),CQ=["文昌","文曲"],H={文昌:[10,9,8,7,6,5,4,3,2,1,0,11],文曲:[4,5,6,7,8,9,10,11,0,1,2,3]},LU=[2,3,5,6,5,6,8,9,11,0],mod=n=>(n%12+12)%12,valid=x=>typeof x==="string"&&!!x.trim();
export const reasons=["TL_GENERAL","FORM_WITNESS","TL_FORM","TL_WEAK"];
const base=["天梁","太阳","禄存","文昌","文曲"],special=[...base,"天同","天机","太阴"];
export const dependencies={TL_GENERAL:["天梁","天梁化科"],FORM_WITNESS:base,TL_FORM:[...special,"天梁化科"],TL_WEAK:[...special,"天梁化科"]};
export const canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
export const key=x=>JSON.stringify(canon(x));
const unique=xs=>[...new Map(xs.map(x=>[key(x),x])).values()].sort((a,b)=>key(a).localeCompare(key(b)));
const and=xs=>xs.includes("C")?"C":xs.includes("F")?"F":xs.every(x=>x==="T")?"T":"U";
const bit=xs=>!xs.length?"C":xs.every(Boolean)?"T":xs.every(x=>!x)?"F":"U";
export function context(i){const a=i.anchors?.natal,q=i.question??{};return !!(valid(i.chart)&&a&&a.chart===i.chart&&a.layer==="N"&&valid(a.source)&&valid(a.period)&&a.period===q.period&&q.layer==="N"&&q.role==="life"&&q.goal==="exam"&&R.includes(a.root)&&[0,6].includes(a.root)&&Number.isInteger(a.cycle)&&a.cycle>=0&&a.cycle<60&&a.stem==="己"&&a.stem===S[a.cycle%10]&&a.branch===B[a.cycle%12]);}
export function scoped(i){const a=i.anchors?.natal;return unique((i.rows??[]).filter(r=>r.chart===i.chart&&valid(r.source)&&valid(r.name)&&R.includes(r.site)&&["T","F"].includes(r.value)&&(r.layer==="P"&&r.period==="fixed"||r.layer==="N"&&r.period===a?.period)));}
export function maps(prior){return R.map(z=>Object.fromEntries(prior.slots.filter(s=>s.z===B[z]&&s.g).flatMap(s=>s.g.split("+").map(n=>[n,B.indexOf(s.p)]))));}
export function geometry(rows,prior){const m=maps(prior),q=rows.filter(r=>r.layer==="P"&&M.includes(r.name));return R.filter(z=>q.every(r=>(m[z][r.name]===r.site)===(r.value==="T")));}
const hours=rows=>R.filter(h=>rows.filter(r=>r.layer==="P"&&CQ.includes(r.name)).every(r=>(H[r.name][h]===r.site)===(r.value==="T")));
function pos(rows,domain){const sites=R.filter(s=>rows.every(r=>(s===r.site)===(r.value==="T"))),state=bit(sites.map(s=>domain.includes(s)));return {state,sites,basis:state==="C"?"conflicting_rows":rows.some(r=>r.value==="T")?"positive_observation":state!=="U"?"negative_exclusions":"unresolved",positive:rows.filter(r=>r.value==="T"),negative:rows.filter(r=>r.value==="F")};}
function data(i,rows,permission,prior,t){
 const a=i.anchors.natal,root=a.root,opp=mod(root+6),tri=[mod(root+4),mod(root+8)],domain=[root,opp,...tri],fixed=n=>rows.filter(r=>r.layer==="P"&&r.name===n),z=geometry(rows,prior),h=hours(rows),map=maps(prior);
 const placements=Object.fromEntries([["天梁",[root]],["太阳",[opp]],["禄存",[root,opp]],["天同",tri],["天机",tri],["太阴",tri]].map(([n,d])=>[n,pos(fixed(n),d)]));
 const cq=Object.fromEntries(CQ.map(n=>{const x=pos(fixed(n),domain),sites=permission==="derived"?[...new Set(h.map(k=>H[n][k]))].sort((a,b)=>a-b):x.sites,state=h.length?bit(sites.map(s=>domain.includes(s))):"C";return [n,{...x,state,sites,basis:!h.length?"shared_hour_conflict":state!==x.state?"authorized_shared_hour":x.basis}];}));
 const markRows=rows.filter(r=>r.layer==="N"&&r.name.endsWith("化科")),carrierName=t.rows[S.indexOf(a.stem)][2],markOwn=markRows.filter(r=>r.name===carrierName+"化科"),mark=pos(markOwn,[root]);
 const phys=placements.天梁,wrong=markRows.some(r=>r.value==="T"&&r.name!==carrierName+"化科");
 const markState=wrong||mark.state==="C"||markOwn.some(r=>r.value==="T"&&r.site!==root)&&phys.state==="T"?"C":mark.state==="T"&&!markOwn.some(r=>r.value==="T"&&r.site===root)?"U":mark.state;
 const carrier=and([phys.state,markState]),lu=placements.禄存,luState=lu.state==="T"?(lu.sites.length===1&&lu.sites[0]===LU[S.indexOf(a.stem)]?"T":"C"):lu.state;
 const tt=placements.天同,jj=placements.天机,yy=placements.太阴;
 const solo=tt.state==="T"&&tt.sites.length===1?bit(z.map(k=>Object.entries(map[k]).filter(([n,s])=>s===tt.sites[0]).map(([n])=>n).join(",")==="天同")):"U";
 const co=jj.state==="T"&&yy.state==="T"&&jj.sites.length===1&&yy.sites.length===1?jj.sites[0]===yy.sites[0]?"T":"F":"U";
 return {z,h,placements,cq,mark:{...mark,state:markState,rows:markRows,carrierName},carrier,luState,solo,co};
}
export function localReference(i,permission,prior,t){
 if(!context(i))return {applicable:false,items:{},localCarrier:null,hours:null};
 const rows=scoped(i),items={};let loc;
 for(const id of reasons){
  const names=dependencies[id],sub=rows.filter(r=>names.includes(r.name)||id!=="FORM_WITNESS"&&r.layer==="N"&&r.name.endsWith("化科")),d=data(i,sub,permission,prior,t);
  const p=d.placements,fields={carrier:d.carrier,beam:p.天梁.state,sun:p.太阳.state,lu:d.luState,chang:d.cq.文昌.state,qu:d.cq.文曲.state,hour:d.h.length?"T":"C",tong:p.天同.state,ji:p.天机.state,yin:p.太阴.state,solo:d.solo,co:d.co};
  let required;
  if(id==="TL_GENERAL"){required={carrier:fields.carrier};loc={state:d.carrier,physical:p.天梁,mark:d.mark};}
  else if(id==="FORM_WITNESS")required={beam:fields.beam,sun:fields.sun,lu:fields.lu,chang:fields.chang,hour:fields.hour};
  else required={carrier:fields.carrier,beam:fields.beam,sun:fields.sun,lu:fields.lu,tong:fields.tong,ji:fields.ji,yin:fields.yin,solo:fields.solo,co:fields.co,hour:fields.hour,chang:id==="TL_WEAK"?({T:"F",F:"T",C:"C",U:"U"}[fields.chang]):fields.chang,qu:id==="TL_WEAK"?({T:"F",F:"T",C:"C",U:"U"}[fields.qu]):fields.qu};
  // Geometry in a local subset may be inconsistent; keep explicit conflicting rows, not a positive reason.
  const state=and([...(id==="TL_GENERAL"?[]:[d.z.length?"T":"C"]),...Object.values(required)]);
  items[id]={state,required,rows:sub,positive:sub.filter(r=>r.value==="T"),negative:sub.filter(r=>r.value==="F"),geometryCandidates:d.z,hourCandidates:id==="TL_GENERAL"?null:d.h,permission,conditional:true};
 }
 return {applicable:true,items,localCarrier:loc,hours:hours(rows),supported:reasons.filter(k=>items[k].state==="T")};
}
export function consistency(i,permission,prior,t){const rows=scoped(i),g=geometry(rows,prior);if(!context(i))return {valid:false,geometry:g,hours:null,carrier:null,reason:"scope"};const d=data(i,rows,permission,prior,t);return {valid:g.length>0&&d.h.length>0&&d.carrier!=="C"&&d.luState!=="C",geometry:g,hours:d.h,carrier:d.carrier,lu:d.luState};}
export function geometryCore(i,prior){let r=scoped(i).filter(x=>x.layer==="P"&&M.includes(x.name));if(geometry(r,prior).length)return [];for(const v of r.slice()){const z=r.filter(x=>key(x)!==key(v));if(!geometry(z,prior).length)r=z;}return r;}
function unitRows(i,receipts,mode){
 const rows=scoped(i),by=new Map(rows.map(r=>[key(r),r])),used=new Set(),units=[],rejected=[];
 if(mode==="bundle")for(const receipt of receipts??[]){
  const ks=receipt?.rows?.map(key)??[],rs=ks.map(k=>by.get(k));
  const ok=valid(receipt?.id)&&valid(receipt?.source)&&ks.length>1&&new Set(ks).size===ks.length&&rs.every(r=>r&&r.source===receipt.source&&r.chart===i.chart&&r.layer===rs[0].layer&&r.period===rs[0].period)&&ks.every(k=>!used.has(k));
  if(!ok){rejected.push(receipt?.id??null);continue;}ks.forEach(k=>used.add(k));units.push({id:"receipt:"+receipt.id,rows:unique(rs)});
 }
 for(const r of rows)if(!used.has(key(r)))units.push({id:"row:"+key(r),rows:[r]});
 return {units,rejected};
}
export function repairReference(i,permission,prior,t,receipts=[],mode="row"){
 const c=consistency(i,permission,prior,t),{units,rejected}=unitRows(i,receipts,mode);
 if(c.valid)return {mode,trigger:false,units:units.length,rejected,options:[],classification:"not_needed",certain:[],possible:[]};
 const options=[];
 for(const unit of units){const ks=new Set(unit.rows.map(key)),q={...i,rows:i.rows.filter(r=>!ks.has(key(r)))},v=consistency(q,permission,prior,t);if(!v.valid)continue;const ref=localReference(q,permission,prior,t);
  options.push({removed:unit.rows,unit:unit.id,geometry:v.geometry,hours:v.hours,carrier:v.carrier,states:Object.fromEntries(reasons.map(k=>[k,ref.items[k].state])),supported:ref.supported,conditional:true});
 }
 const possible=reasons.filter(k=>options.some(o=>o.supported.includes(k))),certain=options.length?reasons.filter(k=>options.every(o=>o.supported.includes(k))):[],same=options.length>0&&options.every(o=>key(o.states)===key(options[0].states));
 return {mode,trigger:true,units:units.length,rejected,options,classification:!options.length?"no_one_unit_repair":options.length===1?"unique_hypothesis":same?"multiple_same_answer":"multiple_different_answers",certain,possible,adopted:false};
}
