import {openExam} from './exam_e152.mjs';
import {referenceNatal} from './score_e152.mjs';
import {strictRecordEqual as equal} from './answer_audit.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),sort=x=>x.slice().sort(),ids=a=>sort(a.claims.map(c=>c.id));
const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
// Use independent layout/table reference AND an independent support-subset check before accepting natal output.
// Annual retains the existing independent E143 verification. The exact structural check covers wording, scope, proof and actions.
export function verifyNatalEvidence(raw,a,permission,prior){
 const r=referenceNatal(raw,permission,prior),errors=[];
 if(!equal(ids(a),r.ids)||!equal(a.physical?.hours??null,r.hours)||a.relative!==r.relative||!equal(a.solar?.readings??null,r.solar))errors.push("independent direct predicate");
 if(a.globalConclusion!=="U"||a.permission!==permission)errors.push("scope or event");
 const anchor=raw.anchors?.natal;
 for(const c of a.claims){
  if(c.factPeriod!==anchor?.period||c.appliesPeriod!==anchor?.period||!c.evidence.every(r=>equal(r,anchor)||raw.rows.some(x=>equal(x,r))))errors.push(c.id+":nonobserved or wrong period");
  const sub={...raw,rows:c.evidence.filter(r=>raw.rows.some(x=>equal(x,r)))};
  if(!referenceNatal(sub,permission,prior).ids.includes(c.id))errors.push(c.id+":insufficient support");
 }
 return {pass:!errors.length,errors,reference:r};
}
export function openCheckedExam(raw,permission,t,prior,book,criteria){
 const b=freeze(cp({raw,permission,t,prior,book,criteria})),s=openExam(b.raw,b.permission,b.t,b.book,b.criteria);
 const consume=x=>{const first=s.consume(x);if(!first.audit.pass)return {audit:{pass:false,errors:["exact scoped answer mismatch"]},answer:null};const a=first.answer,v=a.route==="natal_E152"?verifyNatalEvidence(b.raw,a.answer,b.permission,b.prior):a.underlyingAudit;
 return {audit:v,answer:v.pass?first.answer:null};};
 return {answer:s.answer,consume};
}
