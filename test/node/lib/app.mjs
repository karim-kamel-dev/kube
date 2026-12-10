// Loads the app's own geometry code into node, without a browser.
//
// The app is classic scripts with no exports: md-edit.js is one IIFE that returns early unless THREE,
// cam and S exist, and it builds its UI on load. So the browser harnesses under test/ were the only way
// to run any of it, and they cost a Chrome boot and a page load per check.
//
// This takes the functions the geometry needs out of the real source by name - the code under test is
// the file on disk, not a copy - and gives them the smallest world they will run in: a linkedom
// document, the real three, the real vendored earcut, and a real manifold instance. The two lazy
// loaders (ecReady, mfReady) are the only things replaced, because they exist to fetch a script or a
// wasm over the network and there is no network here.

import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseHTML } from 'linkedom';
import * as THREE from 'three';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, '../../..');
// MD_EDIT_SRC points the loader at a different copy of the file, which is how the suite is shown to
// actually catch a broken check rather than pass on anything: see test/node/mutation.test.mjs
export const SRC_PATH = process.env.MD_EDIT_SRC || path.join(ROOT, 'models-data/md-edit.js');
const SRC = fs.readFileSync(SRC_PATH, 'utf8');

// take one top-level function declaration out of the source, brace-matched, skipping braces that sit
// inside strings, template literals and comments (an app function that prints CSS is full of them)
export function cut(src, name) {
  const key = 'function ' + name + '(';
  const hit = src.indexOf(key);
  if (hit < 0) throw new Error('no function ' + name + ' in the source');
  // keep a leading `async` with the function: half of these are async and dropping the keyword is the
  // difference between a function and a parse error
  const at = src.slice(Math.max(0, hit - 6), hit) === 'async ' ? hit - 6 : hit;
  let depth = 0, i = src.indexOf('{', at);
  if (i < 0) throw new Error('no body for ' + name);
  for (let k = i; k < src.length; k++) {
    const c = src[k];
    if (c === '"' || c === "'" || c === '`') {
      const q = c;
      for (k++; k < src.length; k++) {
        if (src[k] === '\\') { k++; continue }
        if (src[k] === q) break;
      }
      continue;
    }
    if (c === '/' && src[k + 1] === '/') { while (k < src.length && src[k] !== '\n') k++; continue }
    if (c === '/' && src[k + 1] === '*') { k = src.indexOf('*/', k + 2) + 1; continue }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (!depth) return src.slice(at, k + 1) }
  }
  throw new Error('unbalanced braces in ' + name);
}

// a manifold-3d instance, built from the file the app ships (vendor/manifold.js + manifold.wasm)
async function manifold() {
  const mod = await import(pathToFileURL(path.join(ROOT, 'vendor/manifold.js')).href);
  const wasm = await mod.default();
  wasm.setup();
  return wasm;
}

export async function loadApp(names = ['mfMeshData', 'mfSolid', 'mfBool', 'ecTri', 'triPolyPts']) {
  const { window: dom } = parseHTML('<!doctype html><html><body></body></html>');
  const sandbox = {
    console, URL, TextDecoder, TextEncoder, setTimeout, clearTimeout,
    Float32Array, Uint32Array, Int32Array, Float64Array, Map, Set, Math, JSON, Promise, Number, Array, Object, String, Error,
  };
  sandbox.document = dom.document;
  sandbox.THREE = THREE;
  const ctx = vm.createContext(sandbox);

  // the vendored earcut is a UMD bundle: in here it attaches itself to globalThis, which is what
  // window.earcut is in the browser
  vm.runInContext('var window=globalThis,self=globalThis;', ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'vendor/earcut.js'), 'utf8'), ctx, { filename: 'vendor/earcut.js' });

  const w = await manifold();
  sandbox.__manifold = w;

  const body = names.map(n => cut(SRC, n)).join('\n\n');
  vm.runInContext(`var core=null;
function ecReady(){return Promise.resolve(window.earcut)}
function mfReady(){return Promise.resolve(__manifold)}
${body}
globalThis.__app={${names.join(',')}};`, ctx, { filename: 'md-edit.js#geometry' });

  const app = ctx.__app;
  app.THREE = THREE;
  app.manifold = w;
  app.document = dom.document;
  return app;
}

// a solid cube as the app holds one: triangles, one corner per triangle, sitting at a position
export function box(size = 1, centre = [0, 0, 0], THREE_ = THREE) {
  const g = new THREE_.BoxGeometry(size, size, size).toNonIndexed();
  g.translate(centre[0], centre[1], centre[2]);
  const m = new THREE_.Mesh(g, new THREE_.MeshBasicMaterial());
  m.updateWorldMatrix(true, false);
  return m;
}

// drop one triangle: the same body with a hole, which is what a cut leaves behind when it goes wrong
export function openBox(size = 1) {
  const m = box(size);
  const p = m.geometry.attributes.position;
  const keep = p.count - 3;
  const pos = new Float32Array(p.array.buffer, 0, keep * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  m.geometry = g;
  return m;
}

// area of a triangle fan of index triples over a point list, in the plane the points sit on
export function areaOf(pts, tris) {
  let a = 0;
  for (let i = 0; i < tris.length; i += 3) {
    const p = pts[tris[i]], q = pts[tris[i + 1]], r = pts[tris[i + 2]];
    const u = [q.x - p.x, q.y - p.y, q.z - p.z], v = [r.x - p.x, r.y - p.y, r.z - p.z];
    a += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
  }
  return +a.toFixed(6);
}

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
