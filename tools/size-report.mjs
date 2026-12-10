/* What the page actually downloads, and what it would download minified.
   Two numbers, because they answer two different questions:
     raw      - the bytes on disk, which is what a local server sends and the honest baseline.
     minified - the same file through esbuild with whitespace and names squeezed out.
   gzip sits next to both because GitHub Pages serves compressed, so the phone sees raw-gzip against
   minified-gzip, not raw against minified. Nothing here changes what the site serves; it measures.
   Usage: node tools/size-report.mjs */
import { readFileSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { transform } from "esbuild";
import path from "node:path";

const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), "..");
const gz = (buf) => gzipSync(buf, { level: 9 }).length;
const kb = (n) => (n / 1024).toFixed(1).padStart(8);

// the bundle tool owns the load lists, so the report reads them instead of keeping a second copy
const src = readFileSync(path.join(ROOT, "tools/bundle-startup.js"), "utf8");
const list = (name) => {
  const m = src.match(new RegExp("const " + name + " = \\[([\\s\\S]*?)\\];"));
  if (!m) return [];
  return [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
};
// what the page loads on open: the three startup bundles (which already contain every ORDER file),
// the modules it fetches by name (LAZY), the vendored library the pick uses, and the page itself.
const lazy = (() => {
  const m = src.match(/const LAZY = new Set\(\[([\s\S]*?)\]\);/);
  return m ? [...m[1].matchAll(/"([^"]+)"/g)].map((x) => "models-data/" + x[1]) : [];
})();
// a module with a generated minified mirror is fetched from the mirror, so that is what the phone pays
// for; measuring the readable source would overstate the page by the size of the minification
const mirrored = (f) => {
  const m = f.match(/^models-data\/([A-Za-z0-9_.-]+)\.js$/);
  if (!m) return f;
  const alt = "models-data/min/" + m[1] + ".js";
  try { statSync(path.join(ROOT, alt)); return alt; } catch { return f; }
};
const files = [...new Set([
  "ready-room-v2.html",
  "models-data/kk-start-1.js", "models-data/kk-start-2.js", "models-data/kk-start-3.js",
  "vendor/three-mesh-bvh.js",
  ...lazy,
].map(mirrored))].filter((f) => { try { statSync(path.join(ROOT, f)); return true; } catch { return false; } });
const later = ["vendor/manifold.wasm", "vendor/manifold.js", "vendor/earcut.js", "models-data/md-glbex.js", "models-data/md-fflate.js"]
  .filter((f) => { try { statSync(path.join(ROOT, f)); return true; } catch { return false; } });

console.log("file".padEnd(38) + "raw KB   min KB   raw.gz   min.gz");
let tr = 0, tm = 0, trg = 0, tmg = 0;
for (const f of files) {
  const buf = readFileSync(path.join(ROOT, f));
  // charset utf8 is not optional here: esbuild's default escapes every non-ASCII character, and this
  // app is full of Arabic, so the default makes md-i18n-d1.js grow from 139 KB to 252 KB
  const isJs = /\.(js|mjs)$/.test(f);
  const out = isJs ? await transform(buf.toString("utf8"), { minify: true, loader: "js", charset: "utf8" }) : { code: buf.toString("utf8") };
  const m = Buffer.from(out.code);
  const r = buf.length, mg = m.length, rg = gz(buf), gg = gz(m);
  tr += r; tm += mg; trg += rg; tmg += gg;
  console.log(f.padEnd(38) + kb(r) + kb(mg) + kb(rg) + kb(gg));
}
console.log("".padEnd(38) + "-".repeat(34));
console.log("total".padEnd(38) + kb(tr) + kb(tm) + kb(trg) + kb(tmg));
console.log("\nfetched later, not on open:");
for (const f of later) {
  const b = readFileSync(path.join(ROOT, f));
  console.log("  " + f.padEnd(34) + kb(b.length) + " raw" + kb(gz(b)) + " gz");
}
console.log(`\nminifying saves ${(((tr - tm) / tr) * 100).toFixed(1)}% raw, ${(((trg - tmg) / trg) * 100).toFixed(1)}% gzipped`);
