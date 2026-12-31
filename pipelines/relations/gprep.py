import json,pickle,os,math
from collections import defaultdict,Counter
from multiprocessing import get_context; Pool=get_context('fork').Pool          # Python 3.14 starts a worker without what this file has read
def idf(k):
    from mgrp import stem,TOK,bare
    c=Counter()
    for r in pickle.load(open(f'P{k}.pkl','rb')):
        for w in set(TOK.findall(r[7])): c[stem(w)]+=1
    return c
if __name__=='__main__':
    os.makedirs('ge',exist_ok=True); os.makedirs('gx',exist_ok=True)
    E=json.load(open('E.json')); R=defaultdict(list)
    for i,e in enumerate(E): R[e[0]].append(i)
    size={r:sum(len(p) for i in L for p in E[i][6]) for r,L in R.items()}
    N=32; load=[0]*N; ch=[{} for _ in range(N)]
    for r in sorted(R,key=lambda r:-size[r]):
        k=load.index(min(load)); ch[k][r]=R[r]; load[k]+=size[r]
    of={i:k for k in range(N) for r in ch[k] for i in ch[k][r]}
    X=[defaultdict(list) for _ in range(N)]
    for r in pickle.load(open('had.pkl','rb')): X[of[r['e']]][(r['e'],r['j'])].append(('h',*r['s']))
    for r in pickle.load(open('quran1.pkl','rb')): X[of[r['e']]][(r['e'],r['j'])].append(('q',*r['s']))
    for r in pickle.load(open('verse.pkl','rb')): X[of[r['e']]][(r['e'],r['j'])].append(('V' if r['whole'] else 'v',*r['s']))
    for k in range(N):
        pickle.dump((ch[k],{i:E[i] for r in ch[k] for i in ch[k][r]}),open(f'ge/{k}.pkl','wb'),protocol=5); pickle.dump(dict(X[k]),open(f'gx/{k}.pkl','wb'),protocol=5)
    json.dump(of,open('of.json','w')); print(load[:3],load[-3:])
    with Pool(4) as p: c=sum(p.map(idf,range(4)),Counter())
    n=713000; pickle.dump({k:min(12.,math.log(n/v)) for k,v in c.items()},open('idf.pkl','wb')); print(len(c))
