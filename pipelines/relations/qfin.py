from lib import *; import qcit
from collections import Counter,defaultdict
P={}
for k in range(4):
    for r in pickle.load(open(f'P{k}.pkl','rb')): P[r[0],r[1]]=r
R=pickle.load(open('qcit.pkl','rb')); QW=qcit.QW
STR=re.compile(r'(?:تعالي|تعالى|عز وجل|جل وعز|التنزيل(?: العزيز)?|سبحانه|جل ثناؤه)'+G+'[:،]?'+G+'[﴿{]?'+G+'$|﴿'+G+'$')
out=[];c=Counter();ev=defaultdict(Counter)
for x in R:
    rec=P[x['e'],x['j']]; s,t=rec[7],rec[6]; vs=x['vs']
    if x['ref']:
        h=[v for v in vs if (v[0],v[1])<=x['ref']<=(v[3],v[4])]
        if h: vs=h; rok=True
        else: rok=False
    else: rok=None
    toks=[(m.group(),m.start(),m.end()) for m in re.finditer('[ء-ي]+',s[x['a']:x['z']])]
    mk=[i for i,z in enumerate(toks) if derived(z[0],rec[3])]
    if not mk: c['no word']+=1; continue
    strong=bool(STR.search(s[max(0,x['a']-40):x['a']])) or rok
    if not(x['n']>=4 or (x['n']==3 and (x['intro'] or rok)) or (x['n']==2 and strong)): c['weak']+=1; continue
    uv=sorted({(v[0],v[1],v[2],v[3],v[4],v[5]) for v in vs})
    for v in vs:
        for i in mk: ev[QW[v[6]+i][4]][rec[3]]+=1
    m=omap(t); a,z=x['a'],x['z']
    o0,o1=m[a],m[z] if z<len(m) else len(t)
    vp=pageat(rec,o0)
    # sentence context from the book
    qa=max(s.rfind(ch,0,a) for ch in '.؛\n')+1; qa=max(qa,a-120)
    while qa and qa<a and s[qa-1] not in ' .؛\n': qa+=1
    qz=min([k for k in (s.find(ch,z) for ch in '.؛\n') if k>=0] or [len(s)]); qz=min(qz+1,len(s))
    if qz-z>140: qz=max(s.rfind(' ',z,z+140),z)
    marks=[]
    for v in vs[:10]:
        marks.append([v[0],v[1],[QW[v[6]+i][3] for i in mk if QW[v[6]+i][1:3]==(v[0],v[1])]] if v[:2]==v[3:5] else [QW[v[6]+mk[0]][1],QW[v[6]+mk[0]][2],[QW[v[6]+i][3] for i in mk if QW[v[6]+i][1:3]==QW[v[6]+mk[0]][1:3]]])
    out.append(dict(pre=s[max(0,a-250):a],t='quran',b=rec[2],r=rec[3],e=x['e'],j=x['j'],v=vp[0],p=vp[1],w=orig(t,m,a+toks[mk[0]][1],a+toks[mk[0]][2]).strip(),x=PM.sub('',orig(t,m,a,z)).strip(),vs=marks,more=len(vs)>10,n=x['n'],rok=rok,q=PM.sub('',orig(t,m,qa,qz)).strip(' ،'),s=(o0,o1)))
    c['kept',min(x['n'],4)]+=1; c['verses',min(len({v[:2] for v in uv}),5)]+=1; c['rok',rok]+=1
print(c,len({r['r'] for r in out})); pickle.dump(out,open('quran1.pkl','wb')); json.dump({k:dict(v) for k,v in ev.items()},open('qev.json','w'),ensure_ascii=False)
