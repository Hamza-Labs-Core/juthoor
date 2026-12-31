"plurals, verbs, proverbs, places ... and dialects: each said once with all its books"
import json,re,pickle,sys,os
from collections import defaultdict,Counter
from multiprocessing import get_context; Pool=get_context('fork').Pool          # Python 3.14 starts a worker without what this file has read
import rbuild
from rbuild import line_at
from rbuild import Pl,L,nw,show,waw,norm_root,bad,under,lead,merge,cut,init
from lib import DIA,PM,H,derived
from mgrp import B,BN,TOK,bare,stem,F,vconf,vfull,STOP
def T(s): return {stem(w) for w in TOK.findall(bare(s)) if w.translate(F) not in STOP and len(stem(w))>1}
GENER=re.compile(r'^(?:\(|و)?(?:ال(?!حيه|حية|عقاب|ذئب|اسد|ضبع|جراد|نمل|ثعلب|غراب|نسر)|موضع (?:الذي|الشي)|علم$|اسم للموضع|اسم لل|كل |ما )')
DSP=re.compile('(?<![ء-ي])(?:والصواب|وصوابه|الصواب (?:عند|ما|ان|أن|في|انه)|هو الصواب|و?وهم (?:ال|ابن|ابو|فيه)|وهمه? الجوهري|غلط|تصحيف|و?[اأ]خط[اأ]|خط[اأ]|و?[اأ]نكره?ا? (?:ال[ء-ي]+ي|ابن|ابو|أبو|بعض|ثعلب|شيخنا|جماعه|جماعة)|اختلفوا|اختلف (?:في|اهل|أهل|الناس|العلماء)|لا يصح|سهو)(?![ء-ي])')
NOI=re.compile('كذا في النسخ|كذا في سائر النسخ|في بعض النسخ|في سائر النسخ|كذا في نسخ|النسخ')
def ok(x,r):
    t,w=x['t'],x['w']; b=bare(w) if w else ''
    if t in('plural','verb','feminine','diminutive'):
        f=[show(z) for z in (x['x'] if isinstance(x['x'],list) else [x['x']])]
        f=[re.sub('^[وف][\u064b-\u0652]*(?=.{4})','',z) if r[0]!='و' and bare(z)[0] in 'وف' and not derived(bare(z)[0]+'x',r) and t!='verb' else z for z in f]
        f=[z for z in f if len(L(z))>1 and derived(z,r) and not bare(z).startswith('وال')]
        if not f or bad(w) or b.translate(F) in STOP: return None
        if t=='plural':
            if x['how']!='head':
                q=bare(x['q']); a=q.find(bare(w)); m=re.search(r'(?:الجمع|الجميع|جمعه|جمعها|يجمع|تجمع|(?<![ء-ي])ج(?![ء-ي]))',q[a+1:] if a>=0 else '')
                if a<0 or not m or m.start()>90 or '.' in q[a:a+1+m.start()] or not (b.startswith(('ال','وال')) or b.endswith(('ة','ه')) or re.search('[\u064b-\u064d]',w)): return None
            f=[z for z in f if not (bare(z)[-1]=='ه' and r[-1]!='ه')]
            f=[z for z in f if not (bare(z)[0]=='ك' and r[0]!='ك')]
            f=[z for z in f if nw(z)!=nw(w) or vconf(z,w)]
        if t=='feminine' and (nw(f[0])==nw(w) and not vconf(f[0],w) or re.search('[تا]$',b) or not re.search('(?:ه|ة|اء|ى|ا)$',bare(f[0])) or f[0].endswith('ًا') or re.search('ا$',bare(f[0])) and 'اً' in f[0]): return None
        if t=='feminine':
            z=bare(f[0]); q=bare(x['q'])
            if not re.search('(?:ة|اء|ى)$',z) or not re.search(r'(?:والمراة|والمرأة|والمراه|والانثى|والأنثى|والانثي)[ :(]*'+re.escape(z),q): return None
        if t=='diminutive': x={**x,'w':''}
        if t=='diminutive' and not re.search('ي',bare(f[0])): return None
        if not f: return None
        return {**x,'l':f}
    if t in('place','name','plant','animal'):
        z=re.sub('^[ ()،]+','',bare(x['x']))
        if GENER.match(z) or bad(w) or b.translate(F) in STOP: return None
        if t=='name' and re.match('فرس (?:التي|الذي)|ابو (?=ال)',z): return None
        return x
    if t=='dispute':
        if NOI.search(bare(x['q'])) or not DSP.search(bare(x['q'])): return None
        return {**x,'w':w if x['how']=='head' else ''}
    if t=='error':
        z=x['x'] if isinstance(x['x'],str) else ''
        if z and derived(z,r): return x
        if re.search('العامه|العامة',bare(x['q'])): return {**x,'x':'','w':w if x['how']=='head' else ''}
        return None
    if t=='variant':
        z=show(x['x']) if isinstance(x['x'],str) else ''
        if len(L(z))<3 or re.match('ال(?:تحريك|جيم|حاء|خاء|دال|ذال|راء|زاي|سين|شين|صاد|ضاد|طاء|ظاء|عين|غين|فاء|قاف|كاف|لام|ميم|نون|هاء|واو|ياء|باء|تاء|ثاء|ضم|فتح|كسر|معجم|مهمل|تشديد|تخفيف|سكون|همز|كل|مد|قصر)',L(z)) or bad(w) or b.translate(F) in STOP or nw(z)==nw(w) and not vconf(z,w): return None
        return {**x,'x':z}
    if t=='proverb':
        z=re.split(r'،\s*(?=(?:و?هو |وهي |فزعم|[اأ]َ?راد|و?َ?قَ?د |و?اي |أَ?ي |يضرب|ولا تقل|وذلك|كما |وهذا|قال|وجعار|يقال))',x['x'])[0].strip(' ،:"().'); z2=bare(z)
        m=re.search(r' (?:يضرب|اي|أي|يعني|معناه|قال|وهو|وقد مر|اراد|أراد) ',z2)
        if m and len(z2)==len(DIA.sub('',z)): 
            from lib import omap
            z=z[:omap(z)[m.start()]]
        if not 2<=len(TOK.findall(bare(z)))<=16: return None
        return {**x,'x':z}
    if t=='bab':
        z=bare(x['x']).split()[0]
        if b.startswith(('ال','وال')) or re.search('[\u064b-\u064d]',w) or b.endswith('ة') or bad(w): return None
        return {**x,'t':'verb','l':['باب '+z]} if len(z)>2 else None
    if t=='itba':
        x={**x,'x':re.sub('^و[\u064b-\u0652]*(?=.{3})','',x['x'])}
        if L(x['x']) in('رجل','يقال','امراه','يوم'): return None
        return x if len(L(x['x']))>2 and not derived(x['x'],r) and L(x['x'])[0] and 'الشي' not in x['q'] else None
    if t=='shade': return None if re.search('لا فرق|ولا فرق',bare(x['q'])) else x
    if t=='origin': return {**x,'x':''} if not bad(w) and b.translate(F) not in STOP else None
    if t=='figure': return x
SEC=['plural','verb','feminine','diminutive','variant','figure','proverb','origin','itba','place','name','plant','animal','error','dispute','shade']
def work(c):
    roots,E=pickle.load(open(f'ge/{c}.pkl','rb')); G=pickle.load(open(f'go/{c}.pkl','rb')); S=pickle.load(open(f'gx/k{c}.pkl','rb')); PL=Pl(E,roots); out={}; TR=[]
    for r in roots:
        P,EX,GR=G[r]; gi={i:k for k,g in enumerate(GR) for i in g['g']}; by=defaultdict(list)
        for i,p in enumerate(P): by[p['ei']].append((p['pl'][4],p['pl'][5],i))
        for l in by.values(): l.sort()
        def rec(x):
            pl=line_at(PL,x); return dict(pl=pl,q=cut(x['q']),g=under(P,by,gi,x['e'],pl[4],pl[5],pl[6]))
        o={}; D=defaultdict(list)
        for x in S.get(('m',r),()):
            x=ok(x,r)
            if x: x['w']=waw(show(re.sub('^ك[\u064b-\u0652]*(?=ا?ل)','',x['w'])),r) if x['w'] else ''; D[x['t']].append(x)
        for t,xs in D.items():
            C=[]
            for x in xs:
                k=T(x['x'] if isinstance(x['x'],str) and x['x'] else x['q']) if t not in('plural','verb','feminine','diminutive','variant','itba') else None; kk=T(x['q']) if k is not None else None
                for g in C:
                    y=g[0]
                    if k is None:
                        if nw(y['w'])==nw(x['w']) and not vconf(y['w'],x['w']) and (t not in('variant','itba') or nw(y['x'])==nw(x['x'])): g.append(x); break
                    elif t in('dispute','error','figure','shade','origin'):
                        a=g[0]['kk']; 
                        if a and kk and len(a&kk)/min(len(a),len(kk))>=(.7 if t!='origin' else .5) and (nw(y['w'])==nw(x['w']) or t in('dispute','error') or len(a&kk)>=4): g.append(x); break
                    else:
                        a=g[0]['k']; m=len(a&k)/max(1,min(len(a),len(k)))
                        if (t=='proverb' and m>=.6) or (t!='proverb' and nw(y['w'])==nw(x['w']) and (m>=.5 or not a or not k)): g.append(x); break
                else: C.append([{**x,'k':k,'kk':kk}])
            L2=[]
            for g in C:
                it=merge([rec(x) for x in g])
                w=max((x['w'] for x in g),key=lambda z:(bool(z),vfull(z) if z else 0))
                if w: it['w']=w
                if t in('plural','verb','feminine','diminutive'):
                    l=[]
                    for x in g:
                        for z in x['l']:
                            for q,y in enumerate(l):
                                if (L(y)==L(z) or nw(y)==nw(z)) and not vconf(re.sub('^ا[\u064b-\u0652]*ل[\u064b-\u0652]*','',y),re.sub('^ا[\u064b-\u0652]*ل[\u064b-\u0652]*','',z)):
                                    if vfull(z)>vfull(y): l[q]=z
                                    break
                            else: l.append(z)
                    it['l']=l
                elif t in('variant','itba','shade') or (t=='error' and g[0]['x']): it['to']=show(max((x['x'] for x in g if x['x']),key=vfull))
                elif t=='proverb': it['to']=max((x['x'] for x in g),key=lambda z:min(vfull(z),.9)-len(z)/900)
                L2.append(it)
            L2.sort(key=lambda i:-len({p[0] for p in i['r']})); o[t]=L2
        # dialects
        C=[]
        for x in S.get(('d',r),()):
            if x['mk'] and re.search('لغة عالية',DIA.sub('',x['mk'])): continue
            w=waw(show(x['w']),r); w=re.sub('^ب[\u0650]?(?=ال)','',w)
            if bad(w) or bare(w).translate(F) in STOP or bare(w).translate(F) in ('احداهما','احدهما','السائل'): w=''
            q=next((v for s0,z0,v in S.get(('q',x['e'],x['j']),()) if s0<x['s'][1]+90 and z0>x['s'][0]-90 and re.search('تعالى|﴿|قرا|قرئ|عز وجل|التنزيل',bare(E[x['e']][6][x['j']]))),None)
            k=T(x['q']); tb=tuple(sorted(n for n,_ in x['T']))
            for g in C:
                y=g[0]; 
                if set(tb)&set(y['tb']) and (nw(y['w'])==nw(w) and (len(k&y['k'])>=2 or len(y['k'])<3 or len(k)<3) or len(k&y['k'])/max(1,min(len(k),len(y['k'])))>=.75): g.append({**x,'w':w,'tb':tb,'qv':q}); break
            else: C.append([{**x,'w':w,'tb':tb,'k':k,'qv':q}])
        L2=[]
        for g in C:
            it=merge([rec(x) for x in g]); w=max((x['w'] for x in g),key=lambda z:(bool(z),vfull(z) if z else 0))
            if w: it['w']=w
            n=[];
            for x in g:
                for a in x['T']:
                    if a[0] not in [z[0] for z in n]: n.append([a[0],'t' if a[1]=='tribe' else 'p'])
            it['by']=n
            nm=next((x['name'] for x in g if x['name']),'')
            if nm: it['to']=show(nm)
            qv=next((x['qv'] for x in g if x['qv']),None)
            if qv: it['q']=qv
            L2.append(it)
        L2.sort(key=lambda i:-len({p[0] for p in i['r']}))
        if L2: o['dialect']=L2
        if o: out[r]=o
    pickle.dump(out,open(f'ko/{c}.pkl','wb')); s=Counter()
    for o in out.values():
        for t,l in o.items(): s[t]+=len(l); s[t+'*']+=1
    return s
if __name__=='__main__':
    os.makedirs('ko',exist_ok=True); of=json.load(open('of.json')); X=[defaultdict(list) for _ in range(32)]
    for q in pickle.load(open('more.pkl','rb')): X[of[str(q['e'])]]['m',q['r']].append(q)
    for q in pickle.load(open('dia.pkl','rb')): X[of[str(q['e'])]]['d',q['r']].append(q)
    for q in pickle.load(open('quran2.pkl','rb')): X[of[str(q['e'])]]['q',q['e'],q['j']].append((*q['s'],q['vs'][0][:2]))
    for c in range(32): pickle.dump(dict(X[c]),open(f'gx/k{c}.pkl','wb'))
    s=Counter()
    with Pool(4) as p:
        for x in p.imap_unordered(work,range(32)): s+=x
    A={}
    for c in range(32): A.update(pickle.load(open(f'ko/{c}.pkl','rb')))
    pickle.dump(A,open('kind.pkl','wb')); print({t:(s[t],s[t+'*']) for t in SEC+['dialect']}); print('dialect with verse',sum('q' in i for a in A.values() for i in a.get('dialect',())))
