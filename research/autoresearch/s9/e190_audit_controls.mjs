const BRANCHES=[...'子丑寅卯辰巳午未申酉戌亥'];
const ROLES=['life','sibling','spouse','children','finance','health','migration','friend','career','property','fortune','parents'];
const LAYERS=new Set(['P','D','Y']);
const mod=n=>(n%12+12)%12;
const ok=s=>typeof s==='string'&&!!s.trim();
const key=x=>JSON.stringify(Array.isArray(x)?x:x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
const scope=r=>key([r.chart,r.layer,r.period]);
// Exact change-key shape from e190_temporal.mjs
const fact=r=>key([r.chart,r.layer,r.period,r.name,r.site,r.source]);
const uniq=xs=>[...new Map(xs.map(x=>[key(x),x])).values()].sort((a,b)=>key(a).localeCompare(key(b)));
const roleAt=(r,s)=>ROLES[mod(r-s)];
function admit(rows,anchors,chart){
 const allow=new Set(anchors.filter(a=>a.chart===chart&&LAYERS.has(a.layer)&&ok(a.period)&&ok(a.source)).map(scope));
 return uniq(rows.filter(r=>r.chart===chart&&LAYERS.has(r.layer)&&ok(r.period)&&ok(r.source)&&r.sourcePeriod===r.period&&allow.has(scope(r))&&(r.site===null||Number.isInteger(r.site)&&r.site>=0&&r.site<12)));
}
const pAnchor=f=>({chart:f.chartToken,layer:'P',period:'fixed',source:'fixed physical coordinate anchor'});
function active(f,p,rows){const y=f.anchors.years.find(a=>a.period===p);if(!y)throw Error('unknown period '+p);return admit(rows,[pAnchor(f),f.anchors.decade,y],f.chartToken);}
function persistent(rs){const xs=rs.filter(r=>r.layer==='P'||r.layer==='D');return{ids:xs.map(r=>r.id).sort(),natalIds:xs.filter(r=>r.layer==='P').map(r=>r.id).sort(),decadeIds:xs.filter(r=>r.layer==='D').map(r=>r.id).sort(),scopes:[...new Set(xs.map(scope))].sort()};}
function annual(rs,p){const xs=rs.filter(r=>r.layer==='Y'&&r.period===p);return{ids:xs.map(r=>r.id).sort(),names:xs.map(r=>r.name).sort(),periods:[...new Set(xs.map(r=>r.period))].sort()};}
function position(f,p){const ps=f.positions.filter(x=>x.period===p);if(p==='Y壬戌'){const l=ps.find(x=>x.role==='life');return{flowLifeSite:l?.site??null,flowHealthSite:null,lifeBasis:'explicit_text',healthBasis:'not_requested',flowLifeRoleCheck:!!l&&roleAt(l.site,l.site)==='life'};}const h=ps.find(x=>x.role==='health');if(!h)return{flowLifeSite:null,flowHealthSite:null,lifeBasis:'U',healthBasis:'U'};const roots=Array.from({length:12},(_,i)=>i).filter(r=>roleAt(r,h.site)==='health'),formulaRoot=mod(h.site+ROLES.indexOf('health'));return{flowLifeSite:roots.length===1?roots[0]:null,flowHealthSite:h.site,lifeBasis:'derived_from_explicit_health_role_via_E175',healthBasis:'explicit_text',inverseRoots:roots,formulaRoot,flowHealthRoleCheck:roleAt(formulaRoot,h.site)==='health'};}
function updater(f,p0,rows0){let p=p0,old=uniq(rows0),rs=active(f,p,old),x={p:persistent(rs),y:annual(rs,p),pos:position(f,p),chrono:{},ref:{}};return{update(q,next){next=uniq(next);const om=new Set(old.map(fact)),nm=new Set(next.map(fact)),changed=[...old.filter(r=>!nm.has(fact(r))),...next.filter(r=>!om.has(fact(r)))],sc=new Set(changed.map(scope)),dirty=[];if(sc.has(key([f.chartToken,'P','fixed']))||sc.has(key([f.chartToken,'D',f.anchors.decade.period]))){x.p=persistent(active(f,q,next));dirty.push('persistent');}if(q!==p||sc.has(key([f.chartToken,'Y',q]))){x.y=annual(active(f,q,next),q);dirty.push('annual');}if(q!==p){x.pos=position(f,q);dirty.push('position');x.chrono={};dirty.push('chronology');x.ref={};dirty.push('reference');}old=next;p=q;return{answer:{persistent:x.p,annual:x.y,positions:x.pos},dirty,changedScopes:[...sc].sort()};}};}
const chartToken='F7-WTZ-CHUJI';
const f={chartToken,anchors:{decade:{chart:chartToken,layer:'D',period:'D辛酉',source:'D'},years:[{chart:chartToken,layer:'Y',period:'Y癸亥',cycle:59,stem:'癸',branch:'亥',root:11,source:'Y'}]},positions:[{period:'Y癸亥',role:'health',site:4},{period:'Y癸亥',role:'health',site:5}]};
const p={id:'P-STAR',chart:chartToken,layer:'P',period:'fixed',name:'紫微',site:4,value:'T',sourcePeriod:'fixed',source:'P'};
const d={id:'D-YANG',chart:chartToken,layer:'D',period:'D辛酉',name:'流羊',site:10,value:'T',sourcePeriod:'D辛酉',source:'D'};
const y={id:'Y83-TIANJI-JI-SI',chart:chartToken,layer:'Y',period:'Y癸亥',name:'天机化忌',site:5,value:'T',sourcePeriod:'Y癸亥',source:'source'};
const base=[p,d,y];
const changeSourcePeriod=base.map(r=>r.id===y.id?{...r,sourcePeriod:'Y壬戌'}:r);
let inc=updater(f,'Y癸亥',base).update('Y癸亥',changeSourcePeriod);
let cold=annual(active(f,'Y癸亥',changeSourcePeriod),'Y癸亥');
console.log('sourcePeriod invalidation',JSON.stringify({dirty:inc.dirty,incrementalIds:inc.answer.annual.ids,coldIds:cold.ids,match:key(inc.answer.annual)===key(cold)}));
const invalidInitial=base.map(r=>r.id===y.id?{...r,sourcePeriod:'Y壬戌'}:r);
const recovered=updater(f,'Y癸亥',invalidInitial).update('Y癸亥',base);
const coldRecovered=annual(active(f,'Y癸亥',base),'Y癸亥');
console.log('invalid-to-valid recovery',JSON.stringify({dirty:recovered.dirty,incrementalIds:recovered.answer.annual.ids,coldIds:coldRecovered.ids,match:key(recovered.answer.annual)===key(coldRecovered)}));
const renamed=base.map(r=>r.id===y.id?{...r,id:'Y83-TIANJI-RENAMED'}:r);
const idUpdate=updater(f,'Y癸亥',base).update('Y癸亥',renamed);
const coldRenamed=annual(active(f,'Y癸亥',renamed),'Y癸亥');
console.log('id-only invalidation',JSON.stringify({dirty:idUpdate.dirty,incrementalIds:idUpdate.answer.annual.ids,coldIds:coldRenamed.ids,match:key(idUpdate.answer.annual)===key(coldRenamed)}));
const forward=position(f,'Y癸亥');
const reversed=position({...f,positions:f.positions.slice().reverse()},'Y癸亥');
console.log('conflicting health-position order',JSON.stringify({forward:{flowHealthSite:forward.flowHealthSite,root:forward.flowLifeSite},reversed:{flowHealthSite:reversed.flowHealthSite,root:reversed.flowLifeSite},status:forward.flowHealthSite===reversed.flowHealthSite?'same':'order-dependent'}));
