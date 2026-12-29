// E190 original-number correction, isolated candidate; no cache and no source promotion.
const B=[...'子丑寅卯辰巳午未申酉戌亥'], S=[...'甲乙丙丁戊己庚辛壬癸'];
const R=['life','sibling','spouse','children','finance','health','migration','friend','career','property','fortune','parents'];
const mod=n=>(n%12+12)%12, validSite=x=>Number.isInteger(x)&&x>=0&&x<12;
const nonempty=x=>typeof x==='string'&&x.trim().length>0;
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
const k=x=>JSON.stringify(stable(x));
const sorted=xs=>[...new Set(xs)].sort();
function auditRows(rows, accept) {
 const accepted=[], rejected=[], conflicts=[], seen=new Map();
 for(const r of rows){const reason=accept(r);if(reason){rejected.push({id:r.id??null,reason});continue;} const id=r.id;
   if(!seen.has(id))seen.set(id,new Map());seen.get(id).set(k(r),r);}
 for(const [id, variants] of seen){if(variants.size>1)conflicts.push(id);else accepted.push([...variants.values()][0]);}
 return {accepted:accepted.sort((a,b)=>a.id.localeCompare(b.id)),rejected:rejected.sort((a,b)=>k(a).localeCompare(k(b))),conflicts:sorted(conflicts)};
}
export function roleResolution(chart,period,anchors,rows,role){
 const ai=a=>a.chart===chart&&a.period===period&&a.layer==='Y'&&nonempty(a.source)&&Number.isInteger(a.cycle)&&a.cycle>=0&&a.cycle<60&&a.stem===S[a.cycle%10]&&a.branch===B[a.cycle%12]&&a.root===a.cycle%12;
 const scoped=anchors.filter(a=>a.chart===chart&&a.period===period&&a.layer==='Y');
 const roots=sorted(scoped.filter(ai).map(a=>a.root)), rule=(!scoped.length||scoped.some(a=>!ai(a))||roots.length!==1||!R.includes(role))?null:mod(roots[0]-R.indexOf(role));
 const a=auditRows(rows,r=>!nonempty(r.id)||!nonempty(r.source)?'missing_identity_or_source':r.chart!==chart||r.period!==period||r.layer!=='Y'||r.sourcePeriod!==period?'wrong_scope':!R.includes(r.role)||!['T','F','U','C'].includes(r.value)?'invalid_role_or_value':r.site===null?(r.branch===null?'':'unknown_site_with_branch'):!validSite(r.site)||B[r.site]!==r.branch?'invalid_site_or_branch':'');
 const known=a.accepted.filter(r=>r.role===role&&r.site!==null), positives=sorted(known.filter(r=>r.value==='T').map(r=>r.site)), negatives=sorted(known.filter(r=>r.value==='F').map(r=>r.site));
 const relevant=a.accepted.filter(r=>r.role===role);
 const textState=a.conflicts.length||relevant.some(r=>r.value==='C')||positives.length>1||positives.some(x=>negatives.includes(x))?'C':positives.length===1?'T':'U';
 const mismatch=rule!==null&&(positives.some(x=>x!==rule)||negatives.includes(rule));
 const status=textState==='C'||mismatch?'C':rule===null?'U':textState==='T'?'T':'U';
 return {status,ruleSite:rule,textState,textSites:positives,negativeSites:negatives,confirmedSite:status==='T'?rule:null,conflictIds:status==='C'?sorted([...a.conflicts,...relevant.filter(r=>r.value==='T'||r.value==='F'||r.value==='C').map(r=>r.id)]):[],evidenceIds:relevant.map(r=>r.id),rejected:a.rejected,needs:status==='T'?[]:['independent_position_evidence']};
}
export function layoutResolution(slots,rows){
 const groups=new Map();for(const s of slots){if(!groups.has(s.z))groups.set(s.z,new Map());groups.get(s.z).set(s.p,new Set(s.g.split('+').filter(Boolean)));}
 if(groups.size!==12||[...groups.values()].some(g=>g.size!==12))return {status:'U',candidates:[],confirmedRoot:null,reason:'incomplete_layout_domain'};
 const a=auditRows(rows,r=>!nonempty(r.id)||!nonempty(r.source)||!nonempty(r.star)?'missing_identity_or_source':!['T','F','U','C'].includes(r.value)||!B.includes(r.branch)?'invalid_value_or_branch':'');
 const usable=a.accepted.filter(r=>r.value==='T'||r.value==='F');
 const candidates=[...groups].filter(([z,g])=>usable.every(r=>g.get(r.branch)?.has(r.star)===(r.value==='T'))).map(([z])=>z).sort();
 const status=a.conflicts.length||a.accepted.some(r=>r.value==='C')||!candidates.length?'C':candidates.length===1?'T':'U';
 return {status,candidates,confirmedRoot:status==='T'?candidates[0]:null,evidenceIds:usable.map(r=>r.id),conflictIds:status==='C'?sorted([...a.conflicts,...usable.map(r=>r.id),...a.accepted.filter(r=>r.value==='C').map(r=>r.id)]):[],rejected:a.rejected};
}
