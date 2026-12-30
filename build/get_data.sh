#!/bin/sh
# Fetches the data the site is made from into .data/, from this repository's draft release named in site.json, and checks it.
# A draft release is seen only by people who can push here. The repository being public does not open it.
# needs: gh, signed in (GH_TOKEN), and GITHUB_REPOSITORY=owner/name
set -eu
cd "$(dirname "$0")/.."
get() { node -p "JSON.parse(require('fs').readFileSync('site.json','utf8')).data.$1"; }
tag=$(get release); file=$(get file); sum=$(get sha256)
find() { gh api "repos/$GITHUB_REPOSITORY/releases?per_page=100" --jq ".[] | select(.tag_name == \"$tag\") | .assets[] | select(.name == \"$1\") | .id" | head -1; }
take() { gh api -H 'Accept: application/octet-stream' "repos/$GITHUB_REPOSITORY/releases/assets/$1" > ".data/$2"; echo "$3  .data/$2" | sha256sum -c -; tar -xJf ".data/$2" -C .data && rm ".data/$2"; }
id=$(find "$file")
[ -n "$id" ] || { echo "No file $file in a release $tag that this login can see."; exit 3; }
mkdir -p .data
take "$id" "$file" "$sum"
# the entries that the first cut of the books had lost, in a file of their own. The site can be made without them
file=$(get added.file); id=$(find "$file"); if [ -n "$id" ]; then take "$id" "$file" "$(get added.sha256)"; else echo "$file is not in the release yet: the site is made without it"; fi
# the table of printed spellings that the word check asks (worker/words.js)
file=$(get spellings.file); id=$(find "$file"); [ -n "$id" ] || { echo "No $file in the release"; exit 3; }; take "$id" "$file" "$(get spellings.sha256)"
