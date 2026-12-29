import pickle; from post import A
from collections import Counter
an=A('an1.json')
for f in('opp','syn'):
    R=pickle.load(open(f'{f}.pkl','rb')); out=[];c=Counter()
    for r in R:
        if f=='syn' and an.clash(r['w'],r['x']): c['clash '+r['t']]+=1; continue
        r['xr']=an.root(r['x']); out.append(r); c['ok '+r['t']]+=1
    print(c); pickle.dump(out,open(f'{f}2.pkl','wb'))
    print(len(out),len({r['r'] for r in out}))
