"""E021-024. Compare positional and explicit retrieval on observed direct edges.
Score exact sets, strict subsets, extras, misses and abstentions. No unknown negatives."""
import json
from collections import Counter
from pathlib import Path
def read(n):return json.loads(Path(n+'.json').read_text())
r={x[0]:x for x in map(json.loads,Path('p09.jsonl').read_text().splitlines())}
a=read('E004_sources')['parents']
b,c=read('edges').values()
assert b==c and all(set(a[i])==set(b[i]) for i in a.keys()&b.keys())
y={i:set(v) for i,v in {**a,**b}.items()}
assert len(y)==190 and len([i for i in y if len(y[i])>1])==5
def closure(i,seen=()):
    assert i not in seen
    return set().union(y.get(i,set()),*(closure(j,seen+(i,)) for j in y.get(i,())))
def pool(i,keep):
    return sorted(j for j in r if i[:4]==j[:4] and r[i][1]==r[j][1] and 0<int(i[-3:])-int(j[-3:])<=2 and (keep or not r[j][2].startswith(('前格','前述'))))
def grade(pred,true):
    if not pred:return 'abstain'
    if pred==true:return 'exact'
    if pred<true:return 'partial'
    if pred>true:return 'extra'
    if pred&true:return 'mixed'
    return 'miss'
def predict(i):
    old=pool(i,False)
    new=pool(i,True)
    direct=[j for j in new if int(i[-3:])-int(j[-3:])==1]
    return dict(old=old[-1:],nearest=new[-1:],all_two=new,unique=new if len(new)==1 else [],
                direct=direct,source=a.get(i,[]),graph=b.get(i,[]))
if __name__=="__main__":
    groups={'literal_single':[i for i in y if r[i][2]=='前格' and len(y[i])==1],
            'extension_single':[i for i in y if r[i][2]!='前格' and len(y[i])==1],
            'multi':[i for i in y if len(y[i])>1],
            'nested':[i for i in y if closure(i)-y[i]]}
    out={}
    for name,ids in groups.items():
        out[name]={k:dict(Counter(grade(set(predict(i)[k]),y[i]) for i in ids)) for k in predict(ids[0])}
    assert out['literal_single']['old']=={'exact':86,'miss':1}
    assert closure('CA02-171')=={'CA02-170','CA02-169'}
    assert predict('CA02-171')['old']==['CA02-169']
    assert predict('CA02-171')['nearest']==['CA02-170']
    print(json.dumps(out,ensure_ascii=False))
    out['details']={i:dict(truth=sorted(y[i]),ancestors=sorted(closure(i)),**predict(i)) for i in sorted(y)}
    Path('E021_024.json').write_text(json.dumps(out,ensure_ascii=False,sort_keys=True,indent=1)+'\n')
