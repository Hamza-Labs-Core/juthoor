from lib import *; from opp import HD,QUAL; from collections import Counter,defaultdict
B1=r'(?<![ء-ي])';E1=r'(?![ء-ي])'
SEN=re.compile(r'[.؛\n]')
def sent(s,a,z):
    qa=max(s.rfind(c,0,a) for c in '.؛\n')+1; qe=min([x for x in (s.find(c,z) for c in '.؛\n') if x>=0] or [len(s)]); return qa,min(qe+1,len(s))
OKW=re.compile('^(?:كان|كذا|كذل|فهو|وهو|ايضا|اذا|هذا|هذه|ذلك|قال|يقال)')
def der(w,r): return len(w)>2 and derived(w,r) and not OKW.match(w)
def subj(s,pos,r,far=170):
    lo=max(0,pos-far); qa=sent(s,pos,pos)[0]
    hs=[h.span('h') for h in HD.finditer(s,max(0,qa-1),pos) if der(h['h'],r)]
    if hs: return hs[-1],'head'
    d=[x.span() for x in re.finditer(W,s[qa:pos]) if der(x.group(),r)]
    if d: return (qa+d[0][0],qa+d[0][1]) if len(d)<3 else (qa+d[-1][0],qa+d[-1][1]),'near'
    hs=[h.span('h') for h in HD.finditer(s,lo,pos) if der(h['h'],r)]
    if hs: return hs[-1],'prev'
    return None,''
LST='(?P<l>'+W+'(?:'+G+'،?'+G+'(?:'+QUAL[3:-2]+')?'+G+'،?'+G+'[ ]?و'+W+r'){0,6})'
PL=re.compile(B1+r'(?:و|ف)?(?:الجمع|جمعه|جمعها|يجمع'+S+'علي|تجمع'+S+'علي|الجميع|جمع'+S+'الجمع|(?<=[ (،])ج)'+G+'[:،]?'+G+'(?:علي'+S+')?(?P<rest>[^.؛:]{3,120})')
VAR=re.compile(B1+r'(?P<k>(?:و|ف)?(?:هي|هو|هما|كله|كلها)?'+S+'?(?:لغة|لغية)(?:'+S+'(?:رديئة|ضعيفة|قليلة|قبيحة|جيدة|صحيحة|اخري|مشهورة|شاذة|نادرة|عالية|يمانية|فصيحة))?'+S+'في)'+G+'(?P<x>ال'+W+'|'+W+')'+G+'(?=[.،؛:)]|$|'+S+'(?:و|عن|ف|حكا|قال))')
DUAL=re.compile(r'(?:^|[.،؛:]'+G+r'|(?:يقال|تقول)'+G+':?'+G+')'+G+'(?P<a>'+W+')'+G+'(?:،'+G+')?و(?P<b>'+W+')'+G+'(?:بالفتح|بالضم|بالكسر)?'+G+'[:،]?'+G+'لغتان')
BAB=re.compile(B1+'(?P<k>(?:و)?(?:هو'+S+')?(?:من'+S+'(?:باب|بابي)|(?:و)?بابه|(?:و)?بابهما)'+S+'(?P<x>'+W+'(?:'+S+'و'+W+')?))')
SAR=re.compile(B1+'(?P<v>'+W+')'+G+'(?P<mid>(?:'+W+G+'){0,3}?)'+G+'،?'+G+'(?P<i>[يت]'+W+')'+S+'(?P<m>'+W+')')
FEM=re.compile(B1+'(?:و)?(?:الانثي|انثاه|مؤنثه|مونثه|تانيثه|المراة|والانثي)'+G+'[:،]?'+G+'(?:منه'+G+')?(?P<x>'+W+')'+G+'(?=[.،؛:)]|$)')
DIM=re.compile(B1+'(?:و|ف)?(?:تصغيره|تصغيرها|يصغر'+S+'علي|تصغر'+S+'علي|التصغير)'+G+'[:،]?'+G+'(?P<x>'+W+')')
DIM2=re.compile(B1+'(?P<x>'+W+')'+G+'[:،]?'+G+'(?:(?:و|ف)?(?:هو|هي|كانه|كانها)'+S+')?(?:تصغير|مصغر)'+S+'(?P<h>'+W+')')
MATH=re.compile(B1+'(?P<k>(?:و|ف)?(?:في|من)?'+S+'?(?:المثل|امثالهم|امثال'+S+'العرب|مثل'+S+'للعرب|الامثال)(?:'+S+'(?:السائر|ايضا|المضروب|الساير|في[^:«"]{0,40}|يضرب[^:«"]{0,40}|من[^:«"]{0,30}))?)'+G+'[:،]?\\s*(?:قولهم)?\\s*[:،]?\\s*(?P<o>[«"“(]*)')
LANG={'فارسي':'الفارسية','فارسية':'الفارسية','بالفارسية':'الفارسية','اعجمي':'أعجمي','اعجمية':'أعجمي','رومي':'الرومية','رومية':'الرومية','بالرومية':'الرومية','حبشية':'الحبشية','بالحبشية':'الحبشية','نبطي':'النبطية','نبطية':'النبطية','بالنبطية':'النبطية','سريانية':'السريانية','بالسريانية':'السريانية','عبرانية':'العبرانية','بالعبرانية':'العبرانية','هندية':'الهندية','هندي':'الهندية','يونانية':'اليونانية','بربرية':'البربرية','قبطية':'القبطية','دخيل':'دخيل','مولد':'مولَّد','مولدة':'مولَّد'}
ORI=re.compile(B1+'(?P<k>(?:و|ف)?(?:هو'+S+'|هي'+S+'|كانه'+S+'|اصله'+S+'|قيل'+S+'|لفظة'+S+'|كلمة'+S+'|اسم'+S+'){0,2}(?:فارسي|فارسية|اعجمي|اعجمية|رومي|رومية|حبشية|نبطي|نبطية|سريانية|عبرانية|هندية|يونانية|بربرية|قبطية|دخيل|مولد|مولدة|معرب|معربة|تعريب|ب?الفارسية|بالرومية|بالحبشية|بالنبطية|بالسريانية|بالعبرانية)(?:'+S+'(?:معرب|معربة|دخيل|دخيلة))?)'+E1+'(?:'+S+'(?P<x>'+W+'))?')
PLACE=set('موضع موضعان مواضع ع بلد بلدة ة د مدينة قرية جبل جبلان جبيل جبال واد اودية ماء ماءة بئر حصن كورة ناحية هضبة هضاب ارض رملة جزيرة نهر محلة قلعة صقع اطم مخلاف مويهة قنة ثنية شعب روضة بليدة قصر'.split())
PERS=set('قبيلة حي بطن بطين ابو رجل امراة صحابي صحابية محدث محدثة تابعي شاعر ملك نبي علم فرس'.split())
PLANT=set('نبت نبات شجر شجرة شجيرة بقلة بقل عشب عشبة حشيشة نبتة ثمر ثمرة ريحان'.split())
ANIM=set('طائر طوير طوائر دويبة دابة سمكة سمك حية الطائر حشرة طير دويبات'.split())
CAT={**{x:'place' for x in PLACE},**{x:'name' for x in PERS},**{x:'plant' for x in PLANT},**{x:'animal' for x in ANIM}}
KD=re.compile('^'+G+'(?:(?:اسم|ضرب|نوع|جنس|صنف|من)'+S+'(?:من'+S+')?)*(?:ال)?(?P<c>'+W+')')
ERR=re.compile(B1+'(?P<k>(?:و)?(?:لا'+S+'(?:تقل|يقال|تقول)|العامة'+S+'(?:تقول|تقوله|يقولون|تسميه|تفتح|تكسر|تضم|تشدده|تخففه|تلحن)|لحن'+S+'العامة|(?:و)?تقوله'+S+'العامة|قول'+S+'العامة))'+G+'[:،]?'+G+'(?P<x>'+W+')?')
ITB=re.compile('(?P<a>'+W+')'+G+'(?P<b>'+W+')'+G+'[:،]?'+G+'(?:على'+S+'|علي'+S+')?(?P<k>(?:ال)?اتباع)'+E1+'(?:'+S+'له)?')
MAJ=re.compile(B1+'(?P<k>(?:و)?من'+S+'المجاز)'+G+'[:،]?')
SAID=re.compile(B1+'(?P<k>(?:و|ف)?(?:هو|هي|هذا|ذلك|كل'+S+'ذلك|كله|كلها|كلاهما|هما)'+S+'(?:من'+S+'(?:باب'+S+')?|علي'+S+')?(?:ال)?مجاز(?:ا|ات)?)'+E1)
OPEN=[None]      # the entry of أساس whose figurative part is open
FRQ=re.compile(B1+'(?P<k>(?:و)?(?:الفرق|فرق|وفرقوا|والفرق)'+S+'بين)'+S+'(?P<a>ال'+W+')'+S+'و(?P<b>ال'+W+')'+E1)
DIS=re.compile(B1+'(?P<k>(?:و|ف)?(?:انكره|انكرها|غلطه|خطاه|غلط'+S+'(?:الجوهري|الليث|ابن'+W+'|صاحب)|وهم'+S+'(?:الجوهري|الليث|ابن|صاحب|المصنف)|هذا'+S+'(?:تصحيف|غلط|خطا|وهم)|تصحيف|هو'+S+'(?:تصحيف|غلط)|صحفه|الصواب))'+E1)
KN=re.compile('^'+G+'(?:اسم'+S+')?(?:ضرب|نوع|جنس|صنف|انواع|ضروب)'+S+'من'+S+'(?:ال)?(?P<c>'+W+')')
VERSE=set()                                       # the paragraphs that are a line of verse
KINDOF={}                                         # what the books say a thing is: الحمض: نبت, so that a ضرب من الحمض is a plant too
def kindof(k):
    c=Counter()
    for rec in pickle.load(open(f'P{k}.pkl','rb')):
        s=rec[7]
        for h in HD.finditer(s):
            if der(h['h'],rec[3]):
                w=re.sub('^ال','',h['h']); c[w,'all']+=1; m=KD.match(s[h.end():h.end()+60])
                if m and m['c'] in CAT and CAT[m['c']] in('plant','animal'): c[w,CAT[m['c']]]+=1
    return c
def f(rec):
    i,j,b,r,v,p,t,s=rec; out=[]; M=[None]
    def O(a,z):
        M[0]=M[0] or omap(t); return re.sub(r'\s+',' ',PM.sub('',orig(t,M[0],a,z))).strip(' ،:')
    def add(ty,h,x,qa,qz,how='',lang=None,k=None,cut=230):
        M[0]=M[0] or omap(t)
        a,z=h
        if s[a] in 'وف' and r[0]!=s[a] and derived(s[a+1:z],r): a+=1
        if qz-qa>cut:
            c=max(h[1],k[1] if k else 0,x[1] if x and x[1] else 0)+60
            qz2=s.find(' ',max(c,qa+cut-60)); qz=qz2 if 0<qz2<qz else qz
            while qz-qa>cut+90 and min(h[0],k[0] if k else h[0])-qa>60: 
                n=s.find(' ',qa+1); 
                if n<0 or n>=min(h[0],k[0] if k else h[0]): break
                qa=n
        vp=pageat(rec,M[0][a]); q=O(qa,qz)
        o=dict(t=ty,b=b,r=r,e=i,j=j,v=vp[0],p=vp[1],w=O(a,z).strip('()[] '),x=(O(*x).strip('()[] ') if x else ''),how=how,q=q.strip(' ('),s=(M[0][qa],M[0][qz] if qz<len(M[0]) else len(t)))
        if lang: o['l']=lang
        out.append(o)
    # plurals
    for k in PL.finditer(s):
        vals=[]; o=k.start('rest'); stop=False
        for n,z in enumerate(re.finditer(W+'|،',k['rest'])):
            g=z.group()
            if g=='،': continue
            w=g[1:] if g[0]=='و' and r[0]!='و' or g.startswith('وو') else g
            if der(w,r) and len(vals)<8 and not (vals and g[0]!='و' and '،' not in k['rest'][vals[-1][1]-o:z.start()]): vals.append((o+z.end()-len(w),o+z.end()))
            elif re.match('(?:بالكسر|بالضم|بالفتح|بالتحريك|محركة|ك'+W+'|مثل|و?بضم|و?بفتح)',g): continue
            elif not vals and n<1: break
            else: break
        if not vals: continue
        h,how=subj(s,k.start(),r)
        if not h: continue
        if s[slice(*h)]==s[slice(*vals[0])]: continue
        qa,qz=sent(s,h[0],vals[-1][1]); add('plural',h,None,qa,qz,how,k=k.span()); out[-1]['x']=[O(*a) for a in vals]
    for k in VAR.finditer(s):
        h,how=subj(s,k.start(),r)
        x=s[slice(*k.span('x'))]
        if not h or x in('هذا','ذلك','كل','جميع','قول','باب','بعض','شيء','هذه','السين','الصاد','الحاء','الهاء','العين','الغين','الدال','الذال','الكل','جميع','ما','التاء','الثاء','القاف','الكاف','الزاي','الفتح','الضم','الكسر','الهمز','المهملة','المعجمة','الواو','الياء','الباء'): continue
        if s[h[0]:h[1]].lstrip('و').startswith('ال')!=x.startswith('ال'): continue
        if s[slice(*h)]==x: continue
        qa,qz=sent(s,h[0],k.end()); add('variant',h,k.span('x'),qa,qz,how,k=k.span())
    for k in DUAL.finditer(s):
        a,c=k.span('a'),k.span('b')
        if der(s[slice(*a)],r) and derived(s[slice(*c)],r): qa,qz=sent(s,a[0],k.end()); add('variant',a,c,qa,qz,'dual',k=k.span())
    if b in('misbah','mukhtar'):
        for k in BAB.finditer(s):
            qa=sent(s,k.start(),k.start())[0]; d=[x.span() for x in re.finditer(W,s[max(qa,k.start()-90):k.start()]) if der(x.group(),r)]
            if d and s[k.start('x'):k.start('x')+2]!='ال': o=max(qa,k.start()-90); h=(o+d[0][0],o+d[0][1]); add('bab',h,k.span('x'),qa,sent(s,k.end(),k.end())[1],'near',k=k.span())
    for k in SAR.finditer(s):
        if all(der(k[c],r) for c in 'vim') and k['v'][0] not in 'يت' and not k['v'].startswith('ال'):
            M[0]=M[0] or omap(t); mm=orig(t,M[0],*k.span('m')).strip(); vv=orig(t,M[0],*k.span('v')).strip()
            if mm.endswith(('ً','ًا','ةً')) and not vv.endswith(('ً','ًا')): qa,qz=sent(s,k.start(),k.end()); add('verb',k.span('v'),None,qa,qz,'',k=k.span()); out[-1]['x']=[O(*k.span('i')),O(*k.span('m'))]
    for ty,rx_ in(('feminine',FEM),('diminutive',DIM)):
        for k in rx_.finditer(s):
            if not der(k['x'],r): continue
            h,how=subj(s,k.start(),r)
            if h and s[slice(*h)]!=k['x']: qa,qz=sent(s,h[0],k.end()); add(ty,h,k.span('x'),qa,qz,how,k=k.span())
    for k in DIM2.finditer(s):
        if der(k['x'],r) and der(k['h'],r) and k['x']!=k['h']: qa,qz=sent(s,k.start(),k.end()); add('diminutive',k.span('h'),k.span('x'),qa,qz,'',k=k.span())
    if 'مثل' in s or 'امثال' in s:
        for k in MATH.finditer(s):
            o=k.end(); 
            if not k['o'] and ':' not in k.group(): continue
            cl={'«':'»','"':'"','“':'”','(':')'}.get(k['o'][-1:],None); e=-1
            if cl: e=s.find(cl,o); 
            if e<0 or e-o>160:
                z=re.search(r'[.؛]|(?<![ء-ي])(?:اي|يضرب|يقول|يراد|يقال|معناه|قال|يضربونه|ويروي|وذلك|يعنون|هو|وهو|اصله)(?![ء-ي])|، ?(?:اي|يضرب|و?هو|قال)',s[o:]); e=o+z.start() if z else len(s)
            tx=s[o:e]; wd=re.findall('[ء-ي]+',tx)
            if not 2<=len(wd)<=18 or '...' in tx: continue
            d=[(o+x.start(),o+x.end()) for x in re.finditer(W,tx) if derived(x.group(),r) and len(x.group())>1]
            if not d: continue
            add('proverb',d[0],(o,e),k.start(),sent(s,e,e)[1],'quoted' if cl else 'open',k=k.span())
    for k in ORI.finditer(s):
        kw=re.findall(W,k['k']); L=[LANG[x] for x in kw if x in LANG]
        if not any(x in('معرب','معربة','تعريب','دخيل','مولد','مولدة') or x in LANG for x in kw): continue
        if kw[-1] in('هندي','رومي','اعجمي','فارسي') and len(kw)==1: continue
        h,how=subj(s,k.start(),r)
        if not h or how=='prev': continue
        if how=='near' and k.start()-h[1]>70: continue
        qa,qz=sent(s,h[0],k.end()); src=k.span('x') if k['x'] and kw[-1] in('معرب','معربة','تعريب','بالفارسية','بالرومية','بالنبطية') and k['x'] not in('عن','قال','وقال','وقيل','وهو','وقد','وهي','ايضا','من','وجمعه','والجمع','قاله','ذكره','نقله','كما','و','في','تكلمت','ليس','لا','وليس') else None
        add('origin',h,src,qa,qz,how,L[0] if L else 'معرَّب',k=k.span())
    for h in HD.finditer(s):
        if not der(h['h'],r): continue
        k=KD.match(s[h.end():h.end()+60]); c=CAT.get(k['c']) if k else None
        if not c:
            k=KN.match(s[h.end():h.end()+60]); c=k and (KINDOF.get(k['c']) or KINDOF.get(re.sub('ات$','ة',k['c'])))
        if c:
            if k['c'] in('ارض','ماء','ابو','رجل','امراة','علم','دابة','ثمر','بقل','ملك','شعب','جزيرة','نبي','الطائر','شجر','قصر','بلد','روضة','حية','د','ة','ع') :
                rest=s[h.end():h.end()+70]
                if k['c'] in('ارض','ماء','رجل','امراة','قصر','شعب','روضة','حية','ملك','دابة','نبي','ثمر','بلد') and not re.match(G+'(?:اسم'+S+')'+'|'+G+W+'(?:'+G+'[.،؛]|'+S+'(?:ل|ب)(?:بني|ال)?'+W+'|'+S+'معروف)',rest): continue
            qe=sent(s,h.end(),h.end())[1]; nx=HD.search(s,h.end()); 
            if nx and nx.start()<qe: qe=nx.start()+1
            add(c,h.span('h'),None,h.start('h'),min(qe,h.end()+170),'head'); out[-1]['x']=re.sub('[،.؛(]+$','',O(h.end(),min(qe,h.end()+170))).strip()
    for k in ERR.finditer(s):
        h,how=subj(s,k.start(),r)
        if not h: continue
        if k['x'] and not der(k['x'],r) and 'العامة' not in k['k']: continue
        qa,qz=sent(s,k.start(),k.end()); qa=min(qa,h[0]); add('error',h,k.span('x') if k['x'] and der(k['x'],r) else None,qa,qz,how,k=k.span())
    for k in ITB.finditer(s):
        a,c=s[slice(*k.span('a'))],s[slice(*k.span('b'))]
        if (derived(a,r) or derived(c,r)) and not derived(c,r)==derived(a,r)==True and len(a)>2 and len(c)>2 and c not in('هو','فهو','وهو','على','علي','كانه','وقيل'):
            qa,qz=sent(s,k.start(),k.end()); h,x=(k.span('a'),k.span('b')) if derived(a,r) else (k.span('b'),k.span('a')); add('itba',h,x,qa,qz,'',k=k.span())
    # figurative use. In أساس البلاغة the mark opens a part of the entry that runs to its end; elsewhere it opens a sentence (ومن المجاز: ...) or closes one (... وهو مجاز). A sentence with no word of the root goes on from the one before it
    if r!='جوز' and (b=='asas' or 'مجاز' in s) and (i,j) not in VERSE:
        M[0]=M[0] or omap(t)
        def figures(a,z):
            last=None
            for q in re.finditer(r'[^.؛]+[.؛]?',s[a:z]):
                qa,qz=a+q.start(),a+q.end()
                if '...' in q.group() or '…' in t[M[0][qa]:M[0][min(qz,len(M[0])-1)]]: last=None; continue          # a line of verse is among the examples
                d=[x for x in re.finditer(W,q.group()) if der(x.group(),r)]
                if d: add('figure',(qa+d[0].start(),qa+d[0].end()),None,qa,qz,'',cut=9999); last=qa
                elif last is not None and re.search(W,q.group()):
                    o=out[-1]; o['q']=O(last,qz).strip(' ('); o['s']=(o['s'][0],M[0][qz] if qz<len(M[0]) else len(t))
        opened=None
        for k in MAJ.finditer(s):
            if opened is None or b!='asas':
                z=len(s) if b=='asas' else next((x for x in (s.find(c,k.end()+8) for c in '.؛') if x>=0),len(s))+1
                figures(k.end(),min(z,len(s))); opened=k.start()
        if b=='asas':
            if OPEN[0]==i and opened is None: figures(0,len(s))
            if opened is not None: OPEN[0]=i
        for k in SAID.finditer(s):
            h,how=subj(s,k.start(),r)
            if h and how!='prev': qa,qz=sent(s,h[0],k.end()); add('figure',h,None,qa,max(qz,k.end()),how,k=k.span(),cut=9999)
    for k in FRQ.finditer(s):
        a,c=k.span('a'),k.span('b')
        if der(s[slice(*a)],r) or der(s[slice(*c)],r):
            if not der(s[slice(*a)],r): a,c=c,a
            qa,qz=sent(s,k.start(),k.end()); n=SEN.search(s,qz+3); qz2=n.end() if n else len(s)
            add('shade',a,c,qa,max(qz,min(qz2,qa+330)),'',k=k.span(),cut=380)
    for k in DIS.finditer(s):
        h,how=subj(s,k.start(),r)
        if h: qa,qz=sent(s,k.start(),k.end()); add('dispute',h,None,min(qa,h[0]),qz,how,k=k.span())
    return out
if __name__=='__main__':
    import time; t0=time.time()
    with Pool(4) as p: c=sum(p.map(kindof,range(4)),Counter())
    VERSE.update((v['e'],v['j']) for v in pickle.load(open('verse.pkl','rb')) if v['whole'])
    for (w,k),n in list(c.items()):
        if k!='all' and n>=2 and n>=.4*c[w,'all'] and all(n>c[w,o] for o in('plant','animal') if o!=k): KINDOF[w]=k
    R=run(f); pickle.dump(R,open('more.pkl','wb')); print(len(R),time.time()-t0)
    c=Counter(r['t'] for r in R); u=defaultdict(set); 
    for r in R: u[r['t']].add((r['r'],DIA.sub('',r['w'])))
    for k,n in c.most_common(): print(k,n,len(u[k]),dict(Counter(r['how'] for r in R if r['t']==k)))
