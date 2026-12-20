#!/usr/bin/env node
// Bakes the page into the APK's assets: copies ready-room-v2.html, credits.html, models-data/,
// fonts/ and vendor/ into android/app/src/main/assets/www.
//
// Nothing is downloaded and nothing is rewritten. The page stopped loading three.js from a CDN and
// started loading it from vendor/three.min.js inside the repo, so the copy needs no rewrite to work
// offline: it only needs vendor/ to come along. The old version of this script still looked for the
// CDN URL, exited on the first line of a tag build, and copied two of the four directories.
//
// The check is the part that matters. A copy missing one file is an APK that opens and then draws
// nothing, and nothing in the build says so. So check() reads every local script, stylesheet and
// font the baked page asks for and refuses the build while one of them is not in assets/www.
//
//   node tools/apk-assets.js           # write the assets
//   node tools/apk-assets.js --check   # verify an existing copy without rebuilding it
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const WWW = path.join(ROOT, "android/app/src/main/assets/www");
const PAGE = "ready-room-v2.html";
// the files that sit next to the page and are linked from it
const PAGES = [PAGE, "credits.html", "face.html"];
// every directory the page reaches into at run time. vendor/ is three.js, three-mesh-bvh and the
// optional debug tools; models-data/ carries the modules, the model packs and the HDR environments;
// fonts/ is IBM Plex Sans Arabic, self-hosted.
const DIRS = ["models-data", "fonts", "vendor"];

function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

// every local URL the page asks for: script src, link href, and the fonts inside a style block
function wanted(html) {
  const out = new Set();
  const re = /(?:src|href)\s*=\s*["']([^"']+)["']/g;
  let m;
  while ((m = re.exec(html))) {
    const u = m[1];
    if (/^(data:|#|https?:|\/\/)/.test(u) || /^[a-z][a-z0-9+.-]*:/i.test(u)) continue;
    out.add(u.split("?")[0].split("#")[0]);
  }
  const re2 = /url\(\s*['"]?([^'")]+)['"]?\s*\)/g;
  while ((m = re2.exec(html))) {
    const u = m[1];
    if (/^(data:|https?:|\/\/)/.test(u) || /^[a-z][a-z0-9+.-]*:/i.test(u)) continue;
    out.add(u.split("?")[0]);
  }
  return [...out].filter((u) => u && !u.startsWith("/"));
}

function check() {
  const page = path.join(WWW, PAGE);
  if (!fs.existsSync(page)) { console.error("missing " + path.relative(ROOT, page)); process.exit(1); }
  const html = fs.readFileSync(page, "utf8");

  const remote = [...html.matchAll(/<script[^>]+src\s*=\s*["'](https?:[^"']+)["']/g)].map((m) => m[1]);
  if (remote.length) {
    console.error("the baked page loads a script over the network, so the APK breaks offline:\n  " + remote.join("\n  "));
    process.exit(1);
  }
  if (!html.includes("vendor/three.min.js")) {
    console.error("the baked page does not load vendor/three.min.js: the copy is not the page this script knows");
    process.exit(1);
  }
  if (!fs.existsSync(path.join(WWW, "vendor/three.min.js"))) {
    console.error("missing vendor/three.min.js in the baked assets");
    process.exit(1);
  }

  const missing = wanted(html).filter((u) => !fs.existsSync(path.join(WWW, u)));
  // the modules pull their own data packs by name at run time; those are copied wholesale, so a
  // missing one here means the copy is short, not that the page is wrong
  if (missing.length) {
    console.error("the baked page asks for " + missing.length + " file(s) that are not in assets/www:\n  " +
      missing.slice(0, 20).join("\n  "));
    process.exit(1);
  }

  const files = walk(WWW, []);
  const bytes = files.reduce((n, f) => n + fs.statSync(f).size, 0);
  console.log("assets ok: " + files.length + " files, " + (bytes / 1048576).toFixed(1) + " MB, " +
    "page " + PAGES.length + ", dirs " + DIRS.join(" ") + ", " + wanted(html).length + " local references resolved");
}

function build() {
  fs.rmSync(WWW, { recursive: true, force: true });
  fs.mkdirSync(WWW, { recursive: true });

  DIRS.forEach((d) => {
    const src = path.join(ROOT, d);
    if (!fs.existsSync(src)) throw new Error("the page needs " + d + "/ and the repo does not have it");
    fs.cpSync(src, path.join(WWW, d), { recursive: true });
  });

  PAGES.forEach((p) => {
    const src = path.join(ROOT, p);
    if (!fs.existsSync(src)) throw new Error("missing " + p);
    fs.copyFileSync(src, path.join(WWW, p));
  });

  check();
}

if (process.argv.includes("--check")) check();
else {
  try { build(); } catch (e) { console.error(e.message); process.exit(1); }
}
