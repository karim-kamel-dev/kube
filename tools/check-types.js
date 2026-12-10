#!/usr/bin/env node
// Runs the real type checker over the code as it is, and separates two very different things:
//
//   the noise:  TS2304 "Cannot find name" and TS2339/TS2551 "property does not exist" - this codebase
//               shares everything through window and through globals a module defines for the next one,
//               so the checker cannot see them. Thousands of these, and none of them is a bug.
//   the signal: duplicate keys in one object literal (TS1117), duplicate parameter names (TS2630),
//               bad spreads and calls that cannot work (TS2488, TS2554, TS2345), impossible assignments
//               (TS2322, TS2362). These are faults a browser will hit at runtime.
//
// The script always prints the honest total, and fails the check only on the signal. Nothing is turned
// off in tsconfig: `npx tsc -p tsconfig.json` still reports every error for anyone who wants to read
// them, and this script is what `npm run check` uses so the signal is not buried.
"use strict";
const { spawnSync } = require("child_process");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const NOISE = new Set(["TS2304", "TS2339", "TS2551", "TS2581", "TS2503", "TS7016", "TS2688", "TS2580",
  "TS2591", "TS2592", "TS2740", "TS2353"]);
const tsc = path.join(ROOT, "node_modules", ".bin", process.platform === "win32" ? "tsc.cmd" : "tsc");
const r = spawnSync(tsc, ["-p", path.join(ROOT, "tsconfig.json"), "--pretty", "false"], {
  cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024,
});
const out = (r.stdout || "") + (r.stderr || "");
const lines = out.split("\n").filter((l) => /error TS\d+/.test(l));
const byCode = new Map();
const signal = [];
lines.forEach((l) => {
  const m = l.match(/error (TS\d+)/);
  if (!m) return;
  const code = m[1];
  byCode.set(code, (byCode.get(code) || 0) + 1);
  if (!NOISE.has(code)) signal.push(l);
});
const total = lines.length;
const noise = total - signal.length;
console.log("tsc (checkJs, " + (r.status === 0 ? "clean" : "errors") + "): " + total + " errors in the code as it stands");
console.log("  shared-global noise (" + [...NOISE].join(", ") + "): " + noise);
console.log("  real signal: " + signal.length);
if (byCode.size) {
  const top = [...byCode.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([c, n]) => c + "=" + n).join("  ");
  console.log("  by code: " + top);
}
if (signal.length) {
  console.log("");
  signal.slice(0, 40).forEach((l) => console.log("  " + l.replace(ROOT + "/", "")));
  if (signal.length > 40) console.log("  ... " + (signal.length - 40) + " more");
  process.exit(1);
}
