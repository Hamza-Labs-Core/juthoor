"""English glosses: into separate meanings, and into bare words."""
import re
STOP = set('a an the to of in on at for with from by as is are be been being it its or and sb sth so someone something somebody oneself one s o th etc e g'.split())
def words(s):
    o = set()
    for w in re.sub("[^a-z ]", ' ', (s or '').lower().replace("'s", '')).split():
        if w in STOP or len(w) < 2: continue
        if len(w) > 4: w = re.sub(r'(?:ies|ied)$', 'y', w); w = re.sub(r'(?:ing|ed|es|s|er|ly)$', '', w); w = re.sub(r'(.)\1$', r'\1', w); w = re.sub('e$', '', w)
        elif len(w) == 4: w = re.sub('s$', '', w)
        o.add(w)
    return frozenset(o)
def atoms(t):
    """One gloss field into its separate meanings. Commas split only when every piece is short."""
    out = []
    for p in re.split(r';(?![^(]*\))', t):
        p = p.strip(' .')
        c = [x.strip() for x in re.split(r',(?![^(]*\))', p)]
        out += c if len(c) > 1 and all(0 < len(x.split()) <= 3 for x in c) and not re.search(r'\b(and|or)\b', p) else [p]
    return [a for a in out if a]
akey = lambda a: re.sub(r'^(?:to be |to |be |a |an |the )', '', re.sub(r'\s+', ' ', re.sub(r'(?<=\w)\((?:s|es)\)', '', a.lower()).strip(' .!?')))
AMBIG = set()
# English words with two unrelated meanings, or too wide to match a word on alone. Read and marked by hand from the list of words the matching wanted to use.
AMBIG = set("""that this time turn present leave glass quarter old free late break spring race plant position serious end consider story light side party letter balance fire power bank flow kind like
second right left close fall fold miss test trap ship lock call force show line last hit hot wave rest state direct count cover note notice touch field ring arm calm station mind book capital cold spoil order
record change lie jam bridge match course plan current form tear log watch volume file sharp press object subject cast date run drop fair fine safe tip seal branch sentence sense stamp sink set stick strike plate
plane degree lead figure draw band beat crop pound scale square tire trip trunk well yard bear bark bat bill board bow box can case charge check club cross deck deal draft express fan fit fly foot game grave ground
hide hold interest iron issue judge just key kid land lap lean long major march mark mass may medium might minor minute mine model mold mouse nail net novel nut organ palm pass patient park pen period permit pick pitch
point pole pool pop port post pretty program pupil punch range rare rate raw reserve rock roll root rose row ruler sack save saw school screen season section see share sheet shoot shot sign snap sound spare spot stable
staff stage stall stand star stem step stock store strain stroke suit swallow swear switch table tank tap temple tend tense term tick tie toast toll top train treat tube type utter vessel waste wear weed wind work wound
relation article application direction measure mortar shell cement solution conclusion operation reading support good follow appear prepare move remove receive return meet side approach intend finish problem remain
allow catch complete middle begin find attack association clear correct open opening connection difference poor expression need study assist loan structure lower number size active room pass broken weak thing moment rise
raise collect hall understanding abandon quantity invite strong bad question separate summary wall touching take cause secret please removal way call accept reach new hole settlement employ permission reception assume
desirous going bring standing son seize dry amount half silent transfer cup following meeting possible control bend jump leg not representative those know knowing second meaning exceed what build group standard harm release only
forbid add require admit cold deposit separation decline stop flexible hair expose observe ask selection listen until aid encounter endure consideration provide help quarter use care near situation short then project dark
establish satisfy conclude delight preference pressure protect sale occur carry where level urgent high fresh contract receipt controlling moving appropriate provision strive established raised gain action creation merit positive flat
split removed craft swing dedicate name area repair ripen demand excuse column first dispersed taken great face quick concern with proceed preserve scatter completion supporting chew interval union possibility sample changed
introduction stretch renew create coming lesson decoration supply direct conflict incline surround visible decision front idea straw motor reason win similar lamp master spend reply transmit authorize damaged above division
sprinkle breaking tone tighten flag request defect strength include natural public opposite remainder lead capacity color known neutral moderate low wide commission develop promote attain summon worry collecting expiration save
leaving week impact article security market father reflect generation protected softness soft risk center supervisor wide lost cap value game dried brush critical equivalent presence assembly modify hire sway firmness opposing
sitting priority angle answer extension kind act trust relation container solid firm individual instruct ability faculty property connected principle radical extend central used straight opponent holding displace basic inner material
argument track feature match address adjust exert fat edge bearing shooting relative compartment heap have get make do be go come put keep let one more most some any all same other such very over under out off up down back
indeed and for in on at by from into about after before god there which these when lord sort part piece place body head hand man woman day night leaf bit bow bolt bar base bass block bond bound buckle bug
light-colored drawing dressing filling dead extract even fast ear gum hamper hail hatch jar jet lash lime lock loaf lounge mint mug mummy nap pack pants pine plot plug pot pound pry quail racket refrain rail refuse rent
ring rocket sage scrap skate skip slip smack spell spin squash sty tart tip toast torch trip tuck wax yen subject flat bright spread dress strip pinch beam blow bed cell chest cool coat coach crack crash dish drill dull
faint file gear grain grate grip gross handle hard heavy hook horn host lift litter log long loose lot mean mold nap note odd pad page paste patch peel pile pipe pit plain plaster play plough
engine shade shaft sharpen shed shift slide sole stamp steer stir strand stuff style suck sum tender thread throw tight title tongue toy trace trail tray trim turkey twist view vote ward wash watch wave
withdraw burn general special regular simple whole local account position term statement bearing record report class rule figure order""".split())
