#!/bin/sh
# Tags the commit that was just published and makes its release, with the changes since the last one. The first is v1.0.0, then v1.0.1 and so on.
# For a bigger step, set "version" in package.json higher than the last release: the next release takes that number.
# needs: gh, signed in (GH_TOKEN), GITHUB_REPOSITORY and GITHUB_SHA
set -eu
cd "$(dirname "$0")/.."
last=$(gh api --paginate "repos/$GITHUB_REPOSITORY/git/matching-refs/tags/v" --jq '.[].ref' | sed 's#refs/tags/##' | grep -E '^v[0-9]+\.[0-9]+\.[0-9]+$' | sort -V | tail -1 || true)
want=v$(node -p "require('./package.json').version")
next=$(node -e 'const [last, want] = process.argv.slice(1), n = s => s.slice(1).split(".").map(Number), more = (a, b) => { for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return false; }; if (!last || more(n(want), n(last))) console.log(want); else { const [a, b, c] = n(last); console.log(`v${a}.${b}.${c + 1}`); }' -- "$last" "$want")
[ "${1:-}" = --dry-run ] && { echo "$next"; exit 0; }
set -- "$next" --repo "$GITHUB_REPOSITORY" --target "$GITHUB_SHA" --title "Juthoor $next" --generate-notes
[ -z "$last" ] || set -- "$@" --notes-start-tag "$last"
# GitHub refuses the tag when main has moved on meanwhile and its workflow files changed. That later commit gets its own run, whose release covers this one too
gh release create "$@" || { [ "$(gh api "repos/$GITHUB_REPOSITORY/commits/main" --jq .sha)" != "$GITHUB_SHA" ] && echo "::notice::No release for this commit: main has moved on, and the next release covers it."; }
