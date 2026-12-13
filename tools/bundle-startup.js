#!/usr/bin/env node
// Builds models-data/kk-start.js: the startup chain of md-* modules concatenated
// in execution order, so the phone downloads one file instead of 38 that each
// have to wait for the previous one to run.
//
// The original files stay in the repo untouched. This script only reads them.
// Every statement that appends the *next* member of the chain is stripped from
// the copy, because that member is already inlined; appends to files outside the
// chain (md-meas, md-cache, ... after md-shell) are left alone.
//
//   node tools/bundle-startup.js          # write the bundle
//   node tools/bundle-startup.js --check  # fail if the committed bundle is stale
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const OUTS = [1, 2, 3].map((i) => path.join(ROOT, "models-data/kk-start-" + i + ".js"));

// execution order, as observed in the network log of the unbundled page
const ORDER = [
  "md-mdl", "md-rlz", "md-qed", "md-door", "md-grid", "md-subd",
  "md-layers", "md-mat", "md-addons", "md-view", "md-render", "md-video",
  "md-item", "md-zfix", "md-lit", "md-item3", "md-env", "md-lights",
  // md-hist is the undo history for geometry: it has to exist before md-ops asks it for a step
  "md-hist", "md-ops", "md-qx", "md-fm", "md-lim", "md-ak", "md-gi", "md-sv", "md-savegeo",
  "md-glb", "md-st", "md-pm", "md-fx", "md-cam", "md-tl", "md-pa",
  "md-sp", "md-car", "md-seat", "md-ui", "md-i18n-d1", "md-shell", "md-shell3", "md-perf",
  // libraries that were in the repo and in nobody's chain: md-mods is the modifier stack engine
  // (window.Mods) and md-ccsurf is the Catmull-Clark evaluator (window.CC) that feeds it. Both are
  // plain functions with no DOM and no THREE, so inlining them costs one parse and nothing else.
  "md-mods", "md-ccsurf", "md-modpanel",
  // LOD: a heavy body drawn far away is drawn coarser. The chain is built on idle; the simplifier
  // (vendor/meshopt_simplifier.js) is fetched only when a body is heavy enough to be worth one.
  "md-lod",
  // the sculpt bridge: it reads Hist, opsApi, kkFurn, kkF32 and kkCam, so it comes after all of them
  "md-sculpt-bridge",
];
const MEMBERS = new Set(ORDER.map((n) => n + ".js"));

// A module file that nothing loads is the fault that cost days: it sits in the repo, it never runs, and
// nothing anywhere says so. Before writing anything, walk models-data and refuse the build while a
// module-shaped file is in nobody's hands - not the startup chain, not a lazy loader, not a data pack.
// Files that are loaded on demand by name count as loaded; the ones that are neither are the fault.
// md-w* are the WG[] blobs: unreferenced data, left in the repo untouched on the owner's instruction.
// They are data, not modules, so they are not a reason to refuse a build.
const DATA_PACK = [/^md-[ktnow]\d-\d+\.js$/, /^md-\d+\.js$/, /^md-w\d+\.js$/, /^cpd-.+-\d+\.js$/, /^pmd-.+-\d+\.js$/,
  /^md-a\d+-\d+\.js$/, /^md-p\d+-\d+\.js$/, /^md-c\d\.js$/, /^md-t\d+-\d+\.js$/];
// ORDER is the one list that decides what loads. Everything else on disk has to be filed under exactly
// one heading below, so a module can never move between "bundled" and "fetched by name" without a line
// in this file changing. Before this, a module's own hand-written loader line counted as "referenced"
// and the build stayed quiet while ORDER no longer bundled it - the same module then loaded twice or
// from the network instead, decided by a tail nobody read.
//
// Loaded on demand by the page or by another module, measured in the network log of the real page
// (31 files requested at runtime, these 25 of them md-* modules that are not in ORDER).
const LAZY = new Set([
  "md-cache.js", "md-cine.js", "md-debug.js", "md-cmove.js", "md-decal.js", "md-edit.js", "md-follow.js", "md-gizmo.js",
  "md-glass.js", "md-hit.js", "md-i18n-d2.js", "md-i18n.js", "md-icons.js", "md-meas.js", "md-nav.js",
  "md-outl.js", "md-pie.js", "md-rig.js", "md-save.js", "md-side.js", "md-skin.js", "md-small.js",
  "md-thumbs.js", "md-vmode.js", "md-wx.js", "md-xform.js",
]);
// Fetched by md-glb.js the first time a file is exported. Not in the runtime log because nothing exported.
const ON_DEMAND = new Set(["md-fflate.js", "md-glbex.js", "md-objex.js", "md-plyex.js", "md-stlex.js", "md-usdzex.js"]);
// Page tooling and the bundles themselves: entry points, not modules in the chain.
const ENTRY = new Set(["kk-diag.js", "kk-shell2.js", "kk-steps.js", "kk-toolstrip.js", "kk-start-1.js", "kk-start-2.js", "kk-start-3.js"]);
const DELIBERATE = {
  "md-kw.js": "not loaded on purpose: it calls loadGz(), which is defined nowhere in the repo",
  "kk-wire.js": "loaded by ready-room-v2.html as its own <script> tag (the hidden-panel buttons), not a module in the chain",
};
function stop(lines) {
  lines.forEach((l) => console.error(l));
  process.exit(3);
}
function auditDisk() {
  const dir = path.join(ROOT, "models-data");
  const all = fs.readdirSync(dir).filter((f) => f.endsWith(".js"));
  const corpus = [];
  all.forEach((f) => { try { corpus.push(fs.readFileSync(path.join(dir, f), "utf8")); } catch (e) {} });
  PAGES_ALL.forEach((f) => { try { corpus.push(fs.readFileSync(f, "utf8")); } catch (e) {} });
  const text = corpus.join("\n");
  const referenced = (f) => text.split(f).length > 1;
  const unknown = [], missing = [], both = [];
  all.forEach((f) => {
    const inOrder = MEMBERS.has(f);
    const lazy = LAZY.has(f), onDemand = ON_DEMAND.has(f);
    if (inOrder && (lazy || onDemand)) { both.push(f); return; }
    if (inOrder || f in DELIBERATE || ENTRY.has(f)) return;
    if (DATA_PACK.some((re) => re.test(f))) return;
    if (lazy || onDemand) { if (!referenced(f)) missing.push(f); return; }
    unknown.push(f);
  });
  if (both.length) stop(["refusing to build: filed as both bundled and loaded by name: " + both.sort().join(", ")]);
  if (unknown.length) stop([
    "refusing to build: " + unknown.length + " module file(s) are in nobody's list:",
    ...unknown.sort().map((f) => "  models-data/" + f),
    "Put it in ORDER to bundle it, or in LAZY / ON_DEMAND / DATA_PACK / DELIBERATE in this file with a reason.",
  ]);
  if (missing.length) stop([
    "refusing to build: filed as loaded by name, but nothing in the repo names them:",
    ...missing.sort().map((f) => "  models-data/" + f),
  ]);
  console.log("load list: " + MEMBERS.size + " bundled from ORDER, " + LAZY.size + " loaded by name, " +
    ON_DEMAND.size + " fetched on export");
  Object.keys(DELIBERATE).forEach((f) => console.log("skipped: " + f + " - " + DELIBERATE[f]));
}
const PAGES_ALL = [path.join(ROOT, "ready-room-v2.html")];
auditDisk();

// Three files, not one: each part can download while the previous one is still
// executing, so the CPU work overlaps the network instead of waiting for the
// whole chain to arrive. Split by size, at module boundaries.
// The part boundaries are the only other names in this file, and they are names inside ORDER, so a
// module added or removed from ORDER moves nothing else. A boundary that is not in ORDER would slice
// at -1 and silently drop a part, so it stops the build instead.
["md-fx", "md-ui"].forEach((m) => {
  if (!ORDER.includes(m)) stop(["refusing to build: part boundary " + m + " is not in ORDER"]);
});
const PARTS = [
  ORDER.slice(0, ORDER.indexOf("md-fx") + 1),   // md-mdl .. md-fx
  ORDER.slice(ORDER.indexOf("md-fx") + 1, ORDER.indexOf("md-ui") + 1), // md-cam .. md-ui
  ORDER.slice(ORDER.indexOf("md-ui") + 1),      // md-i18n-d1, md-shell
];

// remove the smallest enclosing (function(){ ... })(); block that loads `name`
function stripLoader(src, name, file) {
  const needle = "models-data/" + name;
  let removed = 0;
  for (;;) {
    const at = src.indexOf(needle);
    if (at < 0) break;
    const start = Math.max(src.lastIndexOf("(function", at), src.lastIndexOf(";(function", at));
    if (start < 0) throw new Error(file + ": cannot find the loader block around " + needle);
    const end = src.indexOf("})();", at);
    if (end < 0) throw new Error(file + ": unterminated loader block around " + needle);
    const from = src[start] === ";" ? start : start - 0;
    src = src.slice(0, from) + ";" + src.slice(end + 5);
    removed++;
    if (removed > 8) throw new Error(file + ": too many loader blocks for " + name);
  }
  return src;
}

// The census goes at the end of the last part. Every module above pushed its own name as it ran, so the
// page can compare what ran against what was built and say out loud when the two differ. This is the
// replacement for "one hand-maintained tail decides what loads, and a miss is silent": a miss now shows
// as a red line on the phone and an error in the console, and the two libraries that feed the modifier
// stack are checked by name because a library with no caller looks exactly like a missing one.
function census() {
  const names = JSON.stringify(ORDER);
  return [
    "",
    "/* ==== generated by tools/bundle-startup.js: the module census ==== */",
    "window.__kkModExpect=" + names + ";",
    "(function(){",
    " var EXPECT=window.__kkModExpect||[];",
    " var LIB=[['Mods','md-mods.js'],['CC','md-ccsurf.js']];",
    " function audit(){",
    "  var ran=window.__kkMod||[];",
    "  var missing=EXPECT.filter(function(n){return ran.indexOf(n)<0});",
    "  var libs=LIB.filter(function(p){return !window[p[0]]}).map(function(p){return p[1]});",
    "  window.__kkModAudit={ok:!missing.length&&!libs.length,ran:ran.slice(),missing:missing,libs:libs};",
    "  if(!missing.length&&!libs.length)return true;",
    "  var msg='موديولات مش محمّلة: '+missing.concat(libs).join(', ');",
    "  try{console.error('[kube] '+msg)}catch(e){}",
    "  try{var d=document.getElementById('kkModBadge');",
    "   if(!d){d=document.createElement('div');d.id='kkModBadge';",
    "    d.style.cssText='position:fixed;left:8px;right:8px;top:calc(150px + env(safe-area-inset-top));z-index:99999;background:#7a1010;color:#fff;border-radius:10px;padding:8px 10px;font:12px/1.5 system-ui;pointer-events:none;box-shadow:0 6px 20px #000a';",
    "    document.body.appendChild(d)}",
    "   d.textContent=msg;",
    "  }catch(e){}",
    "  return false;",
    " }",
    " window.__kkModAuditNow=audit;",
    " setTimeout(audit,1200);setTimeout(audit,4000);setTimeout(audit,9000);",
    " if(document.readyState==='complete')setTimeout(audit,800);",
    " else try{window.addEventListener('load',function(){setTimeout(audit,800)})}catch(e){}",
    "})();",
    ";",
    "",
  ].join("\n");
}

// Every page must list exactly the parts ORDER produces: no more (a part that does not exist is a 404)
// and no fewer (a part left out is a chain that stops halfway). This is what makes the page's script
// tags a checked consequence of ORDER instead of a second hand-written list that can drift.
function auditPages() {
  PAGES_ALL.forEach((f) => {
    let t = "";
    try { t = fs.readFileSync(f, "utf8"); } catch (e) { return; }
    const listed = new Set((t.match(/kk-start-\d+\.js/g) || []).map((s) => s.replace(/\.js$/, "")));
    const want = new Set(PARTS.map((_, i) => "kk-start-" + (i + 1)));
    const extra = [...listed].filter((n) => !want.has(n));
    const absent = [...want].filter((n) => !listed.has(n));
    if (extra.length || absent.length) {
      stop(["refusing to build: " + path.basename(f) + " does not list the parts ORDER produces.",
        "  missing from the page: " + (absent.join(", ") || "none"),
        "  listed but not built: " + (extra.join(", ") || "none")]);
    }
  });
}
auditPages();

// The shipped bundle is minified by esbuild, on by default: measured on this app, minifying the three
// startup bundles takes 772 KB of source to about 600 KB, and 19.5% off the gzipped total the phone pays.
// charset utf8 is not a style choice: esbuild's default escapes every non-ASCII character, and this app
// is mostly Arabic, so without it md-i18n-d1.js grew from 138.7 KB to 252.4 KB.
//
// Top-level names are globals in a classic script, so the minifier keeps them; it only renames what is
// local to a function. --no-min writes the readable concatenation instead, for the day a shipped file has
// to be read as served.
const esbuild = require("esbuild");
const MIN = !process.argv.includes("--no-min");
/** @type {import("esbuild").TransformOptions} */
const MIN_OPTS = { loader: "js", minify: true, charset: "utf8", target: "es2020", legalComments: "none" };
const written = (b) => {
  if (!MIN) return b.out;
  const head = "/* kk-start-" + (b.idx + 1) + ".js - generated by tools/bundle-startup.js from " + b.names.length +
    " models-data modules; minified with esbuild. Do not edit by hand. */\n";
  const r = esbuild.transformSync(b.out, MIN_OPTS);
  return head + r.code;
};

// md-edit.js is loaded by name, not bundled: it is 528,910 B, the biggest single file the page fetches,
// and the only one big enough that minifying it moves the number. It gets a generated minified mirror
// under models-data/min/ and the loader in md-shell points at it; the readable source stays where it is.
//
// The mirror is generated, never edited: --check rebuilds it in memory and fails if the file on disk is
// not exactly what the current source would produce, so a stale mirror cannot ship.
const MIRRORS = [{ name: "md-edit", url: "models-data/min/md-edit.js" }];
const mirrorOf = (m) => {
  const src = fs.readFileSync(path.join(ROOT, "models-data", m.name + ".js"), "utf8");
  if (!MIN) return src;
  const head = "/* " + m.name + ".js - generated by tools/bundle-startup.js from models-data/" + m.name +
    ".js, minified with esbuild, charset utf8. Do not edit by hand: edit the source. */\n";
  return head + esbuild.transformSync(src, MIN_OPTS).code;
};
// the loader URL in the shipped code, so the page asks for the mirror and never for the readable file
const toMirror = (src) => {
  if (!MIN) return src;
  MIRRORS.forEach((m) => { src = src.split("models-data/" + m.name + ".js?v=").join(m.url + "?v="); });
  return src;
};

const bundles = PARTS.map((names, idx) => {
  const parts = [];
  let bytes = 0;
  for (const name of names) {
    const file = path.join(ROOT, "models-data", name + ".js");
    // a module the ORDER names but the disk does not have is the loudest failure there is: stop here and
    // say which file is missing, instead of writing a bundle that silently runs without it
    if (!fs.existsSync(file)) {
      console.error("stop: the load order names models-data/" + name + ".js and it is not on disk.\n" +
        "The bundle was not written. Restore the file, or remove it from ORDER if it is gone for good.");
      process.exit(3);
    }
    let src = fs.readFileSync(file, "utf8");
    for (const m of MEMBERS) if (m !== name + ".js" && src.includes("models-data/" + m)) src = stripLoader(src, m, name + ".js");
    bytes += src.length;
    parts.push("/* ==== models-data/" + name + ".js ==== */\n" + toMirror(src).replace(/\s*$/, "") + "\n;\n" +
      // the census: every bundled module says so after it runs, so a module that throws halfway or is
      // dropped from the chain is visible instead of absent-and-silent
      "try{(window.__kkMod=window.__kkMod||[]).push(\"" + name + "\")}catch(e){}\n");
  }
  const header =
    "/* kk-start-" + (idx + 1) + ".js - generated by tools/bundle-startup.js, do not edit by hand.\n" +
    "   Part " + (idx + 1) + " of " + PARTS.length + ", " + names.length + " md-* modules: " + names[0] + " .. " + names[names.length - 1] + ".\n" +
    "   Each module also exists on its own under models-data/; this file is the\n" +
    "   concatenation, with the next-module loaders stripped. */\n";
  const tail = idx === PARTS.length - 1 ? census() : "";
  return { idx, out: header + parts.join("") + tail, bytes, names };
});

// one generated version for both pages and for every module URL: a short hash of the three bundles plus
// the page, with the version strings blanked first so the hash never depends on its own output.
// Nobody types this number: a build that changes any module changes it, and a page that carries an old
// one is reported stale instead of served against a warm cache for ever.
const crypto = require("crypto");
// ready-room-v2.html is the only page there is. The lab shell and the pre-bundle copy were deleted,
// so the page that loads the bundles is the page this tool stamps. Stamping it is what keeps a warm
// cache from serving the old bundle after a build: the tool names one page, and that page exists.
const PAGES = [path.join(ROOT, "ready-room-v2.html")];
const norm = (t) => t
  // The page declares its build key as window.KKV="..."; the older lab page used single quotes. Both
  // spellings are the same variable, so both are blanked here and stamped below: a page that keeps a
  // hand-typed KKV while its script tags carry the generated hash asks for every bundle twice - once
  // from the preload list (which builds its URLs from KKV) and once from the tags - and the phone pays
  // for both. One version, one fetch.
  .replace(/window\.KKV\s*=\s*(['"])[^'"]*\1/g, (m, q) => "window.KKV=" + q + "V" + q)
  .replace(/(models-data\/[A-Za-z0-9_.-]+)\?v=[^"'&]*/g, "$1?v=V");
const stamp = (hash, t) => norm(t)
  .replace(/window\.KKV=(['"])V\1/g, (m, q) => "window.KKV=" + q + hash + q)
  .replace(/(models-data\/[A-Za-z0-9_.-]+)\?v=V/g, "$1?v=" + hash);
const versionHash = () => {
  const h = crypto.createHash("sha1");
  bundles.forEach((b) => h.update(written(b)));
  // every module under models-data, not only the bundled ones. md-edit.js, md-mods.js and md-ccsurf.js are
  // served on their own and carry the same ?v=, so a change to one of them has to move the version too -
  // measured 2026-12-09: an edit to md-edit.js left the hash at 24401104, which would have kept serving the
  // old file from cache.
  let mods = [];
  try { mods = fs.readdirSync(path.join(ROOT, "models-data")).filter((f) => /\.js$/.test(f)).sort(); } catch (e) {}
  mods.forEach((f) => { try { h.update(f + "\n"); h.update(fs.readFileSync(path.join(ROOT, "models-data", f), "utf8")); } catch (e) {} });
  MIRRORS.forEach((m) => h.update(m.url + "\n" + mirrorOf(m)));
  PAGES.forEach((f) => { try { h.update(norm(fs.readFileSync(f, "utf8"))); } catch (e) {} });
  return h.digest("hex").slice(0, 8);
};
const HASHV = versionHash();

if (process.argv.includes("--check")) {
  let bad = false;
  bundles.forEach((b) => {
    const have = fs.existsSync(OUTS[b.idx]) ? fs.readFileSync(OUTS[b.idx], "utf8") : "";
    if (have !== written(b)) { console.error("stale: " + OUTS[b.idx] + " - run node tools/bundle-startup.js"); bad = true; }
  });
  PAGES.forEach((f) => {
    let have = ""; try { have = fs.readFileSync(f, "utf8"); } catch (e) { return; }
    if (have !== stamp(HASHV, have)) { console.error("stale: " + path.basename(f) + " does not carry the generated version " + HASHV + " - run node tools/bundle-startup.js"); bad = true; }
  });
  MIRRORS.forEach((m) => {
    let have = ""; try { have = fs.readFileSync(path.join(ROOT, m.url), "utf8"); } catch (e) {}
    if (have !== mirrorOf(m)) { console.error("stale: " + m.url + " - run node tools/bundle-startup.js"); bad = true; }
  });
  if (bad) process.exit(1);
  console.log("bundles are up to date (" + bundles.map((b) => Buffer.byteLength(written(b))).join(" + ") + " bytes on disk) v=" + HASHV);
  process.exit(0);
}

// A regeneration may only ever ADD to a bundle. If it would delete a line the committed bundle
// carries, that bundle is ahead of its sources - someone edited the shipped file and not the module -
// and writing would drop that code out of the page with nothing failing. Refuse and name the lines
// unless --force says the deletion is intended.
if (!process.argv.includes("--force")) {
  const lost = [];
  // A minified bundle is one long line the sources never contain, so the line-by-line check cannot read
  // it. It is a generated file in that case, and --check is what proves it matches the sources.
  const minifiedOnDisk = OUTS.some((f) => {
    let t = ""; try { t = fs.readFileSync(f, "utf8"); } catch (e) { return false; }
    return t.length > 0 && t.indexOf("/* ==== models-data/") < 0;
  });
  if (MIN && minifiedOnDisk) {
    console.log("note: the committed bundles are minified, so the line-by-line guard is off; --check proves them instead");
  }
  bundles.forEach((b) => {
    let cur = "";
    try { cur = fs.readFileSync(OUTS[b.idx], "utf8"); } catch (e) { return; }
    const next = new Set(b.out.split("\n").map((l) => l.trim()));
    cur.split("\n").forEach((line) => {
      const t = line.trim();
      if (t.length <= 3 || next.has(t)) return;
      // the generator writes these two header lines itself, so a change in the module count rewrites
      // them and they would read as a deletion every time a module is added: measured, adding
      // md-savegeo to ORDER refused with "Part 1 of 3, 29 md-* modules". They carry no code.
      if (/Part \d+ of \d+, \d+ md-\* modules:/.test(t)) return;
      if (/^\/\* kk-start-\d\.js - generated by tools\/bundle-startup\.js/.test(t)) return;
      lost.push("kk-start-" + (b.idx + 1) + ".js: " + t.slice(0, 120));
    });
  });
  if (lost.length && !(MIN && minifiedOnDisk)) {
    console.error("refusing to write: the committed bundle carries " + lost.length + " line(s) its sources do not.");
    console.error("The bundle is ahead of models-data/*.js. Port the change back into the module first,");
    console.error("or pass --force when the deletion is what you mean.");
    lost.slice(0, 20).forEach((l) => console.error("  " + l));
    process.exit(2);
  }
}
// A bundled module must never also be fetched by name: that is the duplicate that made "which copy ran"
// a question. Every module header comment carries its path, so the check skips those lines.
bundles.forEach((b) => {
  const dup = [];
  b.out.split("\n").forEach((line) => {
    if (/^\/\* ==== models-data\//.test(line.trim())) return;
    MEMBERS.forEach((m) => { if (line.indexOf("models-data/" + m) >= 0) dup.push("kk-start-" + (b.idx + 1) + ".js still fetches " + m); });
  });
  if (dup.length) stop(["refusing to write: a bundled module is also loaded by name:", ...dup.slice(0, 10)]);
});
bundles.forEach((b) => fs.writeFileSync(OUTS[b.idx], written(b)));
MIRRORS.forEach((m) => {
  const out = path.join(ROOT, m.url);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, mirrorOf(m));
});
PAGES.forEach((f) => { let t = ""; try { t = fs.readFileSync(f, "utf8"); } catch (e) { return; } const n = stamp(HASHV, t); if (n !== t) fs.writeFileSync(f, n); });
console.log("wrote " + bundles.length + " bundles" + (MIN ? " (minified, charset utf8)" : " (readable)") + ": " +
  bundles.map((b) => "kk-start-" + (b.idx + 1) + ".js " + Buffer.byteLength(written(b)) + "B from " + Buffer.byteLength(b.out) + "B/" + b.names.length + " files").join(", ") +
  ", mirrors: " + MIRRORS.map((m) => m.url + " " + Buffer.byteLength(mirrorOf(m)) + "B").join(", ") + " v=" + HASHV);
