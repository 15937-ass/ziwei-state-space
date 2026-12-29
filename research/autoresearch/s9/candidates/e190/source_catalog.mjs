// Audit-side transcription. No source prose or expected answers enter cold().
const chart='q0',decade='D辛酉',A='Y壬戌',B='Y癸亥';
const row=(id,kind,layer,period,star,site,value,basis,extra={})=>({id,token:'r'+id,chart,kind,layer,period,sourcePeriod:period,observedPeriod:layer==='Y'?period:'fixed',star,site,value,basis,...extra});
const original=[
 row('01','anchor','D',decade,null,9,'T','explicit',{stem:'辛',branch:'酉'}),
 row('02','anchor','Y',A,null,10,'T','explicit',{stem:'壬',branch:'戌',cycle:58}),
 row('03','anchor','Y',B,null,11,'T','explicit',{stem:'癸',branch:'亥',cycle:59}),
 row('04','star','P','fixed','天机',5,'T','text'),
 row('05','star','P','fixed','七杀',4,'T','text'),
 row('06','liu','D',decade,'流羊',10,'T','table'),
 row('07','liu','D',decade,'流陀',8,'T','table'),
 row('08','ji','Y',A,'武曲',2,'T','text_table'),
 row('09','liu','Y',A,'流陀',10,'T','table'),
 row('10','ji','Y',B,'贪狼',null,'T','text_table'),
 row('11','mention','Y',B,'文昌',7,'U','text',{sourcePeriod:null}),
 row('12','mention','Y',B,'天机',5,'U','text',{sourcePeriod:null}),
 row('13','role','Y',A,null,5,'T','text',{role:'life'}),
 row('14','role','Y',B,null,null,'U','text',{role:'health'}),
 row('15','link','Y',B,null,null,'T','text',{from:A,to:B,delta:1}),
 row('16','disputed','P','fixed','廉贞',5,'U','text'),
 row('17','disputed','P','fixed','天府',5,'U','text'),
 row('18','disputed','P','fixed','紫微',null,'U','text'),
 row('19','mention','Y',B,'擎羊',null,'U','text',{sourcePeriod:null}),
 row('20','mention','Y',B,'天刑',null,'U','text',{sourcePeriod:null})
];
const loc={book:'王亭之《中州派紫微斗数初级讲义》',pdfSha256:'7ebafc8e3477430e2f8e69c6925ecc373d3c28966955f7035078c4949b7475a2'};
const anchors={'01':'218辛酉大限','02':'218壬戌年','03':'218翌年癸亥年','04':'217天机巳','05':'218前段七杀辰','06':'39–40辛禄酉及禄前羊','07':'39–40辛禄酉及禄后陀','08':'218壬戌武曲化忌甲寅；39干表','09':'39壬禄亥及禄后陀','10':'218贪狼化忌；39癸干表；位置未知','11':'218未宫文昌流化忌；39辛昌忌，不定来源层','12':'218巳宫天机化忌；39戊机忌，不定来源层','13':'218丁巳宫应该是壬戌流年命宫；与57–58第45条相冲突','14':'218戊年宫为流年疾厄宫，原字无支','15':'218翌年癸亥年','16':'218丁巳廉贞；与合法布局冲突','17':'218丁巳天府；与合法布局冲突','18':'218戊年宫紫微；无可确认地址','19':'218擎羊身份和地址未定','20':'218壬戌宫指代和天刑层位未定'};
export const sourceCatalog=original.map(r=>({...r,source:{...loc,anchor:anchors[r.id],grade:['16','17','18'].includes(r.id)?'disputed':['11','12','19','20'].includes(r.id)?'mention_only':'scoped'}}));
export const base={chart,decade,A,B,rows:original};
export function synthetic(id,kind,layer,period,star,site,value,extra={}){return row(id,kind,layer,period,star,site,value,'synthetic',extra);}
