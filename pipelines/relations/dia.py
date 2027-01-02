from lib import *; from collections import Counter,defaultdict
def T(name,kind,*pats): return (name,kind,pats)
TR=[T('قريش','tribe','قريش','قرشية'),T('تميم','tribe','بني تميم','بنو تميم','تميمية','تميم','التميميون','التميميين'),T('هذيل','tribe','هذيل','هذلية','بني هذيل'),
T('طيئ','tribe','بني طي','طيىء','طييء','طيء','طيئ','طي','طائية'),T('أهل الحجاز','region','اهل الحجاز','الحجاز','حجازية','الحجازيون','الحجازيين','الحجازية'),T('أهل اليمن','region','اهل اليمن','اليمن','يمانية','يمنية','اليمانية','اليمانيين','اليمانيون'),
T('حمير','tribe','حمير','حميرية','اهل حمير'),T('أسد','tribe','بني اسد','بنو اسد','اسدية','اسد'),T('قيس','tribe','قيس','قيسية','بني قيس'),T('عقيل','tribe','بني عقيل','بنو عقيل','عقيل','عقيلية'),T('ربيعة','tribe','ربيعة','ربعية'),
T('بكر بن وائل','tribe','بكر بن وائل','بني بكر','بكر ابن وائل'),T('عبد القيس','tribe','عبد القيس'),T('أهل عمان','region','اهل عمان','عمان','عمانية','ازد عمان'),T('كلب','tribe','بني كلب','كلب بن وبرة','كلبية'),T('كنانة','tribe','كنانة','بني كنانة'),
T('سليم','tribe','بني سليم','بنو سليم','سليم'),T('هوازن','tribe','هوازن','عليا هوازن','عجز هوازن'),T('ثقيف','tribe','ثقيف'),T('خثعم','tribe','خثعم'),T('بلحارث بن كعب','tribe','بلحارث بن كعب','بلحرث بن كعب','بني الحارث بن كعب','بلحارث ابن كعب','بني الحرث بن كعب'),
T('الأزد','tribe','ازد شنوءة','ازد السراة','الازد','ازدية','ازد'),T('أهل نجد','region','اهل نجد','نجد','نجدية','النجديين'),T('أهل العالية','region','اهل العالية','العالية','عالية','عالية نجد'),T('الأنصار','tribe','الانصار'),T('أهل المدينة','region','اهل المدينة','مدنية'),T('أهل مكة','region','اهل مكة','مكية'),
T('بنو سعد','tribe','بني سعد','بنو سعد','سعدية'),T('بنو عامر','tribe','بني عامر','بنو عامر','عامر بن صعصعة','عامرية'),T('باهلة','tribe','باهلة'),T('غني','tribe','غني'),T('ضبة','tribe','بني ضبة','ضبة'),T('عذرة','tribe','بني عذرة','عذرة'),T('قضاعة','tribe','قضاعة','قضاعية'),T('خزاعة','tribe','خزاعة'),T('همدان','tribe','همدان','همدانية'),
T('نمير','tribe','بني نمير','نمير'),T('كلاب','tribe','بني كلاب','بنو كلاب','كلابية'),T('فزارة','tribe','فزارة','بني فزارة'),T('غطفان','tribe','غطفان'),T('أهل هجر','region','اهل هجر','هجر'),T('أهل اليمامة','region','اهل اليمامة','اليمامة'),T('أهل البحرين','region','اهل البحرين','البحرين','بحرانية'),
T('أهل الشام','region','اهل الشام','الشام','شامية','الشاميين'),T('أهل مصر','region','اهل مصر','مصر','مصرية','المصريين'),T('أهل العراق','region','اهل العراق','العراق','عراقية'),T('أهل السواد','region','اهل السواد','السواد','سوادية'),T('أهل البصرة','region','اهل البصرة','البصرة','بصرية'),T('أهل الكوفة','region','اهل الكوفة','الكوفة'),T('أهل الجزيرة','region','اهل الجزيرة','الجزيرة'),
T('أهل الشحر','region','اهل الشحر','الشحر','شحرية'),T('أهل حضرموت','region','اهل حضرموت','حضرموت','حضرمية'),T('كندة','tribe','كندة'),T('لخم','tribe','لخم'),T('جذام','tribe','جذام'),T('مهرة','tribe','مهرة','مهرية'),T('تغلب','tribe','تغلب','بني تغلب'),T('خولان','tribe','خولان'),T('مراد','tribe','مراد'),T('مذحج','tribe','مذحج'),T('بلعنبر','tribe','بلعنبر','بني العنبر'),T('طهية','tribe','طهية'),T('قشير','tribe','بني قشير','قشير'),T('جعدة','tribe','بني جعدة','جعدة'),T('دبير','tribe','بني دبير','دبيرية'),T('فقعس','tribe','بني فقعس'),T('يربوع','tribe','بني يربوع'),T('أهل السراة','region','اهل السراة','السراة'),T('مضر','tribe','مضر','مضرية'),T('إياد','tribe','اياد'),T('عك','tribe','عك'),T('سفلى مضر','tribe','سفلي مضر'),T('الرباب','tribe','الرباب'),T('أهل الغور','region','اهل الغور','الغور'),T('أهل تهامة','region','اهل تهامة','تهامة'),T('بنو دارم','tribe','بني دارم'),T('بنو ضبيعة','tribe','بني ضبيعة'),T('بنو تيم','tribe','بني تيم'),T('أهل زبيد','region','اهل زبيد','زبيد'),T('بنو كعب','tribe','بني كعب'),T('مزينة','tribe','مزينة'),T('جهينة','tribe','جهينة'),T('بلي','tribe','بلي'),T('بنو نهد','tribe','نهد','بني نهد'),T('جرم','tribe','جرم'),T('أهل المغرب','region','اهل المغرب','المغرب','مغربية'),T('أهل البادية','region','اهل البادية','البادية'),T('أهل الطائف','region','اهل الطائف','الطائف'),T('أهل نجران','region','اهل نجران','نجران')]
P2=sorted([(p,n,k) for n,k,ps in TR for p in ps],key=lambda x:-len(x[0])); NAME={p:(n,k) for p,n,k in P2}
TA='(?:'+'|'.join(p for p,_,_ in P2)+')'; TL='(?P<T>'+TA+'(?:'+S+'و(?:ل)?'+TA+')*)'
ADJ='(?P<T>(?:يمانية|يمنية|حجازية|تميمية|هذلية|طائية|حميرية|اسدية|قيسية|ازدية|نجدية|شامية|مصرية|عراقية|سوادية|شحرية|حضرمية|عقيلية|عامرية|كلابية|عمانية|بحرانية|قرشية|كلبية|قضاعية|مدنية|مكية|مغربية|بصرية|مهرية|دبيرية|سعدية|عالية)(?:'+S+'و(?:يمانية|حجازية|تميمية|هذلية|شامية))?)'
E1=r'(?![ء-ي])'; B1=r'(?<![ء-ي])'
VB='(?:يقولون|تقول|يقول|يقولونه|تقوله|يقوله|يسمون|تسمي|يسمي|يسمونه|يسمونها|تسميه|تسميها|يدعون|تدعو|يجعلون|تجعل|تبدل|يبدلون|يذكرون|تذكر|يونثون|يؤنثون|تونث|تؤنث|يكسرون|تكسر|يفتحون|تفتح|يضمون|تضم|يهمزون|تهمز|لا يهمزون|لا تهمز|يخففون|تخفف|يثقلون|يشددون|يستعملون|تستعمل|يقلبون|تقلب|يعنون|ينطقون|يحذفون|يثبتون|يعربون|ينصبون|يرفعون|يصرفون|يوثرون|يختارون|يتكلمون|يحركون|يسكنون|يدغمون|يظهرون)'
PT=[('lugha',re.compile(B1+'(?:و|ف)?(?:هي'+S+'|هو'+S+'|ذلك'+S+'|علي'+S+'|في'+S+')?(?:ب|ك|ل)?(?:لغة|لغه|لغية|لغات|لسان|كلام)'+S+'(?:بعض'+S+'|عامة'+S+'|سائر'+S+'|جميع'+S+')?(?:ل)?'+TL+E1)),
('adj',re.compile(B1+'(?:لغة|لغه|لغية|كلمة|لفظة)'+S+'(?:[ء-ي]+'+S+')?'+ADJ+E1)),
('say',re.compile(B1+'(?:و|ف)?(?:اما'+S+'|بعض'+S+'|عامة'+S+')?'+TL+S+'(?:قد'+S+'|كلهم'+S+'|لا'+S+'|فانهم'+S+'|فيما'+S+W+S+')?'+VB+E1)),
('say2',re.compile(B1+'(?:يقوله|يقولها|يسميه|يسميها|تسميه|تسميها|يقول|تقول|يستعمله|يستعملها|سمعتها من|سمعته من|سمعت بعض)'+S+'(?:ه'+S+'|بعض'+S+'|عامة'+S+'|ذلك'+S+')?'+TL+E1)),
('at',re.compile(B1+'(?:و)?عند'+S+'(?P<T>اهل'+S+'(?:الحجاز|اليمن|نجد|العراق|الشام|المدينة|مكة|البصرة|السواد|مصر|عمان|البحرين|اليمامة|الجزيرة|الكوفة|العالية))'+E1))]
# A tribe or a country that is not among the spellings above is told by the books: a word that they call a tribe (عكل: قبيلة), or a land, or what stands after أهل or بني
TRIBE={}
KIND={}                                           # word: tribe or region, filled from all the books before the search
IS=re.compile(r'(?<![ء-ي])(?:(?:و)?(?:بنو|بني|بنوا|اهل) )?(?P<h>[ء-ي]{3,})[ ()،:.]*(?:بالضم|بالفتح|بالكسر|محركة|بالتحريك|ك[ء-ي]+|مصغرا|ايضا|هو|هي|وهو|وهي|وهم|اسم|ابن [ء-ي]+|بن [ء-ي]+|[ ()،:])*(?P<k>قبيلة|ابو قبيلة|ابو حي|ابو بطن|بطن من|بطن|حي من|حي|قبيل من|بلد|بلدة|مدينة|اقليم|بلاد|كورة|ناحية|قرية|مخلاف)(?![ء-ي])')
def kinds(k):
    c=Counter()
    for rec in pickle.load(open(f'P{k}.pkl','rb')):
        for w in rec[7].split(): c[w,'seen']+=1
        for m in IS.finditer(rec[7]):
            h=m['h'][1:] if m['h'][0]=='و' and rec[3][0]!='و' else m['h']
            if derived(h,rec[3]): c[re.sub('ه$','ة',h),'tribe' if re.search('قبيل|حي|بطن',m['k']) else 'region']+=1
    return c
ONE='(?:(?:اهل|بني|بنو)'+S+W+'|'+W+')'; ANY='(?P<T>'+ONE+'(?:'+S+'و(?:ل)?'+ONE+')*)'
PT+=[('lugha',re.compile(B1+'(?:و|ف)?(?:هي'+S+'|هو'+S+'|ذلك'+S+'|علي'+S+'|في'+S+')?(?:ب|ك|ل)?(?:لغة|لغه|لغية|لغات|لسان|كلام)'+S+'(?:بعض'+S+'|عامة'+S+'|سائر'+S+'|جميع'+S+')?(?:ل)?'+ANY+E1)),
('say',re.compile(B1+'(?:و|ف)?(?:اما'+S+'|بعض'+S+'|عامة'+S+')?(?P<T>(?:اهل|بني|بنو)'+S+W+')'+S+'(?:قد'+S+'|كلهم'+S+'|لا'+S+')?'+VB+E1))]
RULED=[x for _,x in PT[-2:]]
NOT=re.compile('اهل'+S+'(?:اللغة|العلم|العربية|النحو|الكتاب|الحديث|التفسير|القران|الادب|الراي|السنة|النظر|الجنة|النار|التاويل|الفقه|الصناعة|الاسلام|الجاهلية|الشرك|اللسان|المعرفة|الاخبار|الكلام|الشعر|الفصاحة|الفن|القبلة|ذلك|ديوان|الامصار|الدار|البيت|الارض|الزمان|الدنيا)|(?:بني|بنو)'+S+'(?:ادم|فلان)|(?:ال)?(?:عرب|عجم|ناس|قوم|حي|قبيلة)(?![ء-ي])')
def ruled(T,t,m,at,ty,said,own,after):
    "names by rule, as the book writes them"
    out=[]
    for i,x in enumerate(re.finditer(ONE,T)):
        g=x.group(); a,z=at+x.start(),at+x.end()
        if not i and g[0]=='و' and ' ' not in g and not TRIBE.get(g): return out          # "وهي لغة، وعذرة الجارية": another sentence, and no name
        if i and g[0]=='و' and ' ' not in g or i and re.match('و(?:ل)?(?:اهل|بني|بنو)',g): a+=1; g=g[1:]
        if ' ' not in g and g[0]=='و' and not TRIBE.get(g): a+=1; g=g[1:]
        if not g: continue
        w=g.split(); h=w[-1].strip('()[]«»"“”*')
        if h in NAME and NAME[h][1]=='tribe':
            if NAME[h] not in out: out.append(NAME[h])
            continue
        if NOT.match(g): return out
        if len(w)==2: k='region' if w[0]=='اهل' else 'tribe'; ok=ty=='lugha' or KIND.get(h) or KIND.get('ال'+h)
        else: k='tribe'; ok=len(h)>2 and TRIBE.get(h) and not re.search('كلام|لغات',said) and h not in('السكون','الفتح','الضم','الكسر','القصر','المد','التخفيف','التشديد') and not (own(h) and own(after))      # كلام جشيب is rough speech, لغة السكون tells of a vowel, في لغة رحب رحبا is the verb
        if not ok: 
            if not out: return out
            break
        s=re.sub(r'\s+',' ',DIA.sub('',PM.sub('',orig(t,m,a,z)))); s=re.sub(r'[()\[\]«»"،:*]','',s).strip(); s=re.sub('^بني ','بنو ',s)
        if (s,k) not in out: out.append((s,k))
    return out
SPLIT=re.compile(TA)
def f(rec):
    i,j,b,r,v,p,t,s=rec; out=[]; m=None; used=[]
    if not re.search('لغ|اهل|كلام|لسان|تقول|يقول|عند|يسم|تسم',s): return out
    for ty,rx_ in PT:
        for k in rx_.finditer(s):
            if any(a<k.end() and k.start()<z for a,z in used): continue
            if ty=='lugha' and re.match('[وف]?(?:لسان|كلام)',k.group().strip()) and ('حمير' not in k['T'] and 'لسان' in k.group()): continue
            names=[]
            for x in re.finditer(TA,k['T']):
                n=NAME.get(x.group()); 
                if n and n not in names: names.append(n)
            if rx_ in RULED: m=m or omap(t); names=ruled(k['T'],t,m,k.start('T'),ty,s[k.start():k.start('T')],lambda h:derived(h,r),(re.match(W,s[k.end():].lstrip(' ،:()')) or [''])[0])
            if not names: continue
            if ty=='say' and re.search('بين'+S+'$',s[max(0,k.start()-6):k.start()]): continue          # a road between اليمامة and الكوفة that is called so
            if ' ' not in k['T'].strip() and (ty in('say','say2') and derived(k['T'],r) or k['T'][-1]=='ي' and re.search('\u064e[^ي\u064b-\u0652]?\u0649',orig(t,m:=m or omap(t),*k.span('T')))): continue          # تقول غني بالمكان is the verb of the entry, and بلى is no tribe
            qa=max(s.rfind(c,0,k.start()) for c in '.؛\n')+1; qe=min([x for x in (s.find(c,k.end()) for c in '.؛\n') if x>=0] or [len(s)])
            pre=[(x.start()+qa,x.end()+qa) for x in re.finditer(W,s[qa:k.start()]) if derived(x.group(),r) and len(x.group())>2]
            post=[(x.start()+k.end(),x.end()+k.end()) for x in re.finditer(W,s[k.end():min(qe,k.end()+110)]) if derived(x.group(),r) and len(x.group())>2]
            if ty=='say': ws=post[:2] or pre[-1:]
            else: ws=pre[-1:] or post[:1]
            how='same'
            if not ws and qa>0:
                q2=max(s.rfind(c,0,qa-1) for c in '.؛\n')+1
                pre=[(x.start()+q2,x.end()+q2) for x in re.finditer(W,s[q2:qa]) if derived(x.group(),r) and len(x.group())>2]
                ws=pre[-1:]; how='prev'; 
                if ws: qa=q2
            if not ws and ty in('lugha','adj'): ws=[k.span()]; how='none'          # the book says whose speech it is, and no word near it is the root's: kept as the book has it
            if not ws: continue
            if ty=='at' and re.search('منصوب|المصدر|الظرف|البصريين|الكوفيين|النحو|مرفوع|الحال|الحديث|المحدثين',s[qa:qe]) and re.search('البصرة|الكوفة',k['T']): continue
            if ty=='say2' and re.search('كذلك'+S+'$',s[max(0,k.start()-8):k.start()]): continue
            nm=None
            if ty in('say','say2') and re.search('يسم|تسم|يدعو|تدعو',k.group()):
                z=re.match('(?:ه|ها)?'+G+'[:،]?'+G+'(?:ايضا'+S+')?((?:(?!وقال|قال|وهو|وهي|في |من )'+W+S+'){0,2}(?!وقال|قال)'+W+')'+G+'(?=[.،؛:)]|$)',s[k.end():])
                if z: nm=(k.end()+z.start(1),k.end()+z.end(1))
            used.append(k.span()); lo=max(qa,min(ws[0][0],k.start())-110)
            while lo>qa and s[lo-1]!=' ': lo+=1
            hi=min(qe+1,len(s)); 
            if hi-max(k.end(),ws[-1][1])>150: hi=s.rfind(' ',0,max(k.end(),ws[-1][1])+150)
            m=m or omap(t); vp=pageat(rec,m[ws[0][0]]); O=lambda a,z:PM.sub('',orig(t,m,a,z)).strip(' ،:')
            neg=bool(re.search('(?:ليس|لا'+S+'اعرف|انكر|غلط|خطا|لا'+S+'يصح)[^،]{0,25}$',s[max(0,k.start()-35):k.start()]))
            if neg: continue
            out.append(dict(t=ty,b=b,r=r,e=i,j=j,v=vp[0],p=vp[1],w=O(*ws[0]) if how!='none' else '',name=O(*nm) if nm else '',ws=[O(*x) for x in ws],T=names,how=how,mk=O(*k.span()),x='+'.join(n for n,_ in names),q=O(lo,hi),s=(m[lo],m[hi] if hi<len(m) else len(t))))
    return out
if __name__=='__main__':
    with Pool(4) as p: c=sum(p.map(kinds,range(4)),Counter())
    for (w,k),n in list(c.items()):
        if k=='seen': continue
        if n>=c[w,'region' if k=='tribe' else 'tribe'] and not (k=='region' and n==c[w,'tribe']): KIND[w]=k
        if k=='tribe' and n>=2 and n>=.02*c[w,'seen']: TRIBE[w]=n
    R=run(f); sp=defaultdict(Counter); key=lambda n:n.translate(str.maketrans('أإآٱىة','اااايه'))
    for r in R:
        for n,_ in r['T']: sp[key(n)][n]+=1
    for r in R: r['T']=[(sp[key(n)].most_common(1)[0][0],k) for n,k in r['T']]
    # one people, one name: بنو ضبة and ضبة, أهل جوف and أهل الجوف. And a name that stands once or twice, a letter away from one that stands at least twenty times as often, is a slip of the print: أهل الحجار
    c=Counter((n,k) for r in R for n,k in r['T']); core=lambda n:re.sub('^(?:بنو|بني|اهل) (?:ال)?','',key(n)); by=defaultdict(list)
    for n,k in c: by[k,core(n)].append((n,k))
    to={x:max(l,key=lambda y:(c[y],y)) for l in by.values() for x in l}
    def near(a,b): return a!=b and abs(len(a)-len(b))<2 and any(a[:i]==b[:i] and (a[i+1:]==b[i+1:] or a[i:]==b[i+1:] or a[i+1:]==b[i:]) for i in range(min(len(a),len(b))+1))
    for x in c:
        if c[x]<3:
            l=[y for y in c if y[1]==x[1] and c[y]>=20*c[x] and near(key(y[0]),key(x[0]))]
            if len(l)==1: to[x]=l[0]
    print('one name',{a[0]:b[0] for a,b in to.items() if a!=b})
    for r in R: r['T']=list(dict.fromkeys(to[tuple(x)] for x in r['T']))
    for r in R: r['x']='+'.join(n for n,_ in r['T'])
    pickle.dump(R,open('dia.pkl','wb')); print(len(R),len({r['r'] for r in R}),Counter(r['t'] for r in R),Counter(r['how'] for r in R))
    c=Counter(n for r in R for n,_ in r['T']); print(c.most_common())
    print('named',sum(bool(r['name']) for r in R)); random.seed(13)
    for r in random.sample([r for r in R if r['name']],25): print(r['r'],'|',r['w'],'|',r['x'],'|',r['name'],'|',DIA.sub('',r['q'])[:140])
