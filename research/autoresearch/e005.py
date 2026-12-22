"""E005/6. Compare mode/domain memorization ceilings to within-block permutation."""
import json,random,re,statistics
from collections import defaultdict,Counter
from pathlib import Path
rows={x[0]:x for x in map(json.loads,Path('p09.jsonl').read_text().splitlines())}
p=json.loads(Path('E004.json').read_text())['predictions']
assert len(set(x[1] for x in p))==len(p)==85
blocks=defaultdict(list)
for j,x in enumerate(p):blocks[x[0]].append(j)
def measure(k,text):
    rng=random.Random(983)
    groups=defaultdict(list)
    for j,(_,i,parent,*_) in enumerate(p):
        groups[re.sub(r'[\W_]+','',rows[parent][2]) if text else parent].append(j)
    y=[rows[x[1]][k] for x in p]
    def score(y):
        c=[Counter(y[j] for j in ids) for ids in groups.values()]
        return sum(max(t.values()) for t in c),sum(len(t)>1 for t in c)
    null=[]
    for _ in range(2000):
        z=y.copy()
        for ids in blocks.values():
            for i,j in zip(ids,rng.sample(ids,len(ids))):z[i]=y[j]
        null.append(score(z)[0])
    return dict(groups=len(groups),repeated=sum(len(t)>1 for t in groups.values()),ceiling_and_conflicts=score(y),majority=max(Counter(y).values()),shuffle_mean=statistics.mean(null),shuffle_interval=[sorted(null)[i] for i in (49,1949)])
print(json.dumps({str(k)+m:measure(k,m=='text') for k in (3,4) for m in ('id','text')},indent=1))
