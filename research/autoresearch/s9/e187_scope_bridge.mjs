import { createHash } from 'node:crypto';


const SOURCE_REGISTRY={
 'S-001':{sourceGroup:'WTZ-CENTRAL',chart:'anon-01',document:'王亭之《中州派紫微斗数初级讲义》',printedPage:217,pdfPage:109,kind:'figure7_direct_text'},
 'S-002':{sourceGroup:'WTZ-CENTRAL',chart:'anon-02',document:'王亭之《中州派紫微斗数初级讲义》',printedPage:'39–40',pdfPage:20,kind:'natal_table_derivation'},
 'S-003':{sourceGroup:'WTZ-CENTRAL',chart:'anon-03',document:'王亭之《中州派紫微斗数初级讲义》',printedPage:'39–40',pdfPage:20,kind:'year_table_derivation'},
 'S-004':{sourceGroup:'WTZ-CENTRAL',chart:'anon-02',document:'E181 audited case mapping',blob:'9d644f48cbd7fac8b029f8b5d236aac72f29c458',kind:'current_decade_huaJi_fact'},
 'S-005':{sourceGroup:'WTZ-CENTRAL',chart:'anon-03',document:'E177 audited case mapping',blob:'23223ea610cdfd1cbd7baa138d371ed59ad8bc9c',kind:'borrowed_decade_huaJi_fact'}
};
const HUAJI_REGISTRY={
 'anon-01':{sourceKey:'S-001',star:'天机',layer:'base_chart',period:'base',physicalSite:5,viewSite:5,borrowed:false},
 'anon-02':{sourceKey:'S-004',star:'文昌',layer:'D',period:'D1',physicalSite:5,viewSite:5,borrowed:false},
 'anon-03':{sourceKey:'S-005',star:'天机',layer:'D',period:'D戊寅-derived',physicalSite:8,viewSite:2,borrowed:true}
};

const HASHES={
  fig7:['2e248d985fad218451c4540db2d02fed0b3deed31bb294dd6d541d673cce5b10','7e96c905232300239f91b3d92ba7c2d4a75e0e6399e5b5d911217953b2458180','409fcd8d8f9218d5a96bd0c24407d8bd60dfcf2356407b71b0648db9aea667ab'],
  exampleA:['8737cc18ffa452e810fa7d32c4c7942909994542328143d892626e65d0363cb0','d82075b5d354090f9ed1164daa500e36c71e29bc9e8d56c076546e7eed6fac27'],
  year:['c746a67f7f6b8ffb7fb2ad63d2d5c416466b384c8894102179d6ba8c3ac5c3a5'],
  general:['640dc370728ea7eda7a31d1e8abdcad647c4f8a7ddd8a166988067fcc2e32d92']
};
const hash=s=>createHash('sha256').update(s,'utf8').digest('hex');
const clone=x=>structuredClone(x);
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));

export function buildScopeCases(){
 const o1={chart:'anon-01',target:{centerSite:5,centerBranch:'巳',role:'friends',viewLayer:'base_chart',period:'base'},centerStar:{name:'天机',class:'main'},huaJi:{present:true,star:'天机',layer:'base_chart',period:'base',physicalSite:5,viewSite:5,borrowed:false,sourceKey:'S-001',witnessId:'W-HJ-01'},flankScope:'base_chart',flankFacts:[{kind:'unordered_pair',stars:['擎羊','陀罗'],sites:[4,6],layer:'base_chart',period:'base',value:'T',basis:'direct_text'}],additionalFacts:[{name:'火星',site:5,layer:'base_chart',period:'base',value:'T',basis:'direct_text'}]};
 const o2={chart:'anon-02',target:{centerSite:5,centerBranch:'巳',role:'finance',viewLayer:'D',period:'D1'},centerStar:{name:'文昌',class:'auxiliary'},huaJi:{present:true,star:'文昌',layer:'D',period:'D1',physicalSite:5,viewSite:5,borrowed:false,sourceKey:'S-004',witnessId:'W-HJ-02'},flankScope:'N',flankFacts:[{star:'擎羊',site:6,layer:'N',period:'N1',value:'T',basis:'natal_table_derivation'},{star:'陀罗',site:4,layer:'N',period:'N1',value:'T',basis:'natal_table_derivation'}],additionalFacts:[{name:'禄存',site:5,layer:'P',period:'fixed',value:'T',basis:'source_text'},{name:'天机',site:11,layer:'P',period:'fixed',value:'T',basis:'source_text'},{name:'太阴',site:5,layer:'P',period:'fixed',value:'T',basis:'source_text'}]};
 const o3={chart:'anon-03',target:{centerSite:2,centerBranch:'寅',role:'fortune',viewLayer:'Y',period:'Y甲子',occupancy:'empty'},centerStar:{name:'天机',class:'main',companion:'太阴',viewMode:'borrowed_from_opposite'},huaJi:{present:true,star:'天机',layer:'D',period:'D戊寅-derived',physicalSite:8,viewSite:2,borrowed:true,sourceKey:'S-005',witnessId:'W-HJ-03'},flankScope:'Y',flankFacts:[{star:'流羊',site:3,layer:'Y',period:'Y甲子',value:'T',basis:'year_stem_table_derivation'},{star:'流陀',site:1,layer:'Y',period:'Y甲子',value:'T',basis:'year_stem_table_derivation'}],additionalFacts:[{name:'空正曜',site:2,layer:'P',period:'fixed',value:'T',basis:'E047_layout'},{name:'天机',site:8,layer:'P',period:'fixed',value:'T',basis:'E047_layout'},{name:'太阴',site:8,layer:'P',period:'fixed',value:'T',basis:'E047_layout'}]};
 return {o1,o2,o3};
}
function evidenceFor(key){
 const local=key==='fig7'?['擎羊、陀罗所夹','天机化忌','羊陀夹忌']:key==='exampleA'?['羊陀所来','失财的伏线']:['流年羊陀所来'];
 const h=key==='fig7'?HASHES.fig7:key==='exampleA'?HASHES.exampleA:HASHES.year;
 return {local:{fragments:local.map((literal,i)=>({literal,sha256:h[i]}))},generalRule:{fragments:[{literal:'所夹之正曜化忌',sha256:HASHES.general[0]}]}};
}
function expandFacts(input, overrides={}){
 const rows=[];let n=0;
 for(const f of input.flankFacts??[]){
  if(f.kind==='unordered_pair'){
   for(let i=0;i<Math.min(f.stars.length,f.sites.length);i++){
    const star=f.stars[i],site=f.sites[i],id=`${input.chart}:flank:${star}:${site}`;
    rows.push({id,chart:input.chart,site,star,layer:f.layer,period:f.period,value:f.value,basis:f.basis,witnessId:`w-${id}`,sourceKey:'S-001'});
   }
  }else{
   const id=f.id??`${input.chart}:flank:${f.star}:${f.site}:${f.layer}:${f.period}`;
   rows.push({id,chart:input.chart,site:f.site,star:f.star,layer:f.layer,period:f.period,value:f.value,basis:f.basis,witnessId:f.witnessId??`w-${id}`,sourceKey:f.sourceKey??(input.chart==='anon-02'?'S-002':'S-003')});
  }
 }
 for(const extra of overrides.extraFacts??[]) rows.push(clone(extra));
 return rows;
}
function dedupeRows(rows){
 const byId=new Map(),conflicts=[];
 for(const r of rows){const old=byId.get(r.id);if(!old)byId.set(r.id,r);else if(!same(old,r)){byId.delete(r.id);conflicts.push(r.id);}}
 return {rows:[...byId.values()].filter(r=>!conflicts.includes(r.id)),conflicts,duplicates:rows.length-byId.size-conflicts.length};
}
function geometry(input,rows){
 const {rows:unique,conflicts,duplicates}=dedupeRows(rows);
 if(conflicts.length) return {state:'C',reason:'SAME_ID_CONFLICT',conflicts,duplicates,rows:unique};
 if(unique.some(r=>r.value==='C')) return {state:'C',reason:'COUNTEREVIDENCE',duplicates,rows:unique};
 const positive=unique.filter(r=>r.value==='T');
 if(!positive.length) return {state:'U',reason:'NO_CURRENT_FLANK_RECEIPTS',duplicates,rows:positive};
 if(positive.some(r=>r.chart!==input.chart||!Number.isInteger(r.site)||!r.witnessId||!r.sourceKey||!r.star||!SOURCE_REGISTRY[r.sourceKey]||SOURCE_REGISTRY[r.sourceKey].chart!==input.chart||SOURCE_REGISTRY[r.sourceKey].sourceGroup!=='WTZ-CENTRAL')) return {state:'U',reason:'UNWITNESSED_OR_FOREIGN_FACT',duplicates,rows:positive};
 if(positive.some(r=>r.layer!==input.flankScope||!r.period)) return {state:'U',reason:'TIME_LAYER_OR_PERIOD_MISMATCH',duplicates,rows:positive};
 const c=input.target.centerSite, expected=[(c+11)%12,(c+1)%12].sort((a,b)=>a-b);
 const names=positive.map(r=>r.star);
 const hasYang=names.includes('擎羊')||names.includes('流羊'),hasTuo=names.includes('陀罗')||names.includes('流陀');
 if(!hasYang||!hasTuo) return {state:'U',reason:'STAR_IDENTITY_INCOMPLETE',duplicates,rows:positive};
 const periods=[...new Set(positive.map(r=>r.period))],sites=positive.map(r=>r.site).sort((a,b)=>a-b);
 if(periods.length!==1) return {state:'U',reason:'MIXED_PERIODS',duplicates,rows:positive};
 if(sites.length!==2||sites[0]!==expected[0]||sites[1]!==expected[1]) return {state:'F',reason:'NOT_OPPOSITE_ADJACENT',duplicates,rows:positive};
 const normalized=names.map(x=>x==='流羊'?'擎羊':x==='流陀'?'陀罗':x).sort();
 if(!same(normalized,['擎羊','陀罗'])) return {state:'F',reason:'NOT_ONE_YANG_AND_ONE_TUO',duplicates,rows:positive};
 return {state:'T',reason:'WITNESSED_OPPOSITE_ADJACENT',center:c,sites,layer:input.flankScope,period:periods[0],support:positive.map(r=>r.id),duplicates};
}
function verifyQuote(evidence,known){
 if(!evidence?.fragments?.length)return {state:'U',reason:'NO_TEXT_PERMISSION'};
 const values=[];
 for(const f of evidence.fragments){
  if(hash(f.literal)!==f.sha256)return {state:'C',reason:'QUOTE_HASH_MISMATCH'};
  if(!known.some(k=>k.literal===f.literal&&k.sha256===f.sha256))return {state:'C',reason:'UNAUTHORIZED_TEXT'};
  values.push(f.literal);
 }
 return {state:'T',literal:values.join('；')};
}
export function evaluateScoped(input,evidence,key,overrides={}){
 const rows=expandFacts(input,overrides),g=geometry(input,rows);
 const known=[...HASHES.fig7.map((h,i)=>({literal:['擎羊、陀罗所夹','天机化忌','羊陀夹忌'][i],sha256:h})),...HASHES.exampleA.map((h,i)=>({literal:['羊陀所来','失财的伏线'][i],sha256:h})),...HASHES.year.map((h,i)=>({literal:'流年羊陀所来',sha256:h})),{literal:'所夹之正曜化忌',sha256:HASHES.general[0]}];
 const generalText=verifyQuote(evidence?.generalRule,known),localText=verifyQuote(evidence?.local,known);
 const h=input.huaJi;
 const hjExpected=HUAJI_REGISTRY[input.chart];
 const currentHuaJiReceipt=h&&h.present===true&&h.witnessId&&h.sourceKey&&hjExpected&&h.sourceKey===hjExpected.sourceKey&&h.star===hjExpected.star&&h.layer===hjExpected.layer&&h.period===hjExpected.period&&h.physicalSite===hjExpected.physicalSite&&h.viewSite===hjExpected.viewSite&&h.borrowed===hjExpected.borrowed?{chart:input.chart,sourceKey:h.sourceKey,witnessId:h.witnessId,site:h.physicalSite,period:h.period,layer:h.layer,star:h.star,viewSite:h.viewSite,borrowed:h.borrowed}:null;
 let general={state:'U',reason:'UNRESOLVED'};
 if(generalText.state==='C') general={state:'C',reason:generalText.reason};
 else if(generalText.state==='T'&&generalText.literal.includes('所夹之正曜化忌')){
  if(g.state!=='T') general={state:'U',reason:'GEOMETRY_NOT_VERIFIED'};
  else if(!h) general={state:'U',reason:'HUAJI_ITEM_MISSING'};
  else if(h.present===false) general={state:'F',reason:'HUAJI_EXPLICITLY_WITHDRAWN'};
  else if(h.present!==true) general={state:'U',reason:'HUAJI_PRESENCE_UNKNOWN'};
  else if(!currentHuaJiReceipt) general={state:'U',reason:'NO_VALID_CURRENT_HUAJI_RECEIPT'};
  else if(input.centerStar?.class!=='main') general={state:'F',reason:'CENTER_NOT_MAIN_STAR'};
  else if(input.centerStar.name!==h.star) general={state:'C',reason:'STAR_MISMATCH'};
  else if(h.physicalSite!==input.target.centerSite||h.viewSite!==input.target.centerSite||h.borrowed!==false) general={state:'U',reason:'BORROWED_OR_NOT_DIRECT'};
  else if(h.layer!==g.layer||h.period!==g.period||h.period!==input.target.period) general={state:'U',reason:'TIME_SCOPE_MISMATCH'};
  else general={state:'T',reason:'DIRECT_MAIN_STAR_HUAJI_WITH_MATCHED_SCOPE'};
 }
 let local={state:'U',reason:'NO_LOCAL_LICENSE'};
 if(localText.state==='C') local={state:'C',reason:localText.reason};
 else if(localText.state==='T'){
  if(g.state==='C') local={state:'C',reason:'GEOMETRY_CONFLICT'};
  else if(g.state!=='T') local={state:'U',reason:'TEXT_WITHOUT_CURRENT_GEOMETRY'};
  else if(!h) local={state:'U',reason:'HUAJI_ITEM_MISSING'};
  else if(h.present===false) local={state:'F',reason:'HUAJI_EXPLICITLY_WITHDRAWN'};
  else if(h.present!==true) local={state:'U',reason:'HUAJI_PRESENCE_UNKNOWN'};
  else if(!currentHuaJiReceipt) local={state:'U',reason:'NO_VALID_CURRENT_HUAJI_RECEIPT'};
  else if(localText.literal.includes('擎羊、陀罗所夹')){
   const ok=input.centerStar?.name==='天机'&&input.centerStar?.class==='main'&&h.star==='天机'&&input.target.centerSite===5&&input.target.role==='friends'&&input.target.period==='base'&&h.period==='base'&&h.layer==='base_chart'&&h.physicalSite===5&&h.viewSite===5&&h.borrowed===false&&g.layer==='base_chart'&&g.period==='base';
   local=ok?{state:'T',kind:'EXPLICIT_LOCAL_CLAMP_LABEL',claim:'LOCAL_BAD_PATTERN',scope:'FIGURE7_FRIENDS_BASE_ONLY'}:{state:'U',reason:'FIG7_ROLE_PERIOD_OR_STAR_SCOPE_MISMATCH'};
  }else if(localText.literal.includes('流年羊陀所来')){
   const ok=input.centerStar?.name==='天机'&&input.centerStar?.class==='main'&&h.star==='天机'&&input.target.role==='fortune'&&input.target.viewLayer==='Y'&&input.target.period==='Y甲子'&&h.period==='D戊寅-derived'&&h.layer==='D'&&h.borrowed===true&&h.viewSite===input.target.centerSite&&g.layer==='Y'&&g.period==='Y甲子';
   local=ok?{state:'T',kind:'LOCAL_CONTEXT_OBSERVATION',claim:'OBSERVATION_ONLY',scope:'E177_YEAR_FORTUNE_CONTEXT_ONLY'}:{state:'U',reason:'YEAR_FORTUNE_ROLE_OR_PERIOD_SCOPE_MISMATCH'};
  }else if(localText.literal.includes('羊陀所来')){
   const ok=input.centerStar?.name==='文昌'&&input.centerStar?.class==='auxiliary'&&h.star==='文昌'&&input.target.role==='finance'&&input.target.period==='D1'&&h.period==='D1'&&h.layer==='D'&&h.physicalSite===input.target.centerSite&&h.viewSite===input.target.centerSite&&h.borrowed===false&&g.layer==='N'&&g.period==='N1';
   local=ok?{state:'T',kind:'LOCAL_CASE_FINANCE_TEXT',claim:'LOCAL_FINANCE_WARNING',scope:'EXAMPLE_A_FINANCE_D1_ONLY'}:{state:'U',reason:'EXAMPLE_A_ROLE_PERIOD_OR_LAYER_SCOPE_MISMATCH'};
  }
 }
 let candidate='INSUFFICIENT';
 if(g.state==='C'||general.state==='C'||local.state==='C')candidate='CONFLICT';
 else if(g.state!=='T')candidate=local.state==='T'?'TEXT_ONLY_UNVERIFIED':'INSUFFICIENT';
 else if(general.state==='T'&&local.state==='T')candidate=local.claim;
 else if(local.state==='T')candidate=local.claim;
 else candidate='STRUCTURE_ONLY';
 return {geometry:g,generalRule:general,localText:local,candidate,receiptAudit:{huaJiReceipt:currentHuaJiReceipt,flankReceipts:rows.map(r=>({id:r.id,chart:r.chart,site:r.site,star:r.star,layer:r.layer,period:r.period,witnessId:r.witnessId,sourceKey:r.sourceKey,value:r.value}))}};
}
function quoteEvidence(key){return evidenceForKey(key);}
function evidenceForKey(key){
 const local=key==='fig7'?['擎羊、陀罗所夹','天机化忌','羊陀夹忌']:key==='exampleA'?['羊陀所来','失财的伏线']:['流年羊陀所来'];
 const hs=key==='fig7'?HASHES.fig7:key==='exampleA'?HASHES.exampleA:HASHES.year;
 return {local:{fragments:local.map((literal,i)=>({literal,sha256:hs[i]}))},generalRule:{fragments:[{literal:'所夹之正曜化忌',sha256:HASHES.general[0]}]}};
}
export function runE186ScopeBridge(){
 const {o1,o2,o3}=buildScopeCases();
 const scenarios=[];
 const add=(id,base,key,mutate=()=>{},evidenceMutate=()=>{})=>{const input=clone(base),e=quoteEvidence(key);mutate(input);evidenceMutate(e);const result=evaluateScoped(input,e,key);scenarios.push({id,input,evidence:e,result});};
 add('baseline:o1',o1,'fig7'); add('baseline:o2',o2,'exampleA'); add('baseline:o3',o3,'year');
 add('fig7_swap_tianji_to_wenchang',o1,'fig7',x=>{x.centerStar={name:'文昌',class:'auxiliary'};x.huaJi.star='文昌';});
 add('fig7_remove_one_side',o1,'fig7',x=>{x.flankFacts=[{kind:'unordered_pair',stars:['擎羊'],sites:[4],layer:'base_chart',period:'base',value:'T',basis:'direct_text'}];});
 add('fig7_adjacent_not_complete',o1,'fig7',x=>{x.flankFacts=[{kind:'unordered_pair',stars:['擎羊','陀罗'],sites:[4,7],layer:'base_chart',period:'base',value:'T',basis:'direct_text'}];});
 add('fig7_remove_all_text_permission',o1,'fig7',()=>{},e=>{e.local=null;e.generalRule=null;});
 add('fig7_withdraw_geometry',o1,'fig7',x=>{x.flankFacts=[];});
 add('exampleA_decade_sheep_misread_as_natal',o2,'exampleA',x=>{x.flankFacts[0].layer='D';x.flankFacts[0].period='D1';});
 add('exampleA_remove_one_side',o2,'exampleA',x=>{x.flankFacts=x.flankFacts.slice(0,1);});
 add('exampleA_remove_text_permission',o2,'exampleA',()=>{},e=>{e.local=null;e.generalRule=null;});
 add('exampleA_unauthorized_suolai_to_suojia',o2,'exampleA',()=>{},e=>{e.local.fragments[0].literal='羊陀所夹';});
 add('exampleA_withdraw_geometry',o2,'exampleA',x=>{x.flankFacts=[];});
 add('yearFortune_remove_flow_tuo',o3,'year',x=>{x.flankFacts=x.flankFacts.slice(0,1);});
 add('yearFortune_remove_text_permission',o3,'year',()=>{},e=>{e.local=null;e.generalRule=null;});
 add('yearFortune_relabel_decade_ji_as_year_ji',o3,'year',x=>{x.huaJi.layer='Y';x.huaJi.period='Y甲子';});
 add('yearFortune_remove_all_text_permission',o3,'year',()=>{},e=>{e.local=null;e.generalRule=null;});
 add('yearFortune_withdraw_geometry',o3,'year',x=>{x.flankFacts=[];});
 const checks=scenarios.map(s=>{
  const r=s.result;
  if(s.id==='baseline:o1')return {id:s.id,pass:r.candidate==='LOCAL_BAD_PATTERN'&&r.generalRule.state==='T'&&r.localText.state==='T'};
  if(s.id==='baseline:o2')return {id:s.id,pass:r.candidate==='LOCAL_FINANCE_WARNING'&&r.generalRule.state==='F'&&r.localText.state==='T'};
  if(s.id==='baseline:o3')return {id:s.id,pass:r.candidate==='OBSERVATION_ONLY'&&r.generalRule.state==='U'&&r.localText.state==='T'};
  if(s.id.includes('adjacent_not_complete'))return {id:s.id,pass:r.geometry.state==='F'&&r.candidate==='INSUFFICIENT'};
  if(s.id.includes('remove_one_side')||s.id.includes('withdraw_geometry')||s.id.includes('decade_sheep')||s.id.includes('remove_flow_tuo'))return {id:s.id,pass:r.geometry.state==='U'&&r.localText.state==='U'};
  if(s.id.includes('remove_text_permission'))return {id:s.id,pass:r.localText.state==='U'&&r.candidate==='STRUCTURE_ONLY'};
  if(s.id.includes('swap_tianji'))return {id:s.id,pass:['F','U'].includes(r.generalRule.state)&&r.localText.state==='U'&&r.candidate==='STRUCTURE_ONLY'};
  if(s.id.includes('unauthorized_suolai'))return {id:s.id,pass:r.localText.state==='C'&&r.candidate==='CONFLICT'};
  if(s.id.includes('relabel_decade'))return {id:s.id,pass:r.generalRule.state==='U'&&r.localText.state==='U'&&r.candidate==='STRUCTURE_ONLY'};
  return {id:s.id,pass:r.localText.state==='U'};
 });
 return {scenarios,checks,sourceRegistry:SOURCE_REGISTRY,caseMetadata:{o1:{chart:'anon-01',sourceGroup:'WTZ-CENTRAL',palaceRole:'交友宫',timeLayer:'base_chart/inferred natal',period:'base'},o2:{chart:'anon-02',sourceGroup:'WTZ-CENTRAL',palaceRole:'辛卯大限财帛目标位',timeLayer:'D1; flank facts N1',period:'D1'},o3:{chart:'anon-03',sourceGroup:'WTZ-CENTRAL',palaceRole:'Y甲子流年福德宫（空宫借星）',timeLayer:'Y; HuaJi borrowed from D戊寅-derived',period:'Y甲子',physicalSite:8,viewSite:2,originalGlyphCaveat:'原页大限干字存在异文；戊寅为表推，保留原字不改。'}},summary:{scenarios:scenarios.length,passed:checks.filter(x=>x.pass).length,failed:checks.filter(x=>!x.pass).length,sourceGroups:1,independentSemanticSourceGroups:0}};
}
export function runNewScopeControls(){
 const {o1,o2,o3}=buildScopeCases();
 const bases=[['o1',o1,'fig7'],['o2',o2,'exampleA'],['o3',o3,'year']];
 const controls=[];
 const run=(id,input,key)=>{const result=evaluateScoped(input,quoteEvidence(key),key);controls.push({id,result});return result;};
 const baseline={};
 for(const [id,input,key] of bases) baseline[id]=evaluateScoped(input,quoteEvidence(key),key);
 const matrix={};
 for(const [id,input,key] of bases){
  const entry={};
  const withdrawn=clone(input);withdrawn.huaJi.present=false;
  entry.withdraw=run(`${id}:withdraw_present_keep_residue`,withdrawn,key);
  const deleted=clone(input);delete deleted.huaJi;
  entry.delete=run(`${id}:delete_huaJi_item`,deleted,key);
  const wrongPeriod=clone(input);wrongPeriod.target.period=id==='o3'?'Y乙丑':'wrong-period';
  entry.wrongPeriod=run(`${id}:wrong_target_period`,wrongPeriod,key);
  const wrongRole=clone(input);wrongRole.target.role=`wrong-${wrongRole.target.role}`;
  entry.wrongRole=run(`${id}:wrong_palace_role`,wrongRole,key);
  const duplicate=clone(input);duplicate.flankFacts.push(clone(duplicate.flankFacts[0]));
  entry.duplicate=run(`${id}:duplicate_side_evidence`,duplicate,key);
  const counter=clone(input);
  const first=counter.flankFacts[0];
  const sourceKey=id==='o1'?'S-001':id==='o2'?'S-002':'S-003';
  const site=first.kind==='unordered_pair'?first.sites[0]:first.site;
  const star=first.kind==='unordered_pair'?first.stars[0]:first.star;
  counter.flankFacts.push({id:`${id}:COUNTEREVIDENCE`,chart:counter.chart,site,star,layer:first.layer,period:first.period,value:'C',basis:'audited_counterevidence',witnessId:`W-${id}-COUNTER`,sourceKey});
  entry.counterevidence=run(`${id}:counterevidence`,counter,key);
  entry.restore=run(`${id}:restored_baseline`,clone(input),key);
  const stale=clone(input);stale.huaJi.sourceKey='UNREGISTERED-SOURCE';
  entry.staleReceipt=run(`${id}:stale_huaJi_source`,stale,key);
  matrix[id]={
   baseline:baseline[id],
   withdraw:entry.withdraw,delete:entry.delete,wrongPeriod:entry.wrongPeriod,wrongRole:entry.wrongRole,
   duplicate:entry.duplicate,counterevidence:entry.counterevidence,restore:entry.restore,staleReceipt:entry.staleReceipt
  };
 }
 const checks={};
 for(const [id] of bases){
  const x=matrix[id],b=baseline[id];
  checks[`${id}_withdraw_blocks`]=x.withdraw.localText.state==='F'&&x.withdraw.candidate!=='LOCAL_BAD_PATTERN'&&x.withdraw.candidate!=='LOCAL_FINANCE_WARNING'&&x.withdraw.candidate!=='OBSERVATION_ONLY';
  checks[`${id}_delete_blocks`]=x.delete.localText.state==='U';
  checks[`${id}_wrong_period_blocks`]=x.wrongPeriod.localText.state==='U';
  checks[`${id}_wrong_role_blocks`]=x.wrongRole.localText.state==='U';
  checks[`${id}_duplicate_preserves`]=x.duplicate.candidate===b.candidate&&x.duplicate.geometry.state===b.geometry.state;
  checks[`${id}_counterevidence_conflicts`]=x.counterevidence.geometry.state==='C'&&x.counterevidence.candidate==='CONFLICT';
  checks[`${id}_restore_recovers`]=x.restore.candidate===b.candidate&&x.restore.localText.state===b.localText.state;
  checks[`${id}_stale_receipt_blocks`]=x.staleReceipt.localText.state==='U'&&x.staleReceipt.generalRule.state==='U';
 }
 const all=Object.values(checks).every(Boolean);
 const naiveSentenceOnlyComparator=Object.fromEntries(bases.map(([id])=>[id,{
  withdrawal:{sentenceOnly:'T',strict:matrix[id].withdraw.localText.state},
  delete:{sentenceOnly:'T',strict:matrix[id].delete.localText.state},
  wrongPeriod:{sentenceOnly:'T',strict:matrix[id].wrongPeriod.localText.state},
  wrongRole:{sentenceOnly:'T',strict:matrix[id].wrongRole.localText.state},
  counterevidence:{sentenceOnly:'T',strict:matrix[id].counterevidence.localText.state},
  staleReceipt:{sentenceOnly:'T',strict:matrix[id].staleReceipt.localText.state}
 } ]));
 return {
  controls,
  matrix,
  duplicate:{o1:matrix.o1.duplicate.candidate,o2:matrix.o2.duplicate.candidate,o3:matrix.o3.duplicate.candidate},
  counterevidence:{o1:matrix.o1.counterevidence.geometry.state,o2:matrix.o2.counterevidence.geometry.state,o3:matrix.o3.counterevidence.geometry.state},
  restore:{o1:matrix.o1.restore.candidate,o2:matrix.o2.restore.candidate,o3:matrix.o3.restore.candidate},
  naiveSentenceOnlyComparator,
  sourceRegistry:SOURCE_REGISTRY,
  checks:{all,perCase:checks,withdrawal_blocks_local:all&&bases.every(([id])=>checks[`${id}_withdraw_blocks`]),delete_blocks_local:all&&bases.every(([id])=>checks[`${id}_delete_blocks`]),wrong_period_blocks_local:all&&bases.every(([id])=>checks[`${id}_wrong_period_blocks`]),wrong_role_blocks_local:all&&bases.every(([id])=>checks[`${id}_wrong_role_blocks`]),stale_receipt_blocks_local:all&&bases.every(([id])=>checks[`${id}_stale_receipt_blocks`]),duplicate_preserves:all&&bases.every(([id])=>checks[`${id}_duplicate_preserves`]),counterevidence_conflicts:all&&bases.every(([id])=>checks[`${id}_counterevidence_conflicts`]),restoration_recovers:all&&bases.every(([id])=>checks[`${id}_restore_recovers`])}
 };
}
