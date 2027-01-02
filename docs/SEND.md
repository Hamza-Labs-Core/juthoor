# Sending data

One command reads any kind of data from a computer, checks it, and sends it to the site's private storage at Cloudflare. It runs on Windows, macOS and Linux.

## Once on each computer

It needs [Node](https://nodejs.org) 22.19 or later. In the folder of this repository:

```
npm ci --ignore-scripts
npx wrangler login
```

The second opens Cloudflare in the browser, where you press Allow. That is the whole sign-in: Wrangler, Cloudflare's own command, keeps it on that computer, and this command asks Wrangler for it. There is no key to make or copy, none is in this repository, and nothing new is open on the site. **Who can send is who is in the site's Cloudflare account.** `npx wrangler logout` signs out.

`npm link` makes the command `juthoor`. Without it, write `node cli/juthoor.mjs`.

## Use

```
juthoor check C:\books                         what each file is, and whether it is whole. Nothing is sent
juthoor send C:\books                          check, show the size and the cost, ask, and send
juthoor send D:\scans\1453 --into manuscripts/princeton-1453
juthoor list manuscripts/                      what is there
juthoor get manuscripts/princeton-1453/ back   bring it back
juthoor log                                    who sent what, and when
```

- **What it knows:** Shamela books (the `NUMBER.page.jsonl`, `NUMBER.title.jsonl` and `NUMBER.db` of our export, and `.bok`), tables (csv, tsv, xlsx, ods), JSON and lines of JSON, SQLite databases, pictures (jpg, png, webp, tiff, jp2, heic, avif, gif), PDF and DjVu, sound (mp3, wav, flac, ogg, m4a), film, documents, text, and archives (zip, tar, gz, xz, 7z, rar). Another kind goes only with `--as-is`, unchecked.
- **What it checks:** every file is read. One that is cut short, damaged, in another encoding, or saved under another kind's name stops the whole folder, unless you add `--skip-bad`. In a folder of page pictures it says which numbers are missing. It doesn't look inside 7z and rar, and looks at an archive's list alone when it has more than 300 MB.
- **Shamela books:** a page may have its text in the editor's notes alone (`body` empty, `foot` full): Shamela keeps some that way. A line with no text in either stops the file.
- **What is there already** is not sent again. A file that differs is left as it is there, unless you add `--replace`.
- **After a break,** run the same command again. It goes on from there.
- **Large files:** Cloudflare takes up to 300 MB at once this way. A larger file goes in pieces of 100 MB with a list of them, and `get` puts it together again. A program that reads it in place has to read the pieces in order.
- **Speed:** Cloudflare answers 1,200 questions in five minutes for each person, so at most about 200 files a minute go, however small they are. For much more than that, R2's own S3 address is quicker, and it needs a key.

## Where it goes

| What | Where |
|---|---|
| a file that the site is made from, by its name (`juthoor-added-2.tar.xz`) | bucket `juthoor`, `source/`. It can never be written over, `--replace` or not |
| everything else | bucket `juthoor-data`, under the name of your folder, `--into`, or the kind of the file |
| the record: who, when, which file, its kind, size, checksum, and what was seen in it (a picture's page and size, a book's number, a table's rows) | D1, `juthoor-data`, table `sent`. Rows are only added. It is copied every night with the others ([BACKUP.md](BACKUP.md)) |

**Sending puts nothing on the site by itself.** The Worker uses a file of `source/` only once `site.json` names it. Of `juthoor-data` it gives one thing: the page pictures of a manuscript, under `manuscripts/`, and only of a manuscript that the site's list names ([MANUSCRIPTS.md](MANUSCRIPTS.md)). Once it is named there, a picture that is sent is on the site at once. Nothing else in that bucket can be reached from outside, and `tests/manuscripts.mjs` checks that. Neither bucket has a public address, and the command stops if one is ever given. The first `send` makes the bucket and the record. The nightly copies are of databases, not of the bucket: keep your own copy of what you send.

It has no command that deletes. That is done in Cloudflare's own pages.

## The code

`cli/kinds.mjs` knows the kinds and checks them, `cli/cloud.mjs` speaks with Cloudflare, `cli/juthoor.mjs` is the command. `tests/send.mjs` tries all of it with made-up files and a made-up Cloudflare, on Windows, macOS and Linux (`.github/workflows/send.yml`). Nothing of a file's words is ever printed.
