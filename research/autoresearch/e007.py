import json,re
from statistics import mean
s=json.load(open('scope7.json'))
r={x[0]:x for x in map(json.loads,open('p09.jsonl'))}
p={x[1]:x[2] for x in json.load(open('E004.json'))['predictions']}
assert len(p)==85
def key(i):
    return tuple(sorted(set(re.findall('紫微|天机|太阳|武曲|天同|廉贞|天府|太阴|贪狼|巨门|天相|天梁|七杀|破军',s[i]))))
for k in (3,4):
    a=[]
    for i in p:
        js=[j for j in p if r[i][1]==r[j][1] and p[i]!=p[j] and key(i) and key(j)]
        groups=[[r[i][k]==r[j][k] for j in js if (key(i)==key(j))==b] for b in (True,False)]
        if all(groups): a.append([i,*map(mean,groups)])
    print(k,len(a),[mean(v) for v in list(zip(*a))[1:]],a)
