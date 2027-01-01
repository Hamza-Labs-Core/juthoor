#!/bin/sh
# Fetches the data the site is made from into .data/, out of the site's own private store (docs/STORE.md), and checks each file against its SHA-256 in site.json.
# NO_LIBRARY=1: without the other language books (docs/LIBRARY.md), for a try before they are in the store
# needs: CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID
set -eu
cd "$(dirname "$0")/.."
mkdir -p .data
node -p "const d = JSON.parse(require('fs').readFileSync('site.json','utf8')).data; [...Object.values(d.source), ...(process.env.NO_LIBRARY ? [] : d.library || [])].map(f => f.file + ' ' + f.sha256).join('\n')" | while read -r file sum; do
  node build/store/get.mjs "source/$file" "$sum" ".data/$file"; tar -xJf ".data/$file" -C .data; rm ".data/$file"
done
