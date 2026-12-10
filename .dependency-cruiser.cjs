/* dependency-cruiser over the code that actually has a module graph.
   The browser app is classic scripts: no import, no require, no export - 206 files and zero cruised
   dependencies, measured. The files that do import are the node tools and the vendored ES modules, so
   those are what this cruises; the app's own reachability is enforced by tools/bundle-startup.js, which
   refuses to write a bundle while a module-shaped file is in nobody's hands. */
module.exports = {
  forbidden: [
    { name: "no-circular", severity: "error",
      comment: "A cycle between two files is two files that cannot be reasoned about one at a time.",
      from: {}, to: { circular: true } },
    { name: "no-orphans", severity: "error",
      comment: "A file nothing imports and that is not an entry is dead weight: it never runs.",
      from: { orphan: true, pathNot: ["^tools/(apk-assets|bump-kkv|bundle-startup|check-types|validate-glb)\\.(js|mjs)$", "^tools/node-modules\\.d\\.ts$", "^vendor/"] },
      to: {} },
    { name: "not-to-dev-dep", severity: "error",
      comment: "A tool that ships must not import a devDependency.",
      from: { path: "^tools/" }, to: { dependencyTypes: ["npm-dev"] } },
    { name: "no-duplicate-dep-types", severity: "warn",
      comment: "A dependency that is both a dev and a runtime dependency is a mistake in package.json.",
      from: {}, to: { moreThanOneDependencyType: true, dependencyTypesNot: ["type-only"] } }
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    exclude: { path: "(node_modules|models-data/kk-start-)" },
    tsConfig: { fileName: "tsconfig.json" }
  }
};
