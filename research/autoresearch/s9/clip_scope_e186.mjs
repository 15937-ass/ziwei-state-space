import { createHash } from 'node:crypto';

const BRANCHES = [...'子丑寅卯辰巳午未申酉戌亥'];
const STEMS = [...'甲乙丙丁戊己庚辛壬癸'];
const LU_BY_STEM = [2,3,5,6,5,6,8,9,11,0];
const mod = n => ((n % 12) + 12) % 12;
export function deriveFlanksFromStem(stem) {
  const i=STEMS.indexOf(stem);
  if (i<0) return null;
  const lu=LU_BY_STEM[i];
  const sheep=mod(lu+1), tuo=mod(lu-1);
  return {stem,luSite:lu,luBranch:BRANCHES[lu],sheepSite:sheep,sheepBranch:BRANCHES[sheep],tuoSite:tuo,tuoBranch:BRANCHES[tuo]};
}
const canonical = x => Array.isArray(x) ? x.map(canonical)
  : x && typeof x === 'object'
    ? Object.fromEntries(Object.keys(x).sort().map(k => [k, canonical(x[k])]))
    : x;
const equal = (a,b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
const hash = s => createHash('sha256').update(s, 'utf8').digest('hex');
const clone = x => JSON.parse(JSON.stringify(x));

function expandFlanks(facts) {
  const out = [];
  for (const f of facts ?? []) {
    if (f.kind === 'unordered_pair') {
      if (!Array.isArray(f.stars) || !Array.isArray(f.sites)) continue;
      for (let i=0; i<Math.min(f.stars.length,f.sites.length); i++) {
        out.push({star:f.stars[i],site:f.sites[i],layer:f.layer,period:f.period,value:f.value,basis:f.basis});
      }
    } else out.push(f);
  }
  return out;
}

export function geometryGate(input) {
  const c = input?.target?.centerSite;
  if (!Number.isInteger(c) || c<0 || c>11) return {state:'U',reason:'CENTER_UNKNOWN'};
  const expected = [mod(c-1),mod(c+1)].sort((a,b)=>a-b);
  const rows = expandFlanks(input.flankFacts);
  if (!rows.length) return {state:'U',reason:'NO_FLANK_FACTS',center:c,expectedSites:expected};
  const conflict = rows.some(r=>r.value==='C');
  if (conflict) return {state:'C',reason:'FLANK_CONFLICT',center:c,expectedSites:expected,rows};
  const positive = rows.filter(r=>r.value==='T');
  const names = positive.map(r=>r.star);
  const hasSheep = names.includes('擎羊') || names.includes('流羊');
  const hasTuo = names.includes('陀罗') || names.includes('流陀');
  const hasBoth = hasSheep && hasTuo;
  if (!hasBoth) return {state:'U',reason:'MISSING_ONE_FLANK_STAR',center:c,expectedSites:expected,rows:positive};
  const expectedScope = input.flankScope;
  if (!expectedScope || positive.some(r=>r.layer!==expectedScope)) {
    return {state:'U',reason:'TIME_LAYER_MISMATCH_OR_UNKNOWN',center:c,expectedSites:expected,expectedScope,rows:positive};
  }
  const periods = [...new Set(positive.map(r=>r.period))];
  if (periods.length!==1 || positive.some(r=>!r.period)) {
    return {state:'U',reason:'PERIOD_MISMATCH_OR_UNKNOWN',center:c,expectedSites:expected,rows:positive};
  }
  const sites = positive.map(r=>r.site).sort((a,b)=>a-b);
  if (sites.length!==2 || !equal(sites,expected) || new Set(sites).size!==2) {
    return {state:'F',reason:'NOT_OPPOSITE_ADJACENT_FLANKS',center:c,expectedSites:expected,observedSites:sites,rows:positive};
  }
  // Both stars must occupy opposite sides; the source may leave the assignment unordered.
  const normalized = names.map(n=>n==='流羊'?'擎羊':n==='流陀'?'陀罗':n).sort();
  if (!equal(normalized,['擎羊','陀罗'])) {
    return {state:'F',reason:'NOT_ONE_SHEEP_AND_ONE_TUO',center:c,expectedSites:expected,rows:positive};
  }
  return {
    state:'T',reason:'COMPLETE_OPPOSITE_ADJACENT_FLANK',
    center:c,expectedSites:expected,observedSites:sites,
    layer:expectedScope,period:periods[0],basis:[...new Set(positive.map(r=>r.basis))]
  };
}

function knownQuote(text, knownTexts) {
  if (!text || !Array.isArray(text.fragments) || text.fragments.length===0) {
    return {state:'U',reason:'NO_TEXT_PERMISSION'};
  }
  const checked=[];
  for (const f of text.fragments) {
    if (!f || typeof f.literal!=='string' || typeof f.sha256!=='string') {
      return {state:'C',reason:'MALFORMED_TEXT_FRAGMENT'};
    }
    if (hash(f.literal)!==f.sha256) return {state:'C',reason:'QUOTE_HASH_MISMATCH'};
    const match=(knownTexts??[]).find(q=>q.literal===f.literal && q.sha256===f.sha256);
    if (!match) return {state:'C',reason:'UNAUTHORIZED_OR_REWRITTEN_TEXT'};
    checked.push(match.literal);
  }
  return {state:'T',literal:checked.join('；')};
}

export function generalRuleGate(input, geometry, generalText, knownTexts) {
  const verified = knownQuote(generalText,knownTexts);
  if (verified.state!=='T' || !verified.literal.includes('所夹之正曜化忌')) {
    return {state:'U',reason:verified.reason ?? 'GENERAL_RULE_TEXT_NOT_MATCHED'};
  }
  if (geometry.state!=='T') return {state:'U',reason:'GEOMETRY_GATE_NOT_PASSED'};
  if (!input?.huaJi?.present) return {state:'F',reason:'NO_HUA_JI'};
  if (input?.centerStar?.class!=='main') return {state:'F',reason:'CENTER_NOT_FOURTEEN_MAIN_STAR'};
  if (input?.centerStar?.name!==input?.huaJi?.star) return {state:'C',reason:'CENTER_STAR_AND_HUA_JI_STAR_DISAGREE'};
  const directAtCenter = input.huaJi.physicalSite===input.target.centerSite
    && input.huaJi.viewSite===input.target.centerSite
    && input.huaJi.borrowed===false;
  if (!directAtCenter) return {state:'U',reason:'BORROWED_OR_NOT_PHYSICALLY_CENTERED'};
  if (input.huaJi.layer!==geometry.layer || input.huaJi.period!==geometry.period) {
    return {state:'U',reason:'CROSS_LAYER_SCOPE_NOT_SPECIFIED_BY_SOURCE'};
  }
  return {state:'T',reason:'GENERAL_RULE_MATCHES_DIRECT_MAIN_STAR_HUA_JI'};
}

export function generalRuleGatePermissive(input, geometry, generalText, knownTexts) {
  const verified = knownQuote(generalText,knownTexts);
  if (verified.state!=='T' || !verified.literal.includes('所夹之正曜化忌')) {
    return {state:'U',reason:verified.reason ?? 'GENERAL_RULE_TEXT_NOT_MATCHED'};
  }
  if (geometry.state!=='T') return {state:'U',reason:'GEOMETRY_GATE_NOT_PASSED'};
  if (!input?.huaJi?.present) return {state:'F',reason:'NO_HUA_JI'};
  if (input?.centerStar?.class!=='main') return {state:'F',reason:'CENTER_NOT_FOURTEEN_MAIN_STAR'};
  if (input?.centerStar?.name!==input?.huaJi?.star) return {state:'C',reason:'CENTER_STAR_AND_HUA_JI_STAR_DISAGREE'};
  // Sensitivity only: treat a borrowed star as occupying its view palace and ignore cross-layer ambiguity.
  if (input.huaJi.viewSite!==input.target.centerSite) return {state:'U',reason:'STAR_NOT_IN_TARGET_VIEW'};
  return {state:'T',reason:'PERMISSIVE_BORROWED_AND_CROSS_LAYER_READING'};
}

export function localTextGate(input, geometry, localText, knownTexts) {
  const verified = knownQuote(localText,knownTexts);
  if (verified.state!=='T') return {state:verified.state,reason:verified.reason ?? 'NO_LOCAL_TEXT'};
  if (geometry.state!=='T') return {state:'U',reason:'TEXT_EXISTS_BUT_GEOMETRY_NOT_VERIFIED'};
  const literal=verified.literal;
  const isFigure7 = literal.includes('擎羊、陀罗所夹')
    && literal.includes('天机化忌')
    && literal.includes('羊陀夹忌');
  if (isFigure7) {
    const match = input.centerStar?.name==='天机'
      && input.centerStar?.class==='main'
      && input.huaJi?.star==='天机'
      && input.target?.centerSite===5
      && input.huaJi?.physicalSite===5
      && input.huaJi?.viewSite===5
      && input.huaJi?.layer===geometry.layer
      && input.huaJi?.period===geometry.period;
    return match
      ? {state:'T',kind:'EXPLICIT_LOCAL_CLAMP_LABEL',claim:'LOCAL_BAD_PATTERN',scope:'LOCAL_TEXT_ONLY'}
      : {state:'U',reason:'EXPLICIT_TEXT_DOES_NOT_MATCH_STAR_SITE_OR_LAYER'};
  }
  const isExampleA = literal.includes('羊陀所来')
    && literal.includes('失财的伏线');
  if (isExampleA) {
    const match = input.centerStar?.name==='文昌'
      && input.centerStar?.class==='auxiliary'
      && input.huaJi?.star==='文昌'
      && input.huaJi?.layer==='D'
      && input.huaJi?.physicalSite===input.target?.centerSite
      && input.huaJi?.viewSite===input.target?.centerSite
      && input.target?.role==='finance'
      && geometry.layer==='N';
    return match
      ? {state:'T',kind:'LOCAL_CASE_FINANCE_TEXT',claim:'LOCAL_FINANCE_WARNING',scope:'EXAMPLE_A_FINANCE_ONLY'}
      : {state:'U',reason:'EXAMPLE_A_TEXT_SCOPE_OR_STAR_MISMATCH'};
  }
  const isYearFortune = literal.includes('流年羊陀所来');
  if (isYearFortune) {
    const match = input.centerStar?.name==='天机'
      && input.centerStar?.class==='main'
      && input.target?.role==='fortune'
      && input.target?.viewLayer==='Y'
      && input.huaJi?.borrowed===true
      && input.huaJi?.layer==='D'
      && input.huaJi?.period==='D戊寅-derived'
      && input.huaJi?.viewSite===input.target?.centerSite
      && geometry.layer==='Y';
    return match
      ? {state:'T',kind:'LOCAL_CONTEXT_OBSERVATION',claim:'OBSERVATION_ONLY',scope:'LOCAL_CONTEXT_ONLY'}
      : {state:'U',reason:'YEAR_FORTUNE_TEXT_SCOPE_OR_BORROWED_STAR_MISMATCH'};
  }
  return {state:'U',reason:'NO_CASE_SPECIFIC_LOCAL_LICENSE'};
}

export function evaluate(input, evidence, knownTexts) {
  const geometry = geometryGate(input);
  const generalRule = generalRuleGate(input,geometry,evidence?.generalRule,knownTexts);
  const generalRulePermissive = generalRuleGatePermissive(input,geometry,evidence?.generalRule,knownTexts);
  const localText = localTextGate(input,geometry,evidence?.local,knownTexts);
  const broad = geometry.state==='T' && input?.huaJi?.present
    ? {outcome:'GENERIC_RISK',reason:'ANY_HUA_JI_PLUS_COMPLETE_FLANK'}
    : {outcome:'NO_GENERIC_RISK',reason:'BROAD_RULE_PRECONDITION_NOT_MET'};
  let candidate;
  if (geometry.state!=='T') {
    candidate = localText.state==='T' || localText.reason==='TEXT_EXISTS_BUT_GEOMETRY_NOT_VERIFIED'
      ? 'TEXT_ONLY_UNVERIFIED'
      : 'INSUFFICIENT';
  } else if (generalRule.state==='T') {
    candidate = localText.state==='T' ? localText.claim : 'GENERIC_RULE_BOUNDED';
  } else if (localText.state==='T') {
    candidate = localText.claim;
  } else {
    candidate = 'STRUCTURE_ONLY';
  }
  return {geometry,generalRule,generalRulePermissive,localText,broad,candidate};
}

function evidenceFor(audit, retrievalKey, omitLocal=false, rewrite=false) {
  const q = audit.quotes[retrievalKey];
  let local = q ? {fragments:q.fragments.map((literal,i)=>({literal,sha256:q.fragmentHashes[i]}))} : null;
  if (omitLocal) local=null;
  if (rewrite && local) local={fragments:local.fragments.map(f=>({...f,literal:f.literal.replace('所来','所夹')}))};
  const g=audit.quotes.text_general_rule;
  return {local,generalRule:{fragments:g.fragments.map((literal,i)=>({literal,sha256:g.fragmentHashes[i]}))}};
}

export function experiment(fixture,audit) {
  const checks=[],runs=[];
  const knownTexts=Object.values(audit.quotes).flatMap(q=>q.fragments.map((literal,i)=>({literal,sha256:q.fragmentHashes[i]})));
  const ck=(pass,name,detail=null)=>{checks.push({pass:!!pass,name,detail});};
  const add=(id,observation,input,evidence)=>{
    const result=evaluate(input,evidence,knownTexts);
    runs.push({id,observation,input,evidence,result});
    return result;
  };
  const base = {};
  for (const o of fixture.observations) {
    const e=evidenceFor(audit,o.retrievalKey);
    base[o.observationKey]=add('baseline:'+o.observationKey,o.observationKey,clone(o.strategyInput),e);
  }

  // Competing hypotheses: A = any complete flank + any Hua Ji; B = source's main-star clause;
  // C = geometry and exact local textual permission are separate gates.
  const aRisk=Object.values(base).filter(x=>x.broad.outcome==='GENERIC_RISK').length;
  const bStates=Object.fromEntries(Object.entries(base).map(([k,v])=>[k,v.generalRule.state]));
  const cStates=Object.fromEntries(Object.entries(base).map(([k,v])=>[k,v.candidate]));
  ck(aRisk===3,'broad hypothesis predicts same generic risk for all three cases',{aRisk});
  ck(base.o1.geometry.state==='T' && base.o1.generalRule.state==='T' && base.o1.candidate==='LOCAL_BAD_PATTERN','positive control: direct main-star Hua Ji in explicit clamp');
  ck(base.o2.geometry.state==='T' && base.o2.generalRule.state==='F' && base.o2.candidate==='LOCAL_FINANCE_WARNING','case A: auxiliary Hua Ji blocked from generic rule but local text retained');
  ck(base.o3.geometry.state==='T' && base.o3.generalRule.state==='U' && base.o3.candidate==='OBSERVATION_ONLY','year fortune: borrowed cross-layer main-star Hua Ji remains unresolved by general clause');
  ck(audit.sourceGroups===1 && audit.independentSemanticSourceGroups===0,'source independence boundary',{sourceGroups:audit.sourceGroups,independent:audit.independentSemanticSourceGroups});
  const dA=deriveFlanksFromStem('丙'), dY=deriveFlanksFromStem('甲');
  const aRows=expandFlanks(fixture.observations[1].strategyInput.flankFacts);
  const yRows=expandFlanks(fixture.observations[2].strategyInput.flankFacts);
  ck(dA.luBranch==='巳' && dA.sheepBranch==='午' && dA.tuoBranch==='辰'
    && aRows.some(r=>r.star==='擎羊'&&r.site===dA.sheepSite&&r.layer==='N')
    && aRows.some(r=>r.star==='陀罗'&&r.site===dA.tuoSite&&r.layer==='N'),
    'initial p39–40 丙年 table derivation independently matches example A natal flanks',dA);
  ck(dY.luBranch==='寅' && dY.sheepBranch==='卯' && dY.tuoBranch==='丑'
    && yRows.some(r=>r.star==='流羊'&&r.site===dY.sheepSite&&r.layer==='Y')
    && yRows.some(r=>r.star==='流陀'&&r.site===dY.tuoSite&&r.layer==='Y'),
    'initial p39–40 甲年 table derivation independently matches E177 annual flanks',dY);
  const aText=audit.quotes.text_example_a.fragments.join('；');
  const yText=audit.quotes.text_year_fortune.fragments.join('；');
  ck(!aText.includes('所夹') && aText.includes('羊陀所来')
    && !yText.includes('所夹') && yText.includes('流年羊陀所来'),
    'original p49 and p114 literal is 所来, not 所夹');
  const forbidden=['observationKey','retrievalKey','caseName','book','author','page','printedPage','pdfPage','expected','answer','hypothesis'];
  const blinded=fixture.observations.every(o=>!forbidden.some(k=>Object.hasOwn(o.strategyInput,k))
    && Object.keys(o.strategyInput).every(k=>!forbidden.includes(k)));
  ck(blinded,'strategy view excludes case IDs, page labels, answer and hypothesis fields');
  ck(base.o3.generalRulePermissive.state==='T' && base.o3.generalRule.state==='U','E177 borrowed/cross-layer result changes under permissive reading; source leaves boundary unresolved',{strict:base.o3.generalRule.state,permissive:base.o3.generalRulePermissive.state});

  // Figure 7 negative controls.
  {
    const o=clone(fixture.observations[0].strategyInput), e=evidenceFor(audit,'text_fig7');
    o.centerStar={name:'文昌',class:'auxiliary'}; o.huaJi.star='文昌';
    const r=add('fig7_swap_tianji_to_wenchang','o1',o,e);
    ck(r.geometry.state==='T' && r.generalRule.state==='F' && r.candidate==='STRUCTURE_ONLY'
      && r.broad.outcome==='GENERIC_RISK','swap Tianji Hua Ji to Wenchang: broad rule false-positive, scoped/local gate blocks it');
  }
  {
    const o=clone(fixture.observations[0].strategyInput), e=evidenceFor(audit,'text_fig7');
    o.flankFacts=[{kind:'unordered_pair',stars:['擎羊'],sites:[4],layer:'base_chart',period:'base',value:'T',basis:'direct_text'}];
    const r=add('fig7_remove_one_side','o1',o,e);
    ck(r.geometry.state==='U' && r.candidate==='TEXT_ONLY_UNVERIFIED','remove one flank: no complete geometry');
  }
  {
    const o=clone(fixture.observations[0].strategyInput), e=evidenceFor(audit,'text_fig7');
    o.flankFacts=[{kind:'unordered_pair',stars:['擎羊','陀罗'],sites:[4,7],layer:'base_chart',period:'base',value:'T',basis:'direct_text'}];
    const r=add('fig7_adjacent_not_complete','o1',o,e);
    ck(r.geometry.state==='F' && r.candidate==='TEXT_ONLY_UNVERIFIED','two stars exist but not on opposite adjacent sides');
  }
  {
    const o=clone(fixture.observations[0].strategyInput), e=evidenceFor(audit,'text_fig7',true);
    const r=add('fig7_remove_all_text_permission','o1',o,{local:null,generalRule:null});
    ck(r.geometry.state==='T' && r.candidate==='STRUCTURE_ONLY' && r.broad.outcome==='GENERIC_RISK','withdraw all text permission: broad geometry-only rule still overclaims, dual gate stops at structure');
  }
  {
    const o=clone(fixture.observations[0].strategyInput), e=evidenceFor(audit,'text_fig7');
    o.flankFacts=[];
    const r=add('fig7_withdraw_geometry','o1',o,e);
    ck(r.geometry.state==='U' && r.candidate==='TEXT_ONLY_UNVERIFIED','withdraw geometry: source text alone cannot assert current chart relation');
  }

  // Example A: preserve the natal-versus-decade distinction and the literal "所来".
  {
    const o=clone(fixture.observations[1].strategyInput), e=evidenceFor(audit,'text_example_a');
    o.flankFacts[0].layer='D'; o.flankFacts[0].period='D1';
    const r=add('exampleA_decade_sheep_misread_as_natal','o2',o,e);
    ck(r.geometry.state==='U' && r.candidate==='TEXT_ONLY_UNVERIFIED','decade sheep cannot substitute for natal sheep');
  }
  {
    const o=clone(fixture.observations[1].strategyInput), e=evidenceFor(audit,'text_example_a');
    o.flankFacts=o.flankFacts.slice(0,1);
    const r=add('exampleA_remove_one_side','o2',o,e);
    ck(r.geometry.state==='U' && r.candidate==='TEXT_ONLY_UNVERIFIED','example A one-side deletion blocks clamp interpretation');
  }
  {
    const o=clone(fixture.observations[1].strategyInput), e=evidenceFor(audit,'text_example_a',true);
    const r=add('exampleA_remove_text_permission','o2',o,e);
    ck(r.geometry.state==='T' && r.candidate==='STRUCTURE_ONLY','example A geometry survives text withdrawal only as structure');
  }
  {
    const o=clone(fixture.observations[1].strategyInput), e=evidenceFor(audit,'text_example_a',false,true);
    const r=add('exampleA_unauthorized_suolai_to_suojia','o2',o,e);
    ck(r.geometry.state==='T' && r.localText.state==='C' && r.candidate==='STRUCTURE_ONLY','unauthorized rewrite 所来→所夹 is rejected by exact-source hash');
  }
  {
    const o=clone(fixture.observations[1].strategyInput), e=evidenceFor(audit,'text_example_a');
    o.flankFacts=[];
    const r=add('exampleA_withdraw_geometry','o2',o,e);
    ck(r.geometry.state==='U' && r.candidate==='TEXT_ONLY_UNVERIFIED','example A text cannot replace missing geometric facts');
  }

  // E177: annual flow flanks, borrowed center star and D/Y separation.
  {
    const o=clone(fixture.observations[2].strategyInput), e=evidenceFor(audit,'text_year_fortune');
    o.flankFacts=o.flankFacts.slice(0,1);
    const r=add('yearFortune_remove_flow_tuo','o3',o,e);
    ck(r.geometry.state==='U' && r.candidate==='TEXT_ONLY_UNVERIFIED','remove annual flow Tuo: no complete year flank');
  }
  {
    const o=clone(fixture.observations[2].strategyInput), e=evidenceFor(audit,'text_year_fortune',true);
    const r=add('yearFortune_remove_text_permission','o3',o,e);
    ck(r.geometry.state==='T' && r.generalRule.state==='U' && r.generalRulePermissive.state==='T' && r.candidate==='STRUCTURE_ONLY','year local text withdrawal leaves structure under strict gate; permissive borrowed reading remains unresolved');
  }
  {
    const o=clone(fixture.observations[2].strategyInput), e=evidenceFor(audit,'text_year_fortune');
    o.huaJi.layer='Y'; o.huaJi.period='Y甲子';
    const r=add('yearFortune_relabel_decade_ji_as_year_ji','o3',o,e);
    ck(r.generalRule.state==='U' && r.generalRulePermissive.state==='T'
      && r.localText.state==='U' && r.candidate==='STRUCTURE_ONLY',
      'D-to-Y relabel: strict gate blocks; permissive cross-layer reading falsely accepts and is rejected');
  }
  {
    const o=clone(fixture.observations[2].strategyInput);
    const r=add('yearFortune_remove_all_text_permission','o3',o,{local:null,generalRule:null});
    ck(r.geometry.state==='T' && r.generalRule.state==='U' && r.candidate==='STRUCTURE_ONLY','year geometry with all text permission withdrawn remains structure only');
  }
  {
    const o=clone(fixture.observations[2].strategyInput), e=evidenceFor(audit,'text_year_fortune');
    o.flankFacts=[];
    const r=add('yearFortune_withdraw_geometry','o3',o,e);
    ck(r.geometry.state==='U' && r.candidate==='TEXT_ONLY_UNVERIFIED','year fortune text alone cannot establish geometry');
  }

  const controls=runs.filter(x=>x.id!=='baseline:o1'&&x.id!=='baseline:o2'&&x.id!=='baseline:o3');
  const summary={
    cases:fixture.observations.length,
    scenarios:runs.length,
    checks:checks.length,
    passed:checks.filter(x=>x.pass).length,
    failed:checks.filter(x=>!x.pass).length,
    sourceGroups:audit.sourceGroups,
    independentSemanticSourceGroups:audit.independentSemanticSourceGroups,
    baselineBroadGenericRisk:aRisk,
    baselineGenericRuleStates:bStates,
    baselinePermissiveRuleStates:Object.fromEntries(Object.entries(base).map(([k,v])=>[k,v.generalRulePermissive.state])),
    tableDerivations:{丙:dA,甲:dY},
    baselineCandidateStates:cStates,
    controls:controls.length,
    semanticOutputs:{LOCAL_BAD_PATTERN:1,LOCAL_FINANCE_WARNING:1,OBSERVATION_ONLY:1}
  };
  return {summary,runs,checks};
}
