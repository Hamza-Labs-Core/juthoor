import pickle,re,json
from collections import Counter,defaultdict
from poe import nrm
from lib import DIA
from multiprocessing import get_context; Pool=get_context('fork').Pool          # Python 3.14 starts a worker without what this file has read
R=pickle.load(open('poe.pkl','rb'))
for r in R: r['js']=None
R+=pickle.load(open('half.pkl','rb'))
# In الصحاح a * parts the halves of a line, and now and then the line from what the book goes on to say, and that is no second half: the root, and the first word after the *
NOT_HALF={tuple(w.split(' ')) for w in 'جود بإرسال;رءي وقال;قرط وقال;صبح وهذا;متي وربما;هرج وهرج'.split(';')}
def line(r,a,b):
    "the line without what the book says after it; None when the words are of the Quran, whose * comes after its bracket: the verse is among the examples already"
    two=bool(b) and (r,DIA.sub('',b).split(' ')[0]) in NOT_HALF
    if not two and '*' not in a: return a,b
    return None if re.search(r'\) ?\*',a) else (a.lstrip('* ').split('*')[0].rstrip(' ،'),'')
stars=0
for r in R:
    if r['b']!='sihah': continue
    L=[line(r['r'],a,b) for a,b in r['L']]; stars+=sum(x!=y for x,y in zip(L,r['L']))
    if r['js']: r['js']=[(j if l[1] else j[:1]) for j,l in zip(r['js'],L) if l]
    r['L']=[l for l in L if l]
R=[r for r in R if r['L']]; print(stars,'lines of الصحاح freed of what the book says after them')
def canon(n):
    n=re.sub(r'(^| )ابي ',r'\1ابو ',n); n=re.sub(r'^ذي ','ذو ',n); n=re.sub(r'^(?:امرئ|امريء) ','امرؤ ',n); n=n.replace(' ابن ',' بن '); n=n.replace('الحرث','الحارث').replace('ذوالرمه','ذو الرمه')
    return n
# Who is a poet and who a scholar is told by the books: a scholar speaks in prose (قال الأصمعي: ...) and recites the lines of others (أنشد), a poet is met before a line that he said (قال ذو الرمة:). No list of names
verse,prose,called,seen=Counter(),Counter(),Counter(),Counter(); recited=Counter()
for r in R:
    n=canon(nrm(r['nm']))
    if n: (recited if 'نشد' in r['kw'] else verse)[n]+=1
heads={n.split()[0] for n in verse}
SAYS=re.compile(r'(?<![ء-ي])[وف]?قال\s+(?P<n>[ء-ي]+(?:\s+[ء-ي]+){0,3}?)\s*:\s*(?=\S)')
PERSON=re.compile(r'(?<![ء-ي])و?(?P<n>[ء-ي]+)(?:[()،: ]+(?:بن|بنت)|[ (),،:]*(?:بالضم|بالفتح|بالكسر|ك[ء-ي]+|[،()، ])*(?:اسم (?:رجل|امراة|شاعر)|شاعر|راجز|لقب|علم))(?![ء-ي])')
def names(k):
    a,b,c=Counter(),Counter(),Counter()
    for rec in pickle.load(open(f'P{k}.pkl','rb')):
        for m in SAYS.finditer(rec[7]): a[canon(nrm(m['n']))]+=1
        for m in PERSON.finditer(rec[7]):
            w=nrm(m['n'])
            if w in heads: b[w]+=1
        for w in nrm(rec[7]).split():
            if w in heads: c[w]+=1
    return a,b,c
with Pool(4) as pool:
    for a,b,c in pool.map(names,range(4)): prose+=a; called+=b; seen+=c
OF=re.compile('(?:^| )(?:ل|(?:قول|بيت|شعر)(?: |$))')
SC={n for n in {*prose,*recited} if prose[n]+recited[n]>=max(5,2.5*verse[n]) and not (OF.search(n) and n.split()[0] not in('الليث',))}
isname=lambda w: called[w]>=2 and called[w]>=.05*seen[w]          # a word that the books call a man: زميل بن أبير
GEN=set('الشاعر;الراجز;اخر;الاخر;شاعر;رجل;امراه;بعضهم;اعرابي;اعرابيه;شاعرهم;قائلهم;القائل;بعض الاغفال;بعض العرب;بعض الرجاز;بعض الشعراء;بعض الاعراب;راجز;بعض المولدين;غلام;واحد;بعض;البعض;ابو;قبله;بعده;ايضا'.split(';'))      # words that name nobody
JUNK=re.compile(r'^(?:و|ف)?(?:الكتاب|القصيده|الحماسه|الاول|الثاني|المحدث|يصف|في|فيه|فيها|بعد|قبل|هذا|هذه|ايضا|له|لهم|عنه|عن|عنهم|قيل|مثله|قوله|من|منه|منهم|صوابه|حين|ذلك|لما|انه|ان|لا|كل|به|بها|لي|لنا|عليه|مثل|غير|غيره|احد|هو|كذا|يهجو|يهجوه|يهجوهم|يمدح|يمدحه|يذكر|صاحب|صاحبه|الجمع|الحديث|المعني|ما|هي|اي|او|لم|التهذيب|بيت|بعض|بعضهم|اخر|انشد|انشدني|انشده|انشدنا|انشدوا|قال|قالت|قد|كان|اذا|يروي|زعم|شاهد|شاهده|البيت|الشاهد|هنا|يريد|يعني|الذي|التي|اراد|كقوله|قلت|رواه|رواية|روايه|جاء|حكي|ذكر|قول|قولهم|اما|ثم|الا)(?: |$)|(?:^| )(?:الحديث|البيت|المثل|القصيده|الكتاب|التهذيب|الصحاح|المحكم|اللسان|يقول|يقال|معناه|تعالي|النبي|انهم|لانه|وهي|قال|هكذا|اللغه|المصنف|شيخنا|الجوهري|انشد|وانشد|يصف|كتابه|كتاب|نوادره|شعره|شعر|هذا|ذلك|الذي|التي|ايضا|بن بري|ابن بري|ابن سيده|الازهري|الاصمعي|الاعرابي|قصيده|ارجوزه|مجنون بني)(?: |$)')
FIX=[(r'^انشده? ',''),(r'^(?:قول|بيت|في قول|الشاعر|قصيده) ',''),]
def strip(n):
    n=re.sub(r'\s+',' ',n).strip()
    for a,b in FIX: n=re.sub(a,b,n)
    for s in sorted(SC,key=len,reverse=True):
        if n==s: return ''
        if n.startswith(s+' ل'): n=n[len(s)+1:]; return 'L '+n
        if n.startswith(s+' قول '): return n[len(s)+5:]
    return n
def unl(n,known):
    if n.startswith('L '): n=n[2:]
    elif canon(n) in known: return n
    if n.startswith('للبيد'): return n[1:]
    if n.startswith('لل'): m='ال'+n[2:]
    elif n in('للبيد',): m='لبيد'
    elif n.startswith('ل'): m=n[1:]
    else: return n
    return m
base=Counter()
for r in R:
    n=strip(nrm(r['nm']))
    if n and not n.startswith('L ') and not JUNK.search(n): base[canon(n)]+=1
known={k for k,v in base.items() if v>=3 and k not in SC and k not in GEN and not k.startswith('ل') or k in('لبيد','لبيد العامري','ليلي الاخيليه','لبيد بن ربيعه','لقيط بن زراره')}
def poet(nm):
    n=strip(nrm(nm))
    if not n: return ''
    c=canon(unl(n,known))
    if c in SC or JUNK.search(c): return ''
    if c in GEN: return ''
    if c in known: return c
    w=c.split()
    if len(w)==1 and isname(c) or len(w)==2 and w[0]=='ابن' or len(w)==1 and re.fullmatch('ال[ء-ي]{2,}ي',c): return c          # met once or twice, and shown as the book has it
    if len(w)>1 and w[0] in known and re.match('[فيتو].{2}',w[1]): return w[0]                # جرير يدل
    # longest known prefix
    for k in range(len(w)-1,0,-1):
        if ' '.join(w[:k]) in known and k>=2: return ' '.join(w[:k])
    if 2<=len(w)<=6 and (re.search(r'(^| )(?:بن|ابو|ام|بنت|ذو)( |$)',c) or (len(w)==2 and w[1].endswith('ي') and w[1].startswith('ال'))) and not any(x in c for x in ('ابن بري','الجوهري','الاصمعي','الاعرابي','الازهري')) and w[-1] not in('بن','ابو','بنت'): return c
    return ''
# display form: most common printed spelling
disp=defaultdict(Counter)
for r in R:
    r['pk']=poet(r['nm'])
    if r['pk']:
        z=re.sub(r'\s+',' ',DIA.sub('',r['nm'])).strip(' ()[]')
        if canon(nrm(z))==r['pk']: disp[r['pk']][z]+=1
D={k:c.most_common(1)[0][0] for k,c in disp.items()}
BADP=re.compile('^(?:الفارسي|العلامة|ذالك|علي بن سليمان|علي بن حمزة|محمد بن إسحاق|عبد الله بن مسلم|ابن الوردي|أبو عييد)|(?:^| )(?:عن|لحفاف|لسوار|ل[ء-ي]+ بن)(?: |$)|النحوي')
def fixp(n):
    n=re.sub(r' (?:فيه|الصحيح|جاهلي|تؤبنه.*|أيضا|ايضا)$','',n); n=re.sub(r'\bابن\b(?=.)',lambda m:m[0] if m.start()==0 else 'بن',n); n=re.sub('^أبي ','أبو ',n)
    return '' if BADP.search(n) else n
for r in R: r['poet']=fixp(D.get(r['pk'],r['pk']))

if __name__=='__main__':
    c=Counter(r['poet'] for r in R); print('with poet',sum(v for k,v in c.items() if k),'of',len(R),'distinct',len(c)-1)
    import random; random.seed(4); print('rare:',random.sample([k for k,v in c.items() if v<=2],90)); print(c.most_common(80))
    pickle.dump(R,open('poe3.pkl','wb'))
