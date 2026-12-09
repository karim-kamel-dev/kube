#!/usr/bin/env node
// Every build must run this before it is committed: it rewrites window.KKV in the page to the
// build's own stamp, and KKV is what every models-data module URL carries as ?v=. A constant
// there means a browser keeps serving the modules it cached the first time it ever loaded the
// page, no matter how many times the page itself is redeployed.
const fs = require('fs');
const path = require('path');
const pages = process.argv.slice(2);
const files = pages.length ? pages : ['ready-room-lab.html'];
const d = new Date();
const p2 = n => String(n).padStart(2, '0');
const stamp = `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}-${p2(d.getUTCHours())}${p2(d.getUTCMinutes())}`;
let changed = 0;
for (const f of files) {
  const p = path.resolve(f);
  if (!fs.existsSync(p)) { console.error('missing ' + f); continue; }
  const src = fs.readFileSync(p, 'utf8');
  const out = src.replace(/window\.KKV='[^']*'/, `window.KKV='${stamp}'`);
  if (out !== src) { fs.writeFileSync(p, out); changed++; console.log(`${f}: KKV -> ${stamp}`); }
  else console.log(`${f}: no window.KKV found`);
}
process.exit(changed ? 0 : 1);
