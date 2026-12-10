// Geometry checks that run before anything is opened in a browser: `npm test`, node's own runner.
//
// Every case runs the app's real functions out of models-data/md-edit.js (see lib/app.mjs), with the
// real three, the vendored earcut and a real manifold-3d built from vendor/manifold.js + manifold.wasm.
// The point is the failures that used to need a phone and a page load to see:
//   - a body that is not closed, exported as if it were (the export's own check)
//   - a cut that comes back with the wrong volume, or not closed at all
//   - an outline cut into triangles that leave the outline (a hole in a face, a seam in a wall)
//
// Run: npm test            (node --test test/node/)

import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadApp, box, openBox, areaOf, V } from './lib/app.mjs';

const app = await loadApp();

// a body built from a result's triangles, the way the app writes one back
function fromMesh(pos, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
  m.updateWorldMatrix(true, false);
  return m;
}

test('weld: a cube written corner-per-triangle comes back as 8 points, not 36', () => {
  const d = app.mfMeshData(app.manifold, [box(1)]);
  assert.equal(d.pos.length / 3, 8);
  assert.equal(d.tri.length / 3, 12);
});

test('a closed cube is accepted by the export check, with its own volume', async () => {
  const r = await app.mfSolid([box(1)]);
  assert.equal(r.ok, true, 'a cube must not be refused');
  assert.equal(r.status, 'NoError');
  assert.equal(r.volume, 1);
  assert.equal(r.genus, 0);
  assert.equal(r.tris, 12);
});

test('a cube missing one triangle is refused, not exported as a solid', async () => {
  const r = await app.mfSolid([openBox(1)]);
  assert.equal(r.ok, false);
  assert.equal(r.status, 'NotManifold');
});

test('subtract: 1m cube minus a 0.5m cube in its corner leaves 0.875 m3, closed', async () => {
  const a = box(1), b = box(0.5, [0.25, 0.25, 0.25]);
  const r = await app.mfBool('sub', [a], [b]);
  assert.equal(r.status, 'NoError');
  assert.equal(r.volume, 0.875, 'volume must be the difference, not the original body');
  assert.ok(r.tris > 12, 'the cut adds triangles: ' + r.tris);
  const again = await app.mfSolid([fromMesh(r.positions, r.indices)]);
  assert.equal(again.ok, true, 'the cut result must itself be a closed solid');
  assert.equal(again.volume, 0.875);
});

test('union: two 1m cubes overlapping by half a metre make 1.5 m3, not 2', async () => {
  const r = await app.mfBool('union', [box(1)], [box(1, [0.5, 0, 0])]);
  assert.equal(r.status, 'NoError');
  assert.equal(r.volume, 1.5, 'the 0.5 x 1 x 1 slab they share is counted once');
});

test('earcut: a square outline cuts into 2 triangles that cover it exactly', async () => {
  const pts = [V(0, 0, 0), V(1, 0, 0), V(1, 1, 0), V(0, 1, 0)];
  const r = await app.ecTri(pts, V(0, 0, 1));
  assert.equal(r.tris, 2);
  assert.equal(r.area, 1);
  assert.equal(r.area, r.poly);
});

test('earcut: a concave L keeps its area (3 m2) and its 4 triangles', async () => {
  const pts = [V(0, 0, 0), V(2, 0, 0), V(2, 1, 0), V(1, 1, 0), V(1, 2, 0), V(0, 2, 0)];
  const r = await app.ecTri(pts, V(0, 0, 1));
  assert.equal(r.tris, 4);
  assert.equal(r.area, 3);
  assert.equal(r.area, r.poly);
});

test('triPolyPts: the same concave L, cut by the app own clipper, keeps its area', () => {
  const pts = [V(0, 0, 0), V(2, 0, 0), V(2, 1, 0), V(1, 1, 0), V(1, 2, 0), V(0, 2, 0)];
  const tris = [];
  app.triPolyPts(pts, (i, j, k) => tris.push(i, j, k));
  assert.equal(tris.length / 3, 4);
  assert.equal(areaOf(pts, tris), 3);
});

test('triPolyPts: a ring with no area at all still returns triangles and does not spin', () => {
  const pts = [V(0, 0, 0), V(1, 0, 0), V(2, 0, 0), V(3, 0, 0), V(4, 0, 0)];
  const tris = [];
  app.triPolyPts(pts, (i, j, k) => tris.push(i, j, k));
  assert.equal(tris.length / 3, 3, 'a fan over 5 points is 3 triangles');
});
