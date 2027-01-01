# Backups

| What | If it were lost | What brings it back |
|---|---|---|
| D1 `juthoor-reports`, the readers' reports | nothing of ours could make it again | Cloudflare's history, any minute of the last 30 days. And a copy a day, kept 35 days |
| D1 `juthoor-words` | no page reads it | its file in R2, `source/words-….db.xz`, written at each publish, or the build |
| D1 `juthoor-spellings` | no page reads it | `source/juthoor-spellings-1.tar` in R2 |
| R2 `packs/` and `words/`, what readers see | the site would show no text | the second copy in the bucket `juthoor-us`, or the build, from `source/` |
| R2 `source/`, what all of it is made from | the site could not be made again | it is locked: it can't be deleted or written over |
| the site's own voice (the Durable Object `Voices`) | the words are asked of the voice company again, as they are played | Cloudflare keeps 30 days of it. There is no copy of ours |

All of this is in one Cloudflare account. Nothing here helps if the account itself is lost.

## The daily copy of the reports
A small Worker of its own, `juthoor-backup` (`backup/run.js`), runs every night at 03:20 UTC. It has no address, and the reports never leave the Cloudflare account.
1. It writes all reports into one file in the private bucket `juthoor-backups`.
2. It puts that file back into a second database, `juthoor-restore-test`, compares every row, and empties it.
3. It counts the reports that the copy before has and the database no longer.
4. It writes how it went into `status.json`.

A copy can't be deleted in its first 28 days, and goes by itself after 35. A report leaves the database after 330 days, so nothing of it is left after twelve months, as the privacy policy promises.

## Noticing when it fails
The workflow **Backup** looks every day (`backup/check.mjs`), by reading alone: is the copy fresh, was it the same when put back, is any report missing, do the rules stand, is no bucket public, is every file there? On Mondays it also compares the sources and both large databases with their files, row by row. It fails when anything is not as it should be. Its log is public, so it prints numbers only.
GitHub switches off a daily workflow in a repository where nothing happened for 60 days.

## Bringing the reports back
**Within 30 days, and the database is still there:** Cloudflare's own history. It writes over the database in place, so note the time first.
```sh
npx wrangler d1 time-travel restore juthoor-reports --timestamp=2027-01-31T12:00:00Z
```
**Otherwise:** take a copy from `juthoor-backups`, and put it into a new, empty database. `restore()` in `backup/run.js` does that, and refuses one that is not empty. Then look at it before the site is given the new one.

## Deleting one report for good
Delete its row in D1. The copies lose it within 35 days, and Cloudflare's history within 30. The next check says that a report is missing: that is this one.

## Taking a book out of the sources
`source/juthoor-…` is locked. Send the new files under new names, name them in `site.json`, publish, then take the lock `the sources are not lost` off in R2's settings, delete the old files, and run `node backup/setup.mjs`.
