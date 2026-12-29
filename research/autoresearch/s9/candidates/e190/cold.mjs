// E190 correction stage 2. Receipt authority is outside the strategy. No cache.
const B=[...'子丑寅卯辰巳午未申酉戌亥'], S=[...'甲乙丙丁戊己庚辛壬癸'];
const R=['life','sibling','spouse','children','finance','health','migration','friend','career','property','fortune','parents'];
const canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
const key=x=>JSON.stringify(canon(x)), sort=xs=>[...new Set(xs)].sort(), site=x=>Number.isInteger(x)&&x>=0&&x<12;
const fields=['chart','kind','layer','period','sourcePeriod','observedPeriod','star','role','site','value','basis','stem','cycle','branch','from','to','delta'];
const payload=r=>Object.fromEntries(fields.map(k=>[k,r[k]??null]));
const ji={壬:'武曲',癸:'贪狼',辛:'文昌',戊:'天机'},lu={辛:9,壬:11,癸:0};
function anchorValid(r){
 if(r.kind!=='anchor'||r.value!=='T'||r.sourcePeriod!==r.period)return false;
 if(r.layer==='D')return r.period==='D'+r.stem+r.branch&&S.includes(r.stem)&&B.includes(r.branch)&&r.site===B.indexOf(r.branch)&&S.indexOf(r.stem)%2===B.indexOf(r.branch)%2;
 return r.layer==='Y'&&Number.isInteger(r.cycle)&&r.cycle>=0&&r.cycle<60&&r.stem===S[r.cycle%10]&&r.branch===B[r.cycle%12]&&r.period==='Y'+r.stem+r.branch&&r.site===r.cycle%12;
}
function admit(rows,registry){
 const allowed=new Map(),badTokens=new Set(),byId=new Map(), rejected=[];
 for(const r of registry){const p=key(payload(r));if(allowed.has(r.token)&&allowed.get(r.token)!==p)badTokens.add(r.token);allowed.set(r.token,p);}
 for(const r of rows){
  if(typeof r.id!=='string'||!r.id||typeof r.token!=='string'||badTokens.has(r.token)||!allowed.has(r.token)||allowed.get(r.token)!==key(payload(r))){rejected.push([r.id??null,'unauthorized_payload']);continue;}
  if(!byId.has(r.id))byId.set(r.id,new Map());byId.get(r.id).set(key({token:r.token,...payload(r)}),r);
 }
 const accepted=[],idConflicts=[];
 for(const [id,variants] of byId){if(variants.size!==1)idConflicts.push(id);else accepted.push([...variants.values()][0]);}
 const tokenIds=new Map();for(const r of accepted){if(!tokenIds.has(r.token))tokenIds.set(r.token,[]);tokenIds.get(r.token).push(r.id);}
 const duplicateTokens=sort([...tokenIds].filter(([,ids])=>ids.length>1).map(([t])=>t));
 return {accepted:accepted.filter(r=>!duplicateTokens.includes(r.token)).sort((a,b)=>a.id.localeCompare(b.id)),idConflicts:sort(idConflicts),duplicateTokens,rejected:rejected.sort((a,b)=>key(a).localeCompare(key(b)))};
}
function group(rows){
 const m=new Map();for(const r of rows){const name=[r.layer,r.period,r.kind,r.star??r.role].join('/');if(!m.has(name))m.set(name,[]);m.get(name).push(r);}
 return [...m].sort(([a],[b])=>a.localeCompare(b)).map(([name,rs])=>{
  const positives=rs.filter(r=>r.value==='T'), negatives=rs.filter(r=>r.value==='F'), sites=sort(positives.filter(r=>r.site!==null).map(r=>r.site));
  const conflict=rs.some(r=>r.value==='C')||sites.length>1||positives.some(a=>negatives.some(b=>a.site===b.site||b.site===null));
  return {name,state:conflict?'C':positives.length?'T':negatives.length?'F':'U',sites:conflict?[]:sites,ids:sort(rs.map(r=>r.id)),support:conflict?[]:sort(positives.map(r=>r.id)),negative:sort(negatives.map(r=>r.id)),conflict:conflict?sort(rs.filter(r=>r.value!=='U').map(r=>r.id)):[]};
 });
}
export function makeView({chart,period,decade,rows,registry}){
 // Historical annual rows may be read only as chronology anchors, not as current facts.
 const yearIndex=p=>{for(let i=0;i<60;i++)if(p==='Y'+S[i%10]+B[i%12])return i;return -1;};
 const yi=yearIndex(period),isHistory=r=>r.kind==='anchor'&&r.layer==='Y'&&yearIndex(r.period)>=0&&yearIndex(r.period)<=yi;
 const scope=r=>r.chart===chart&&(r.layer==='P'&&r.period==='fixed'||r.layer==='D'&&r.period===decade||r.layer==='Y'&&r.period===period||isHistory(r))&&(!r.observedPeriod||r.observedPeriod===period||r.observedPeriod==='fixed'||isHistory(r));
 const a=admit(rows.filter(scope),registry),rs=a.accepted;
 const anchors=rs.filter(anchorValid),anchor=(layer,p)=>{const xs=anchors.filter(r=>r.layer===layer&&r.period===p);return new Set(xs.map(r=>key(payload(r)))).size===1?xs[0]:null;};
 const d=anchor('D',decade),y=anchor('Y',period),eligible=[],pending=[],rejected=[...a.rejected];
 for(const r of rs){
  if(r.kind==='anchor'||r.kind==='link')continue;
  if(r.kind==='mention'||r.kind==='disputed'){pending.push({id:r.id,kind:r.kind,star:r.star,role:r.role??null,site:r.site,value:'U',period:r.period,sourcePeriod:r.sourcePeriod});continue;}
  if(r.sourcePeriod!==r.period){rejected.push([r.id,'wrong_source_period']);continue;}
  if(r.layer==='D'&&!d||r.layer==='Y'&&!y){rejected.push([r.id,'missing_anchor']);continue;}
  if(r.site!==null&&!site(r.site)||!['T','F','U','C'].includes(r.value)){rejected.push([r.id,'invalid_site_or_value']);continue;}
  if(r.kind==='ji'&&ji[(r.layer==='D'?d:y)?.stem]!==r.star){rejected.push([r.id,'stem_carrier_mismatch']);continue;}
  if(r.kind==='liu'){
   const l=lu[(r.layer==='D'?d:y)?.stem],expected=r.star==='流羊'?(l+1)%12:r.star==='流陀'?(l+11)%12:null;
   if(expected===null||!Number.isInteger(expected)||r.site!==expected){rejected.push([r.id,'stem_position_mismatch']);continue;}
  }
  if(!['star','role','ji','liu'].includes(r.kind)||r.kind==='role'&&(r.layer!=='Y'||!R.includes(r.role))||r.kind==='star'&&(r.layer!=='P'||!site(r.site))){rejected.push([r.id,'invalid_kind_scope']);continue;}
  eligible.push(r);
 }
 const links=rs.filter(r=>r.kind==='link'&&r.layer==='Y'&&r.period===period&&r.sourcePeriod===period&&r.observedPeriod===period&&r.to===period);
 const linkEvidence=[];let chronology='U';
 if(y&&links.length){
  let good=false,bad=false;
  for(const l of links){const from=anchor('Y',l.from);if(!from)continue;linkEvidence.push(l.id);
   if(l.delta!==1||(from.cycle+1)%60!==y.cycle||l.value==='C'||l.value==='F')bad=true;else if(l.value==='T')good=true;}
  chronology=bad?'C':good?'T':'U';
 }
 const anonymous=eligible.map(r=>({id:r.id,layer:r.layer,period:r.period,kind:r.kind,star:r.star,role:r.role??null,site:r.site,value:r.value}));
 return {strategy:{period,decade,yearRoot:y?.site??null,rows:anonymous},audit:{pending:pending.sort((a,b)=>a.id.localeCompare(b.id)),rejected:rejected.sort((a,b)=>key(a).localeCompare(key(b))),idConflicts:a.idConflicts,duplicateTokens:a.duplicateTokens,anchorIds:sort([d?.id,y?.id].filter(Boolean)),chronology,linkEvidence:sort(linkEvidence)}};
}
export function cold(view,slots,layoutResolution){
 const g=group(view.rows),roleGroups=g.filter(r=>r.name.includes('/role/')),layoutRows=view.rows.filter(r=>r.kind==='star').map(r=>({id:r.id,star:r.star,branch:B[r.site],value:r.value,source:'authorized'})),layout=layoutResolution(slots,layoutRows);
 const roles=roleGroups.map(q=>{const role=q.name.split('/').at(-1),ruleSite=view.yearRoot===null?null:(view.yearRoot-R.indexOf(role)+12)%12;
  const negatives=view.rows.filter(r=>r.kind==='role'&&r.role===role&&r.value==='F');
  const conflict=q.state==='C'||ruleSite!==null&&(q.sites.some(s=>s!==ruleSite)||negatives.some(r=>r.site===ruleSite||r.site===null));
  return {role,state:conflict?'C':q.state==='T'&&ruleSite!==null&&q.sites.length===1?'T':'U',textSites:q.sites,ruleSite,confirmed:!conflict&&q.state==='T'&&q.sites.length===1&&ruleSite===q.sites[0]?ruleSite:null,ids:q.ids};});
 const blocked=new Set(g.filter(q=>q.state==='C').flatMap(q=>q.ids));
 if(layout.status==='C')for(const r of layoutRows)blocked.add(r.id);
 for(const q of roles.filter(q=>q.state!=='T'))for(const id of q.ids)blocked.add(id);
 return {groups:g,layout,roles,activeIds:sort(view.rows.map(r=>r.id)),supportIds:sort(g.flatMap(q=>q.support).filter(id=>!blocked.has(id))),blockedIds:sort([...blocked])};
}
