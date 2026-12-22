"""E001. Run from this directory. No network or paid models."""
import os
for var in ['OMP_NUM_THREADS','OPENBLAS_NUM_THREADS','MKL_NUM_THREADS']:
    os.environ[var]='1'
import json, hashlib, re, sys
from collections import Counter
from pathlib import Path
import numpy as np
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score, accuracy_score

def load():
    data=Path('p09.jsonl').read_bytes()
    if hashlib.sha256(data).hexdigest()!='9c524304d7598314305846a51b6c9cc4ecadd23410d462044eb6b32aa9377016':
        raise ValueError('P09 fixture changed')
    rows=list(map(json.loads,data.decode().splitlines()))
    assert len(rows)==len({r[0] for r in rows})==888
    return rows

def pages(s):
    v=list(map(int,s.split('-')))
    return set(range(v[0],v[-1]+1))

def split(rows):
    pg=[pages(r[1]) for r in rows]
    assert set.union(*pg)==set(range(132,156))
    norm=[re.sub(r'[\W_]+','',r[2]) for r in rows]
    for left in range(132,156,4):
        block=set(range(left,left+4))
        test=[i for i,p in enumerate(pg) if p<=block]
        banned={norm[i] for i in test}
        train=[i for i,p in enumerate(pg) if p.isdisjoint(block) and norm[i] not in banned]
        assert not set.union(*(pg[i] for i in train)) & block
        assert not banned.intersection(norm[i] for i in train)
        yield left,train,test

def test():
    rows=load()
    folds=list(split(rows))
    seen=[i for _,_,te in folds for i in te]
    assert len(seen)==len(set(seen))
    assert all(len({r[k] for r in rows})==v for k,v in [(3,6),(4,30),(5,848)])
    fake=[x.copy() for x in rows]
    fake[-1][2]=fake[0][2]
    assert 887 not in next(split(fake))[1]
    fake[0][1]='135-136'
    assert all(0 not in te for _,_,te in split(fake))
    print('PASS source hash, IDs, label counts, pages, duplicate purge, boundary exclusion')

def evaluate():
    rows=load()
    info={'rows':len(rows),'distinct_conditions':len({r[2] for r in rows}),
          'singletons':sum(n==1 for n in Counter(r[5] for r in rows).values()),'folds':[]}
    pred=[]
    for left,tr,te in split(rows):
        vec=TfidfVectorizer(analyzer='char',ngram_range=(1,2),min_df=2,sublinear_tf=True)
        x=vec.fit_transform([rows[i][2] for i in tr])
        t=vec.transform([rows[i][2] for i in te])
        sv=TruncatedSVD(16,random_state=983)
        z=sv.fit_transform(x)
        tz=sv.transform(t)
        info['folds'].append([left,len(tr),len(te)])
        for k,key in [(3,'mode'),(4,'domain')]:
            y=np.array([rows[i][k] for i in tr])
            yt=[rows[i][k] for i in te]
            def fit(a,b,v):
                return LogisticRegression(C=1,class_weight='balanced',max_iter=1000).fit(a,v).predict(b)
            preds=[np.repeat(Counter(y).most_common(1)[0][0],len(te)),
                   fit(x,t,y),fit(z,tz,y),fit(x,t,np.random.default_rng(983+left).permutation(y))]
            for j,i in enumerate(te):
                pred.append([key,left,rows[i][0],yt[j],*[p[j] for p in preds]])
    info['evaluated']=len(pred)//2
    for task in ['mode','domain']:
        info[task]={}
        for j,m in enumerate(['majority','sparse','svd16','shuffled'],4):
            def score(block):
                a=[r for r in pred if r[0]==task and (block is None or r[1]==block)]
                y=[r[3] for r in a]
                p=[r[j] for r in a]
                return [round(float(v),6) for v in (accuracy_score(y,p),f1_score(y,p,labels=sorted(set(y)),average='macro',zero_division=0))]
            info[task][m]={'pooled':score(None),'by_block':[score(i[0]) for i in info['folds']]}
    out=Path('E001')
    out.mkdir(exist_ok=True)
    output={'metrics.json':json.dumps(info,indent=2)+'\n','predictions.tsv':'task\tleft\tid\ty\tmajority\tsparse\tsvd16\tshuffled\n'+''.join('\t'.join(map(str,r))+'\n' for r in pred)}
    for filename,body in output.items():
        dest=out/filename
        if '--check' in sys.argv:
            if dest.read_text()!=body: raise RuntimeError('Replay mismatch '+filename)
        else:
            dest.write_text(body)
    print({k:{m:p['pooled'] for m,p in info[k].items()} if isinstance(info[k],dict) else info[k] for k in info})
if __name__=='__main__':
    test()
    evaluate()
