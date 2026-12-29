from lib import *; from collections import Counter,defaultdict
def nrm(s): return re.sub('[^ء-ي ]','',DIA.sub('',s)).translate(str.maketrans('أإآٱىة','ااااي'+'ه'))
TAIL=re.compile(r'(?:^|[\s(،.؛:])(?P<k>(?:و|ف|ك|ل|ب|ول|وك|فل)?(?:قال|قالت|قول|انشد|انشدني|انشدنا|انشدوا|انشده|ينشد|بيت|شعر|قوله|يقول))\s+(?P<n>[ء-ي][ء-ي \[\]()]{2,70}?)(?:[)\]]?\s*،?\s*(?<![ء-ي])(?:يصف|تصف|يمدح|يهجو|يرثي|ترثي|يذكر|يخاطب|يعاتب|يفتخر|يفخر|يشبب|ووصف|وذكر|يعني|في|من|وهو|يا|يصفه|يهجوه|يمدحه|وانشده|وكان|حين|لما|انشده|ايضا|وقيل|ويروي|رضي|رضى|رحمه|صلي|يرد|يحض|يحرض|يهجوهم|لبني|على|علي|حيث|وقد|اذا|عند|ووصفه|شاهدا|بيت|وذكرت|يريد|يحكي|يتشوق|يعتذر|يرثيه)(?![ء-ي])[^.؛:]{0,70})?[)\]]?\s*[:؛،.]?\s*$')
LIN=re.compile(r'^\s*(?:⟦\d+:\d+⟧\s*)?[(\[«"]?\s*([^:﴿﴾«»]*?)\s*(?:\.\.\.|…)\s*([^:﴿﴾«»]*?)\s*[)\]»"]?\s*[.،؛]?\s*(?:⟦\d+:\d+⟧)?\s*$')
L=lambda s: len(re.sub('[^ء-ي]','',DIA.sub('',s)))
def good(a,b):
    x,y=L(a),L(b); return 9<=x<=48 and 9<=y<=48 and .55<=x/y<=1.85 and '.' not in a+b and not re.search('[0-9٠-٩]',a+b)
def load(k):
    d=defaultdict(dict)
    for r in pickle.load(open(f'P{k}.pkl','rb')): d[r[0]][r[1]]=r
    return d
def job(k):
    out=[]
    for e,ps in load(k).items():
        n=max(ps)+1; j=0
        while j<n:
            rec=ps[j]; m=LIN.match(PM.sub('',rec[6])) if '...' in rec[6] or '…' in rec[6] else None
            if m and good(m[1],m[2]):
                run=[(j,m[1].strip(' ()،'),m[2].strip(' ()،.'))]; i=j+1
                while i<n:
                    m2=LIN.match(PM.sub('',ps[i][6])) if '...' in ps[i][6] or '…' in ps[i][6] else None
                    if m2 and good(m2[1],m2[2]): run.append((i,m2[1].strip(' ()،'),m2[2].strip(' ()،.'))); i+=1
                    else: break
                intro=ps[j-1] if j else None; t=TAIL.search(intro[7][-140:]) if intro else None
                it=''
                if intro:
                    z=intro[7]; o=max(z.rfind(c,0,len(z)-3) for c in '.؛')+1; o=max(o,len(z)-130); mm=omap(intro[6]); it=PM.sub('',intro[6][mm[o]:]).strip()
                nm=''
                if t:
                    q0=len(intro[7])-min(140,len(intro[7])); mm=omap(intro[6]); nm=PM.sub('',orig(intro[6],mm,q0+t.start('n'),q0+t.end('n'))).strip(' ()[]')
                af=ps[i][6][:0] if i<n else ''
                out.append(dict(b=rec[2],r=rec[3],e=e,j=j,v=rec[4],p=rec[5],L=[(a,b) for _,a,b in run],kw=t['k'] if t else '',nm=nm,intro=it))
                j=i
            else:
                if rec[2]=='sihah' and '*' in rec[6]:
                    s=rec[7]; mm=None
                    for q in re.finditer(r'(?:^|[:.])\s*([^:*.﴿]{12,70}?)\s*\*\s*([^:*.﴿]{12,70}?)\s*(?:-|$)',s):
                        mm=mm or omap(rec[6]); a,b=[PM.sub('',orig(rec[6],mm,*q.span(z))).strip(' ()،') for z in (1,2)]
                        if good(a,b):
                            t=TAIL.search(s[max(0,q.start()-120):q.start()+1]); q0=max(0,q.start()-120)
                            nm=orig(rec[6],mm,q0+t.start('n'),q0+t.end('n')).strip() if t else ''
                            o=max(s.rfind(c,0,q.start()) for c in '.؛')+1; o=max(o,q.start()-110,0)
                            vp=pageat(rec,mm[q.start(1)])
                            out.append(dict(b='sihah',r=rec[3],e=e,j=j,v=vp[0],p=vp[1],L=[(a,b)],kw=t['k'] if t else '',nm=nm,intro=orig(rec[6],mm,o,q.start(1)).strip()))
                j+=1
    return out
if __name__=='__main__':
    with Pool(4) as p: R=[x for y in p.map(job,range(4)) for x in y]
    for r in R:
        r['m']=[(i,h,w.start(),w.end()) for i,l in enumerate(r['L']) for h in(0,1) for w in re.finditer(r'[\u0621-\u0652\u0670]+',l[h]) if derived(w.group(),r['r'])]
    pickle.dump(R,open('poe.pkl','wb')); print(len(R),Counter(r['b'] for r in R),'marked',sum(bool(r['m']) for r in R),'named',sum(bool(r['nm']) for r in R))
    c=Counter(nrm(r['nm']) for r in R if r['nm']); print(len(c)); print(' ; '.join(f'{k}={v}' for k,v in c.most_common(700)))
    print(Counter(r['kw'] for r in R).most_common(30))
