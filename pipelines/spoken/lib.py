"""Helpers shared by the readers: Arabic keys, romanisation to Arabic script, IPA, coarse words."""
import re, sys, os, unicodedata
DIA = re.compile('[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u200b-\u200f\u2066-\u2069\ufeff]')
dediac = lambda s: DIA.sub('', s)
_K = str.maketrans({'أ':'ا','إ':'ا','آ':'ا','ٱ':'ا','ى':'ي','ة':'ه','ؤ':'و','ئ':'ي','ء':None,'گ':'ك','ڭ':'ك','ݣ':'ك','ڴ':'ك','ک':'ك','ڨ':'ق','ڤ':'ف','چ':'ج','ژ':'ج','پ':'ب','ی':'ي','ە':'ه','ہ':'ه'})
def skey(s):
    """Search key of a spelling. The page and the word check must use the same rule (key() in ammiya.mjs)."""
    s = dediac(s).translate(_K)
    s = re.sub('[^ا-ي ]', '', s)
    s = re.sub(r'(.)\1\1+', r'\1', s)           # حلوووو
    return re.sub(' +', ' ', s).strip()

# ---- romanised transcription (VICAV style) to Arabic script -------------------------------------
CONS = {'ʔ':'ء','ˀ':'ق','b':'ب','ḅ':'ب','t':'ت','ṯ':'ث','ǧ':'ج','ž':'ج','ḥ':'ح','x':'خ','d':'د','ḏ':'ذ','r':'ر','ṛ':'ر','z':'ز','s':'س','š':'ش','ṣ':'ص','ḍ':'ض','ṭ':'ط','ẓ':'ظ','ʕ':'ع','ġ':'غ','f':'ف','q':'ق','k':'ك','l':'ل','ḷ':'ل','m':'م','ṃ':'م','n':'ن','ṇ':'ن','h':'ه','w':'و','y':'ي','p':'پ','ṗ':'پ','v':'ڤ','č':'چ','ḫ':'خ','j':'ج'}
SHORT = {'a':'َ','ä':'َ','i':'ِ','e':'ِ','ǝ':'ِ','ə':'ِ','ә':'ِ','ᵊ':'','ᵘ':'','ı':'ِ','u':'ُ','o':'ُ','ü':'ُ','ö':'ُ','é':'ِ','è':'ِ','ᴵ':'','õ':'ُ'}
LONG = {'ā':'َا','ǟ':'َا','ī':'ِي','ū':'ُو','ē':'ي','ō':'و','ȫ':'و','ȭ':'و','ǖ':'ُو','ã':'َا'}
# what is heard -> what the root has, where the usual spelling follows the root
ETYM = {('ʔ','q'),('ˀ','q'),('t','ṯ'),('s','ṯ'),('d','ḏ'),('z','ḏ'),('ḍ','ẓ'),('ẓ','ḍ'),('ḏ','ẓ'),('ẓ','ḏ')}
SAME = {('ž','ǧ'),('g','ǧ'),('g','q'),('ṛ','r'),('ḷ','l'),('ṃ','m'),('ḅ','b'),('č','k'),('y','ʔ'),('ṣ','s'),('s','ṣ'),('ṭ','t'),('t','ṭ'),('k','q'),('g','k'),('ʔ','w'),('ʔ','y'),('w','ʔ')}
def norm_rom(s):
    s = re.sub(r'-an(?= |$)', 'Ã', unicodedata.normalize('NFC', s)).replace('ḏ̣','ẓ').replace('ḓ','ẓ').replace('ʾ','ʔ').replace('ʿ','ʕ').replace("'",'').replace('’','').replace('‎','')
    return s.strip(' !.*')
def align(cons, root):
    """Pair the heard consonants with the root's, in order. Returns {index in cons: root letter}, or {}."""
    n, m = len(cons), len(root)
    best = [[None]*(m+1) for _ in range(n+1)]
    best[n][m] = (0, ())
    for i in range(n, -1, -1):
        for j in range(m, -1, -1):
            if i == n and j == m: continue
            c = []
            if i < n and best[i+1][j]: c.append((best[i+1][j][0]+1.0, best[i+1][j][1]))
            if j < m and best[i][j+1]: c.append((best[i][j+1][0]+(0.6 if root[j] in 'wyʔ' else 3), best[i][j+1][1]))
            if i < n and j < m and best[i+1][j+1]:
                a, b = cons[i], root[j]; w = 0 if a == b else .3 if (a,b) in ETYM or (a,b) in SAME else None
                if w is not None: c.append((best[i+1][j+1][0]+w, ((i,b),)+best[i+1][j+1][1]))
            best[i][j] = min(c, key=lambda x: x[0]) if c else None
    return dict(best[0][0][1]) if best[0][0] else {}
def rom2ar(rom, root='', pos='', g='گ'):
    """(vocalised spelling, spelling as heard or ''). Spelling follows the root's letters, as people write."""
    words, alts = [], []
    parts = re.split(r'[ ]+', norm_rom(rom))
    for nth, w in enumerate(parts):
        if nth < len(parts)-1 and len(w) > 4: w = re.sub(r'(?<=[^aeiouəǝāīūēōäǟ])[aeiəǝä]t$', 'aT', w)      # مدينت ملاهي -> مدينة ملاهي
        lead = ''
        for rx, a in ((r'(?:b|bi|bə|bǝ)-?ᵊ?(?:l|([^aeiou])(?=-\1))-', 'بال'), (r'(?:f|fi)-?ᵊ?(?:l|([^aeiou])(?=-\1))-', 'فال'), (r'(?:ʕ|ʕa)-?ᵊ?(?:l|([^aeiou])(?=-\1))-', 'عال'), (r'(?:w|wi|u|wə|wǝ)-(?:l|([^aeiou])(?=-\1))-', 'وال')):
            m = re.match(rx, w)
            if m and len(w) > m.end()+1: lead, w = a, w[m.end():]; break
        if w in ('illi','ʔilli','ʔəlli','ʔǝlli','əlli','ǝlli','lli','ʔilli','elli'): words.append(lead+'اللي'); alts.append(lead+'اللي'); continue
        art = re.match(r'(?:i|ǝ|ə|e|u)?l-|(?:i|ǝ|ə|e)([^aeiou])-(?=\1)', w)
        pre = ''
        if art and len(w) > art.end()+1: pre, w = 'ال', w[art.end():]
        toks = [c for c in w if c in CONS or c in SHORT or c in LONG or c in 'gÃT']
        idx = [i for i, c in enumerate(toks) if c in CONS or c == 'g']
        # a doubled consonant counts once
        one = [i for k, i in enumerate(idx) if not (k and toks[i] == toks[i-1] and idx[k-1] == i-1)]
        roots = [r for r in re.split(r'[ ,/]+', root) if r]
        al = {}
        for r in roots[:1] if len(roots) == 1 else []:
            al = {one[k]: b for k, b in align([toks[i] for i in one], [c for c in norm_rom(r) if c in CONS or c == 'g']).items()}
        def spell(use):
            out, i, n = '', 0, len(toks)
            while i < n:
                c = toks[i]
                if c in CONS or c == 'g':
                    dbl = i+1 < n and toks[i+1] == c
                    b = al.get(i)
                    if use and b and (c, b) in ETYM: L = CONS[b]
                    elif c == 'g': L = g if not (b == 'ǧ') else 'ج'
                    elif c == 'ˀ' and not use: L = 'ء'
                    else: L = CONS[c]
                    nxt = toks[i+1+dbl] if i+1+dbl < n else ''
                    if L == 'ء':
                        if i == 0: L = 'آ' if nxt in ('ā','ǟ') else 'إ' if nxt in SHORT and SHORT.get(nxt) == 'ِ' or nxt in ('ī','ē') else 'أ'
                        elif i == n-1: L = 'ء' if toks[i-1] in LONG else 'أ'
                        elif toks[i-1] in ('ī','ē','i') or nxt in ('i','ī','ē','e','ǝ','ə'): L = 'ئ'
                        elif toks[i-1] in ('ū','ō','u','o') or nxt in ('u','ū','o','ō'): L = 'ؤ'
                        elif toks[i-1] in LONG: L = 'ء'
                        else: L = 'أ'
                    out += L + ('ّ' if dbl else ''); i += 1+dbl
                    if L == 'آ' and i < n and toks[i] in ('ā','ǟ'): i += 1; continue
                    if i < n and (toks[i] in CONS or toks[i] == 'g'): out += 'ْ'
                    continue
                last = i == n-1
                if c == 'T': out += 'ة'; i += 1; continue
                if c == 'Ã': out += 'ًا'; i += 1; continue
                if i == 0: out += {'َ':'أَ','ِ':'إِ','ُ':'أُ'}.get(SHORT.get(c,''), '') if c in SHORT and SHORT[c] else ('آ' if c in ('ā','ǟ') else 'إِي' if c in ('ī','ē') else 'أُو'); i += 1; continue
                if last and c in SHORT:
                    weak = bool(roots) and norm_rom(roots[0])[-1:] in ('w','y','ʔ')
                    nominal = pos in ('noun','adj','prop','num','phrase')
                    if c in 'aäǟ': out += 'َة' if nominal and not (weak and toks[i-1] not in 'yw') else ('َى' if weak and norm_rom(roots[0])[-1:] == 'y' else 'َا')
                    elif c in ('e','ǝ','ə','é','è'): out += 'ِة' if nominal else 'ِي'
                    elif c in 'iı': out += 'ِي'
                    else: out += 'ُو'
                elif c in SHORT: out += SHORT[c]
                else: out += LONG[c]
                i += 1
            return lead + pre + out
        a, b = spell(True), spell(False); words.append(a); alts.append(b)
    a, b = ' '.join(words), ' '.join(alts)
    return a, (b if skey(b) != skey(a) else '')
IPA = {'Δ':'ðˤ','ḅ':'bˤ','ṯ':'θ','ǧ':'dʒ','ž':'ʒ','ḥ':'ħ','ḏ':'ð','ṛ':'rˤ','š':'ʃ','ṣ':'sˤ','ḍ':'dˤ','ṭ':'tˤ','ẓ':'zˤ','ġ':'ɣ','ḷ':'lˤ','ṃ':'mˤ','ṇ':'n','y':'j','č':'tʃ','g':'ɡ','ḫ':'x','ˀ':'ʔ',
       'ā':'aː','ǟ':'ɛː','ī':'iː','ū':'uː','ē':'eː','ō':'oː','ȫ':'øː','ǖ':'yː','ȭ':'õː','ä':'ɛ','ü':'y','ǝ':'ə','ә':'ə','ᵊ':'ə','ᵘ':'u','ᴵ':'i','ı':'ɯ','é':'e','è':'ɛ','j':'dʒ','-':'',' ':' ','Ã':'an'}
def rom2ipa(s, z='zˤ', gg=None):
    out = ''.join(z if c == 'ẓ' else IPA.get(c, c) for c in norm_rom(unicodedata.normalize('NFC', s).replace('ḏ̣', 'Δ').replace('ḓ', 'Δ')))
    return re.sub(r'(.ˤ?)\1', r'\1ː', out)
ROOTL = {'ʔ':'ء','ˀ':'ق','g':'ج'}
def rom_root(r, g='ج', ar=''):
    r = norm_rom(r)
    if 'g' in r and not ar: return ''       # outside Cairo these files write q or ǧ in a root; a g there means a foreign word
    if ar and 'ˀ' in r and 'ق' not in ar: r = r.replace('ˀ', 'ʔ')      # the Cairo file writes both q and hamza this way
    if not r or ' ' in r or not all(c in CONS or c == 'g' for c in r): return ''
    return ''.join(g if c == 'g' else CONS[c] for c in r)

# ---- coarse words -------------------------------------------------------------------------------
# 2: obscene, by the source's label, an obscene English gloss or the short Arabic list below.
# 1: about sex or the body, or an insult; the word itself may be quite ordinary. Judged on the meaning the source gives.
C2 = re.compile(r"\b(fuck\w*|motherfuck\w*|cunt\w*|puss(?:y|ies)|dicks?|cocks?|clitoris|testicles?|masturbat\w*|orgasm\w*|ejaculat\w*|erection|whor\w*|slut\w*|bitch\w*|tits?|boobs?|buggers?|faggots?|fag|shit\w*|asshole\w*|arsehole\w*|ass|arse|piss\w*|turds?|horny|pimps?|blowjob|nigg\w*|son of a|sodom\w*|putain|salope|enculer)\b", re.I)
C1 = re.compile(r"\b(sex|sexy|sexual\w*|intercourse|copulat\w*|penis\w*|vagina\w*|vulva|scrotum|genital\w*|semen|sperm|anus|pubic|porn\w*|prostitut\w*|brothel\w*|adulter\w*|fornicat\w*|homosexuals?|gay|lesbians?|rape[ds]?|raping|condoms?|buttocks?|butt|bum|backside|crap|faeces|feces|excrement|defecat\w*|urinat\w*|fart\w*|flatulence|bastards?|damn\w*|goddamn|jerks?|idiots?|morons?|imbeciles?|retard\w*|curse word|swear word|insult(?:ing)?|vulgar\w*|obscen\w*|derogatory|pejorative|offensive|taboo|slur|scumbag|bimbo|breasts?|menstruat\w*|kaffir|negro)\b", re.I)
A2 = re.compile(r'(?:^| )(?:ال)?(?:نيك|ناك|انتاك|تناك|منيوك\w*|منيك\w*|متناك\w*|نياك\w*|كس|كسم|كسمك|كسختك|زب|زبي|زبر|زبري|طيز|طيزي|شرموط\w*|شرموطه|قحبه|قحاب|عرص|معرص|خول|خولات|ديوث|قواد|قواده|لوطي|شراميط|تحوا|حوايا)(?: |$)')
NOT = re.compile(r'\b(?:butt in|butts in|add(?:ing)? insult to|chicken breasts?|breast ?feed\w*|stock and butt|damn good|cigarette butts?|butt of)\b', re.I)
def coarse(w, texts, note=''):
    t = NOT.sub('', ' ; '.join(texts)); lvl = 0
    if re.search(r'donkey|rooster|hen\b|chicken|she-dog|female dog|\bdog', t, re.I): t = re.sub(r'\b(?:cocks?|ass|asses|bitch(?:es)?)\b', '', t, flags=re.I)
    if C2.search(t) : lvl = 2
    elif C1.search(t): lvl = 1
    n = note.lower()
    if 'taboo' in n or 'vulgar' in n or 'very offensive' in n: lvl = 2
    elif not lvl and re.search('impolite|disapproving|offensive|pejorative|insult|rude', n): lvl = 1
    if not lvl and A2.search(skey(w)) and skey(w) not in ('بيك نيك', 'زبر الشجره') and not (skey(w) == 'خول' and re.search('confound|grant|authori|empower|entitle', t)): lvl = 2
    return lvl
clean = lambda s: re.sub(r'\s+', ' ', (s or '').replace('_', ' ')).strip(' ;,')
