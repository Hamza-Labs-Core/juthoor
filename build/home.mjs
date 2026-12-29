// The first view needs no analyzer: its word is worked out here once. usage: node home.mjs SITE_FOLDER
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; const dir = path.resolve(process.argv[2]);
globalThis.fetch = async u => { try { return new Response(fs.readFileSync(new URL(u))); } catch { return new Response('', { status: 404 }); } };
const D = await import(pathToFileURL(dir + '/lib/dictionary.js')); await D.open(); const m = await D.search('جذور'); m.q = ''; m.entries = []; m.list = []; fs.writeFileSync(dir + '/data/home.json', JSON.stringify(m)); console.log('home', fs.statSync(dir + '/data/home.json').size, 'bytes');
