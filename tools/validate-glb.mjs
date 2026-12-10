/* Validate an exported GLB with the Khronos glTF Validator.
   The validator's npm package is a Dart build for node, so it runs here and not in the page: the export
   is checked where the tests run, on the same bytes the phone would write.
   Usage: node tools/validate-glb.mjs <file.glb> [more.glb ...] */
import { readFileSync } from "node:fs";
import validator from "gltf-validator";

const files = process.argv.slice(2);
if (!files.length) {
  console.error("usage: node tools/validate-glb.mjs <file.glb>");
  process.exit(2);
}
let failed = 0;
for (const f of files) {
  const bytes = new Uint8Array(readFileSync(f));
  const rep = await validator.validateBytes(bytes, { uri: f, maxIssues: 200 });
  const i = rep.issues || {};
  const line = `${f}: ${i.numErrors || 0} errors, ${i.numWarnings || 0} warnings, ${i.numInfos || 0} infos, ${i.numHints || 0} hints (validator ${rep.validatorVersion})`;
  console.log(line);
  for (const m of (i.messages || []).slice(0, 12)) console.log(`  ${m.severity} ${m.code}: ${m.message} @ ${m.pointer}`);
  if (i.numErrors) failed++;
}
process.exit(failed ? 1 : 0);
