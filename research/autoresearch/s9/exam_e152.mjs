import {unifiedAnswer,verifyUnified} from './unified_answer.mjs';
import {strictRecordEqual as equal} from './answer_audit.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),R=Array.from({length:12},(_,i)=>i),B="子丑寅卯辰巳午未申酉戌亥",S="甲乙丙丁戊己庚辛壬癸",CQ=["文昌","文曲"],M="紫微 天机 太阳 武曲 天同 廉贞 天府 太阴 贪狼 巨门 天相 天梁 七杀 破军".split(" "),LU=[2,3,5,6,5,6,8,9,11,0],mod=x=>(x%12+12)%12;
const valid=x=>typeof x==="string"&&!!x.trim(),uniq=a=>a.filter((x,j)=>!a.slice(0,j).some(y=>equal(x,y))),sort=a=>a.slice().sort(),freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const meta={
 TL_GENERAL:["天梁化科一般利试，尤指专业考试","上214","非具体考试结果"],
 FORM_WITNESS:["阳梁昌禄有限结构见证","上169 §12；初108；上215","非完整成格定义或强弱"],
 TL_FORM:["子午特例成格前件支持较强的利试表述","上215","仅相对次序，非数值或结果"],
 TL_WEAK:["子午特例不见昌曲仍有较弱利试","上215","仅相对次序，非数值或结果"],
 SUN_GENERAL:["太阳化科一般聪明性质","上213","不是典试方向"],
 SUN_NECESSARY:["昌曲交会必要前件在四种读法下均满足","上213","必要非充分，不给考试方向或结果"],
 WU_LIMIT:["仅武曲化科不主科名","上208","不排除其他考试理由"],
 WU_REPUTATION:["武曲化科有限范围声誉","上208","非科名或结果"]
};
const membership=(sites,d)=>!sites.length?"C":sites.every(s=>d.includes(s))?"T":sites.every(s=>!d.includes(s))?"F":"U";
const and=xs=>xs.includes("C")?"C":xs.includes("F")?"F":xs.every(v=>v==="T")?"T":"U";
const bits=xs=>!xs.length?"C":xs.every(Boolean)?"T":xs.every(x=>!x)?"F":"U";
function position(z,n){const k=M.indexOf(n);return k<6?mod(z+[0,-1,-3,-4,-5,-8][k]):mod(4-z+[0,1,2,3,4,5,6,10][k-6]);}
function loc(h,n){return n==="文昌"?mod(10-h):mod(4+h);}
function local(rows,d){
 const pos=R.filter(s=>rows.some(r=>r.site===s&&r.value==="T"));
 const sites=pos.length>1||pos.some(s=>rows.some(r=>r.value==="F"&&r.site===s))?[]:pos.length?pos:R.filter(s=>!rows.some(r=>r.site===s&&r.value==="F"));
 return {state:membership(sites,d),sites,rows};
}
function clean(raw){
 const i=cp(raw),rows=uniq((i.rows??[]).filter(r=>r.chart===i.chart&&valid(r.source)&&valid(r.name)&&R.includes(r.site)&&["T","F"].includes(r.value)&&((r.layer==="P"&&r.period==="fixed")||(["N","D","Y"].includes(r.layer)&&valid(r.period)))));
 return {...i,rows};
}
function context(i){
 const a=i.anchors?.natal,q=i.question??{};
 if(!valid(i.chart)||!a||a.chart!==i.chart||a.layer!=="N"||!valid(a.source)||!R.includes(a.root)||a.period!==q.period||!Number.isInteger(a.cycle)||a.cycle<0||a.cycle>=60)return "U";
 if(a.stem!==S[a.cycle%10]||a.branch!==B[a.cycle%12])return "C";
 if(q.layer!=="N"||q.role!=="life"||q.goal!=="exam")return "X";
 return "OK";
}
export function natalExam(raw,permission,t){
 if(!["observed","derived"].includes(permission))throw Error("invalid permission");
 const i=clean(raw),a=i.anchors?.natal,gate=context(i),none=g=>({gate:g,permission,claims:[],physical:null,carrier:null,relative:"U",solar:null,actions:[],stop:g==="C"?"context_conflict":"scope_or_context",globalConclusion:"U"});
 if(gate!=="OK")return none(gate);
 const p=i.rows.filter(r=>r.layer==="P"&&r.period==="fixed"),fixed=n=>p.filter(r=>r.name===n),c=a.root,d=[c,mod(c+4),mod(c+8),mod(c+6)],op=mod(c+6),tri=[mod(c+4),mod(c+8)],j=S.indexOf(a.stem),n=t.rows[j][2];
 const major=p.filter(r=>M.includes(r.name)),zs=R.filter(z=>major.every(r=>(position(z,r.name)===r.site)===(r.value==="T")));
 if(!zs.length)return none("C");
 const hourRows=p.filter(r=>CQ.includes(r.name)),hours=R.filter(h=>hourRows.every(r=>(loc(h,r.name)===r.site)===(r.value==="T")));
 const star=n=>{const own=local(fixed(n),d),sites=permission==="derived"?R.filter(s=>hours.some(h=>loc(h,n)===s)):own.sites,state=!hours.length?"C":membership(sites,d);return {name:n,sites,state,basis:!hours.length?"conflict":state==="U"?"unresolved":own.state===state?"observed":"derived",rows:fixed(n)};};
 const stars=CQ.map(star),[chang,qu]=stars,at=(name,sites)=>local(fixed(name),sites),lu=at("禄存",[c,op]),luValid=lu.state==="T"&&lu.sites.length===1&&lu.sites[0]===LU[j]?"T":lu.state==="T"?"C":lu.state;
 const primary=i.rows.filter(r=>r.layer==="N"&&r.period===a.period&&r.name.endsWith("化科")),expected=primary.filter(r=>r.name===n+"化科"),phys=at(n,[c]),rawMark=local(expected,[c]),mark={...rawMark,state:rawMark.state==="T"&&!expected.some(r=>r.value==="T"&&r.site===c)?"U":rawMark.state},cv=primary.some(r=>r.value==="T"&&r.name!==n+"化科")||mark.state==="C"||phys.state==="C"||expected.some(r=>r.value==="T"&&r.site!==c&&phys.state==="T")?"C":and([phys.state,mark.state]);
 const carrier={name:n,state:cv,anchor:a,physicalRows:fixed(n),markRows:primary};
 const claims=[],actions=[],emit=(id,rows,proof)=>claims.push({id,meaning:meta[id][0],source:meta[id][1],limit:meta[id][2],factPeriod:a.period,appliesPeriod:a.period,evidence:uniq([a,...rows]),...(proof?{proof}:{} )});
 const hProof={permission,hours,observedRows:hourRows,stars:stars.map(({name,sites,state,basis})=>({name,sites,state,basis}))};
 let relative="U",solar=null,stop="bounded";
 const zi=[0,6].includes(c),mao=[3,9].includes(c);
 const baseRows=[...fixed("天梁"),...fixed("太阳"),...fixed("禄存")],specialRows=[...baseRows,...fixed("天同"),...fixed("天机"),...fixed("太阴")];
 const tl=at("天梁",[c]),sun=at("太阳",[op]),tong=at("天同",tri),ji=at("天机",tri),yin=at("太阴",tri);
 const co=ji.state==="T"&&yin.state==="T"&&ji.sites.length===1&&yin.sites.length===1?ji.sites[0]===yin.sites[0]?"T":"F":"U";
 const solo=tong.state==="T"&&tong.sites.length===1?zs.every(z=>M.filter(n=>position(z,n)===tong.sites[0]).join(",")==="天同")?"T":"F":"U";
 const special=and([tl.state,sun.state,luValid,tong.state,ji.state,yin.state,co,solo]);
 const cm=permission==="derived"?membership(chang.sites,[c]):at("文昌",[c]).state,ml=at("禄存",[c]),mlv=ml.state==="T"&&ml.sites[0]!==LU[j]?"C":ml.state;
 const form=!hours.length?"C":zi?and([tl.state,sun.state,luValid,chang.state]):mao?and([tl.state,at("太阳",[c]).state,mlv,cm]):"F";
 const tlEvidence=[...fixed("天梁"),...primary];
 if(n==="天梁"&&cv==="T")emit("TL_GENERAL",tlEvidence);
 if((zi||mao)&&form==="T")emit("FORM_WITNESS",[...baseRows,...hourRows],hProof);
 if(n==="天梁"&&zi&&cv==="T"&&special==="T"&&hours.length){
  if(chang.state==="T"&&qu.state==="T"&&form==="T"){relative="FORM";emit("TL_FORM",[...specialRows,...major,...primary,...hourRows],hProof);}
  else if(chang.state==="F"&&qu.state==="F"){relative="WEAK";emit("TL_WEAK",[...specialRows,...major,...primary,...hourRows],hProof);}
 }
 if(n==="太阳"&&cv==="T"&&zi){
  emit("SUN_GENERAL",[...fixed(n),...primary]);
  const world=(ds,kind)=>{const x=permission==="derived"?hours.map(h=>CQ.map(n=>ds.includes(loc(h,n)))):stars[0].sites.flatMap(x=>stars[1].sites.map(y=>[ds.includes(x),ds.includes(y)]));return x.map(b=>kind==="both"?b.every(Boolean):b.some(Boolean));};
  const expanded=zs.map(z=>[...new Set([...d,...d.filter(s=>!M.some(n=>position(z,n)===s)).map(s=>mod(s+6))])]);
  const readings=!hours.length?["C","C","C","C"]:[bits(world(d,"both")),bits(world(d,"either")),bits(expanded.flatMap(ds=>world(ds,"both"))),bits(expanded.flatMap(ds=>world(ds,"either")))];
  const sg=!hours.length?"C":readings.every(x=>x==="T")?"T":readings.every(x=>x==="F")?"F":readings.includes("U")?"U":"AMBIG";
  solar={gate:sg,readings,layouts:zs,domain:d,hours};
  if(sg==="T")emit("SUN_NECESSARY",[...major,...fixed(n),...primary,...hourRows],{...hProof,solar});
 }
 if(n==="武曲"&&cv==="T"){emit("WU_LIMIT",[...fixed(n),...primary]);emit("WU_REPUTATION",[...fixed(n),...primary]);}
 if(!hours.length){actions.push({type:"resolve_hour_conflict"});stop="resolve_hour_conflict";}
 else {
  if(["天梁","太阳"].includes(n)&&cv!=="T")actions.push({type:cv==="C"?"resolve_ke_conflict":"observe_scoped_ke",name:n,period:a.period});
  // Query only an unresolved membership that can bear on a source-limited statement.
  if((zi&&n==="天梁"&&special==="T"||mao&&n==="天梁"||solar?.gate==="U")&&stars.some(x=>x.state==="U")){
   const x=stars.find(x=>x.state==="U");actions.push({type:"fixed_star_placement",name:x.name});
  }
  stop=actions.length?"query_or_resolve":solar?.gate==="AMBIG"?"textual_readings_unresolved":n==="天梁"&&zi&&relative==="U"?"relative_unresolved":solar?.gate==="T"?"necessary_only_not_sufficient":"bounded";
 }
 return {gate:"OK",permission,claims:claims.sort((x,y)=>x.id.localeCompare(y.id)),physical:{hours,stars,domain:d,geometry:zs},carrier,relative,solar,actions,stop,globalConclusion:"U"};
}
export function openExam(raw,permission,t,book,criteria){
 const b=freeze(cp({raw,permission,t,book,criteria}));
 const calculate=()=>{if(b.raw.question?.layer!=="N"){const a=unifiedAnswer(cp(b.raw),cp(b.book)),v=verifyUnified(cp(b.raw),a,cp(b.criteria));return {route:"annual_E143",permission:b.permission,answer:a,underlyingAudit:v};}return {route:"natal_E152",permission:b.permission,answer:natalExam(b.raw,b.permission,b.t)};};
 const answer=calculate();
 const consume=c=>{try{const a=cp(c),ok=equal(a,calculate())&&a.answer.globalConclusion==="U"&&(a.underlyingAudit?.pass??true);return {audit:{pass:ok},answer:ok?freeze(a):null};}catch(e){return {audit:{pass:false,error:String(e)},answer:null};}};
 return {answer,consume};
}
