// eslint.config.js - correctness rules only.
//
// Two things are deliberately not enforced here, and neither is an oversight:
//
//  * no-undef is off. Every module shares its state through window and through bare globals that a
//    different file defines (items, sel, THREE, G, ...). With no-undef on, the report is thousands of
//    "is not defined" lines that all mean "another file defines it", which is exactly the noise that
//    makes people turn the checker off. tsc with checkJs is the place that looks at names, and
//    `npm run check:types` reports it there with the noise counted separately.
//  * style rules (quotes, semicolons, indentation, max-len) are off. They would rewrite a working
//    codebase for no behaviour change, and the owner's rule is that formatting noise is not a finding.
//
// What is left is the class of mistake that is always a real fault in this code: a duplicate key that
// silently drops a value, an unreachable branch, a comparison that is always false, a variable assigned
// to itself, a fallthrough between cases.
"use strict";
module.exports = [
  {
    ignores: ["node_modules/**", "models-data/kk-start-1.js", "models-data/kk-start-2.js", "models-data/kk-start-3.js", "models-data/min/**", "**/*.min.js", "models-data/md-fflate.js", "vendor/**"],
  },
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "script",
      // no globals table on purpose: with no-undef off it would only make a legitimate
      // `const URL = ...` inside a module read as a redeclaration of a built-in.
    },
    linterOptions: { reportUnusedDisableDirectives: "off" },
    rules: {
      "no-dupe-keys": "error",
      "no-dupe-args": "error",
      "no-dupe-else-if": "error",
      "no-unreachable": "error",
      "no-const-assign": "error",
      "no-self-assign": "error",
      "no-self-compare": "error",
      "no-sparse-arrays": "error",
      "no-cond-assign": "error",
      "use-isnan": "error",
      "no-fallthrough": "error",
      "no-compare-neg-zero": "error",
      "no-empty-pattern": "error",
      // off on purpose: this app instruments itself by reassigning a function it just declared,
      // e.g. `extrudeSel = wrap(extrudeSel, "بثق")` in md-edit.js. 28 hits, all that pattern.
      "no-func-assign": "off",
      "no-obj-calls": "error",
      "no-unsafe-negation": "error",
      "no-async-promise-executor": "error",
      "no-unsafe-finally": "error",
      "no-ex-assign": "error",
      "no-redeclare": "error",
      "no-unused-vars": ["warn", { args: "none", caughtErrors: "none", varsIgnorePattern: "^_" }],
    },
  },
];
