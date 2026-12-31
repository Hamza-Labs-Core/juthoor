// Arabic word analysis. Works in the browser and in Node.
const ENDS = /[\u064b-\u0650\u0652]+$/;
// The lexicon and its rules are Camel Morph MSA v1.0 (CC BY 4.0). The lookup below follows the
// published camel_tools method (MIT). Two steps are added here and marked in the result:
//   x: 'obj2'  a second object pronoun that the lexicon does not join (فأسقيناكموه)
//   x: 'obj'   an object pronoun on a verb the lexicon lists as taking none (فاحذروه)
//   x: 'deriv' a participle missing from the lexicon, formed from a verb that is in it (المكذبين < يكذّب)
//   x: 'guess' no lexicon entry; affixes were peeled off and the rest matched to a root in the books
const DIA = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g;
export const dediac = s => s.replace(DIA, '');
const norm = s => dediac(s).replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');

export function rootKey(r) {                       // same rule as build/ar.py key(), for a known root
  r = dediac(r).replace(/آ/g, 'ءا').replace(/[أإؤئ]/g, 'ء').replace(/ٱ/g, 'ا').replace(/ة/g, 'ه').replace(/[^ء-ي]/g, '');
  if (r.length < 2) return '';
  if (r[0] === 'ا') r = 'ء' + r.slice(1);
  if (r.length === 2) r += r[1];
  if ('واىي'.includes(r.at(-1))) r = r.slice(0, -1) + 'ي';
  return r;
}

const PRE = {
  CONJ: ['حرف عطف', 'conjunction'], SUB_CONJ: ['حرف عطف أو سبب', 'conjunction'], RC_PART: ['فاء الجواب', 'response particle'],
  CONNEC_PART: ['حرف استئناف', 'connective'], PREP: ['حرف جر', 'preposition'], DET: ['أداة تعريف', 'the'],
  VOC: ['حرف نداء', 'vocative: O'], FUT_PART: ['حرف استقبال', 'future: will'], INTERROG_PART: ['همزة استفهام', 'question particle'],
  EMPHATIC_PART: ['لام التوكيد', 'emphasis'], NEG_PART: ['حرف نفي', 'negation'], JUS_PART: ['لام الأمر', 'let'], PART: ['حرف', 'particle'],
};
const WHO = {
  '1S': ['المتكلم', 'I / me'], '1P': ['المتكلمين', 'we / us'], '2MS': ['المخاطب', 'you (m. sg.)'], '2FS': ['المخاطبة', 'you (f. sg.)'],
  '2D': ['المخاطبين (مثنى)', 'you two'], '2MP': ['المخاطبين', 'you (m. pl.)'], '2FP': ['المخاطبات', 'you (f. pl.)'],
  '3MS': ['الغائب', 'he / him / it'], '3FS': ['الغائبة', 'she / her / it'], '3D': ['الغائبين (مثنى)', 'they two'], '3MD': ['الغائبين (مثنى)', 'they two (m.)'],
  '3FD': ['الغائبتين', 'they two (f.)'], '3MP': ['الغائبين', 'they (m.)'], '3FP': ['الغائبات', 'they (f.)'],
  D: ['المثنى', 'two'], MP: ['جماعة الذكور', 'plural (m.)'], FP: ['جماعة الإناث', 'plural (f.)'],
};
const CASE = { NOM: ['مرفوع', 'nominative'], ACC: ['منصوب', 'accusative'], GEN: ['مجرور', 'genitive'], U: ['', ''] };
const MOOD = { I: ['مرفوع', 'indicative'], S: ['منصوب', 'subjunctive'], J: ['مجزوم', 'jussive'], SJ: ['منصوب أو مجزوم', 'subjunctive or jussive'], E: ['مؤكد بالنون', 'emphatic'], X: ['مؤكد بالنون الخفيفة', 'light emphatic'] };
export const POS = {
  verb: ['فعل', 'verb'], noun: ['اسم', 'noun'], adj: ['صفة', 'adjective'], noun_prop: ['علم', 'proper name'], adj_comp: ['اسم تفضيل', 'comparative'],
  noun_num: ['عدد', 'number'], adj_num: ['عدد ترتيبي', 'ordinal'], noun_quant: ['اسم كمية', 'quantifier'], adv: ['ظرف', 'adverb'], prep: ['حرف جر', 'preposition'],
  pron: ['ضمير', 'pronoun'], pron_dem: ['اسم إشارة', 'demonstrative'], pron_rel: ['اسم موصول', 'relative pronoun'], pron_interrog: ['اسم استفهام', 'question word'],
  conj: ['حرف عطف', 'conjunction'], conj_sub: ['أداة ربط', 'subordinating particle'], part: ['حرف', 'particle'], interj: ['اسم فعل أو صوت', 'interjection'],
  part_neg: ['حرف نفي', 'negation'], part_interrog: ['أداة استفهام', 'question particle'], verb_pseudo: ['حرف ناسخ', 'particle like a verb'], abbrev: ['اختصار', 'abbreviation'],
  adv_rel: ['ظرف', 'relative adverb'], adv_interrog: ['اسم استفهام', 'question adverb'], part_voc: ['حرف نداء', 'vocative'], part_restrict: ['أداة استثناء', 'exception'],
  part_verb: ['حرف تحقيق', 'verbal particle'], part_fut: ['حرف استقبال', 'future particle'], part_det: ['أداة تعريف', 'the'], part_focus: ['حرف تفصيل', 'focus particle'], part_connect: ['حرف ربط', 'connective'], verb_nom: ['اسم فعل', 'verbal noun'], pron_exclam: ['ما التعجبية', 'exclamation'],
};

const OBJ = { ه: ['هُ', '3MS'], ها: ['هَا', '3FS'], هما: ['هُمَا', '3D'], هم: ['هُمْ', '3MP'], هن: ['هُنَّ', '3FP'], ك: ['كَ', '2MS'], كم: ['كُمْ', '2MP'], كن: ['كُنَّ', '2FP'], ني: ['نِي', '1S'], نا: ['نَا', '1P'] };
const rewriteDiac = w => w.replace(/#\+*([تثدذرزسشصضطظلن])/g, '$1\u0651').replace(/#\+*/g, '').replace(/\u0627\+?\u064e([ةت])/g, '\u0627$1')
  .replace(/\+/g, '').replace(/([\u064e\u064f\u0650])ٱ[\u064e\u064f\u0650]/g, '$1ا').replace(/ٱ/g, 'ا').replace(/\u0651+/g, '\u0651').replace(/\u0627\u064b/g, '\u064b\u0627').replace(/\u0649\u064b/g, '\u064b\u0649').replace(/\u064fو\u0652/g, '\u064fو').replace(/\u0650ي\u0652/g, '\u0650ي');
const cite = (l, pos) => { l = l.replace(/ٱ/g, 'ا'); return pos === 'verb' && !/[اىيو]$/.test(l) ? l.replace(/\u0652?$/, '\u064e') : l; };

// 1َ2ْ3 -> فَعْل ; a fourth radical repeats the lam. NTWS = not a templatic word.
export function wazn(p) {
  if (!p || !/\d/.test(p)) return '';
  return p.replace(/ٱ/g, 'ا').replace(/\+/g, '').replace(/1/g, 'ف').replace(/2/g, 'ع').replace(/3/g, 'ل').replace(/[45]/g, 'ل').replace(/([فعل]ّ?)ا/g, '$1َا').replace(/([وي])ا/g, '$1َا').replace(/-/g, '').replace(/([فعل]\u0651?)ات$/, '$1َات').replace(/عّل/g, 'عَّل').replace(/\u064e+/g, '\u064e').normalize('NFC');
}
// The list writes every plain verb as فَعَل. The verb's own middle vowel says which it is: غَدِقَ is فَعِل and كَرُمَ is فَعُل
const ownVowel = (p, lex) => { const v = p === '1\u064e2\u064e3' && /^.\u064e.([\u064f\u0650])/.exec(lex.normalize('NFC'))?.[1]; return v ? `1\u064e2${v}3` : p; };
const FORMS = [[/^1َ2[َُِ]3$/, 'I'], [/^1ُ2ِ3$/, 'I'], [/^1[َُ]2[َِ]?ّ[َِ]?3$/, 'II'], [/^1[َُ][او]2[َِ]3$/, 'III'], [/^أ[َُ]1ْ?2[َِ]3$/, 'IV'],
  [/^تَ1َ2ّ?[َ]?ّ?3$/, 'V'], [/^تَ1َا2َ3$/, 'VI'], [/^[ٱا]ِ?نْ1َ2َ3$/, 'VII'], [/^[ٱا]ِ?1ْتَ2َ3$/, 'VIII'], [/^[ٱا]ِ?1ْ2َ3ّ$/, 'IX'], [/^[ٱا]ِ?سْتَ1ْ2َ3$/, 'X']];
export const formOf = p => (FORMS.find(([r]) => r.test(p)) || [])[1] || '';

// core.json keeps each prefix and ending as numbered pieces (build/pack_core.py). This writes them out again: [spelling, class, marks, pieces]
export function unpackCore(c) {
  if (!c.w) return c; const plain = c.w.map(p => p.split('/')[0]);
  const rows = G => { const out = []; for (const [k, list, gaps] of G) { let at = -1; list.forEach((e, i) => { at += 1 + (typeof gaps === 'number' ? (i ? 0 : gaps) : gaps[i]); const own = Array.isArray(e[0]) || typeof e[1] === 'string', p = own ? e[0] : e, d = own ? e[1] : p.map(x => plain[x]).join(''); out[at] = [e[2] && own ? e[2] : norm(d), k, d, p.map(x => c.w[x]).join('+')]; }); } return out; };
  const T = {}; for (const [n, t] of Object.entries(c.T)) { T[n] = {}; for (const [a, v] of Object.entries(t)) { let s = 0; T[n][a] = v.map(x => s += x); } } return { ...c, P: rows(c.P), S: rows(c.S), T };
}
export class Morph {
  // load(name) returns the parsed JSON of a file in data/morph
  constructor(load, roots, fixes = {}) { this.load = load; this.roots = roots; this.fix = Object.fromEntries(Object.entries(fixes).map(([k, v]) => [k.normalize('NFC'), v])); this.b = new Map(); }
  async init() {
    if (this.core) return;
    const c = unpackCore(await this.load('core.json'));
    const by = a => { const m = new Map(); for (const r of a) (m.get(r[0]) || m.set(r[0], []).get(r[0])).push(r); return m; };
    const t = o => new Map(Object.entries(o).map(([k, v]) => [+k, new Set(v)]));
    this.core = { P: by(c.P), S: by(c.S), AB: t(c.T.AB), BC: t(c.T.BC), AC: t(c.T.AC), B: c.B };
    this.mp = Math.max(...c.P.map(r => r[0].length)); this.ms = Math.max(...c.S.map(r => r[0].length));
  }
  async bucket(ch, next = '') {                     // the lexicon file for stems that begin with these two letters
    const from = this.core.B[ch]; if (!from) return null;
    let i = from.length - 1; while (i > 0 && !(next && from[i] <= next)) i--;
    const n = `s-${ch.codePointAt(0).toString(16)}-${i}.json`;
    if (!this.b.has(n)) this.b.set(n, this.load(n).then(d => {
      const m = new Map(); for (const r of d.s) (m.get(r[0]) || m.set(r[0], []).get(r[0])).push(r);
      return { m, l: d.l, p: d.p };
    }, () => { this.b.delete(n); return null; }));
    return this.b.get(n);
  }

  async raw(word) {                                 // every lexicon analysis of one spelling
    await this.init();
    const w = norm(word), plain = dediac(word).replace(/ٱ/g, 'ا'), out = [], { P, S, AB, BC, AC } = this.core;
    for (let p = 0; p <= Math.min(this.mp, w.length - 1); p++) {
      const pre = P.get(w.slice(0, p)); if (!pre) continue;
      const bk = await this.bucket(w[p], w[p + 1]); if (!bk) continue;
      for (let e = Math.max(p + 1, w.length - this.ms); e <= w.length; e++) {
        const suf = S.get(w.slice(e)), st = bk.m.get(w.slice(p, e)); if (!suf || !st) continue;
        for (const a of pre) { const ab = AB.get(a[1]), ac = AC.get(a[1]); if (!ab || !ac) continue;
          for (const b of st) { if (!ab.has(b[1])) continue; const bc = BC.get(b[1]); if (!bc) continue;
            for (const c of suf) if (bc.has(c[1]) && ac.has(c[1])) {
              const diac = rewriteDiac([a[2], b[2], c[2]].filter(Boolean).join('+')), l = bk.l[b[3]];
              out.push({ diac, pre: a[3], suf: c[3], sufd: c[2], stem: b[2], pat: bk.p[b[4]], lex: l[0], root: l[1], gloss: l[2], pos: l[3], lp: l[4], ft: b[5], exact: dediac(diac) === plain });
            } } }
      }
    }
    return out;
  }

  async analyze(input) {
    let word = input.trim().replace(/[^\u0621-\u065f\u0670\u0671\u06d6-\u06ed\u0640]/g, '');
    if (!dediac(word)) return { word: input, list: [] };
    const marks = /[\u064b-\u0650\u0652]/.test(word);
    let list = [], used = word;
    for (const f of spellings(word)) { list = await this.known(f); if (list.length) { used = f; break; } }
    if (marks && list.length) {                    // respect the vowels the reader typed
      const ok = list.filter(a => agrees(used, a.diac)); if (ok.length) list = ok;
    }
    if (list.some(a => a.exact)) list = list.filter(a => a.exact || a.lp > -14);
    let groups = group(list);
    for (const g of groups) { const x = this.fix[g.lex.normalize('NFC')]; if (x) { g.root = x[0]; g.key = rootKey(x[0]); g.also = x[1] || ''; } }
    const plain = groups.filter(g => !g.emph); if (plain.length && !marks) groups = plain;       // يدعُنَّ and the like only when nothing plainer fits
    if (!groups.length) groups = this.guess(dediac(used));
    return { word: dediac(input.trim()).replace(/[^\u0621-\u0671]/g, ''), marks, list: groups };
  }

  async known(f) {                                 // the lexicon first, then the marked additions
    let l = await this.raw(f); if (l.length) return l;
    l = await this.twoObjects(f); if (l.length) return l;
    l = await this.object(f); if (l.length) return l;
    l = await this.participle(f); if (l.length) return l;
    const p = dediac(f).replace(/ٱ/g, 'ا'); let m;
    if (/[^و]و$/.test(p)) { l = await this.raw(p + 'ا'); if (l.length) return l.map(a => ({ ...a, exact: true })); }   // جاءو
    if ((m = p.match(/^(.{0,2})اليل(ة?)$/)) || (m = p.match(/^(.{0,2})للي?ل(ة?)$/))) return this.raw(p.replace(/ل?ليل/, 'لليل').replace(/اليل/, 'الليل'));
    if ((m = p.match(/^(ي?ا)(..+)$/)) && p.startsWith('يا')) {                        // vocative written joined
      l = await this.raw(p.slice(2)); if (l.length) return l.map(a => ({ ...a, diac: 'يَا' + a.diac, pre: 'يَا/VOC+' + a.pre }));
    }
    if ((m = p.match(/^([وف]?)ل([يتنأا].+)$/))) {                                      // emphatic lam on a present verb
      l = (await this.raw(m[2])).filter(a => a.pos === 'verb' && a.ft[0] === 'i' && !/(CONJ|PART)/.test(a.pre));
      const c = { و: 'وَ/CONJ+', ف: 'فَ/CONJ+' }[m[1]] || '';
      if (l.length) return l.map(a => ({ ...a, diac: (m[1] ? m[1] + 'َ' : '') + 'لَ' + a.diac, pre: c + 'لَ/EMPHATIC_PART+' + a.pre }));
    }
    if (/[^ا]ون$/.test(p)) {                                                          // object ya dropped: أطيعونِ
      l = (await this.raw(p + 'ي')).filter(a => /DO:1S/.test(a.suf));
      if (l.length) return l.map(a => ({ ...a, diac: a.diac.replace(/ي$/, ''), exact: true }));
    }
    return [];
  }

  // one object on a verb the lexicon lists without objects: فاحذروه = احذروا + ه
  async object(w) {
    const x = dediac(w), out = [];
    for (const o of ['هما', 'ها', 'هم', 'هن', 'كم', 'كن', 'ني', 'نا', 'ه', 'ك']) {
      if (!x.endsWith(o) || x.length - o.length < 3) continue;
      let r = x.slice(0, -o.length); if (/تمو$/.test(r)) r = r.slice(0, -1); else if (/و$/.test(r)) r += 'ا';
      for (const a of await this.raw(r)) if (a.pos === 'verb' && a.exact && !/DO:/.test(a.suf)) {
        const d = OBJ[o][0], st = a.diac.replace(/وا\u0652?$/, 'و').replace(/تُمْ?$/, 'تُمُو');
        out.push({ ...a, diac: st + (/[ِي]$/.test(st) && d[0] === 'ه' ? d.replace('ُ', 'ِ') : d), suf: a.suf + '+' + d + '/XVSUFF_DO:' + OBJ[o][1], x: 'obj', exact: true });
      }
      if (out.length) break;
    }
    return out;
  }

  async participle(w) {
    w = dediac(w).replace(/ٱ/g, 'ا');
    const m0 = w.match(/^([وف]?)([بكل]?)(ال|(?<=ل)ل)?(.+)$/); if (!m0) return [];
    const opts = [[m0[1], m0[2], m0[3] || '', m0[4]], [m0[1], '', '', m0[2] + (m0[3] || '') + m0[4]], ['', '', '', w]], out = [];
    const SF = [['', '', ''], ['ة', 'َة', 'NSUFF_FEM_SG'], ['ه', 'َة', 'NSUFF_FEM_SG'], ['ات', 'َات', 'NSUFF_FEM_PL'], ['ون', 'ُونَ', 'NSUFF_MASC_PL_NOM'], ['ين', 'ِينَ', 'NSUFF_MASC_PL_GEN'], ['ان', 'َانِ', 'NSUFF_MASC_DU_NOM']];
    for (const [c, pr, al, body] of opts) for (const [s, sd, sk] of SF) {
      if (!body.endsWith(s) || body.length - s.length < 3) continue;
      const b = body.slice(0, body.length - s.length);
      const add = (a, st, lex, pat, kind) => out.push({
        diac: rewriteDiac((c ? c + 'َ' : '') + ({ ب: 'بِ', ك: 'كَ', ل: 'لِ' }[pr] || '') + (al ? (pr === 'ل' ? '#' : 'ال#') : '') + st + sd), stem: st, lex, pat, root: a.root, gloss: a.gloss, pos: 'adj', lp: a.lp, x: 'deriv', kind, from: cite(a.lex, 'verb'),
        pre: [c && c + 'َ/CONJ', pr && pr + '/PREP', al && 'ال/DET'].filter(Boolean).join('+'), suf: sk ? sd + '/' + sk : '', ft: 'ms', exact: true });
      const verb = async (x, t) => (await this.raw(x)).filter(a => a.pos === 'verb' && a.ft[0] === t && !/CONJ|PART|PREP|DO:/.test(a.pre + a.suf));
      const once = new Set(), uniq = (a, k) => { const i = a.lex + k; if (once.has(i)) return false; once.add(i); return true; };
      if (b[0] === 'م') for (const tail of s ? ['', 'ي'] : [''])
        if (b.length + tail.length > 3)
        for (const a of await verb('ي' + b.slice(1) + tail, 'i')) {
          if (!/IV3MS/.test(a.pre) || formOf(a.pat) === 'I' || !formOf(a.pat) || !uniq(a, a.ft[1])) continue;
          let st = a.diac.replace(/^ي[\u064e\u064f]/, 'مُ').replace(/[\u064b-\u0650\u0652]$/, ''); const v = a.ft[1] === 'a' ? 'ِ' : 'َ';
          if (tail || /[يى]$/.test(st)) st = s ? st.replace(/[\u064e-\u0650]?[يى]$/, '') : st;
          else st = st.replace(/[\u064e-\u0650]([\u0621-\u064a]\u0651?)$/, v + '$1');
          add(a, st, st + (tail ? 'ٍ' : ''), '', a.ft[1] === 'a' ? 'اسم فاعل|active participle' : 'اسم مفعول|passive participle');
        }
      if (b[1] === 'ا' && b[0] !== 'ا' && b.length === 4 && s !== 'ان') for (const x of b[2] === 'ئ' ? [b[0] + 'ا' + b[3]] : [b[0] + b[2] + b[3]])
        for (const a of await verb(x, 'p')) if (formOf(a.pat) === 'I' && a.ft[1] === 'a' && /3MS/.test(a.suf) && uniq(a, 'f')) add(a, `${b[0]}َا${b[2]}ِ${b[3]}`, `${b[0]}َا${b[2]}ِ${b[3]}`, '1َا2ِ3', 'اسم فاعل|active participle');
      if (/^م...?$|^م..و.$/.test(b) && b[3] === 'و' && b.length === 5)
        for (const a of await verb(b[1] + b[2] + b[4], 'p')) if (formOf(a.pat) === 'I' && a.ft[1] === 'a' && /3MS/.test(a.suf) && uniq(a, 'm')) add(a, `مَ${b[1]}ْ${b[2]}ُو${b[4]}`, `مَ${b[1]}ْ${b[2]}ُو${b[4]}`, 'مَ1ْ2ُو3', 'اسم مفعول|passive participle');
      if (out.length) return out;
    }
    return out;
  }

  // verb + object + object: كم/تم take a waw before the second pronoun (أسقيناكمُوهُ)
  async twoObjects(w) {
    const m = dediac(w).match(/^(.{4,}?)(ه|ها|هما|هم|هن|ك|كم|كن|ني|نا)$/); if (!m) return [];
    const out = [];
    for (const o of Object.keys(OBJ)) {
      const x = dediac(w); if (!x.endsWith(o)) continue;
      let r = x.slice(0, -o.length), waw = false;
      if (/[كه]مو$/.test(r)) { r = r.slice(0, -1); waw = true; }
      if (r.length < 4) continue;
      for (const a of await this.raw(r)) {
        const last = a.suf.split('+').at(-1).split('/')[1] || '';
        if (a.pos !== 'verb' || !last.startsWith('XVSUFF_DO:') || /XVSUFF_DO.*XVSUFF_DO/.test(a.suf)) continue;
        const p1 = +last.split(':')[1][0], p2 = +OBJ[o][1][0];
        if (p1 > p2 || (p1 === p2 && p1 !== 3) || (/كم$|هم$/.test(r) && !waw)) continue;
        const joint = waw ? a.diac.replace(/\u0652?$/, 'ُو') : a.diac;
        const d = /ِ$|ِي$/.test(joint) && OBJ[o][0].startsWith('ه') ? OBJ[o][0].replace('ُ', 'ِ') : OBJ[o][0];
        out.push({ ...a, diac: joint + d, suf: a.suf.replace(/كُم(\/XVSUFF_DO:2MP)$/, waw ? 'كُمُو$1' : 'كُم$1') + '+' + d + '/XVSUFF_DO:' + OBJ[o][1], x: 'obj2', exact: true });
      }
    }
    return out;
  }

  guess(w) {
    const PR = ['', 'و', 'ف', 'ب', 'ك', 'ل', 'س', 'ال', 'وال', 'فال', 'بال', 'كال', 'لل', 'ولل', 'أ', 'وب', 'ول', 'وس', 'فس', 'ي', 'ت', 'ن', 'ا', 'وي', 'وت', 'في', 'فت', 'سي', 'ست', 'م', 'مت', 'ان', 'است', 'مست', 'يست', 'تست', 'الم', 'المت', 'المست', 'الت', 'الا', 'الاست'];
    const SU = ['', 'ه', 'ها', 'هم', 'هن', 'هما', 'ك', 'كم', 'ي', 'نا', 'ني', 'ون', 'ين', 'ان', 'ات', 'ة', 'ت', 'تم', 'وا', 'ا', 'وه', 'اء', 'ية', 'يه', 'ته', 'تها', 'تهم'];
    const found = new Map();
    for (const p of PR) for (const s of SU) {
      if (!w.startsWith(p) || !w.endsWith(s) || w.length - p.length - s.length < 2) continue;
      const core = w.slice(p.length, w.length - s.length);
      const c = [core, core.replace(/(?!^)[اويئ](?!$)/g, ''), core.replace(/^(.)(.)?ت/, '$1$2')];
      for (const x of c) for (const k of [rootKey(x), ...(x.length === 3 && x[1] === 'ا' ? [rootKey(x[0] + 'و' + x[2]), rootKey(x[0] + 'ي' + x[2])] : [])])
        if (k.length >= 3 && k.length <= 5 && this.roots?.has(k)) { const cost = p.length + s.length + (x === core ? 0 : 1.5) + (core.length - x.length); if (!(found.get(k)?.cost <= cost)) found.set(k, { cost, p, s, core }); }
    }
    return [...found].sort((a, b) => a[1].cost - b[1].cost).slice(0, 4).map(([k, f]) => ({ root: k, key: k, x: 'guess', diac: w, lex: '', gloss: '', pos: '', pat: '', wazn: '', form: '', segs: [f.p, f.core, f.s].filter(Boolean).map((t, i) => ({ t, k: f.p && !i ? 'pre' : t === f.core ? 'stem' : 'suf', ar: '', en: '' })), feats: { ar: [], en: [] }, alts: [], lp: -99 }));
  }
}

// Spellings to try in turn. Quran script writes a small alif for a long a, a bare hamza before alif for آ,
// and a hamza with no seat; each is turned into ordinary spelling first.
function spellings(w) {
  const a = w.replace(/\u0640?\u0670\u0653?/g, '\u0670').replace(/[ىو]\u0670(?=[\u064b-\u0652]*[\u0621-\u064a])/g, 'ا').replace(/ى\u0670/g, 'ى').replace(/\u0670/g, 'ا').replace(/[\u06e6\u06e7](?=[\u064b-\u0652]*[\u0621-\u064a])/g, 'ي')
    .replace(/ء\u064e?ا(?!\u0653)/g, 'آ').replace(/^ء(?=\u064e?[أإؤ])/, 'أ').replace(/اا/g, 'ا');
  const out = [];
  for (const x of [a, w]) {
    const seats = /\u0640?\u0654/.test(x) ? ['أ', 'ئ', 'ؤ', 'ء'].map(h => x.replace(/\u0640?\u0654/g, h)) : /^ء/.test(x) ? [x, 'أ' + x.slice(1)] : [x];
    for (const y of seats) out.push(y.replace(/[\u06d6-\u06ed\u0653]/g, '').replace(/ؤا$/, (m) => m));
    if (/ءو/.test(dediac(x))) out.push(dediac(x).replace(/ءو/, 'ؤو').replace(/([^ا])$/, m => m === 'و' ? 'وا' : m));
    if (/ؤ[\u064b-\u0652]*ا$/.test(dediac(x))) out.push(dediac(x).replace(/ا?ؤا$/, 'اء'));
  }
  return [...new Set(out)];
}
const bare = s => s.replace(/[إأآٱ]/g, 'ا');
function agrees(typed, diac) {                     // typed vowels must match where given, and a doubled letter is a letter of its own; the last letter's ending may differ
  const sp = s => [...bare(s).matchAll(/([\u0621-\u064a])([\u064b-\u0652\u0670]*)/g)].map(m => [m[1], [...m[2]].filter(c => c !== '\u0652').sort().join('')]);
  const a = sp(typed.replace(/\u0670/g, '')), b = sp(diac.replace(/\u0670/g, ''));
  if (a.length !== b.length) return false;
  return a.every(([l, v], i) => !v || (i === a.length - 1 && v.includes('\u0651') === b[i][1].includes('\u0651')) || v === b[i][1] || (l === 'ا' && !b[i][1]) || (i && 'اوي'.includes(l)) || (i + 1 < a.length && 'اوى'.includes(a[i + 1][0]) && !b[i][1]));
}

function segments(a) {
  const out = [];
  for (const x of a.pre.split('+').filter(Boolean)) {
    const [t, k] = x.split('/'); if (!t) continue;
    if (/^IV\d/.test(k)) { const w = WHO[k.slice(2)] || ['', '']; out.push({ t, k: 'pre', ar: 'حرف مضارعة: ' + w[0], en: 'present marker: ' + w[1] }); }
    else { const m = PRE[k] || ['', '']; out.push({ t: t.replace('#', ''), k: 'pre', ar: m[0], en: m[1] }); }
  }
  const v = a.pos === 'verb', q = POS[a.pos] || [a.pos, a.pos];
  const asp = { p: ['فعل ماض', 'past verb'], i: ['فعل مضارع', 'present verb'], c: ['فعل أمر', 'imperative'] }[a.ft[0]];
  out.push({ t: a.stem.replace(/ٱ/g, 'ا'), k: 'stem', ar: v ? asp[0] : a.kind ? a.kind.split('|')[0] : q[0], en: v ? asp[1] : a.kind ? a.kind.split('|')[1] : q[1] });
  let nObj = 0; const obj = (a.suf.match(/XVSUFF_DO/g) || []).length;
  for (const x of a.suf.split('+').filter(Boolean)) {
    const [t, k = ''] = x.split('/'); if (!t || t === '(null)') continue;
    const who = WHO[(k.match(/(?:SUBJ:|DO:|PRON_)(\d?[A-Z]+)/) || [])[1]] || ['', ''];
    if (/_DO:/.test(k)) { nObj++; const n = obj > 1 ? [' أول', ' ثان'][nObj - 1] : ''; out.push({ t, k: 'suf', ar: `مفعول به${n}: ${who[0]}`, en: `${obj > 1 ? ['first ', 'second '][nObj - 1] : ''}object: ${who[1]}` }); }
    else if (/SUBJ:/.test(k)) { if (/[^\u064b-\u0652]/.test(t)) out.push({ t, k: 'suf', ar: 'ضمير الفاعل: ' + who[0], en: 'subject: ' + who[1] }); }
    else if (/POSS_PRON/.test(k)) out.push({ t, k: 'suf', ar: 'مضاف إليه: ' + who[0], en: 'possessor: ' + who[1] });
    else if (/^PRON/.test(k)) out.push({ t, k: 'suf', ar: 'ضمير: ' + who[0], en: 'pronoun: ' + who[1] });
    else if (/NSUFF_FEM_SG/.test(k)) out.push({ t, k: 'suf', ar: 'تاء التأنيث', en: 'feminine' });
    else if (/NSUFF_FEM_PL/.test(k)) out.push({ t, k: 'suf', ar: 'جمع مؤنث سالم', en: 'feminine plural' });
    else if (/NSUFF_MASC_PL/.test(k)) out.push({ t, k: 'suf', ar: 'جمع مذكر سالم', en: 'masculine plural' });
    else if (/NSUFF_.*DU/.test(k)) out.push({ t, k: 'suf', ar: 'علامة التثنية', en: 'dual' });
  }
  return out;
}

function feats(a) {
  const ar = [], en = [], add = x => { if (x && x[0]) { ar.push(x[0]); en.push(x[1]); } };
  if (a.pos === 'verb') {
    add({ a: ['مبني للمعلوم', 'active'], p: ['مبني للمجهول', 'passive'] }[a.ft[1]]);
    const m = a.suf.match(/MOOD:([A-Z]+)/); if (a.ft[0] === 'i' && m) add(MOOD[m[1]]);
    const s = a.suf.match(/SUBJ:(\d[A-Z]+)/) || a.pre.match(/IV(\d[A-Z]+)/); if (s) { const w = WHO[s[1]]; if (w) add(['الفاعل: ' + w[0], 'subject: ' + w[1].split(' / ')[0]]); }
  } else {
    add({ m: ['مذكر', 'masculine'], f: ['مؤنث', 'feminine'] }[/FEM/.test(a.suf) ? 'f' : a.ft[0]]);
    add({ s: ['مفرد', 'singular'], p: ['جمع', 'plural'], d: ['مثنى', 'dual'] }[/_PL/.test(a.suf) ? 'p' : /_DU/.test(a.suf) ? 'd' : a.ft[1]]);
  }
  return { ar, en };
}
const caseOf = a => { const m = a.suf.match(/CASE_(?:IN)?DEF_([A-Z]+)/) || a.suf.match(/_(NOM|ACC|GEN)(?:_POSS)?(?:$|\+|\/)/); return m ? CASE[m[1]] : null; };

// one reading = same lexeme, stem, attached pieces; case and mood endings are listed inside it
function group(list) {
  const g = new Map();
  for (const a of list) {
    const segs = segments(a), id = [a.lex, a.root, a.pos, a.pat, a.pos === 'verb' ? a.ft.slice(0, 2) : a.ft[1], a.stem.replace(/[\u064b-\u0652]$/, ''), segs.filter(s => s.k !== 'stem').map(s => s.t + (/مضارع/.test(s.ar) ? s.ar : s.k === 'pre' && !/عطف|الجواب|استئناف/.test(s.ar) ? s.ar : '')).join()].join('|');
    let r = g.get(id);
    if (!r) {
      r = { root: /[A-Z]/.test(a.root) ? '' : a.root, key: /[A-Z]/.test(a.root) ? '' : rootKey(a.root), lex: cite(a.lex, a.pos), gloss: a.gloss, pos: a.pos, pat: a.pat, wazn: wazn(a.pos === 'verb' ? ownVowel(a.pat, a.lex) : a.pat), form: a.pos === 'verb' ? formOf(a.pat) : '', diac: a.diac, segs, feats: feats(a), alts: [], lp: a.lp, x: a.x, emph: /MOOD:[EX]/.test(a.suf), from: a.from, exact: a.exact };
      r.score = Math.max(a.lp, -16) + (a.exact ? 3 : 0) - 1.1 * segs.filter(s => s.k === 'pre' && !/مضارع|تعريف/.test(s.ar)).length - (/INTERROG/.test(a.pre) ? 3 : 0) - (a.ft[1] === 'p' && a.pos === 'verb' ? 2.5 : 0) - (a.pos === 'noun_prop' ? 2 : 0) - (/MOOD:[EX]/.test(a.suf) ? 4 : 0) - (a.ft[0] === 'c' && a.pos === 'verb' ? 1.5 : 0) + (r.key ? 0 : -1);
      g.set(id, r);
    }
    const c = caseOf(a); const e = { d: a.diac, ar: c?.[0] || '', en: c?.[1] || '' };
    if (!r.alts.some(x => x.d === e.d)) r.alts.push(e);
  }
  // A plain word comes before the name that was made of it: أسد is the lion first, and then a man's name. The two change places, so the word keeps its rank among the others
  const all = [...g.values()]; for (const n of all) if (n.pos === 'noun_prop' && n.key) { const c = all.filter(c => /^(noun|adj)$/.test(c.pos) && c.key === n.key && c.lex === n.lex && c.diac.replace(ENDS, '') === n.diac.replace(ENDS, '')).sort((a, b) => b.score - a.score)[0]; if (c && c.score < n.score) [c.score, n.score] = [n.score, c.score]; }
  return all.sort((a, b) => b.score - a.score);
}
