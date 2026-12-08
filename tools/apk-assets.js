#!/usr/bin/env node
// Bakes the page into the APK's assets: copies ready-room-v2.html, models-data/ and fonts/
// into android/app/src/main/assets/www, and vendors three.js so the app needs no network.
//
// The page loads three.js from a CDN. Inside the APK that fetch would fail the moment the
// phone is offline, which is the whole point of the app, so the copy points at a local file.
// The repo's own page is not touched: only the copy in assets is rewritten.
//
//   node tools/apk-assets.js           # write the assets
//   node tools/apk-assets.js --check   # fail if the assets are missing or still point at the CDN
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const WWW = path.join(ROOT, "android/app/src/main/assets/www");
const PAGE = "ready-room-v2.html";
const CDN = "https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.min.js";
const LOCAL = "models-data/three.min.js";

function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

function check() {
  const page = path.join(WWW, PAGE);
  if (!fs.existsSync(page)) { console.error("missing " + path.relative(ROOT, page)); process.exit(1); }
  const html = fs.readFileSync(page, "utf8");
  if (html.includes(CDN)) { console.error("the baked page still points at the CDN"); process.exit(1); }
  if (!html.includes(LOCAL)) { console.error("the baked page does not point at " + LOCAL); process.exit(1); }
  if (!fs.existsSync(path.join(WWW, LOCAL))) { console.error("missing " + LOCAL + " in assets"); process.exit(1); }
  const files = walk(WWW, []);
  const bytes = files.reduce((n, f) => n + fs.statSync(f).size, 0);
  console.log("assets ok: " + files.length + " files, " + (bytes / 1048576).toFixed(1) + " MB");
}

async function build() {
  fs.rmSync(WWW, { recursive: true, force: true });
  fs.mkdirSync(WWW, { recursive: true });

  fs.cpSync(path.join(ROOT, "models-data"), path.join(WWW, "models-data"), { recursive: true });
  if (fs.existsSync(path.join(ROOT, "fonts"))) fs.cpSync(path.join(ROOT, "fonts"), path.join(WWW, "fonts"), { recursive: true });

  const src = fs.readFileSync(path.join(ROOT, PAGE), "utf8");
  if (!src.includes(CDN)) throw new Error("the page no longer loads three.js from " + CDN + " - update this script");
  fs.writeFileSync(path.join(WWW, PAGE), src.split(CDN).join(LOCAL));

  const three = path.join(WWW, LOCAL);
  const res = await fetch(CDN);
  if (!res.ok) throw new Error("could not fetch three.js: HTTP " + res.status);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 400000) throw new Error("three.js came back too small: " + buf.length + " bytes");
  fs.writeFileSync(three, buf);

  check();
}

if (process.argv.includes("--check")) check();
else build().catch(e => { console.error(e.message); process.exit(1); });
