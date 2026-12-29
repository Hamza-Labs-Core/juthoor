from lib import *; from opp import HD,QUAL,PLACE
BAD=set('هما هم هن انت انا نحن كلاهما واحد فاعل مفعول الفاعل المفعول مفعل مفعلة فعل افعل فعال فعيل فعول المصدر الجمع هذا ذلك ما من الذي التي الي علي في عن مع لا قد لم كل اخر معني معناه المعني الاول الثاني غير بعض شيء الشيء هو هي ان انه اي اذا مثل نحو معروف معروفة معروفان م ع د ج جمع واحدة موضع بلد جبل ماء قرية نبت شجر طائر دويبة ارض واد اسم رجل علم كذلك ايضا المعروف الواحد الاسم الفعل بلا قال يقال لغة وكذلك محركة بالضم بالفتح بالكسر الرجل المراة رجلا امراة ومنه قوله قولهم مدينة قبيلة بطن حي ضرب صنف نوع حصن بئر نهر اثنان ثلاثة مفرد مشدد مخفف بالتشديد بالتخفيف اسمان لغتان لغات لغتين شجرة نبات بقلة طعام لعبة داء سمك سمكة ثوب رملة هضبة عين صحابي محدث شاعر فرس كلمة حرف زجر صوت حكاية فلان وفلان ثقة تابعي تابعية صحابية محدثون محدثان اماكن مواضع كورة ناحية معلوم مجهول انتهي هكذا كذا الحديث الاية البيت وقال الواحدة الواحد الجمع والجمع سواء واحدها جمعه'.split())
END=r'(?='+G+r'(?:[.،؛:)\n]|$))'
S0=r'(?:^|[.،؛:]'+G+r'|(?:يقال|تقول|وقيل|غيره)'+G+':?'+G+')'+G
# lists: A وB (وC) (كله|كلاهما) بمعنى / بمعنى واحد / واحد / سواء
IT=W+'(?:'+S+'(?:بالضم|بالفتح|بالكسر))?'
L=re.compile(S0+r'(?P<l>'+W+'(?:'+G+'[،]?'+G+'[ ]?و'+W+r'){1,7})'+G+'،?'+G+r'(?:(?:كله|كلها|كلاهما|كلهن|جميعا|كلتاهما|كل'+S+'ذلك|هما|وهما)'+G+r')?(?P<m>بمعن[يى]'+S+'واحد|بمعن[يى]|واحد|سواء|مترادفان|مترادفة|اي'+S+'واحد)'+END)
# X بمعنى Y
M=re.compile(S0+r'(?:و|ف)?(?P<h>'+W+')'+QUAL.replace('|ك','|ك(?!ال)')+G+'[،:]?'+G+'(?:(?:هو|هي|وهو|يكون|تكون|وقد'+S+'يكون|اي)'+S+')?'+r'بمعن[يى]'+S+'(?P<x>'+W+')'+END)
# X: Y.   one-word gloss
D=re.compile(r'(?:^|[.؛،)]'+G+r')'+G+r'(?:و|ف)?'+G+'(?P<h>'+W+')'+QUAL+G+':'+G+'(?P<x>'+W+')'+r'(?='+G+r'(?:[.؛\n]|$|،'+G+'(?:و|ف)?'+G+W+QUAL+G+':|،'+G+'(?:يقال|قال|وقد|تقول|ومنه)))')
# X اي Y.
Y=re.compile(r'(?<![ء-ي])(?P<h>'+W+')'+G+'،?'+G+'(?:اي)'+S+'(?P<x>'+W+')'+END)
V=json.load(open('vocab.json'))
def f(rec):
    i,j,b,r,v,p,t,s=rec; out=[]; m=None
    def add(ty,h0,h1,x0,x1,a,z,mk=''):
        nonlocal m
        h=s[h0:h1]; x=s[x0:x1]
        if h.startswith(('وال','فال')) or (h[0] in 'وف' and r[0]!=h[0] and derived(h[1:],r)): h0+=1; h=h[1:]
        if x in BAD or h in BAD or len(x)<2 or len(h)<2: return
        if h.startswith('ال')!=x.startswith('ال'): return
        if not derived(h,r): return
        m=m or omap(t); same=derived(x,r)
        w,y=orig(t,m,h0,h1).strip(),orig(t,m,x0,x1).strip()
        if h==x and same: return
        if ty in('gloss','ay','bimana'):
            if (w.endswith(('ً','اً','ًا')) and not y.endswith(('ً','اً','ًا'))) or (h[0]=='ي' and r[0] not in 'يءو' and x[0]!='ي'):
                c=[z for z in re.finditer(W,s[max(0,h0-70):h0]) if derived(z.group(),r)]
                c=[z for z in c if not orig(t,m,max(0,h0-70)+z.start(),max(0,h0-70)+z.end()).strip().endswith(('ً','ًا')) and z.group()[0]!='ي' and not z.group().startswith(('ال','كال'))]
                if not c or re.search('[:؛.]',s[max(0,h0-70)+c[-1].end():h0]): return
                b0=max(0,h0-70); h0,h1=b0+c[-1].start(),b0+c[-1].end(); h=s[h0:h1]
                if h[0] in 'وف' and r[0]!=h[0] and derived(h[1:],r): h0+=1; h=h[1:]
                w=orig(t,m,h0,h1).strip()
            px=re.search('(هما|ها|هم|هن|ه|كم|ك)$',x); ph=re.search('(هما|ها|هم|هن|ه|كم|ك)$',h)
            if (px and not ph) or (ph and not px and h[0]!='ا') : return
            if re.search('لا'+S+'(?:يقال|تقل|تقول|يكون)|غلط|خطا|تصحيف|ليس|ينكر|انكر|لحن',s[max(0,h0-45):h0]): return
        qa=max(s.rfind(c,0,h0) for c in '.؛\n')+1; qa=max(qa,h0-90)
        while qa and s[qa-1] not in ' .؛\n': qa+=1
        qz=min([k for k in (s.find(c,z) for c in '.؛\n') if k>=0] or [len(s)]); qz=min(qz+1,len(s))
        if qz-z>120:
            qz=s.rfind(' ',z,z+120); qz=qz if qz>0 else z
        vp=pageat(rec,m[h0])
        out.append(dict(t=ty,b=b,r=r,e=i,j=j,v=vp[0],p=vp[1],w=w,x=y,same=same,mk=mk,q=PM.sub('',orig(t,m,qa,qz)).strip(' ،'),s=(m[h0],m[z] if z<len(m) else len(t))))
    if 'معن' in s or 'واحد' in s or 'سواء' in s or 'مترادف' in s:
        for k in L.finditer(s):
            its=[]; o=k.start('l')
            for n,z in enumerate(re.finditer(W,k['l'])):
                a,e=o+z.start(),o+z.end(); g=z.group()
                if g in('بالضم','بالفتح','بالكسر'): continue
                if n: 
                    if g[0]!='و': its=[]; break
                    a+=1
                elif g[0]=='و' and (r[0]!='و' or g.startswith('وال')): a+=1
                its.append((a,e))
            b0=s[k.start()] if k.start()<len(s) else ''
            if b0=='،' and s[k.start('l')]!='و': its=[]
            if re.search('بمعن[يى]'+G+'$',s[max(0,k.start()-8):k.start()]): its=[]
            if k['m'].startswith('بمعن') and 'واحد' not in k['m'] and re.match(G+':',s[k.end():]): its=[]
            if re.search('لا'+S+'(?:يقال|يكون)|غلط|خطا|ليس',s[max(0,k.start()-30):k.start('l')]): its=[]
            if any(V.get(s[a:e],0)<3 and V.get('و'+s[a:e],0)>15 for a,e in its): its=[]
            if len({s[a:e].startswith('ال') for a,e in its})>1 or len({bool(re.search('(ها|هم|ه|كم|ك)$',s[a:e])) for a,e in its})>1: its=[]
            hs=[x for x in its if derived(s[slice(*x)],r)]
            if len(its)>=4 and len(its)%2==0 and len(hs)==2 and abs(its.index(hs[0])-its.index(hs[1]))==1 and its.index(min(hs))%2==0: its=hs
            for h in hs[:1] if len(hs)==len(its) else hs:
                for x in its:
                    if x!=h: add('list',*h,*x,k.start(),k.end(),k['m'])
        for k in M.finditer(s): add('bimana',*k.span('h'),*k.span('x'),k.start(),k.end())
    for k in D.finditer(s): add('gloss',*k.span('h'),*k.span('x'),k.start(),k.end())
    if 'اي' in s:
        for k in Y.finditer(s): add('ay',*k.span('h'),*k.span('x'),k.start(),k.end())
    return out
if __name__=='__main__':
    R=run(f); 
    for x in R: x['t']+=('=' if x['same'] else '')
    pickle.dump(R,open('syn.pkl','wb')); print(len(R),len({(r['r'],DIA.sub('',r['w'])) for r in R}))
