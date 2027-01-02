#!/bin/sh
# Fetches the data the site is made from into .data/, out of the site's own private store (docs/STORE.md), and checks each file against its SHA-256 in site.json.
# The other language books (docs/LIBRARY.md) and the list of the manuscripts (docs/MANUSCRIPTS.md) may not be in the store yet: then the site is made without them, and it says so. Any other fault stops here.
# needs: CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID
set -eu
cd "$(dirname "$0")/.."
mkdir -p .data
node -p "Object.entries(JSON.parse(require('fs').readFileSync('site.json','utf8')).data.source).map(([k, f]) => f.file + ' ' + f.sha256 + ' ' + k).join('\n')" | while read -r file sum kind; do
  if ! node build/store/get.mjs "source/$file" "$sum" ".data/$file" 2> .data/why; then
    cat .data/why >&2; grep -q 'HTTP 404' .data/why && case $kind in library) without='the other language books';; manuscripts) without='the manuscripts';; *) exit 1;; esac || exit 1
    echo "::warning::$file is not in the store yet, so the site is made without $without"; continue
  fi
  tar -xJf ".data/$file" -C .data; rm ".data/$file"
done
