import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
async function walk(dir) { return (await Promise.all((await readdir(dir,{withFileTypes:true})).map(async e => e.isDirectory() ? walk(path.join(dir,e.name)) : path.join(dir,e.name)))).flat(); }
const files=(await walk('dist')).filter(f=>!f.endsWith('/sw.js')).sort();
const hash=createHash('sha256');
for(const f of files) hash.update(f).update(await readFile(f));
const version=hash.digest('hex').slice(0,12);
const assets=files.map(f=>'./'+path.relative('dist',f).split(path.sep).join('/'));
const template=await readFile('scripts/sw-template.js','utf8');
await writeFile('dist/sw.js',template.replace('__VERSION__',version).replace('__ASSETS__',JSON.stringify(assets)));
console.log(`PWA: ${assets.length} local files precached, revision ${version}`);
