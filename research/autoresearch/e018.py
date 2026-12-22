import json
from math import comb
for key,v in json.load(open('E013_017.json')).items():
    if 'rows' not in v:continue
    win,loss=[],[]
    for i,block,y,base,pair,wrong,clause in v['rows']:
        if pair==y!=clause:win.append(i)
        if clause==y!=pair:loss.append(i)
    n=len(win)+len(loss)
    tail=sum(comb(n,j) for j in range(min(len(win),len(loss))+1))
    print(key,win,loss,min(1,2*tail/2**n))
