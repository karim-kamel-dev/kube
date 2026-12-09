#!/usr/bin/env node
// The version every models-data URL carries is generated in one place only: tools/bundle-startup.js
// hashes the three bundles plus both pages and stamps that value into ready-room-lab.html and
// ready-room-v2.html. This file stays as the name people already call, and it delegates: it never
// makes up a number of its own. A time-based stamp was tried and it re-downloads 1.7 MB of bundles on
// every build even when no code changed, which is the cost this generator exists to avoid.
"use strict";
const { execFileSync } = require("child_process");
const path = require("path");
execFileSync(process.execPath, [path.join(__dirname, "bundle-startup.js")], { stdio: "inherit" });
