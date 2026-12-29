import json,random,sys,re
import os; HERE=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0,HERE); DATA=os.environ['DATA']; WORDS=os.environ['WORDS']
from arabic import *
import collections
D=DATA+'/text/'; I=json.load(open(D+'index.json')); ix={r[0]:r[1] for r in I['r']}
def words(p): return list(WORD.finditer(p))
_c={}
def entry(root,b,n):
    f=ix[root]
    if f not in _c: _c.clear(); _c[f]=json.load(open(f'{D}e-{f:03d}.json'))
    return [r for r in _c[f] if r[0]==root and r[1]==b][n]
def cut(p,f,t):
    c=0; a=z=None
    for m in LETTERS.finditer(p):
        if c==f: a=m.start()
        c+=1
        if c==t: z=m.end(); break
    return p[a:z] if a is not None else ''
if __name__=='__main__':
    seed,n,sure=int(sys.argv[1]),int(sys.argv[2]),{int(x) for x in sys.argv[3].split(',')}
    random.seed(seed); L=[json.loads(l) for l in open(WORDS)]
    A=[(r['root'],w) for r in L for w in r['words'] if w['sure'] in sure]
    if len(sys.argv)>4: A=[a for a in A if len(a[0])>=4]
    for k,w in sorted(random.sample(A,n),key=lambda x:x[0]):
        a=max((a for a in w['at'] if not a[10]),key=lambda a:a[9]); e=entry(k,a[0],a[3]); p=e[6][a[4]]
        ctx=cut(p,max(0,a[6]-12),a[7]+0)
        print(k,'|',w['sure'],w['k'],w['w'],w['form'],'pass' if w['pas'] else '','B' if w['built'] else '',','.join(w['tags']),'/'.join(w['pr']),'|',len(w['at']),I['books'][a[0]]['id'],a[8],'|',ctx[:170].replace('\n',' '))
