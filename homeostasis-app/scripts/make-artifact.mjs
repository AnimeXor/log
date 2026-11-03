// Turns dist-single/index.html into page content for hosts that supply their own <html>/<head>/<body> skeleton.
import { readFileSync, writeFileSync } from 'node:fs';
const src = readFileSync(new URL('../dist-single/index.html', import.meta.url), 'utf8');
const head = /<head>([\s\S]*?)<\/head>/.exec(src)?.[1] ?? '';
const body = /<body>([\s\S]*?)<\/body>/.exec(src)?.[1] ?? '';
const keep = head.replace(/<meta charset[^>]*>/i, '').replace(/<meta name="viewport"[^>]*>/i, '');
writeFileSync(new URL('../dist-single/page.html', import.meta.url), `${keep.trim()}\n${body.trim()}\n`);
console.log('wrote dist-single/page.html');
