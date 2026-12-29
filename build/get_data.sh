#!/bin/sh
# Fetches the data the site is made from into .data/, from this repository's draft release named in site.json, and checks it.
# A draft release is seen only by people who can push here. The repository being public does not open it.
# needs: gh, signed in (GH_TOKEN), and GITHUB_REPOSITORY=owner/name
set -eu
cd "$(dirname "$0")/.."
get() { node -p "JSON.parse(require('fs').readFileSync('site.json','utf8')).data.$1"; }
tag=$(get release); file=$(get file); sum=$(get sha256)
id=$(gh api "repos/$GITHUB_REPOSITORY/releases?per_page=100" --jq ".[] | select(.tag_name == \"$tag\") | .assets[] | select(.name == \"$file\") | .id" | head -1)
[ -n "$id" ] || { echo "No file $file in a release $tag that this login can see."; exit 3; }
mkdir -p .data
gh api -H 'Accept: application/octet-stream' "repos/$GITHUB_REPOSITORY/releases/assets/$id" > ".data/$file"
echo "$sum  .data/$file" | sha256sum -c -
tar -xJf ".data/$file" -C .data && rm ".data/$file"
