# Backups

| What | If it were lost | What brings it back |
|---|---|---|
| D1 `juthoor-reports`, the readers' reports | nothing of ours could make it again | Cloudflare's history, any minute of the last 30 days. And a copy a day, kept 35 days |
| D1 `juthoor-words`, the words, roots and entries | no page reads it yet | a copy of the database itself, made every night when anything in it changed. Cloudflare's history. Its file in R2, `source/words-….db.xz`, or the build |
| D1 `juthoor-spellings` | no page reads it yet | a copy of the database itself, in the same way. Cloudflare's history. `source/juthoor-spellings-1.tar` in R2 |
| any database made later whose name begins with `juthoor-` | | a copy of the database itself, in the same way, without a word added here |
| R2 `packs/` and `words/`, what readers see | the site would show no text | the second copy in the bucket `juthoor-us`, or the build, from `source/` |
| R2 `source/`, what all of it is made from | the site could not be made again | it is locked: it can't be deleted or written over |
| the site's own voice (the Durable Object `Voices`) | the words are asked of the voice company again, as they are played | Cloudflare keeps 30 days of it. There is no copy of ours |

All of this is in one Cloudflare account. Nothing here helps if the account itself is lost.

## The nightly copy of every database
The workflow **Backup** runs `backup/databases.mjs` at 04:40 UTC. It asks Cloudflare which databases begin with `juthoor-`, and copies each whole, with all of its tables and indexes. So a new table or a new database needs nothing here.
1. Cloudflare writes the database out as SQL. When that is the same as the last copy, no second one is kept.
2. The copy goes into the private bucket `juthoor-backups`, as `databases/<name>/<time>-….sql.xz`. `databases.json` names them.
3. It is taken back out of the bucket, made into a database on GitHub's machine, which is wiped afterwards, and every table is compared with the live one.

Kept are the newest two, and the first of this week, of this month and of the month before. While Cloudflare writes a database out, it answers nobody: once a page reads one of them, think of another way. Cloudflare can't write out a database with a virtual table (full text search, FTS5): then the run fails and says so.
All files together stay under two GB, about four cents a month, and the pictures of the manuscripts, counted apart, under forty GB, about 60 cents a month. The check fails when they don't. There is no second copy of those pictures: they can be fetched from the libraries again.

**Bringing one back.** Within 30 days, in place: `npx wrangler d1 time-travel restore juthoor-words --timestamp=…`. From a copy, into a new database, never over the live one:
```sh
npx wrangler r2 object get juthoor-backups/databases/juthoor-words/….sql.xz --file copy.sql.xz --remote && xz -d copy.sql.xz
npx wrangler d1 create juthoor-words-2 && npx wrangler d1 execute juthoor-words-2 --remote --file copy.sql
```

## The daily copy of the reports
Theirs is apart, because a report has to be gone within twelve months, and must not leave Cloudflare.
A small Worker of its own, `juthoor-backup` (`backup/run.js`), runs every night at 03:20 UTC. It has no address, and the reports never leave the Cloudflare account.
1. It writes all reports into one file in the private bucket `juthoor-backups`.
2. It puts that file back into a second database, `juthoor-restore-test`, compares every row, and empties it.
3. It counts the reports that the copy before has and the database no longer.
4. It writes how it went into `status.json`.

A copy can't be deleted in its first 28 days, and goes by itself after 35. A report leaves the database after 330 days, so nothing of it is left after twelve months, as the privacy policy promises.

## Noticing when it fails
After the copies, the workflow **Backup** looks (`backup/check.mjs`), by reading alone: is each copy fresh, was it the same when put back, is any report missing, do the rules stand, is no bucket public, is every file there? On Mondays it also compares the sources and both large databases with their files, row by row. It fails when anything is not as it should be. Its log is public, so it prints numbers only.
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
The copies of `juthoor-words` hold its places for up to two months, and none of its text. `source/juthoor-…` is locked. Send the new files under new names, name them in `site.json`, publish, then take the lock `the sources are not lost` off in R2's settings, delete the old files, and run `node backup/setup.mjs`.
