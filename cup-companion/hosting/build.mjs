import {build} from 'esbuild';
import {mkdirSync,copyFileSync,writeFileSync,rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const out=resolve(root,'dist-namecheap');
rmSync(out,{recursive:true,force:true});
for(const dir of ['hosting','lib','drizzle','public'])mkdirSync(resolve(out,dir),{recursive:true});
for(const file of ['hosting/server.mjs','hosting/database.mjs','lib/transfer.mjs','lib/cup-format.cjs','drizzle/0000_great_newton_destine.sql','drizzle/0001_transfer_presence.sql'])copyFileSync(resolve(root,file),resolve(out,file));
copyFileSync(resolve(root,'hosting/app.cjs'),resolve(out,'app.js'));
copyFileSync(resolve(root,'hosting/htaccess'),resolve(out,'hosting/subdomain.htaccess'));

copyFileSync(resolve(root,'app/globals.css'),resolve(out,'public/app.css'));
writeFileSync(resolve(out,'package.json'),JSON.stringify({name:'atelier-cup-companion',version:'0.9.29',private:true,engines:{node:'>=24.0.0'},scripts:{start:'node app.js'}},null,2)+'\n');
writeFileSync(resolve(out,'public/favicon.svg'),'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="15" fill="#0d0d0b"/><path d="M15 20h30v23q-15 13-30 0Zm30 4h5q14 9-5 17" fill="none" stroke="#e8cfa0" stroke-width="4" stroke-linejoin="round"/></svg>');
writeFileSync(resolve(out,'public/index.html'),'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#0d0d0b"><title>Atelier Cup Companion</title><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/app.css"></head><body><div id="root"></div><noscript>Enable JavaScript to connect to your tablet. Your phone needs an internet connection.</noscript><script src="/app.js" defer></script></body></html>');
await build({absWorkingDir:root,entryPoints:['hosting/client.tsx'],bundle:true,minify:true,jsx:'automatic',platform:'browser',target:['chrome100','safari16'],define:{'process.env.NODE_ENV':'"production"'},outfile:resolve(out,'public/app.js'),legalComments:'eof'});
console.log('Built standalone cPanel package at '+out);
