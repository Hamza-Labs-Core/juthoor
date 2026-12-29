#!/bin/sh
# Makes everything under page/data that is not in the repository, from the unpacked data in .data (build/get_data.sh) and the settings in site.json.
# usage: build/site.sh [DATA_DIR]        about 2 minutes and 5 GB of memory
set -eu
cd "$(dirname "$0")/.."
from=${1:-.data}; tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
hidden=$(node -p "JSON.parse(require('fs').readFileSync('site.json','utf8')).hidden_books.join()")
rm -rf page/data/s page/data/said page/data/found page/data/forest page/data/check
python3 build/run_on.py "$from/relations" "$from/text" "$tmp/own"         # entries that ran on into the next one go back to their own root
python3 build/site_text.py "$tmp/own/text" "$tmp/text"            # the settings: hidden books, notes, contact
python3 build/shards.py "$tmp/text" "$from/family" page/data/s
python3 build/check_split.py "$from/check" page/data/check
python3 build/poets.py "$tmp/own/relations" "$tmp/text" "$tmp/named" "$hidden"      # the poet of each line, from the words around it, the notes, and the other places where it is quoted
python3 pipelines/relations/whole.py "$tmp/named" "$tmp/own/text" "$tmp/whole" "$hidden"      # each meaning as one whole passage of its book
node --max-old-space-size=5000 build/said.mjs "$tmp/whole" "$from/spoken" page/data/said "$hidden"
node build/small.mjs page                                    # loan words and names that have an article but no root
node build/forest.mjs page/data
node --max-old-space-size=5000 build/found.mjs page
node build/home.mjs page
node build/sitemap.mjs page
