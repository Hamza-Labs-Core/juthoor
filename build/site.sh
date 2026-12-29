#!/bin/sh
# Makes everything under page/data that is not in the repository, from the unpacked data in .data (build/get_data.sh) and the settings in site.json.
# usage: build/site.sh [DATA_DIR]        about 2 minutes and 5 GB of memory
set -eu
cd "$(dirname "$0")/.."
from=${1:-.data}; tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
hidden=$(node -p "JSON.parse(require('fs').readFileSync('site.json','utf8')).hidden_books.join()")
rm -rf page/data/s page/data/said page/data/found page/data/forest page/data/check
python3 build/mend.py "$from/relations" "$from/text" "$tmp/mended"         # spaces that Shamela's copy of a book lost, and letters it added
python3 build/run_on.py "$tmp/mended/relations" "$tmp/mended/text" "$tmp/own"         # entries that ran on into the next one go back to their own root
python3 build/site_text.py "$tmp/own/text" "$tmp/text"            # the settings: hidden books, notes, contact
TEXT="$tmp/text" sh pipelines/words/run.sh "$from" "$tmp/words" > "$tmp/words.log" 2>&1 & words=$!                       # the words that the books explain, root by root
python3 build/check_split.py "$from/check" page/data/check "$tmp/mended/stuck.txt"
python3 build/poets.py "$tmp/own/relations" "$tmp/text" "$tmp/named" "$hidden"      # the poet of each line, from the words around it, the notes, and the other places where it is quoted
python3 pipelines/relations/whole.py "$tmp/named" "$tmp/own/text" "$tmp/whole" "$hidden"      # each meaning as one whole passage of its book
node --max-old-space-size=5000 build/said.mjs "$tmp/whole" "$from/spoken" page/data/said "$hidden"
wait $words || { tail -20 "$tmp/words.log"; exit 1; }; grep -v '^\[' "$tmp/words.log"
python3 pipelines/words/strays.py "$tmp/words/site/family"
python3 build/shards.py "$tmp/text" "$tmp/words/site/family" page/data/s
node build/small.mjs page                                    # loan words and names that have an article but no root
node build/forest.mjs page/data
node --max-old-space-size=5000 build/found.mjs page
node build/home.mjs page
node build/sitemap.mjs page
node build/voice_known.mjs page "$tmp/words/site/family" "$from/voice-words.txt"      # which words may be given the site's voice
node build/voice_lands.mjs page "$from/voice-lands.txt"      # and which spoken words may be given their country's
