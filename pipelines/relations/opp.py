from lib import *
QL=r'(?:بالضم|بالفتح|بالكسر|بالتحريك|محركة|محرك|مقصورا?|ممدودا?|مهموزا?|بضمتين|بفتحتين|بكسرتين|بالمد|بالقصر|بالسكون|ساكنة?|مثلثة|بفتح|بضم|بكسر|ويضم|ويفتح|ويكسر|ويحرك|ك'+W+')'
QUAL=r'(?:'+G+'[،,]?'+G+r'(?:و|ف)?'+QL+r'(?:'+S+r'(?!نقيض|ضد|خلاف)'+W+'){0,2}?)?'
START=r'(?:^|[.،؛:]'+G+r'|(?:يقال|قال|الليث|تقول|وقيل|غيره)'+G+':?'+G+')'
REL=r'(?<![ء-ي])(?P<rel>نقيض|ضد|خلاف)'
STOPN={'واحد','هذا','هذه','ذلك','ما','من','الذي','التي','قول','قولك','قولهم','الاول','الاولي','الشيء','الاخر','ذاك','تلك','كل','لا','القياس','الاصل','الظاهر','المشهور','المعروف','الصواب','المعني','الجمهور','الاكثر','غير','الاخري','الفصيح'}
PLACE=r'(?:'+S+r'(?:من|في)'+S+r'ال'+W+')?'
NX=r'(?='+G+r'(?:[.،؛:\n)!؟]|$)|'+S+r'(?!ال)'+W+')'
FOLI=r'(?='+G+r'(?:[.،؛:\n)!؟]|$)|'+S+r'(?:و'+W+r'|يقال|قال|تقول|فاذا|فمن|وقد|كما|عن|ثم|اذا|مثل|معروف|في'+S+'(?:كل|جميع|معانيه)))'
A=re.compile(START+G+r'(?:و|ف)?'+G+r'(?P<h>'+W+r')(?P<h2>'+S+r'و'+W+r')?'+QUAL+'(?P<pl>'+PLACE+')'+QUAL+G+r'(?P<c>[:،,]?)'+G+r'(?:(?P<p>[وف]?ه[وي])'+S+r'|اي'+S+')?'+REL+S+r'(?:(?P<x>ال'+W+')'+NX+'|(?P<y>'+W+')'+FOLI+')')
Bx=re.compile(r'(?:[وف]?ه[وي]|وهذا)'+S+REL+S+r'(?:(?P<x>ال'+W+')'+NX+'|(?P<y>'+W+')'+FOLI+')')
HD=re.compile(r'(?:^|[.؛،]'+G+r')'+G+r'(?:و|ف)?'+G+'(?P<h>'+W+')'+QUAL+PLACE+QUAL+G+':')
def f(rec):
    i,j,b,r,v,p,t,s=rec; out=[]
    if not re.search('نقيض|ضد|خلاف',s): return out
    m=None; seen=set()
    def add(ty,h0,h1,x0,x1,rel,a,z):
        nonlocal m
        h=s[h0:h1]; x=s[x0:x1]
        if h.startswith(('وال','فال')): h0+=1; h=h[1:]
        elif h[0] in 'وف' and r[0]!=h[0] and derived(h[1:],r): h0+=1; h=h[1:]
        if x in STOPN or h in STOPN or len(x)<3: return
        if h.startswith('ال')!=x.startswith('ال'): return
        if not derived(h,r) or derived(x,r) and h==x: return
        m=m or omap(t)
        if orig(t,m,h0,h1).strip().endswith(('ً','ًا')) and not x.startswith('ال') and not orig(t,m,x0,x1).strip().endswith(('ً','ًا')):
            b0=max(0,h0-110); c=[z for z in re.finditer(W,s[b0:h0]) if derived(z.group(),r)]
            c=[z for z in c if not orig(t,m,b0+z.start(),b0+z.end()).strip().endswith(('ً','ًا')) and z.group()[0] not in 'يت' and not z.group().startswith(('ال','كال'))]
            if not c: return
            c=c[0]; h0,h1=b0+c.start(),b0+c.end(); h=s[h0:h1]
            if h[0] in 'وف' and r[0]!=h[0] and derived(h[1:],r): h0+=1
        # quote: from sentence start to sentence end
        qa=max(s.rfind(c,0,h0) for c in '.؛\n')+1; qa=max(qa,h0-90); 
        while qa and s[qa-1] not in ' .؛\n': qa+=1
        qz=min([k for k in (s.find(c,z) for c in '.؛\n') if k>=0] or [len(s)]); qz=min(qz+1,len(s))
        if qz-z>120:
            qz=s.rfind(' ',z,z+120); qz=qz if qz>0 else z
        vp=pageat(rec,m[h0]); 
        out.append(dict(t=ty,b=b,r=r,e=i,j=j,v=vp[0],p=vp[1],w=orig(t,m,h0,h1).strip(),x=orig(t,m,x0,x1).strip(),rel=rel,q=PM.sub('',orig(t,m,qa,qz)).strip(' ،'),s=(m[h0],m[z] if z<len(m) else len(t))))
        seen.add(x0)
    K=lambda k:'x' if k['x'] else 'y'
    for k in A.finditer(s):
        if k['p']: ty='he_direct'
        elif k['c']==':': ty='colon'
        elif k['c']: ty='comma'
        else: ty='bare'
        x2=re.match(S+'و(ال'+W+')'+G+'(?:[.،؛]|$)',s[k.end():])
        if x2 and k['h2'] and x2[1] not in ('الجمع','الاسم'):
            o=k.start('h2')+k['h2'].index('و')+1
            add(ty,k.start('h'),k.end('h'),k.start(K(k)),k.end(K(k)),k['rel'],k.start(),k.end())
            add(ty+'2x2',o,k.end('h2'),k.end()+x2.start(1),k.end()+x2.end(1),k['rel'],k.start(),k.end()+x2.end()); seen.add(k.start(K(k))); continue
        if x2 and x2[1] not in ('الجمع','الاسم','الفعل','المصدر','الواحد','الانثي','الواحدة'): add(ty+'x2',k.start('h'),k.end('h'),k.end()+x2.start(1),k.end()+x2.end(1),k['rel'],k.start(),k.end()+x2.end())
        add(ty,k.start('h'),k.end('h'),k.start(K(k)),k.end(K(k)),k['rel'],k.start(),k.end())
        if k['h2']:
            o=k.start('h2')+k['h2'].index('و')+1; add(ty+'2',o,k.end('h2'),k.start(K(k)),k.end(K(k)),k['rel'],k.start(),k.end())
    for k in Bx.finditer(s):
        if k.start(K(k)) in seen: continue
        st=max(s.rfind(c,0,k.start()) for c in '.؛\n')+1
        hs=list(HD.finditer(s,max(0,st-1),k.start()))
        if hs and k.start()-hs[-1].end()<140 and not re.match(G+'(?:جمع|واحد|اسم|ج )',s[hs[-1].end():]): add('ante',hs[-1].start('h'),hs[-1].end('h'),k.start(K(k)),k.end(K(k)),k['rel'],k.start(),k.end())
        elif k.start()<140 and st==0 or not s[:st].strip():
            if k.start()>140: continue
            f1=re.match(G+'('+W+')',s)
            if f1: add('ante0',f1.start(1),f1.end(1),k.start(K(k)),k.end(K(k)),k['rel'],k.start(),k.end())
    return out
if __name__=='__main__':
    R=run(f); pickle.dump(R,open('opp.pkl','wb')); print(len(R),len({(r['r'],DIA.sub('',r['w'])) for r in R}))
