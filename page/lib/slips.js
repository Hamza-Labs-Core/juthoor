// Small everyday words that many people write the same wrong way, and the right spelling of each. The one list for the page, the API and the MCP tool.
// It is about how people write, which no book tells, so it is a list and not a rule. Two rules bound it: a word that five of the books or more explain is a word, and here only a likelier one is named beside it (page/check.js: نضر, رؤف);
// and what is joined before one of these (و ف ب ل ك) or after it (a pronoun) changes nothing: وهاذا and لاكنهم are slips as هاذا is.
const LIST = 'شئ شيء|شيئ شيء|هاذا هذا|هاذه هذه|هازا هذا|هادا هذا|ذالك ذلك|زلك ذلك|كذالك كذلك|لاكن لكن|لاكنه لكنه|لاكنها لكنها|هاؤلاء هؤلاء|هؤلائ هؤلاء|اللذي الذي|الاذي الذي|اللتي التي|الذيين الذين|إلاه إله|الرحمان الرحمن|انشالله إن شاء الله|إنشالله إن شاء الله|انشاءالله إن شاء الله|مسؤل مسؤول|رؤف رؤوف|أيظا أيضا|ايظا أيضا|ضهر ظهر|نضر نظر';
export const SLIPS = new Map(LIST.split('|').map(l => { const i = l.indexOf(' '); return [l.slice(0, i), l.slice(i + 1)]; }));
const AFTER = ['هما', 'كما', 'ها', 'هم', 'هن', 'كم', 'كن', 'نا', 'ني', 'ه', 'ك', 'ي'];
// the right spelling of w (no harakat), or undefined
export function slip(w) {
  for (let i = 0; i < 3; i++) {                     // و or ف, and then ب ل ك
    if (i && !(i === 1 ? /^[وفبلك]/ : /^[وف][بلك]/).test(w)) break; const x = w.slice(i), pre = w.slice(0, i); if (x.length < 2) break;
    const to = SLIPS.get(x); if (to) return / /.test(to) && pre && !/^[وف]$/.test(pre) ? undefined : pre + to;
    for (const s of AFTER) { const y = x.slice(0, -s.length); if (x.endsWith(s) && y.length > 2 && SLIPS.has(y) && y.at(-1) === SLIPS.get(y).at(-1) && !/ /.test(SLIPS.get(y))) return pre + SLIPS.get(y) + s; }
  }
}
