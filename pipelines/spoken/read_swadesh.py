"""The core-word table of Wiktionary's appendix (Varieties of Arabic Swadesh lists), copied by hand into extra/swadesh.psv.
usage: read_swadesh.py extra/swadesh.psv raw/swadesh.jsonl     The columns after word|meaning|kind are PLACES, in this order."""
import sys, os, json, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
PLACES = ['SA-najd','AE','LB','IQ-baghdad','IQ-mosul','YE-sanaa','OM-dhofar','SD','TD','MR']
URL = 'https://en.wiktionary.org/wiki/Appendix:Varieties_of_Arabic_Swadesh_lists'
POS = {'n':'noun','v':'verb','a':'adj','o':'other'}
VIC = [('ð̣','ẓ'),('ð','ḏ'),('θ','ṯ'),('ħ','ḥ'),('j','ǧ'),('ə','ǝ')]
IP = {'š':'ʃ','ž':'ʒ','j':'dʒ','g':'ɡ','č':'tʃ','ġ':'ɣ','y':'j','ṣ':'sˤ','ṭ':'tˤ','ḍ':'dˤ','ð̣':'ðˤ','ā':'aː','ī':'iː','ū':'uː','ē':'eː','ō':'oː'}
def ipa(s):
    s = s.replace('ð̣', 'Ẓ'); o = [('ðˤ' if c == 'Ẓ' else IP.get(c, c)) for c in s]; out = []
    for c in o:
        if out and out[-1] == c and c not in 'aeiouə': out[-1] = c+'ː'
        else: out.append(c)
    return ''.join(out)
# a word is the same word when its consonants are the formal ones, allowing for the sound changes of that place
CLS = [('q','gʔkj'),('j','žygd'),('θ','tsf'),('ð','dzy'),('ḍ','ðdṭ'),('ẓ','ðdḍ'),('k','čt'),('r','ġ'),('s','ṣ'),('ṣ','s'),('t','ṭ'),('ṭ','t'),('f','v'),('ħ','h'),('ʕ','ʔ'),('ġ','xg'),('d','ḍ')]
AL = {a: set(a+b) for a, b in CLS}
FO = {'ء':'ʔ','أ':'ʔ','إ':'ʔ','آ':'ʔ','ؤ':'ʔ','ئ':'ʔ','ب':'b','ت':'t','ث':'θ','ج':'j','ح':'ħ','خ':'x','د':'d','ذ':'ð','ر':'r','ز':'z','س':'s','ش':'š','ص':'ṣ','ض':'ḍ','ط':'ṭ','ظ':'ẓ','ع':'ʕ','غ':'ġ','ف':'f','ق':'q','ك':'k','ل':'l','م':'m','ن':'n','ه':'h','و':'w','ي':'y'}
def same(word, heard):
    f = [FO[c] for c in dediac(word) if c in FO and FO[c] not in 'ʔwy']
    h = heard.replace('ð̣', 'Ẓ').replace('ts', 'č').replace('dz', 'g'); h = [x for x in re.sub(r'(.)\1', r'\1', h) if x not in 'aeiouəāīūēōwy']
    if dediac(word)[-1] not in 'ه' and h and h[-1] == 'h' : h = h[:-1]
    def go(i, j):
        if i == len(f): return all(x in 'ʔ' for x in h[j:])
        if j < len(h):
            a, b = f[i], h[j]; b = 'ð' if b == 'Ẓ' else b
            if (a == b or b in AL.get(a, ())) and go(i+1, j+1): return True
            if h[j] == 'ʔ' and go(i, j+1): return True
        return a_weak(f[i], len(f)) and go(i+1, j)
    return bool(f) and go(0, 0)
a_weak = lambda a, n: False
# spellings settled by hand, where the letters heard hide the word: Mosul says gh for r, Beirut a hamza for q, Chad h for ħ and a hamza for ʕ. = marks the same word as the formal one
FIX = {}
for t in """* huwwa هو= huwwe هو= hū هو= hō هو= hawa هوا= ōwe هو= əhu هو= entu إنتو= ʔento إنتو= intu إنتو= intū إنتو= anto أنتو= θāθi ثلاثة= ūbaʕ أربعة= hāðāk هذاك haðāk هذاك haðēk هذاك ðāka ذاك= ðāk ذاك= dāk داك= da ده dā ده hennē هنّي= human هم= imme هم= əhnāna هنا= kēfin كيف= kikēf كيف= mʕabbē معبّا mʕabbī معبّي ʕakaf عكف
IQ-mosul maġa مرة sijaġa شجرة= waġdāyi وردة saʕeġ شعر= mdawwiġ مدوّر ħaġaq حرق nīšif ناشف fākihi فاكهة= mīwi ميوة ayš أيش
LB ʔaʕad قعد bazaʔ بزق xēniʔ خانق ħaraʔ حرق ʔaṣfūr عصفور nēšef ناشف defyēn دفيان= šmēl شمال fēš فاش tēne تاني ṣṭāḍ اصطاد fwāki فواكه= sižre شجرة= manzūʕ منزوع maẓbūt مزبوط žōz جوز= doġri دغري šweyy شوي
SA-najd ð̣aw ضو ð̣irs ضرس gabað̣ قبض mənteli ممتلي fākiha فاكهة= dəgīg دقيق
AE ð̣aw ضو ð̣ers ضرس fākha فاكهة= yeld جلد= šyara شجرة= niyma نجمة= ħiyar حجر= yebal جبل= yadīd جديد= ya جا= rayyāl ريّال= wiyya ويّا čāf شاف tefal تفل geṭaʕ قطع= jemad جمد
IQ-baghdad fākeha فاكهة= wiyya ويّا geṣīf قصيف ṣufan صفن neṭa نطى
YE-sanaa ð̣irs ضرس fākiha فاكهة= fsaħ فسح
OM-dhofar ðars ضرس famara ثمرة ħēn وين rawaṭ ربط= gaʕan قعن dhent دهنت əmħi محا
SD fākha فاكهة= isṭāḍ اصطاد= tirāb تيراب waṭa وطا adda أدّى innafax انتفخ= tāni تاني
TD arba أربعة= wasī واسع= hūt حوت rājil راجل semī سمع= jenāh جناح= kurā كراع ʔirig عرق gatā قطع= wagā وقع= ʔām عام bahar بحر melh ملح= ʔojāj عجاج rīh ريح= harag حرق hajar حجر hāmi حامي gaʔad قعد ʔadīl عديل sehī صحيح= lʔāxar الآخر= ʔabyet أبيض= alme ألمي ʔanta أنطى takka تكّى lazza لزّ hasab حسب wlēd ولد nnafax انتفخ= tērāb تيراب
MR vamm فم alma ألما žəll جلد= mmassəx موسّخ= rvaʕ رفع ṣadrāya سدراية ħūt حوت asħāb سحاب""".split('\n'):
    p = t.split(' '); FIX.update({(p[0], a): b for a, b in zip(p[1::2], p[2::2])})
if __name__ == '__main__':
    n = 0; diff = []
    with open(sys.argv[2], 'w', encoding='utf-8') as fo:
        for l in open(sys.argv[1], encoding='utf-8'):
            p = l.rstrip('\n').split('|')
            for pl, cell in zip(PLACES, p[3:]):
                for k, h in enumerate(cell.split(',') if cell != '-' else []):
                    s = same(p[0], h); v = h.replace('ts', 'k').replace('dz', 'g')
                    if pl == 'MR': v = v.replace('v', 'f')
                    for a, b in VIC: v = v.replace(a, b)
                    v = rom2ar(v, '', POS[p[2]], 'ج' if pl == 'OM-dhofar' else 'ق')[0]
                    f = FIX.get((pl, h)) or FIX.get(('*', h))
                    if f and not s: s = f.endswith('='); v = f.rstrip('=')
                    w = v if f and v[0] in 'إ' else re.sub('^اِ', 'ا', p[0]) if s else v
                    fo.write(json.dumps({'b':'swadesh','id':f'{p[1]}:{pl}','w':dediac(w),'v':'' if s else v,'d':1,'ipa':[ipa(h)],'la':h,'pos':POS[p[2]],'at':[pl],'m':[{'en':p[1]}],'fo':p[0],'same':int(s),'u':URL,'c':0,'rank':k}, ensure_ascii=False)+'\n'); n += 1
                    if not s: diff.append(f'{pl[:2]}{pl[2:4]}:{h}={dediac(v)}')
            if diff: print(p[0], p[1], ' '.join(diff)); diff = []
    print('forms', n)
