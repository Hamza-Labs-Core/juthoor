// The bar with the words a reader went through: not for the tabs of one word. usage: node tests/trail_bar.mjs
import { open } from './browser.mjs'; let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : x); };
const { go, text, $, tab } = await open({ hash: '#كتاب', width: 1300 }); ok('opened at a word: no bar', $('#trail').hidden); await tab('words'); ok('a tab of the same word opens none', $('#trail').hidden, text('#trail')); await tab('say'); ok('nor does a second', $('#trail').hidden, text('#trail')); await go('شجر'); ok('another word does', !$('#trail').hidden && $('#trail').querySelectorAll('li').length === 2, text('#trail'));
console.log(bad ? `${bad} failed` : 'all checks of the trail pass'); process.exit(bad ? 1 : 0);
