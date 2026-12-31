from lib import *
import unicodedata
from collections import defaultdict
def sk(w):
    w=w.replace('\u0640',''); w=re.sub('و\u0670','',w); w=re.sub('ى\u0670(?=[\u064b-\u0652]*[\u0621-\u064a])','',w)
    w=unicodedata.normalize('NFD',w); w=re.sub('[^\u0621-\u064aٱ]','',w)
    return re.sub('[اأإآءئؤٱ]','',w.replace('ى','ي').replace('ة','ه')) or '~'
QW=[]  # (sk,s,v,word index in verse, printed word)
A=json.load(open('quran.json'))
for s,v,t in A:
    i=0
    for w in t.split():
        i+=1
        m=re.match('(يَٰٓ?)(.+)',w)
        if m and re.search('[ء-يٱ]',m[2]) and len(re.sub('[^ء-يٱ]','',m[2]))>1: QW.append(('ي',s,v,i,m[1])); QW.append((sk(m[2]),s,v,i,m[2]))
        else: QW.append((sk(w),s,v,i,w))
IDX=defaultdict(list)
for i in range(len(QW)-1): IDX[QW[i][0],QW[i+1][0]].append(i)
VK={}
for i,x in enumerate(QW): VK.setdefault((x[1],x[2]),i)
INTRO=re.compile(r'(?:قوله|قال الله|وقوله|تعالى|تعالي|عز وجل|جل وعز|سبحانه|التنزيل|جل ثناؤه|جل ذكره|قرئ|وقري|قراءة|قرا|وقرا|تبارك|القران|﴿|\()[^.؛]{0,45}$')
SUR='الفاتحة البقرة آل_عمران النساء المائدة الأنعام الأعراف الأنفال التوبة يونس هود يوسف الرعد إبراهيم الحجر النحل الإسراء الكهف مريم طه الأنبياء الحج المؤمنون النور الفرقان الشعراء النمل القصص العنكبوت الروم لقمان السجدة الأحزاب سبأ فاطر يس الصافات ص الزمر غافر فصلت الشورى الزخرف الدخان الجاثية الأحقاف محمد الفتح الحجرات ق الذاريات الطور النجم القمر الرحمن الواقعة الحديد المجادلة الحشر الممتحنة الصف الجمعة المنافقون التغابن الطلاق التحريم الملك القلم الحاقة المعارج نوح الجن المزمل المدثر القيامة الإنسان المرسلات النبأ النازعات عبس التكوير الانفطار المطففين الانشقاق البروج الطارق الأعلى الغاشية الفجر البلد الشمس الليل الضحى الشرح التين العلق القدر البينة الزلزلة العاديات القارعة التكاثر العصر الهمزة الفيل قريش الماعون الكوثر الكافرون النصر المسد الإخلاص الفلق الناس'.split()
SN={re.sub('[إأآ]','ا',x.replace('_',' ')).replace('ى','ي'):i+1 for i,x in enumerate(SUR)}
SN.update({'براءة':9,'بني اسرائيل':17,'المومن':40,'الدهر':76,'حم السجدة':41,'المومنون':23,'الملائكة':35,'الانشراح':94,'النبا':78,'سبا':34,'المدثر':74,'الم السجدة':32,'السجدة':32,'النساء':4,'تبت':111,'اقرا':96,'عم':78,'نون':68,'القتال':47,'الاسراء':17})
AD=str.maketrans('٠١٢٣٤٥٦٧٨٩','0123456789')
REFR=re.compile(r'[\[(]?(?:سورة )?([ء-ي]+(?: [ء-ي]+)?)(?:[،,]? ?(?:الاية|اية))? ?[:/]? ?([0-9٠-٩]{1,3})')
def f(rec):
    i,j,b,r,v,p,t,s=rec; out=[]
    toks=[(m.group(),m.start(),m.end()) for m in re.finditer('[ء-ي]+',s)]
    if len(toks)<2: return out
    # need original letters (alif forms irrelevant)
    S=[sk(x[0]) for x in toks]
    k=0; m=None
    while k<len(S)-1:
        c=IDX.get((S[k],S[k+1]))
        if not c: k+=1; continue
        best=2; hits=[]
        for q in c:
            n=2
            while k+n<len(S) and q+n<len(QW) and S[k+n]==QW[q+n][0]: n+=1
            if n>best: best=n; hits=[q]
            elif n==best: hits.append(q)
        letters=sum(len(x) for x in S[k:k+best])
        a,z=toks[k][1],toks[k+best-1][2]
        intro=bool(INTRO.search(s[max(0,a-60):a]))
        # reject runs broken by sentence punctuation
        seg=s[a:z]
        if (best>=4 and letters>=9) or (best==3 and letters>=8 and intro) or (best==2 and letters>=6 and intro and len(hits)<=3):
            if '.' in seg or ':' in seg and not intro: 
                k+=1; continue
            tail=s[z:z+60]; ref=None
            x=REFR.search(tail)
            if x and x.start()<14:
                nm=x[1]; n_=SN.get(nm) or SN.get(nm.split()[0])
                if n_: ref=(n_,int(x[2].translate(AD)))
            vs=[]
            for q in hits:
                e=q+best-1; vs.append((QW[q][1],QW[q][2],QW[q][3],QW[e][1],QW[e][2],QW[e][3],q))
            out.append(dict(b=b,r=r,e=i,j=j,a=a,z=z,n=best,intro=intro,vs=vs,ref=ref,rec=k and None))
            k+=best
        else: k+=1
    return out
if __name__=='__main__':
    R=run(f); pickle.dump(R,open('qcit.pkl','wb'))
    from collections import Counter
    print(len(R),Counter(min(r['n'],8) for r in R),'uniq verse',sum(len({x[:2] for x in r['vs']})==1 for r in R))
    w=[r for r in R if r['ref']]; ok=lambda r:any((x[0],x[1])<=r['ref']<=(x[3],x[4]) for x in r['vs'])
    print('with printed ref',len(w),'agree',sum(map(ok,w)))
    c=Counter((min(r['n'],6),ok(r)) for r in w); print(sorted(c.items()))
    c=Counter((r['ref'][0]==r['vs'][0][0]) for r in w if not ok(r)); print(c)
    pickle.dump([r for r in w if not ok(r)][:400],open('qbad.pkl','wb'))
