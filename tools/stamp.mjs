// Run before every publish: gives all scripts and styles a new address, so nobody gets new pages with old files.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const v = process.argv[2] || Date.now().toString(36), files = [...readdirSync('.').filter(f => /\.(html|js)$/.test(f)), ...readdirSync('js').map(f => 'js/' + f)];
for (const f of files) {
  const old = readFileSync(f, 'utf8');
  const now = f.endsWith('.html') ? old.replace(/((?:src|href)=")((?!https?:)[^"?#]+\.(?:js|css))(?:\?v=\w+)?"/g, `$1$2?v=${v}"`) : old.replace(/(from '\.\/[\w-]+\.js)(?:\?v=\w+)?'/g, `$1?v=${v}'`);
  if (now !== old) writeFileSync(f, now);
}
console.log('stamped', v);
