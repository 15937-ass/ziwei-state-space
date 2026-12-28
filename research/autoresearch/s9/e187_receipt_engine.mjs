import { createHash } from 'node:crypto';

const clone = x => structuredClone(x);
const mod = n => ((n % 12) + 12) % 12;
const stable = x => JSON.stringify(x, Object.keys(x ?? {}).sort());

function canonical(x) {
  if (Array.isArray(x)) return x.map(canonical);
  if (x && typeof x === 'object') return Object.fromEntries(Object.keys(x).sort().map(k => [k, canonical(x[k])]));
  return x;
}
const same = (a,b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
const digest = x => createHash('sha256').update(JSON.stringify(canonical(x))).digest('hex');
const DEFAULT_PERMISSIONS=['OBSERVE_CELL','DERIVE_FLANK_PAIR','DERIVE_TRINE','WITHDRAW_START_ORDER'];

function witnessedFact(raw, cell, chartToken, defaultLayer, defaultPeriod, auditIndex) {
  const chart = raw.chart_token ?? cell.chart_token ?? chartToken;
  const site = raw.site === undefined ? cell.site : raw.site;
  const layer = raw.layer ?? cell.layer ?? defaultLayer;
  const period = raw.period ?? cell.period ?? defaultPeriod;
  const witnessId = raw.witnessId ?? cell.witnessId ?? null;
  const sourceKey = raw.sourceKey ?? cell.sourceKey ?? null;
  const factKey = raw.factKey ?? `fk-${createHash('sha256').update(String(raw.id ?? `cell-${cell.site}-row-${auditIndex}`)).digest('hex').slice(0,12)}`;
  const identitySupported = Boolean(witnessId && sourceKey && typeof raw.star === 'string' && raw.star.length);
  return {
    factKey, chartToken:chart, site, layer, period,
    kind:raw.kind ?? 'unknown', star:identitySupported ? raw.star : null,
    value:raw.value ?? null, identitySupported,
    sourceKey:sourceKey ? `src-${createHash('sha256').update(String(sourceKey)).digest('hex').slice(0,8)}` : null,
    _audit:{id:raw.id ?? null, witnessId, sourceKey, originalStar:raw.star ?? null}
  };
}

export function createObserver({cells, chartToken='chart-A', layer='natal', period='natal', budget=12, permissions=DEFAULT_PERMISSIONS}={}) {
  const rawBySite = new Map(cells.map(c => [c.site,c]));
  const allowed = new Set(permissions);
  const seen = new Map();
  const facts = new Map();
  const conflicts = new Set();
  const duplicates = [];
  const rejected = [];
  const trace = [];
  let left = budget, cost = 0;
  let step = 0;
  let activeStartOrder=['巳','酉'];
  const stateSnapshot = () => ({sites:[...seen.keys()].sort((a,b)=>a-b),factKeys:[...facts.keys()].filter(k=>!conflicts.has(k)).sort(),factsHash:digest(visibleFacts().map(f=>({factKey:f.factKey,site:f.site,star:f.star,value:f.value}))),cost,left,activeStartOrder:[...activeStartOrder]});
  const log = (action,position,basis,legal,costDelta,reason,keys=[]) => {
    const row={step:++step,action,position,basis,legal,cost:costDelta,remainingBudget:left,reason,factKeys:[...keys]};
    trace.push(row); return row;
  };
  function addFact(f) {
    if (f.chartToken!==chartToken) { rejected.push({factKey:f.factKey,reason:'WRONG_CHART'}); return; }
    if (!Number.isInteger(f.site) || f.site<0 || f.site>11) { rejected.push({factKey:f.factKey,reason:'WRONG_CELL'}); return; }
    if (!f.identitySupported) { if (f.kind==='malefic_marker') rejected.push({factKey:f.factKey,reason:'MARKER_WITHOUT_STAR_WITNESS'}); return; }
    const old=facts.get(f.factKey);
    const clean=x=>({factKey:x.factKey,chartToken:x.chartToken,site:x.site,layer:x.layer,period:x.period,kind:x.kind,star:x.star,value:x.value,identitySupported:x.identitySupported,sourceKey:x.sourceKey});
    if (!old && !conflicts.has(f.factKey)) facts.set(f.factKey,f);
    else if (old && same(clean(old),clean(f))) duplicates.push(f.factKey);
    else { facts.delete(f.factKey); conflicts.add(f.factKey); }
  }
  function visibleFacts() { return [...facts.values()].filter(f=>!conflicts.has(f.factKey)); }
  const publicFact=f=>({factKey:f.factKey,chartToken:f.chartToken,site:f.site,layer:f.layer,period:f.period,kind:f.kind,star:f.star,value:f.value,identitySupported:f.identitySupported,sourceKey:f.sourceKey});
  function observe(site,basis='policy-selected next cell') {
    if (!allowed.has('OBSERVE_CELL')) { log('OBSERVE_CELL',site,basis,false,0,'PERMISSION_REVOKED'); return null; }
    if (!Number.isInteger(site)||site<0||site>11) { log('OBSERVE_CELL',site,basis,false,0,'INVALID_SITE'); return null; }
    if (seen.has(site)) { log('OBSERVE_CELL',site,basis,true,0,'ALREADY_OBSERVED',seen.get(site).factKeys); return clone(seen.get(site)); }
    if (left<=0) { log('OBSERVE_CELL',site,basis,false,0,'BUDGET_EXHAUSTED'); return null; }
    const raw=rawBySite.get(site);
    if (!raw) { log('OBSERVE_CELL',site,basis,false,0,'NO_CELL_RECEIPT'); return null; }
    const cellChart=raw.chart_token ?? chartToken;
    if (cellChart!==chartToken) { rejected.push({site,reason:'WRONG_CHART_CELL'}); log('OBSERVE_CELL',site,basis,false,0,'WRONG_CHART_CELL'); return null; }
    if (raw.site!==site) { rejected.push({site,reason:'WRONG_CELL_ADDRESS'}); log('OBSERVE_CELL',site,basis,false,0,'WRONG_CELL_ADDRESS'); return null; }
    if ((raw.layer??layer)!==layer || (raw.period??period)!==period) { rejected.push({site,reason:'WRONG_TIME_SCOPE_CELL'}); log('OBSERVE_CELL',site,basis,false,0,'WRONG_TIME_SCOPE_CELL'); return null; }
    const receipt={receiptKey:`rc-${site}-${seen.size+1}`,chartToken,site,branch:raw.branch??null,layer,period,factKeys:[]};
    let ix=0;
    for (const f of raw.facts??[]) {
      const normalized=witnessedFact(f,raw,chartToken,layer,period,site*100+ix+1); ix++;
      if (normalized.chartToken!==chartToken) { rejected.push({factKey:normalized.factKey,reason:'WRONG_CHART'}); continue; }
      if (normalized.site!==site) { rejected.push({factKey:normalized.factKey,reason:'WRONG_CELL'}); continue; }
      if (normalized.layer!==layer || normalized.period!==period) { rejected.push({factKey:normalized.factKey,reason:'WRONG_TIME_SCOPE'}); continue; }
      addFact(normalized);
      if (facts.has(normalized.factKey) && !conflicts.has(normalized.factKey)) receipt.factKeys.push(normalized.factKey);
    }
    receipt.facts=visibleFacts().filter(f=>f.site===site).map(publicFact);
    seen.set(site,receipt); left--; cost++;
    log('OBSERVE_CELL',site,basis,true,1,'SUCCESSFUL_RECEIPT',receipt.factKeys);
    return clone(receipt);
  }
  function findFlankCandidates() {
    const visible=visibleFacts();
    const centers=visible.filter(f=>f.kind==='transformation'&&f.star==='天机'&&f.value==='化忌'&&seen.has(f.site));
    const out=[];
    for(const h of centers){
      const leftSite=mod(h.site-1),rightSite=mod(h.site+1);
      const left=visible.filter(f=>f.site===leftSite&&f.kind==='malefic'&&['擎羊','陀罗'].includes(f.star)&&seen.has(leftSite));
      const right=visible.filter(f=>f.site===rightSite&&f.kind==='malefic'&&['擎羊','陀罗'].includes(f.star)&&seen.has(rightSite));
      const pair=left.flatMap(a=>right.filter(b=>a.star!==b.star&&a.chartToken===b.chartToken&&a.layer===b.layer&&a.period===b.period).map(b=>[a,b]))[0];
      if(pair)out.push({center:h.site,core:[h.factKey,pair[0].factKey,pair[1].factKey],sites:[leftSite,rightSite],layer:h.layer,period:h.period});
    }
    return out;
  }
  function findFireBellCenters() {
    const visible=visibleFacts();
    const fire=visible.find(f=>f.kind==='malefic'&&f.star==='火星'&&f.chartToken===chartToken&&seen.has(f.site));
    const bell=visible.find(f=>f.kind==='malefic'&&f.star==='铃星'&&f.chartToken===chartToken&&seen.has(f.site));
    if(!fire||!bell||fire.site===bell.site||fire.layer!==bell.layer||fire.period!==bell.period)return [];
    const centers=[];
    for(let center=0;center<12;center++){
      const d1=mod(fire.site-center),d2=mod(bell.site-center);
      if([4,8].includes(d1)&&[4,8].includes(d2)&&d1!==d2)centers.push({center,fire:fire.factKey,bell:bell.factKey,offsets:[d1,d2],layer:fire.layer,period:fire.period});
    }
    return centers;
  }
  function deriveFlank() {
    if (!allowed.has('DERIVE_FLANK_PAIR')) { log('DERIVE_FLANK_PAIR','observed candidate centers','requires current HuaJi receipt + two witnessed opposite adjacent star identities',false,0,'PERMISSION_REVOKED'); return []; }
    const out=findFlankCandidates();
    log('DERIVE_FLANK_PAIR',out.map(x=>x.center),'centers are discovered only from observed HuaJi receipts',out.length>0,0,out.length?'DERIVED_FROM_VISIBLE_RECEIPTS':'NO_WITNESSED_FLANK_CANDIDATE',out.flatMap(x=>x.core));
    return out;
  }
  function deriveFireBell() {
    if (!allowed.has('DERIVE_TRINE')) { log('DERIVE_TRINE','observed candidate centers','requires two observed same-chart star witnesses',false,0,'PERMISSION_REVOKED'); return []; }
    const out=findFireBellCenters();
    log('DERIVE_TRINE',out.map(x=>x.center),'derive candidate centers from observed 火星/铃星 positions; no target supplied',out.length>0,0,out.length?'DERIVED_FROM_VISIBLE_RECEIPTS':'MISSING_RECEIPT_OR_INVALID_OFFSETS',out.flatMap(x=>[x.fire,x.bell]));
    return out;
  }
  function withdrawStartOrder(from,to) {
    const before=stateSnapshot();
    if (!allowed.has('WITHDRAW_START_ORDER')) { log('WITHDRAW_START_ORDER',{from,to},'order-only withdrawal; permission required',false,0,'PERMISSION_REVOKED'); return {legal:false,before,after:stateSnapshot(),unchanged:same(before,stateSnapshot())}; }
    if(!activeStartOrder.includes(from)||!activeStartOrder.includes(to)){log('WITHDRAW_START_ORDER',{from,to},'order-only withdrawal; start not in active order',false,0,'START_NOT_IN_ACTIVE_ORDER');return {legal:false,before,after:stateSnapshot(),factsUnchanged:true};}
    activeStartOrder=[to,...activeStartOrder.filter(x=>x!==from&&x!==to)];
    const row=log('WITHDRAW_START_ORDER',{from,to},'order only; retain all observed facts',true,0,'ORDER_WITHDRAWAL_ONLY');
    const after=stateSnapshot();
    return {legal:true,step:row.step,before,after,unchanged:same(before,after),factsUnchanged:before.factsHash===after.factsHash,orderChanged:!same(before.activeStartOrder,after.activeStartOrder)};
  }
  function coldRecalculate() {
    const flankCandidates=findFlankCandidates();
    const trineCandidates=findFireBellCenters();
    const affected=[];
    for(const flank of flankCandidates){
      for(const offset of [4,6,8]){
        const site=mod(flank.center+offset);
        if(trineCandidates.some(x=>x.center===site)&&!affected.includes(site))affected.push(site);
      }
    }
    const first=affected[0]??null;
    const receipt=first!==null?seen.get(first):null;
    return {flankDerivable:flankCandidates.length>0,fireBellDerivable:trineCandidates.length>0,flankCandidates,trineCandidates,firstDerivableTarget:first,directConfirmation:first!==null&&receipt?{site:first,receiptKey:receipt.receiptKey}:null,visibleFactKeys:visibleFacts().map(f=>f.factKey).sort()};
  }
  const api={
    observe,deriveFlank,deriveFireBell,withdrawStartOrder,coldRecalculate,
    get remainingBudget(){return left;},get cost(){return cost;},get seenSites(){return [...seen.keys()].sort((a,b)=>a-b);},get visibleFacts(){return visibleFacts().map(publicFact);}
  };
  const control={
    setPermission(action,on){on?allowed.add(action):allowed.delete(action);},
    get trace(){return trace;},get visibleFacts(){return visibleFacts();},get conflicts(){return [...conflicts];},get duplicates(){return [...duplicates];},get rejected(){return [...rejected];},debugState:stateSnapshot
  };
  return {api,control};
}

export function makeSyntheticCells(fixture) {
  const cells=clone(fixture.candidate_cells);
  const attach=(site,id,star,kind='malefic',value=null)=>{
    const c=cells.find(x=>x.site===site);
    c.facts=c.facts.filter(f=>f.kind!=='malefic_marker');
    c.facts.push({id,kind,star,value,site,chart_token:fixture.chart_token,layer:'natal',period:'natal',witnessId:`w-${id}`,sourceKey:`anon-${id}`});
  };
  attach(4,'WIT-YANG-辰','擎羊');
  attach(6,'WIT-TUO-午','陀罗');
  for(const c of cells) for(const f of c.facts) {
    f.site=c.site; f.chart_token=fixture.chart_token; f.layer='natal'; f.period='natal';
    if(!f.witnessId) { f.witnessId=`w-${f.id}`; f.sourceKey=`anon-${f.id}`; }
  }
  return cells;
}

export function runPolicy({method,budget,mode='autonomous',cells,fixture}) {
  const {api:observer,control}=createObserver({cells,chartToken:fixture.chart_token,layer:'natal',period:'natal',budget,permissions:DEFAULT_PERMISSIONS});
  const fixedSequence=mode==='given_start'
    ? (method==='C'?[5,4,6,1]:[5,0,1,2,3,4,6,7,8,9,10,11])
    : (method==='C'?[0,1,2,3,4,5,6]:[0,1,2,3,4,5,6,7,8,9,10,11]);
  let firstDerivable=null,firstDirect=null,flank=null,trine=null;
  const coldChecks=[];
  let fallback=mode==='given_start'?0:7;
  for(let i=0;i<13;i++){
    let site;
    const adaptiveStart=mode==='given_start'?4:7;
    if(method==='C'&&i>=adaptiveStart){
      const now=observer.coldRecalculate();
      if(now.firstDerivableTarget!==null&&!observer.seenSites.includes(now.firstDerivableTarget)) site=now.firstDerivableTarget;
      else { while(observer.seenSites.includes(fallback))fallback++; if(fallback>11)break; site=fallback++; }
    } else {
      site=fixedSequence[i];
      if(site===undefined)break;
    }
    const receipt=observer.observe(site,`${method}/${mode}: next site selected from current visible prefix; no target supplied`);
    if(!receipt) break;
    if(method!=='A') {
      if(!flank?.length) flank=observer.deriveFlank();
      if(!trine?.length) trine=observer.deriveFireBell();
    }
    const cold=observer.coldRecalculate();
    const incremental={flank:Boolean(flank?.length),trine:Boolean(trine?.length)};
    coldChecks.push({observationCount:observer.seenSites.length,coldFlank:cold.flankDerivable,coldTrine:cold.fireBellDerivable,incrementalFlank:method==='A'?null:incremental.flank,incrementalTrine:method==='A'?null:incremental.trine,derivedTarget:cold.firstDerivableTarget,visibleFactKeys:cold.visibleFactKeys});
    if(!firstDerivable&&cold.firstDerivableTarget!==null) firstDerivable={site:cold.firstDerivableTarget,afterObservationCount:observer.seenSites.length,visibleFactKeys:cold.visibleFactKeys};
    if(!firstDirect&&cold.directConfirmation) firstDirect={site:cold.directConfirmation.site,afterObservationCount:observer.seenSites.length,receiptKey:cold.directConfirmation.receiptKey};
    if(firstDirect)break;
  }
  const coldFinal=observer.coldRecalculate();
  return {method,mode,budget,auditInputHash:digest(cells),auditPermissions:[...DEFAULT_PERMISSIONS],observations:observer.seenSites.length,cost:observer.cost,remaining:observer.remainingBudget,seenSites:observer.seenSites,uniqueFactCount:control.visibleFacts.length,flank:flank?.length?flank:null,trine:trine?.length?trine:null,firstDerivableTarget:firstDerivable,firstDirectConfirmation:firstDirect,coldFinal,coldChecks,trace:control.trace,conflicts:control.conflicts,duplicates:control.duplicates,rejected:control.rejected};
}

export function runBudgetGrid(fixture) {
  const synthetic=makeSyntheticCells(fixture);
  const rows=[];
  for(const mode of ['given_start','autonomous']) for(let budget=0;budget<=12;budget++) for(const method of ['A','B','C']) rows.push(runPolicy({method,budget,mode,cells:synthetic,fixture}));
  return rows;
}

export function runLegalOrderWitness(fixture) {
  const empty=fixture.branches.map((branch,site)=>({site,branch,facts:[],chart_token:fixture.chart_token,layer:'natal',period:'natal'}));
  const sequences=[['P5-first',[5,4,6,1,9]],['P9-first',[9,8,10,5,1]]];
  return sequences.map(([policy,sites])=>{
    const {api,control}=createObserver({cells:empty,chartToken:fixture.chart_token,layer:'natal',period:'natal',budget:5,permissions:DEFAULT_PERMISSIONS});
    for(const site of sites)api.observe(site,`${policy}: legal next-cell alternative under identical empty prefix`);
    return {policy,sites,allActionsLegal:control.trace.length===sites.length&&control.trace.every(x=>x.legal&&x.reason==='SUCCESSFUL_RECEIPT'),cost:api.cost,remaining:api.remainingBudget,visibleFactCount:control.visibleFacts.length,trace:control.trace};
  });
}

export function runSourceFrameOnly(fixture) {
  const empty=fixture.branches.map((branch,site)=>({site,branch,facts:[],chart_token:fixture.chart_token,layer:'natal',period:'natal'}));
  const rows=['A','B','C'].map(method=>runPolicy({method,budget:12,mode:'autonomous',cells:empty,fixture}));
  return {channels:{text_only:fixture.source_channels.text_only,figure_only:fixture.source_channels.figure_only,aligned:fixture.source_channels.aligned},combinedEmptyRun:rows.map(r=>({method:r.method,observations:r.observations,cost:r.cost,flank:r.flank,trine:r.trine,firstDirectConfirmation:r.firstDirectConfirmation})),combined_denominator:1};
}

export function runSourceInjectionControls(fixture) {
  const procedure=fixture.source_channels.text_only.procedure;
  const strategyTextInput={procedure};
  const authorAnswerVisible=Object.hasOwn(strategyTextInput,'audit_only_content')||Object.hasOwn(strategyTextInput,'author_initial_branch');
  const oneCell={site:5,branch:'巳',chart_token:fixture.chart_token,layer:'natal',period:'natal',facts:[{id:'SYNTHETIC-ONE-FACT',kind:'transformation',star:'天机',value:'化忌',site:5,chart_token:fixture.chart_token,layer:'natal',period:'natal',witnessId:'synthetic-witness-one',sourceKey:'synthetic-source-one'}]};
  const {api,control}=createObserver({cells:[oneCell],chartToken:fixture.chart_token,layer:'natal',period:'natal',budget:1});
  const receipt=api.observe(5,'controlled single-source injection: one witnessed figure-cell fact');
  const noFlank=api.deriveFlank(),noTrine=api.deriveFireBell();
  return {
    text_only:{strategyInputKeys:Object.keys(strategyTextInput),procedureCount:procedure.length,authorAnswerPresentInAudit:fixture.source_channels.text_only.author_answer_present,authorAnswerVisibleToStrategy:authorAnswerVisible,semanticConclusion:false},
    figure_only:{injectedFacts:receipt?.facts?.length??0,visibleStar:receipt?.facts?.[0]?.star??null,flank:noFlank.length,trine:noTrine.length,syntheticOnly:true},
    aligned:{procedureVisible:true,oneGridFactVisible:(receipt?.facts?.length??0)===1,semanticConclusion:false,independentSourceGroups:0},
    observerSurface:{apiKeys:Object.keys(api),forbiddenFields:['rawBySite','inputHash','auditInputHash','sourceGroup','authorAnswer','target','permissions','factId','witnessId'],forbiddenVisible:Object.keys(api).some(k=>['rawBySite','inputHash','auditInputHash','sourceGroup','authorAnswer','target','permissions','factId','witnessId'].includes(k)),receiptFields:Object.keys(receipt?.facts?.[0]??{})},
    trace:control.trace
  };
}

export function runAdversarialControls(fixture) {
  const synthetic=makeSyntheticCells(fixture);
  const run=(cells,permissions)=>{const {api:o,control}=createObserver({cells,chartToken:fixture.chart_token,layer:'natal',period:'natal',budget:12,permissions});for(const s of [0,1,2,3,4,5,6])o.observe(s,'control setup: explicit observed prefix');const flank=o.deriveFlank(),trine=o.deriveFireBell();return {o,control,flank,trine};};
  const results={};
  // No receipt and zero-budget inference.
  {const {api:o,control}=createObserver({cells:synthetic,chartToken:fixture.chart_token,budget:0});results.zero_budget_no_receipt={flank:o.deriveFlank().length,trine:o.deriveFireBell().length,cost:o.cost,trace:control.trace};}
  // Permission revocation and restoration for observe, flank derivation, and trine derivation.
  {const {api:o,control}=createObserver({cells:synthetic,chartToken:fixture.chart_token,budget:2});control.setPermission('OBSERVE_CELL',false);const denied=o.observe(5,'permission-negative control');const afterDenied=o.cost;control.setPermission('OBSERVE_CELL',true);const restored=o.observe(5,'permission-restoration control');results.observe_permission_restore={denied:denied===null,costAfterDenied:afterDenied,restored:Boolean(restored),costAfterRestore:o.cost};}
  {const {o,control}=run(synthetic);control.setPermission('DERIVE_FLANK_PAIR',false);const denied=o.deriveFlank();control.setPermission('DERIVE_FLANK_PAIR',true);const restored=o.deriveFlank();results.flank_permission_restore={denied:denied.length===0,restored:restored.length>0};}
  {const {o,control}=run(synthetic);control.setPermission('DERIVE_TRINE',false);const denied=o.deriveFireBell();control.setPermission('DERIVE_TRINE',true);const restored=o.deriveFireBell();results.permission_restore={denied:denied.length===0,restored:restored.length>0,trace:control.trace};}
  // Unauthorized withdrawal is a no-op.
  {const {o,control}=run(synthetic,['OBSERVE_CELL','DERIVE_FLANK_PAIR','DERIVE_TRINE']);const before=control.debugState();const w=o.withdrawStartOrder('巳','酉');const after=control.debugState();results.unauthorized_withdrawal={legal:w.legal,unchanged:same(before,after),before,after,trace:control.trace};}
  // Hidden star identity and hidden source cannot self-certify markers.
  {const cells=clone(synthetic);const f=cells.find(c=>c.site===4).facts.find(x=>x.star==='擎羊');f.star=null;f.witnessId=null;const {flank}=run(cells);results.hidden_identity={flank:flank.length>0};}
  {const cells=clone(synthetic);const f=cells.find(c=>c.site===6).facts.find(x=>x.star==='陀罗');f.sourceKey=null;f.witnessId=null;const {flank}=run(cells);results.hidden_source={flank:flank.length>0};}
  // Prefilled pair and generic markers alone cannot establish sheep/tuo.
  {const cells=clone(fixture.candidate_cells);const {flank}=run(cells);results.marker_prefilled_pair={flank:flank.length>0,rejected:run(cells).control.rejected};}
  // Wrong chart at same site, wrong cell address, wrong time layer/period.
  {const cells=clone(synthetic);cells.find(c=>c.site===4).chart_token='chart-B';const {flank,o}=run(cells);results.wrong_chart_same_site={flank:flank.length>0,rejected:run(cells).control.rejected};}
  {const cells=clone(synthetic);cells.find(c=>c.site===4).facts.find(x=>x.star==='擎羊').site=5;const {flank,o}=run(cells);results.wrong_cell={flank:flank.length>0,rejected:run(cells).control.rejected};}
  {const cells=clone(synthetic);cells.find(c=>c.site===4).facts.find(x=>x.star==='擎羊').period='D1';const {flank,o}=run(cells);results.wrong_period={flank:flank.length>0,rejected:run(cells).control.rejected};}
  {const cells=clone(synthetic);cells.find(c=>c.site===4).facts.find(x=>x.star==='擎羊').layer='decade';const {flank,o}=run(cells);results.wrong_layer={flank:flank.length>0,rejected:run(cells).control.rejected};}
  // Same opaque fact key with conflicting values is quarantined, not first-wins.
  {const cells=clone(synthetic);const c=cells.find(x=>x.site===5);const f=clone(c.facts.find(x=>x.star==='天机'&&x.kind==='transformation'));f.value='化禄';c.facts.push(f);const {flank,o}=run(cells);results.same_id_conflict={flank:flank.length>0,conflicts:run(cells).control.conflicts};}
  // Exact duplicate is deduplicated; both flank deletions and both fire/bell deletions are independent.
  {const cells=clone(synthetic);const c=cells.find(x=>x.site===4);c.facts.push(clone(c.facts.find(x=>x.star==='擎羊')));const {flank,o}=run(cells);results.identical_duplicate={flank:flank.length>0,duplicates:run(cells).control.duplicates};}
  for(const [label,site,star] of [['delete_left_flank',4,'擎羊'],['delete_right_flank',6,'陀罗'],['delete_fire',5,'火星'],['delete_bell',1,'铃星']]){const cells=clone(synthetic);cells.find(x=>x.site===site).facts=cells.find(x=>x.site===site).facts.filter(f=>f.star!==star);const {o,flank,trine}=run(cells);results[label]={flank:flank.length>0,trine:trine.length>0,cost:o.cost};}
  // Figure 8 same-name fact: unknown branch and synthetic same-site variant are both foreign.
  for(const [label,site,branch] of [['figure8_unknown_branch',null,null],['figure8_synthetic_same_site',5,'巳']]){const cells=clone(synthetic);const c=cells.find(x=>x.site===5);c.facts=c.facts.filter(f=>f.star!=='火星');const foreign={...fixture.figure8_fact,site,branch,chart_token:'chart-B',kind:'malefic'};c.facts.push(foreign);const {trine,o}=run(cells);results[label]={trine:trine.length>0,rejected:run(cells).control.rejected};}
  // Restore original source facts after removal.
  {const altered=clone(synthetic);altered.find(x=>x.site===4).facts=altered.find(x=>x.site===4).facts.filter(f=>f.star!=='擎羊');const before=run(altered).flank;const restored=run(synthetic).flank;results.restoration={before:before.length>0,after:restored.length>0};}
  // Deleting a fact and withdrawing order are different operations.
  {const {o,control}=run(synthetic);const before=control.debugState();const w=o.withdrawStartOrder('巳','酉');const after=control.debugState();const deleted=clone(synthetic);deleted.find(x=>x.site===5).facts=deleted.find(x=>x.site===5).facts.filter(f=>f.kind!=='transformation');const deletedRun=run(deleted);results.withdrawal_vs_deletion={withdrawalFactsUnchanged:before.factsHash===after.factsHash,orderChanged:!same(before.activeStartOrder,after.activeStartOrder),deletionFlank:deletedRun.flank.length>0,withdrawalTrace:w};}
  return results;
}
