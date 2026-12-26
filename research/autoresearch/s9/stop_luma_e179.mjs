// E179. Bounded observation availability, not counterfactual changes of actual charts.
import {evaluate as figure,prefix} from './lu_ma_e175.mjs';
import {solveExample} from './scope_luma_e178.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),good=s=>typeof s==='string'&&!!s.trim(),mod=x=>(x%12+12)%12;
const roles=['life','siblings','spouse','children','finance','health','migration','friends','career','property','fortune','parents'];
const and=(xs)=>xs.includes('C')?'C':xs.includes('F')?'F':xs.every(x=>x==='T')?'T':'U';
const any=xs=>xs.includes('T')?'T':xs.includes('C')?'C':xs.every(x=>x==='F')?'F':'U';
const addr=r=>[r.chart,r.layer,r.period,r.site].join('|'),name=r=>r.kind??r.name;
const receipt=(p,l,site)=>addr({chart:p.chart,layer:l,period:l==='P'?'fixed':p.anchors.find(a=>a.layer===l).period,site});
const goals=['positive','restriction','all'],policies=['fixed','direct','counter','full','early'];
// Source scopes and actions fixed before evaluation; labels are audit-only.
export function build(f8,mig){
 const fig=prefix(f8,3),add=(layer,kind,site,source,basis)=>fig.rows.push({chart:fig.chart,layer,period:layer==='P'?'fixed':fig.anchors.find(a=>a.layer===layer).period,kind,site,value:'T',source,basis});
 add('P','太阳',9,'初219酉宫明载','observed');add('D','太阳化忌',9,'初219明载及初39甲干表','observed');
 add('P','文昌',1,'初219丑宫明载','observed');add('Y','文昌化忌',1,'初219明载及初39辛干表','observed');
 add('D','流羊',3,'初219并照；初39甲禄寅表推','derived');add('D','流陀',1,'初219并照；初39甲禄寅表推','derived');
 const make=(p,loc,clauses,positiveCount,conflict,conflictName)=>{
  const addresses=loc.map(([l,s])=>receipt(p,l,s)),rows=p.rows.filter(r=>addresses.includes(addr(r)));
  return {input:{...p,rows:[]},rows,addresses,clauses,positiveCount,conflict,conflictName,version:'fixed-input-v1',permission:'observed+explicit prior table derivation'};
 };
 const g=make(fig,[['P',5],['Y',9],['P',9],['D',9],['P',1],['Y',1],['D',3],['D',1]],[
 ['activation',[0,1]],['solarJi',[2,3]],['changJi',[4,5]],['limitFlank',[6,7]]
 ],1,3,'太阳化忌');
 const m=make(mig,[['P',8],['P',6],['N',6],['Y',6],['D',6],['D',8],['P',2],['Y',3],['Y',1]],[
 ['examplePair',[0]],['localLu',[1,2]],['annualJi',[1,3]],['limitYang',[1,4]],['directJi',[0,5]],['borrowJi',[0,5,6]],['physicalFortune',[0,5]],['yearFlank',[7,8]],['fire',[0]]
 ],2,3,'太阳化忌');
 return [g,m];
}
function domains(g,i){return i===g.conflict?['T','U','C']:['T','U'];}
function response(g,i,state){
 if(state==='U')return [];
 const rows=cp(g.rows.filter(r=>addr(r)===g.addresses[i]));
 if(state==='C'){const row=rows.find(r=>name(r)===g.conflictName);if(!row)throw Error('conflict row unavailable');rows.push({...row,value:'F',source:'synthetic counter-observation; no revision authority'});}
 return rows;
}
// Real evaluator never receives outcome, world label, or unseen rows.
function observe(g,pat){
 const p=cp(g.input);p.rows=Array.from(pat,(v,i)=>v==='?'?[]:response(g,i,v)).flat();
 return p;
}
function evidence(g,p,l,k,s){
 const period=l==='P'?'fixed':p.anchors.find(a=>a.layer===l)?.period;
 const rr=p.rows.filter(r=>r.chart===p.chart&&r.layer===l&&r.period===period&&name(r)===k&&good(r.source)&&['T','F'].includes(r.value));
 const pos=rr.filter(r=>r.value==='T'),neg=rr.filter(r=>r.value==='F'),st=pos.some(r=>r.site!==s||neg.some(n=>n.site===r.site))?'C':pos.length?'T':neg.some(r=>r.site===s)?'F':'U';
 const origin=l==='P'?p.anchors.find(a=>a.layer==='N'):p.anchors.find(a=>a.layer===l&&a.period===period);
 return {state:st,edges:rr.map(r=>({identity:[r.chart,r.layer,r.period,name(r),r.site],physical:r.site,view:r.site,sourceLayer:l,sourcePeriod:period,sourceRole:origin?roles[mod(origin.root-r.site)]:null,targetLayer:p.target.layer,targetPeriod:p.target.period,targetRole:roles[mod(p.target.root-r.site)],source:r.source,basis:r.basis,value:r.value}))};
}
export function actual(g,p){
 if(p.target){
  const a=figure(p),combine=(...r)=>({state:and(r.map(x=>x.state)),edges:r.flatMap(x=>x.edges)});
  return {activation:{state:a.originalActivation.state,edges:a.originalActivation.edges},
   solarJi:combine(evidence(g,p,'P','太阳',9),evidence(g,p,'D','太阳化忌',9)),
   changJi:combine(evidence(g,p,'P','文昌',1),evidence(g,p,'Y','文昌化忌',1)),
   limitFlank:combine(evidence(g,p,'D','流羊',3),evidence(g,p,'D','流陀',1))};
 }
 const q={...p.question,topic:'opportunity'},a=solveExample(p,q),b=solveExample(p,{...q,topic:'risk'});
 return Object.fromEntries([...a.all,...b.all].map(c=>[c.id,{state:c.state,edges:c.evidence}]));
}
// Independently transcribed literal reference (no use of evaluator/claim outputs or policy dependencies).
function reference(g,pat){
 const s=[...pat].map(x=>x==='?'?'U':x),v=(...i)=>i.some(j=>s[j]==='C')?'C':i.every(j=>s[j]==='T')?'T':'U';
 return g.input.target?[v(0,1),v(2,3),v(4,5),v(6,7)]:[v(0),v(1,2),v(1,3),v(1,4),v(0,5),v(0,5,6),v(0,5),v(7,8),v(0)];
}
function project(g,states,goal){
 return goal==='positive'?any(states.slice(0,g.positiveCount)):goal==='restriction'?any(states.slice(g.positiveCount)):states.join('');
}
// Runtime proof uses only dependency schema, allowed response domain and observed actions.
// Local possibilities are conservative (no hidden actual return or archive answers).
function possibilities(g,pat,idx){
 const dep=g.clauses[idx][1],vals=[];
 function visit(i,acc){if(i===dep.length){vals.push(and(acc));return;}const j=dep[i],ds=pat[j]==='?'?domains(g,j):[pat[j]];for(const v of ds)visit(i+1,[...acc,v]);}
 visit(0,[]);return [...new Set(vals)];
}
function route(g,pat,goal,policy){
 const ids=g.clauses.map((_,i)=>i),p=ids.slice(0,g.positiveCount),r=ids.slice(g.positiveCount);
 const sel=goal==='positive'?p:goal==='restriction'?r:policy==='counter'?[...r,...p]:ids;
 const sets=sel.map(i=>possibilities(g,pat,i));
 let stable=goal==='all'?sets.every(s=>s.length===1):sets.some(s=>s.length===1&&s[0]==='T')||sets.every(s=>s.length===1);
 // If an existential has a guaranteed conflict and no possible T, it is also settled.
 if(goal!=='all'&&!stable&&sets.every(s=>!s.includes('T'))&&sets.some(s=>s.length===1&&s[0]==='C'))stable=true;
 if(policy==='full')stable=!pat.includes('?');
 if(policy==='early'&&goal==='all'&&p.some(i=>g.clauses[i][1].every(j=>pat[j]==='T')))stable=true;
 if(stable)return {stable,action:null};
 let active=sel.filter((i,j)=>sets[j].length>1);
 if(goal!=='all'&&['direct','counter'].includes(policy))active.sort((i,j)=>Number(!possibilities(g,pat,i).includes('T'))-Number(!possibilities(g,pat,j).includes('T'))||g.clauses[i][1].filter(k=>pat[k]==='?').length-g.clauses[j][1].filter(k=>pat[k]==='?').length);
 const useful=active.flatMap(i=>g.clauses[i][1]).filter(j=>pat[j]==='?');
 const action=policy==='full'?pat.indexOf('?'):useful[0]??pat.indexOf('?');
 return {stable:false,action:action<0?null:action};
}
function replace(s,i,v){return s.slice(0,i)+v+s.slice(i+1);}
function play(g,goal,policy,provider,initial='?'.repeat(g.addresses.length),budget=g.addresses.length){
 let pat=initial,paid=[],path=[initial],stop='budget';
 while(true){
  const z=route(g,pat,goal,policy);
  if(z.stable){stop='claimed-stable';break;}
  if(paid.length===budget||z.action===null)break;
  if(pat[z.action]!=='?')throw Error('duplicate paid action');
  const got=provider(z.action);if(!domains(g,z.action).includes(got))throw Error('illegal response');
  paid.push(z.action);pat=replace(pat,z.action,got);path.push(pat);
 }
 const missing=g.clauses.map(([k,ds])=>({id:k,unqueried:ds.filter(j=>pat[j]==='?'),unreturned:ds.filter(j=>pat[j]==='U'),conflicting:ds.filter(j=>pat[j]==='C')})).filter(x=>x.unqueried.length||x.unreturned.length||x.conflicting.length);
 return {path,paid,pat,stop,unreviewedRestrictions:missing.filter(x=>g.clauses.findIndex(c=>c[0]===x.id)>=g.positiveCount&&x.unqueried.length).map(x=>x.id),gaps:missing.map(x=>({...x,route:x.conflicting.length?'SOURCE_REVIEW':x.unqueried.length?'OBSERVE':'TEXT_OR_FACT_UNRESOLVED'})),event:'U',net:'U',globalSafety:'U'};
}
function enumerate(g){
 let worlds=[''];for(let i=0;i<g.addresses.length;i++)worlds=worlds.flatMap(p=>domains(g,i).map(v=>p+v));return worlds;
}
// Independent offline oracle: exact partition of all allowed completions, not a runtime policy.
function oracle(g,goal){
 const memo=new Map(),opt=new Map();
 function cell(pat){
  if(memo.has(pat))return memo.get(pat);
  const i=pat.indexOf('?');let m=new Map();
  if(i<0)m.set(project(g,reference(g,pat),goal),pat);
  else for(const v of domains(g,i))for(const [k,w] of cell(replace(pat,i,v)))if(!m.has(k))m.set(k,w);
  memo.set(pat,m);return m;
 }
 function minimax(pat){
  if(cell(pat).size===1)return 0;if(opt.has(pat))return opt.get(pat);
  let z=Infinity;for(let i=0;i<pat.length;i++)if(pat[i]==='?')z=Math.min(z,1+Math.max(...domains(g,i).map(v=>minimax(replace(pat,i,v)))));
  opt.set(pat,z);return z;
 }
 const n=g.addresses.length;
 function mincert(w){let best=n;for(let m=0;m<2**n;m++){let p='',k=0;for(let j=0;j<n;j++){const b=(m>>j)&1;k+=b;p+=b?w[j]:'?';}if(k<best&&cell(p).size===1)best=k;}return best;}
 return {cell,minimax,mincert};
}
function cacheKey(g,i){return g.addresses[i]+'|'+g.version+'|'+g.permission;}
function cacheSequence(g,w){
 const cache=new Map(),runs=[];let cost=0;
 for(const goal of goals){
  const initial=g.addresses.map((_,i)=>cache.get(cacheKey(g,i))??'?').join('');
  const run=play(g,goal,'direct',i=>w[i],initial);
  for(const i of run.paid){cache.set(cacheKey(g,i),w[i]);cost++;}
  runs.push({goal,initial,pat:run.pat,paid:run.paid});
 }
 return {runs,cost,unique:cache.size};
}
export function experiment(f8,mig,table){
 const fixtures=build(f8,mig),groups=[],checks=[],first=[];
 const ck=(ok,label)=>{checks.push({label,pass:!!ok});if(!ok)throw Error(label);};
 for(const g of fixtures){
  const n=g.addresses.length,worlds=enumerate(g),records=[],stats={},memo=new Map(),oracles=Object.fromEntries(goals.map(k=>[k,oracle(g,k)])),clean='T'.repeat(n),witness=[],worst={};
  const get=(pat)=>{
   const key=pat.replace(/\?/g,'U');
   if(!memo.has(key)){
    const p=observe(g,pat),v=actual(g,p),states=g.clauses.map(([k])=>v[k]?.state??'X');
    ck(eq(states,reference(g,pat)),'real evaluator vs literal '+g.input.chart+' '+key);
    memo.set(key,states);
   }return memo.get(key);
  };
  const add=(goal,policy,budget,run,w)=>{
   const key=[goal,policy,budget].join('/'),z=stats[key]??={n:0,paid:0,exact:0,stable:0,falseStable:0,unresolved:0,missingSupport:0,wrongSupport:0,unreviewedRestriction:0};
   const pat=run.pat,full=project(g,reference(g,w),goal),value=project(g,get(pat),goal),cert=oracles[goal].cell(pat),declared=run.stop==='claimed-stable';
   z.n++;z.paid+=run.paid.length;z.exact+=+(full===value);z.stable+=+(cert.size===1);z.falseStable+=+(declared&&cert.size>1);z.unresolved+=+(cert.size>1);z.unreviewedRestriction+=+(run.unreviewedRestrictions.length>0);
   const idx=goal==='positive'?[...Array(g.positiveCount).keys()]:goal==='restriction'?g.clauses.map((_,i)=>i).slice(g.positiveCount):g.clauses.map((_,i)=>i);
   const x=get(pat),y=reference(g,w);z.missingSupport+=idx.filter(i=>y[i]==='T'&&x[i]!=='T').length;z.wrongSupport+=idx.filter(i=>y[i]!=='T'&&x[i]==='T').length;
   return {value,certificateSize:cert.size,declared};
  };
  for(const goal of goals)worst[goal]={minimax:oracles[goal].minimax('?'.repeat(n)),fixed:0,direct:0,counter:0};
  let cold=0,warm=0;const certificateTotals=Object.fromEntries(goals.map(k=>[k,{sum:0,fixedExcess:0,directExcess:0,counterExcess:0}]));
  for(const w of worlds){
   const row={world:w,goals:{},cache:null};
   for(const goal of goals){
    const min=oracles[goal].mincert(w),out={min,paths:{}};
    for(const policy of policies){
     if(policy==='early'&&goal!=='all')continue;
     const full=play(g,goal,policy,i=>w[i]);
     const z=add(goal,policy,n,full,w);out.paths[policy]={paid:full.paid,pat:full.pat,stop:full.stop,...z};
     if(['fixed','direct','counter'].includes(policy)){
      ck(z.certificateSize===1&&z.value===project(g,reference(g,w),goal),g.input.chart+' '+goal+' '+policy+' '+w);
      ck(full.paid.length>=min,'certificate lower bound');worst[goal][policy]=Math.max(worst[goal][policy],full.paid.length);
     }
     for(const budget of [1,2,4]){
      const x=play(g,goal,policy,i=>w[i],'?'.repeat(n),budget);add(goal,policy,budget,x,w);
     }
     if(w===clean&&policy==='direct'){
      const trace=full.path.map(pat=>({pat,states:get(pat),possible:[...oracles[goal].cell(pat).keys()]}));
      witness.push({goal,min,paid:full.paid,trace,final:full});
     }
    }row.goals[goal]=out;const t=certificateTotals[goal];t.sum+=min;for(const k of ['fixed','direct','counter'])t[k+'Excess']+=out.paths[k].paid.length-min;
   }
   const ca=cacheSequence(g,w);row.cache=ca;const cc=goals.reduce((s,k)=>s+row.goals[k].paths.direct.paid.length,0);cold+=cc;warm+=ca.cost;
   ck(ca.cost===ca.unique&&ca.runs.every(x=>oracles[x.goal].cell(x.pat).size===1),'legal cache '+g.input.chart+' '+w);
   records.push(row);
  }
  const early=records.find(r=>r.world===clean).goals.all.paths.early,cell=oracles.all.cell(early.pat);
  ck(cell.size>1,'same prefix different full answer');
  const w2=replace(clean,g.conflict,'U');
 const pair=[clean,w2].map(world=>({answer:project(g,reference(g,world),'all'),world,rows:observe(g,world).rows}));
 ck(pair[0].answer!==pair[1].answer&&g.addresses.every((_,i)=>early.pat[i]==='?'||pair.every(x=>x.world[i]===early.pat[i])),'single changed return same positive prefix');
 const indispensable=g.addresses.map((address,i)=>{const pat=replace(clean,i,'?'),world=replace(clean,i,'U'),a=project(g,reference(g,clean),'all'),b=project(g,reference(g,world),'all');ck(a!==b&&oracles.all.cell(pat).size>1,'clean full goal must inspect '+address);return {address,pat,a,b,world};});
  // An explicit cross-source review is separate from a paid palace response. Same fixed
  // source family and known table authorize no deletion of a contradictory observation.
  const conflicted=replace(clean,g.conflict,'C'),control=observe(g,conflicted),before=actual(g,control);
  const l=g.input.target?'D':'Y',an=control.anchors.find(a=>a.layer===l),stem='甲乙丙丁戊己庚辛壬癸'.indexOf(an.stem),carrier=table.rows[stem][3];
 ck(carrier==='太阳'&&g.conflictName===carrier+'化忌','independent table corroboration of carrier');
 const review={cost:1,action:'source-review',basis:'初39干表 vs explicit original page',layer:l,period:an.period,carrier,returns:'carrier corroborated; contradictory receipt not adjudicated',authority:'U'};
  const after=actual(g,control);ck(eq(before,after)&&Object.values(before).some(x=>x.state==='C'),'review cannot silently revise conflict');
  const fake={...g,version:'changed-version'},foreign={...g,addresses:g.addresses.map(x=>'foreign|'+x)};
  const pool=new Map([[cacheKey(g,0),'T'],[cacheKey(g,3),'C']]);
 const oldYear={...g,addresses:g.addresses.map(x=>x.replace(/Y1981|Y甲子/,'old-year'))},perm={...g,permission:'other'};
 ck(pool.get(cacheKey(g,0))==='T'&&pool.get(cacheKey(g,3))==='C','authentic cache returns');
 ck(pool.get(cacheKey(fake,0))===undefined,'version change rejects cached return');
 ck(pool.get(cacheKey(foreign,0))===undefined,'foreign chart rejects cached return');
 ck(pool.get(cacheKey(perm,0))===undefined,'permission change rejects cached return');
 // explicit direct wrong-epoch key with a populated annual receipt (both groups)
 const yi=g.addresses.findIndex(x=>x.split('|')[1]==='Y');pool.set(cacheKey(g,yi),'T');
 ck(pool.get(cacheKey(oldYear,yi))===undefined&&pool.get(cacheKey(g,yi))==='T','annual cache not carried to new period');
  for(const [k,v] of Object.entries(stats))if(!k.includes('/early/'))ck(v.falseStable===0&&v.wrongSupport===0,'no false stable or fabricated support '+g.input.chart+' '+k);
 const cleanRecord=records.find(x=>x.world===clean);
  first.push({chart:g.input.chart,positivePrefix:early.pat,weakStop:early,pair,indispensable,cleanRecord,witness,conflict:{pattern:conflicted,before,review,after}});
  groups.push({chart:g.input.chart,n,worlds:worlds.length,distinctVisible:memo.size,stats,worst,certificateTotals,cold,warm,records});
 }
 // Prior-year control: positive annual pair in Y1980 is not an authorized Y1981 claim.
 const q=prefix(f8,2),z=solveExample(q,{layer:'Y',period:'Y1980',role:'life',topic:'opportunity'}),p=prefix(f8,3),y=solveExample(p,{layer:'Y',period:'Y1981',role:'life',topic:'opportunity'});
 ck(z.claims.some(c=>c.id==='examplePair')&&!y.claims.some(c=>c.id==='examplePair'),'prior-year pair retires');
 const control={prior:z,current:y,riskAuthority:'U',next:'TEXT_REVIEW for uncatalogued limits; do not assert none'};
 const summary={checks:checks.length,passed:checks.filter(x=>x.pass).length,sourceGroups:2,worlds:groups.reduce((s,g)=>s+g.worlds,0),groups:groups.map(({records,...g})=>g),control:'prior-year pair retired'};
 return {summary,fixtures,groups,checks,first,control};
}

// All records retained in a compact replay representation: policies' paid index arrays
// and world strings determine the observed prefix. Check labels reconstruct by execution.
export function pack(x){const files={};for(const [i,g] of x.groups.entries()){for(let j=0;j<g.records.length;j+=96){const rows=g.records.slice(j,j+96).map(r=>[r.world,...['positive','restriction','all'].map(k=>[r.goals[k].min,...['fixed','direct','counter','full','early'].filter(p=>r.goals[k].paths[p]).map(p=>{const a=r.goals[k].paths[p];return [a.paid,a.pat,a.value,a.certificateSize,a.declared]})]),r.cache.runs.map(t=>[t.initial,t.pat,t.paid]),r.cache.cost]);files['E179_runs_'+i+'_'+(j/96)+'.json']={chart:g.chart,offset:j,records:rows};}}return files;}
