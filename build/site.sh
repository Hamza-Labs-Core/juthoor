#!/bin/sh
# Makes everything under page/data that is not in the repository, from the unpacked data in .data (build/get_data.sh) and the settings in site.json.
# usage: build/site.sh [DATA_DIR]        about 12 minutes on four cores and 5 GB of memory
set -eu
export PYTHONHASHSEED=0           # the same data make the same files each time: a word that stands evenly under two roots does not change them from one version to the next
cd "$(dirname "$0")/.."
from=${1:-.data}; tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
hidden=$(node -p "JSON.parse(require('fs').readFileSync('site.json','utf8')).hidden_books.join()")
export LOOK="$tmp/look.jsonl"         # what stood as poetry, hadith or a proverb and is a verse of the Quran, or may be one (build/scripture.py)
rm -rf page/data/s page/data/said page/data/found page/data/forest page/data/check page/data/w page/data/st page/data/r page/data/f page/data/g page/data/lib page/data/ac page/data/ms
python3 build/mend.py "$from/text" "$tmp/mended"         # spaces that Shamela's copy of a book lost, and letters it added
python3 build/run_on.py "$tmp/mended/text" "$tmp/own"         # entries that ran on into the next one go back to their own root
[ -f "$from/added.jsonl" ] || export ADDED=0         # without the entries that were lost, a few words of the lists have no place
python3 build/holes.py "$from/text" $([ -f "$from/added.jsonl" ] && echo "$from/added.jsonl")       # does a book jump over pages? It only names them
python3 build/roots.py "$tmp/own/text" "$from/family" "$tmp/rooted" "$from/added.jsonl"         # every entry under the root that the books give it, and the entries that were lost
python3 build/by_word.py "$tmp/rooted/text" "$from/by-word" "$from/relations/quran/text"         # the books that go by words and not by roots, each word under the root that the others give it
python3 build/site_text.py "$tmp/rooted/text" "$tmp/text"            # the settings: hidden books, notes, contact
FAMILY="$tmp/rooted/family" TEXT="$tmp/text" sh pipelines/words/run.sh "$from" "$tmp/words" > "$tmp/words.log" 2>&1 & words=$!                       # the words that the books explain, root by root
bash pipelines/relations/run.sh "$tmp/rooted/text" "$from/relations/quran" "$tmp/rooted/relations"         # what every tab says of a root, worked out from the text of the books as it stands now
python3 pipelines/words/words.py "$tmp/text" "$tmp/counted"          # every word of the books, how often and in how many of them
python3 build/check_split.py "$from/check" page/data/check "$tmp/mended/stuck.txt" "$tmp/counted"
python3 build/poets.py "$tmp/rooted/relations" "$tmp/text" "$tmp/named" "$hidden"      # the poet of each line, from the words around it, the notes, and the other places where it is quoted
python3 pipelines/relations/whole.py "$tmp/named" "$tmp/rooted/text" "$tmp/whole" "$hidden"      # each meaning as one whole passage of its book
node --max-old-space-size=5000 build/said.mjs "$tmp/whole" "$from/spoken" page/data/said "$hidden"
wait $words || { tail -20 "$tmp/words.log"; exit 1; }; grep -v '^\[' "$tmp/words.log"
python3 pipelines/words/strays.py "$tmp/words/site/family"
python3 build/word_roots.py "$tmp/words/site/family" "$tmp/words/juthoor-words.db" "$tmp/text" texts/two-roots.json "$tmp/word-roots.db" "$tmp/family" page/data/w      # one list of words, each with its roots and the books behind them: the trees, the search and the check all read it
python3 build/shards.py "$tmp/text" "$tmp/family" page/data/s
python3 build/rule.py page/data                             # and the words that open only when they are looked for
python3 build/standing.py page/data                         # what the sources say of a word: wrong, weak, borrowed, the better of two
python3 build/academies.py page/data                        # the words that the academies of the Arabic language published in their lists of terms, each with its list: no meaning
node build/held.mjs page                                     # every spelling that the dictionaries print, and those that are only called mistakes: the word check
node build/wazn.mjs page/data page/lib/wazn_list.js          # the patterns that the books' words have
node build/first.mjs page                                    # a spelling that is a verb and a noun: which one it opens with
node build/quran.mjs page                                    # every word of the Quran opens on itself, under its own root
node build/usual.mjs page                                    # a spelling without harakat opens on the reading that people mean: texts/usual.tsv.xz. Before the trees are made, since a fruit keeps the number of its reading
node build/came.mjs page                                     # how a word that never changes came about, in the books' words: texts/came.json
node build/peoples.mjs page                                  # the words that the books call a tribe or a people, in their own words
node build/tribes.mjs page                                  # what the books tell of the speech of each tribe and region, a page for each
node build/small.mjs page                                    # loan words and names that have an article but no root
for i in 0 1 2 3; do PART=$i/4 node --max-old-space-size=3000 build/gists.mjs page/data page/data/g > "$tmp/gists-$i" 2>&1 & eval g$i=$!; done; for i in 0 1 2 3; do eval wait \$g$i || { cat "$tmp/gists-$i"; exit 1; }; tail -1 "$tmp/gists-$i"; done      # the short meaning of each word, as places in what the books say
[ ! -d "$from/library" ] || python3 build/library.py "$from/library" page/data page/data/lib "$(node -p "JSON.parse(require('fs').readFileSync('site.json','utf8')).library.sets.join()")" "$(node -p "(JSON.parse(require('fs').readFileSync('site.json','utf8')).library?.hidden_books || []).join()")" "$from/relations/quran/text"      # the other language books: poetry, proverbs, grammar, measures (docs/LIBRARY.md)
echo '{}' > worker/manuscripts.json; [ ! -d "$from/manuscripts" ] || python3 build/manuscripts.py "$from/manuscripts" page/data page/data/ms worker/manuscripts.json "$hidden" "$(node -p "(JSON.parse(require('fs').readFileSync('site.json','utf8')).manuscripts?.leave || []).join()")"      # the handwritten copies of the books: on which page of each a root stands (docs/MANUSCRIPTS.md)
python3 build/scripture.py "$LOOK"; [ -z "${LOOKED:-}" ] || cp "$LOOK" "$LOOKED"         # LOOKED: a file for the lines themselves, never in the repository or a log
node --max-old-space-size=5000 build/uses.mjs page      # a word that no book explains: the sentences in which the books use it
node build/forest.mjs page/data
node --max-old-space-size=5000 build/found.mjs page
node build/home.mjs page
node build/counted.mjs page                                # how many books the first page says there are
echo '{"kinds":{}}' > worker/store.json                    # until build/store/pack.py has packed the books, they are read as files
node build/sitemap.mjs page                                # every root, and every word whose own page says that it is for search engines: two minutes, for it asks each one
node build/recitation.mjs page                              # when each word of a verse is recited, if the recitation is on
node build/voice_known.mjs page "$tmp/family" "$from/voice-words.txt"      # which words may be given the site's voice
node build/voice_lands.mjs page "$from/voice-lands.txt"      # and which spoken words may be given their country's
if [ -f "$from/english/sources.jsonl.xz" ]; then sh pipelines/english/run.sh "$from/english" "$tmp/english" page/data; fi          # the translations: English, each meaning with its source, and the other languages
n=$(python3 build/store/pack.py --left page); echo "$n files in the site"; [ "$n" -lt 19900 ] || { echo 'Cloudflare takes 20,000 files at most on the free plan'; exit 1; }
(cd page && find . -type f ! -path ./data/s/version.json | LC_ALL=C sort | xargs -d '\n' sha256sum) | sha256sum | sed 's/^\(.\{16\}\).*/{"v":"\1"}/' > page/data/s/version.json      # the name of this version, by all that is in it: a page that was open before asks for it (page/lib/dictionary.js)
[ -z "${KEEP:-}" ] || cp "$tmp/word-roots.db" "$KEEP"                              # the list of words with its links, for the database (build/store/words.py)
