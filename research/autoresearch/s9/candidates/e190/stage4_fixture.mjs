import {base,synthetic} from './source_catalog.mjs';
const {decade,A,B}=base;
// Frozen mechanical counterexamples. Not new textual or chart evidence.
export const sample=Object.freeze({
 goodRole:synthetic('21','role','Y',B,null,6,'T',{role:'health'}),
 wrongRole:synthetic('22','role','Y',B,null,4,'T',{role:'health'}),
 noHealth:synthetic('23','role','Y',B,null,6,'F',{role:'health'}),
 notChen:synthetic('24','role','Y',B,null,4,'F',{role:'health'}),
 noTianji:synthetic('25','star','P','fixed','天机',5,'F'),
 otherTianji:synthetic('26','star','P','fixed','天机',6,'T'),
 rightCarrier:synthetic('27','ji','Y',B,'贪狼',0,'T'),
 wrongCarrier:synthetic('28','ji','Y',B,'贪狼',6,'T'),
 wrongStem:synthetic('29','ji','Y',B,'文昌',7,'T'),
 wrongLiu:synthetic('30','liu','D',decade,'流羊',8,'T'),
 noAnchor:synthetic('31','anchor','Y',B,null,11,'F',{stem:'癸',branch:'亥',cycle:59}),
 malformedAnchor:synthetic('32','anchor','Y',B,null,9,'T',{stem:'癸',branch:'亥',cycle:59}),
 duplicateAnchor:synthetic('33','anchor','Y',B,null,11,'T',{stem:'癸',branch:'亥',cycle:59}),
 noLink:synthetic('34','link','Y',B,null,null,'F',{from:A,to:B,delta:1}),
 wrongDelta:synthetic('35','link','Y',B,null,null,'T',{from:A,to:B,delta:2})
});
for(const r of Object.values(sample))Object.freeze(r);
export const syntheticCatalog=Object.freeze(Object.values(sample).map(r=>Object.freeze({...r,source:Object.freeze({grade:'synthetic_only',anchor:'frozen logical counterexample '+r.id})})));
