from lib import *; from opp import HD,QUAL
D1=re.compile(r'(?<![ء-ي])(?P<h>كان'+W+S+r'|ه[وي]'+S+r'|'+W+S+r')?(?:(?:(?:و|ف)?هذا|هو)?'+S+r'(?:الحرف)?'+S+r')?من'+S+r'(?:حروف'+S+r'|باب'+S+r'|كلمات'+S+')?الاضداد(?![ء-ي])')
D2=re.compile(r'(?P<pre>[،,:(]|(?<![ء-ي])[وف]?ه[وي]|(?<![ء-ي])كان'+W+')'+G+r'(?P<h>كان'+W+r'\s+)?ضد(?='+G+r'(?:[.،؛:)\n]|$))')
NEG=re.compile(r'(?:ليس'+W+'?|لا'+S+'يكون|لم'+S+W+'|فخرج|خرج|غير|لا)'+S+'(?:'+W+S+'){0,2}$')
SENTB=re.compile(r'[.؛\n]')
IDH=re.compile('(?<![ء-ي])(?P<h>'+W+')(?='+G+'[،:]?'+G+'(?:'+W+S+'){0,3}(?:اذا|اي)'+S+')')
def ok(w,r): return derived(w,r) and not re.match('[وف]?(?:كان|كذا|كذل|فهو|وهو|ايضا|اذا)',w)
def f(rec):
    i,j,b,r,v,p,t,s=rec; out=[]
    if 'ضد' not in s: return out
    m=None
    if r=='ضدد': return out
    for ty,rx_ in (('min',D1),('didd',D2)):
        for k in rx_.finditer(s):
            pos=k.start()+k.group().rfind('ضد') if ty=='didd' else k.start()+k.group().rfind('من')
            pre=s[max(0,k.start()-25):pos]
            if NEG.search(pre): continue
            hedge=bool(re.search('كان[هةي]|كانها|قيل|زعم|قال بعضهم',s[max(0,pos-14):pos]))
            lo=max(0,pos-320)
            hs=[h for h in HD.finditer(s,max(0,lo-1),pos) if ok(h['h'],r)]
            hs+=[h for h in IDH.finditer(s,lo,pos) if ok(h['h'],r)]
            hs.sort(key=lambda h:h.start('h'))
            if hs and pos-hs[-1].start('h')>170: hs=[]
            after=None
            if ty=='min':
                a=re.match(r'[^.]{0,3}',s[k.end():])
                b1=re.search('(?:^|[.؛،:'+'\n])'+G+'(?:و|ف)?('+W+')'+QUAL+G+'[،:]?'+G+'(?:هو|وهو|حرف)?'+G+'$',s[lo:pos])
                if b1 and ok(b1[1],r) and b1[1] not in('وهو','هو'): hs=[]; after=(lo+b1.start(1),lo+b1.end(1))
            if after: h0,h1=after; how='head'
            elif hs: h0,h1=hs[-1].span('h'); how='colon'
            else:
                c=[(x.start(),x.end()) for x in re.finditer(W,s[lo:pos]) if ok(x.group(),r) and len(x.group())>2]
                if not c: continue
                h0,h1=c[-1][0]+lo,c[-1][1]+lo; how='near'
            # quote: from the sentence holding the head (or the one before the marker) to the marker's sentence end
            qa=max([x.end() for x in SENTB.finditer(s,0,h0)] or [0])
            if h0-qa>60: qa=h0
            e=SENTB.search(s,k.end()); qz=e.end() if e else len(s)
            if after: # senses follow
                pass
            if qz-k.end()>200:
                qz=s.find(' ',k.end()+150); 
            if not after and how!='colon':
                prev=[x.end() for x in SENTB.finditer(s,0,qa-1 if qa else 0)]
            body=s[h1:pos]; 
            senses=None
            if how=='colon':
                c0=s.find(':',h1,pos)
                if c0>0:
                    ch=[]; o=c0+1
                    seg=s[o:k.start() if ty=='didd' else pos]
                    for z in re.finditer(r'[^،]+',seg):
                        if z.group().strip(' ()'): ch.append((o+z.start(),o+z.end()))
                    if ty=='min' and ch and re.fullmatch(G+'(?:و|ف)?(?:ه[وي]|كان'+W+'|هذا الحرف|هذا)?'+G,s[ch[-1][0]:ch[-1][1]]): ch=ch[:-1]
                    if len(ch)==2 and all(z-a<70 for a,z in ch) and '.' not in seg: senses=ch
            m=m or omap(t); vp=pageat(rec,m[h0]); O=lambda a,z: PM.sub('',orig(t,m,a,z)).strip(' ،()[]\n')
            if s[h0:h1].startswith('كال') and r[0]!='ك': h0+=1
            w=O(h0,h1)
            out.append(dict(t=ty+'_'+how+('_s' if senses else ''),b=b,r=r,e=i,j=j,v=vp[0],p=vp[1],w=w,x=' / '.join(re.sub('^و','',O(*c)) for c in senses) if senses else '',hedge=hedge,q=O(qa,qz),s=(m[h0],m[k.end()] if k.end()<len(m) else len(t))))
    return out
if __name__=='__main__':
    R=run(f); 
    pickle.dump(R,open('addad.pkl','wb')); print(len(R),len({(r['r'],DIA.sub('',r['w'])) for r in R}))
