from lib import *; from collections import Counter,defaultdict
INT=re.compile(r'(?<![ء-ي])(?P<i>(?:و|ف)?(?:في|منه|من|لحديث|كحديث|حديث|بحديث|جاء في|ورد في)?\s*(?:ال)?حديث(?:ه|ها|هم)?(?:\s+(?!انه|ان )[ء-ي]+){0,9}?)\s*(?P<c>[:،]|(?=\s*[«"“(]))')
WHO=re.compile(r'(?<![ء-ي])(?P<i>(?:و|ف)?(?:(?:منه|في|من)\s+)?(?:(?:قال|قول|قوله|عن|لقول|لقوله|كقول|كقوله|كلام|دعاء|دعائه|خطبة|كتاب)\s*(?:رسول الله|النبي|سيدنا رسول الله)?\s*(?:ﷺ|صلي الله (?:تعالي )?عليه (?:واله |وعلي اله )?وسلم|عليه (?:الصلاة و)?السلام)|(?:قال|قول|لقول|كقول|كلام|خطبة)\s+(?:[ء-ي]+\s+){1,4}?رضي الله (?:تعالي )?(?:عنه|عنها|عنهما|عنهم)|في\s+(?:الخبر|الاثر|بعض الاخبار|بعض الاثار)|جاء في\s+(?:الخبر|الاثر))(?:\s+(?!انه|ان )[ء-ي]+){0,4}?)\s*(?P<c>[:،]|(?=\s*[«"“(]))')
THAT=re.compile(r'(?<![ء-ي])(?P<i>(?:و|ف)?(?:في|منه|من|جاء في|ورد في)\s+(?:ال)?حديث(?:\s+(?!انه|ان )[ء-ي]+){0,6}?)(?P<c>)(?=\s+(?:انه|انها|انهم|ان النبي|ان رسول|كان النبي|كان رسول|نهي)(?![ء-ي]))')
QU=re.compile(r'[«"“]\s*([^»"”«“]{8,420}?)\s*[»"”]|\(\(\s*([^()]{8,420}?)\s*\)\)|\(\s*([^()]{12,420}?)\s*\)')
def nq(s): return re.sub('[^ء-ي ]','',s)
def f(rec,nxt=None):
    i,j,b,r,v,p,t,s=rec; out=[]; m=None
    if nxt and re.search('حديث[^.؛]{0,60}:\\s*$',s): t=t.rstrip()+' '+nxt[6]; s=s.rstrip()+' '+nxt[7]
    if not re.search('حديث|ﷺ|رضي الله|عليه وسلم|السلام|الخبر|الاثر|الاخبار|الاثار',s): return out
    used=-1
    for k in sorted([*INT.finditer(s),*WHO.finditer(s),*THAT.finditer(s)],key=lambda k:(k.start(),-k.end())):
        if k.start()<used: continue
        pre=s[max(0,k.start()-12):k.start()]
        st=k.end(); q=None
        a=re.match(r'[\s:،]*(?:انه|انها|ان النبي[^«"“(:]{0,40}|ان رسول[^«"“(:]{0,40}|قال|قالت|قوله|انه قال|انها قالت|عن النبي[^«"“(:]{0,20}|ان[^«"“(:.]{0,40})?[\s:،ﷺ]*',s[st:]); o=st+a.end()
        g=QU.match(s,o)
        if g:
            n=[x for x in(1,2,3) if g[x]][0]; qa,qz=g.span(n); kind='quoted'; z=g.end()
        elif b!='nihaya' and (k['c']==':' or k.re is THAT):
            e=re.search(r'[.؛؟\n]|(?<![ء-ي])(?:اي|اراد|قال ابن|قال ابو|قال الازهري|يعني|يريد|معناه|قال شمر|قالوا|هكذا|هو من|فسره|قال الاصمعي|الحديث)(?![ء-ي])|، (?:هو|هي|وهو|وهي|قال|وقال|كذا)(?![ء-ي])',s[st:]); 
            if not e: 
                if len(s)-st>260: continue
                qz=len(s)
            else: qz=st+e.start()
            qa=st; kind='open'; z=qz
            if qz-qa>300: continue
        else: continue
        txt=s[qa:qz]; ws=re.findall('[ء-ي]+',txt)
        if len(ws)<2 or (kind=='open' and re.search('(?<![ء-ي])(?:بالضم|بالفتح|بالكسر|جمع|وروي|ويروي|بتشديد|راجع)(?![ء-ي])|^\\s*ذكر ',txt)) or '...' in txt or '﴿' in txt: continue
        mk=[(x.start()+qa,x.end()+qa) for x in re.finditer('[ء-ي]+',txt) if derived(x.group(),r)]
        used=z
        m=m or omap(t); 
        qe=min([x for x in (s.find(c,z) for c in '.؛\n') if x>=0] or [len(s)]); qe=min(qe+1,len(s))
        if qe-z>170: qe=max(s.rfind(' ',z,z+170),z)
        vp=pageat(rec,m[k.start()])
        O=lambda a,z:PM.sub('',orig(t,m,a,z)).strip(' ،:()«»"“”')
        x=orig(t,m,qa,qz)
        out.append(dict(t=kind,b=b,r=r,e=i,j=j,v=vp[0],p=vp[1],intro=O(k.start(),k.end('i')),x=O(qa,qz),after=O(z,qe) if qe>z else '',w=[O(*a) for a in mk],q=O(k.start(),qe),s=(m[k.start()],m[z] if z<len(m) else len(t))))
    return out
def job(k):
    L=pickle.load(open(f'P{k}.pkl','rb')); out=[]
    for a,b in zip(L,L[1:]+[None]): out+=f(a,b if b and b[0]==a[0] else None)
    return out
def sk(x): return [re.sub('[اويء]','',w.translate(H)) for w in re.findall('[ء-ي]+',DIA.sub('',x))]
if __name__=='__main__':
    with Pool(4) as p: R=[x for y in p.map(job,range(4)) for x in y]
    K=[r for r in R if r['w']]
    for r in K:
        for a,b in('()','«»','(('): 
            pass
        if r['x'].count('(')!=r['x'].count(')'): r['x']=re.sub('[()]','',r['x']).strip()
    ORD={b:i for i,b in enumerate('nihaya sihah mukhtar tahdhib misbah muhkam maqayis asas mufradat qamus ayn mujmal taj lisan'.split())}
    K.sort(key=lambda r:(r['t']=='open',ORD.get(r['b'],99)))
    G=defaultdict(list)
    for r in K:
        w=sk(r['x']); tri={tuple(w[i:i+3]) for i in range(len(w)-2)} or {tuple(w)}
        for g in G[r['r']]:
            if tri & g[0]: g[1].append(r); break
        else: G[r['r']].append((tri,[r]))
    out=[(root,g[1]) for root,L in G.items() for g in L]
    pickle.dump(K,open('had.pkl','wb')); c=Counter(g[0]['t'] for _,g in out)
    print(len(R),len(K),'merged',len(out),c,'roots',len(G),'multi',sum(len(g)>1 for _,g in out))
    print(Counter(r['b'] for r in K))
    random.seed(8)
    for root,g in random.sample([x for x in out if x[1][0]['t']=='open'],45): r=g[0]; print(r['b'],root,'|',DIA.sub('',r['intro']),'|',DIA.sub('',r['x']),'|',DIA.sub('',r['after'])[:50])
