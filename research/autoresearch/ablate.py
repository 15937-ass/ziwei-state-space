"""E002: lexical controls on E001 splits. Not a sealed evaluation."""
from run import *
stars=r'紫微|天机|太阳|武曲|天同|廉贞|天府|太阴|贪狼|巨门|天相|天梁|七杀|破军'
cues=r'前格|前述|前者|同上|此格|上格|上文|大运|流年|大限|小限|原局|事业宫|命宫|财帛宫|迁移宫|夫妻宫|福德宫|田宅宫|父母宫|疾厄宫|兄弟宫|子女宫|交友宫|仆役宫'
rel=r'同度|会照|相对|对宫|同宫|夹|会合|三方|守|见|化禄|化忌|化权|化科|禄存|火星|铃星|擎羊|陀罗|地空|地劫|煞|吉'
features={'stars':lambda s:' '.join(re.findall(stars,s)),
          'structure':lambda s:' '.join(re.findall(stars+'|'+rel,s)),
          'cues':lambda s:' '.join(re.findall(cues,s)),
          'no_cues':lambda s:re.sub(cues,' ',s),
          'no_stars':lambda s:re.sub(stars,' ',s),
          'plain':lambda s:s}
def report():
    rows=load()
    out={}
    for k,key in [(3,'mode'),(4,'domain')]:
        groups={}
        for r in rows: groups.setdefault(r[2],Counter()).update([r[k]])
        out[key]={'ambiguous_strings':sum(len(v)>1 for v in groups.values()),
                  'affected_rows':sum(sum(v.values()) for v in groups.values() if len(v)>1),
                  'in_sample_ceiling_correct':sum(max(v.values()) for v in groups.values())}
        for name,func in features.items():
            data=[func(r[2]) for r in rows]
            yy,pp,blocks=[],[],[]
            for l,tr,te in split(rows):
                vec=TfidfVectorizer(analyzer='char',ngram_range=(1,2),min_df=2,sublinear_tf=True)
                a=vec.fit_transform([data[i] for i in tr])
                b=vec.transform([data[i] for i in te])
                y=[rows[i][k] for i in tr]
                t=[rows[i][k] for i in te]
                p=LogisticRegression(C=1,class_weight='balanced',max_iter=1000).fit(a,y).predict(b)
                blocks.append(round(float(f1_score(t,p,labels=sorted(set(t)),average='macro',zero_division=0)),6))
                yy.extend(t)
                pp.extend(p)
            out[key][name]=[round(float(accuracy_score(yy,pp)),6),round(float(f1_score(yy,pp,labels=sorted(set(yy)),average='macro',zero_division=0)),6),blocks]
        assert out[key]['plain'][:2]==json.loads(Path('E001/metrics.json').read_text())[key]['sparse']['pooled']
    return out
if __name__=='__main__':
    result=report()
    path=Path('E002.json')
    if '--check' in sys.argv:
        assert result==json.loads(path.read_text())
    else:
        path.write_text(json.dumps(result,indent=2)+'\n')
    print(result)
