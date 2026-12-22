"""Test E007 after pooling all dependency edges. Page means and leave-one-page-out sensitivity.
E009 removes any cross-page spans. E010 replaces scope stars with direct-parent stars.
Stop for inadequate matching (<2 blocks) and report counts."""
import json,re
from collections import defaultdict
from statistics import mean
from pathlib import Path
def read(f):return json.loads(Path(f+'.json').read_text())
r={x[0]:x for x in map(json.loads,Path('p09.jsonl').read_text().splitlines())}
e=read('E004')
p={x[1]:x[2] for x in e['predictions']}
assert len(p)==85
s=read('scope7')
root={i:i for i in r}
def find(i):
    while i!=root[i]:i=root[i]
    return i
for d in [*read('edges').values(),read('E004_sources')['parents'],{i:v[2] for i,v in e['audit'].items()}]:
    for i,js in d.items():
        for j in js:root[find(i)]=find(j)
assert all(find(i)==find(j) for i,j in p.items())
def stars(t):
    return set(re.findall('紫微|天机|太阳|武曲|天同|廉贞|天府|太阴|贪狼|巨门|天相|天梁|七杀|破军',t))
def analyze(k,exp):
    key={i:stars(r[p[i]][2] if exp==10 else s[i]) for i in p}
    by=defaultdict(list)
    for i in p:
        page=r[i][1]
        if exp>=9 and '-' in page:continue
        js=[j for j in p if r[j][1]==page and find(i)!=find(j) and key[i] and key[j]]
        groups=[[j for j in js if (key[i]==key[j])==b] for b in (True,False)]
        if all(groups):
            by[page].append([i,*[mean(r[i][k]==r[j][k] for j in g) for g in groups]])
    n=sum(map(len,by.values()))
    if len(by)<2:return dict(n=n,pages=by)
    m={b:[mean(v) for v in list(zip(*z))[1:]] for b,z in by.items()}
    diff={b:x-y for b,(x,y) in m.items()}
    loo={b:mean(v for t,v in diff.items() if t!=b) for b in m}
    return dict(n=n,blocks=len(m),page_equal=list(map(mean,zip(*m.values()))),gap=mean(diff.values()),loo_range=[min(loo.values()),max(loo.values())],omit=loo,pages=by)
out={f'E0{x:02}_{k}':analyze(k,x) for x in (8,9,10) for k in (3,4)}
print(json.dumps(out,indent=1))
