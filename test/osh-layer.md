# The osh layer: a polygon mesh in memory (2026-12-07)

Behind `?osh=1` (or `window.OSH=1`), default off. Memory only: the mesh on disk stays triangles and
the save format does not change. Nothing reads the layer yet; this records the structure and its
numbers so the tools can be moved onto it one at a time.

## What it is (md-edit.js, `buildOsh`)

Built once when the object is entered, from the same face grouping the face layer already uses:

- `V` - the face corners. A triangle-fan centre is not a corner, so it stays out of the layer and is
  listed in `orphan` instead.
- `E` - a corner pair with the faces beside it: `f0`, `f1`, and `f2+` in `extra` when an edge has
  more than two faces. Every edge of a closed shape has exactly two.
- `F` - a face: its ordered ring of corner indices, its edges, its normal, the face index in the
  triangle core (`tri`) it was built from.
- `HE` - one half-edge per (face, corner): `v`, `e`, `f`, `next`, `prev`, `twin`. A boundary edge
  leaves `twin` at -1.
- `triFace` - triangle index to face index, so a triangle can be resolved to its polygon.

`edApi.osh()` and `edApi.oshCheck()` read it: edge face counts, twin symmetry, ring closure in both
directions, and the ring's area against the area of the triangles it came from.

## Numbers (local server, `?osh=1`, each shape entered and read)

| shape | V | E | F | HE | edges with 2 faces | twins ok / bad | boundary HE | ring errors | ring area vs triangles | orphans | euler |
|---|---|---|---|---|---|---|---|---|---|---|---|
| cube | 8 | 12 | 6 | 24 | 12 | 24 / 0 | 0 | 0 | 0 | 0 | 2 |
| cylinder 24 | 48 | 72 | 26 | 144 | 72 | 144 / 0 | 0 | 0 | 0 | 2 | 2 |
| sphere 24x16 | 360 | 696 | 338 | 1392 | 696 | 1392 / 0 | 0 | 0 | 0.0049 | 2 | 2 |
| prism | 6 | 9 | 5 | 18 | 9 | 18 / 0 | 0 | 0 | 0 | 2 | 2 |
| torus 24x16 | 384 | 768 | 384 | 1536 | 768 | 1536 / 0 | 0 | 0 | 0 | 0 | 0 |
| plane | 4 | 4 | 1 | 4 | 0 | 0 / 0 | 4 | 0 | 0 | 0 | 1 |

Euler is V - E + F over the layer: 2 on every closed solid, 0 on the torus, 1 on the open plane.

## What the numbers say

- The polygon topology was already sound in the derived loops: every face closes, every edge of a
  closed shape has two faces, twins pair both ways. The layer stores it instead of re-deriving it.
- The orphans are the triangle-fan centres of caps and poles: 2 on a cylinder, 2 on a sphere, 2 on a
  prism, 1 on a cone. They are vertices the app can select today and that no face uses as a corner.
- One face of a sphere's pole cap reads 0.49% larger as a polygon than as its 24 triangles, because
  the ring is flat and the fan's centre is not on it. Any tool that rebuilds that cap from its ring
  already moves the surface by that much today; the layer just makes the number visible.

## The save path is unchanged

Inset on face 0 of all six shapes, with the flag off and on, produces the same position count and
the same position and index checksums:

| shape | positions | index | positions + index hash equal |
|---|---|---|---|
| cube | 72 | 60 | yes |
| cylinder | 318 | 312 | yes |
| sphere | 1269 | 2298 | yes |
| prism | 66 | 60 | yes |
| torus | 1299 | 2328 | yes |
| plane | 24 | 30 | yes |

So the layer adds nothing to what is written: with the flag on, the geometry after an op is byte for
byte the geometry with the flag off.

## Tool 1: the loop cut ring (2026-12-07)

`loopRing` now answers from the layer when it is built (`oshRing`): an edge, the face beside it, and
the edge half a ring away in that face. No triangle is walked, so no diagonal can be mistaken for a
ring edge. With the flag off the triangle walk is exactly as before.

The rule is Blender's, from `source/blender/bmesh/intern/bmesh_walkers_impl.cc`,
`bmw_EdgeringWalker_step` (5.2.5, 5f2fd03): step `len/2` loops round the face, and the step is only
allowed when the face has an even number of sides - `step_ok = (l->f->len % 2 == 0)`. An odd ring
therefore ends the walk, which is what `n % 2` does here.

Ring compared on every edge of the small shapes and on 40 sampled edges of the big ones, flag off
against flag on:

| shape | edges compared | rings that differ |
|---|---|---|
| cube | 12 (all) | 0 |
| cylinder 24 | 72 (all) | 0 |
| sphere 24x16 | 40 sampled | 0 |
| torus 24x16 | 40 sampled | 0 |
| prism | 9 (all) | 6 |

The prism is the one shape where the two walks disagree, and the layer is the one that matches
Blender. A triangular prism has three quads and two triangles. On a rim edge the old walk carries the
ring through the triangle cap and calls it a closed 4-edge ring; the layer stops at the triangle, so
the ring is 2 edges and open. Cutting that edge:

| path | tris | open | non-manifold | euler |
|---|---|---|---|---|
| old walk | 16 | 6 | 0 | 0 |
| layer | 14 | 6 | 0 | 0 |

Both leave 6 open edges on the prism, so the layer does not make that case worse; the open edges are
the prism's own limit, not this change (splitting a rim edge leaves the triangle beside it unsplit,
which is a T-junction). That is a separate item, not part of the layer.

On every other shape the cut is unchanged: same position count, same position and index checksums,
flag off against flag on.

## Tool 2: what a vertex tap can land on (2026-12-07)

`pickVertex` skips a vertex that no face uses as a corner when the layer is built, so the nearest real
corner inside the 26px radius wins instead. Tapping the screen position of a phantom centre, flag off
against flag on:

| shape | verts | selectable with the layer | phantom index | tap, flag off | tap, flag on |
|---|---|---|---|---|---|
| cylinder 24 | 50 | 48 | 48 (cap centre) | selects 48, the centre | selects 28, a real corner |
| sphere 24x16 | 362 | 360 | 0 (pole centre) | selects 0, the centre | selects 69, a real corner |
| prism | 8 | 6 | 6 (cap centre) | selects 6, the centre | nothing within 26px |
| cone | 26 | 25 | 25 (apex fan centre) | selects 25, the centre | nothing within 26px |

With the flag off every tap lands on the phantom, which is what the app does today; with it on the tap
either finds a real corner or finds nothing, and never a vertex no face uses.

## The prism cut's T-junction, fixed (2026-12-07)

The 6 open edges came from the faces where an open ring runs out. That handling only knew quads: a face
with one ring edge was split from the cut point to the corner across from it, and a triangle with one
ring edge was left alone, so the rim edge was split on the quad's side and whole on the cap's side.

Now a triangle the ring runs out at is split the same way: the point on the ring edge joins the corner
across from it, and the line between them becomes a seam so the two halves stay two faces. Cutting the
prism's rim edge, layer on:

| | verts | edges | tris | open | non-manifold | euler |
|---|---|---|---|---|---|---|
| before | 11 | 27 | 16 | 6 | 0 | 0 |
| after | 8 | 18 | 12 | 0 | 0 | 2 |

The counts land back on the prism's own numbers because the two fan centres the caps no longer need are
dropped as the caps are rebuilt, and the cut adds two points: 6 corners + 2 cut points = 8.

The other four shapes do not touch this path and are unchanged, flag off against flag on, edge 0 cut:

| shape | verts | edges | tris | open | non-manifold | euler |
|---|---|---|---|---|---|---|
| cube | 12 | 30 | 20 | 0 | 0 | 2 |
| cylinder 24 | 74 | 216 | 144 | 0 | 0 | 2 |
| sphere 24x16 | 390 | 1164 | 776 | 0 | 0 | 2 |
| torus 24x16 | 416 | 1248 | 832 | 0 | 0 | 0 |

Still broken with the flag off: the old triangle walk's ring is closed through the cap, so the cap is
cut from the closed-ring path instead of the ends path, and the same edge ends up split on one side and
whole on the other - 6 open edges, euler 0, unchanged from before. That path is what the migration
replaces; patching it separately would be writing the same fix a second time for code that goes away.

## The live path: the ring asks the layer (2026-12-07)

The flag decides whether the layer is the app's working representation, not whether a ring may use it.
`loopRing` builds the layer on demand when the flag is off and keeps it in its own slot on the core
(`ringLayer`), so nothing else starts seeing a layer it did not ask for.

The prism's rim cut is the case this fixes, and it is the live app, not a flagged one:

| prism rim cut, flag off | verts | edges | tris | open | non-manifold | euler |
|---|---|---|---|---|---|---|
| before | 11 | 27 | 16 | 6 | 0 | 0 |
| after | 8 | 18 | 12 | 0 | 0 | 2 |

Closed shapes with the flag off are unchanged by it, edge 0 cut: cube 12/30/20, cylinder 74/216/144,
sphere 390/1164/776, torus 416/1248/832, all 0 open, 0 non-manifold, euler 2 (torus 0).

## Tool 3: inset reads the layer (2026-12-07)

`loopVerts` answers with the layer's ring when it is built, then the face layer's loop, then the
triangle walk. Inset (the default region path and the per-face path) goes through it, so both now read
the layer. The ring is the same outline, so the geometry does not move:

| shape | inset face 0 then face 1 | positions | index | hash flag off = flag on | rings served by the layer (off / on) |
|---|---|---|---|---|---|
| cube | 0.12 then 0.2 | 84 | 66 | yes | 0 / 2 |
| cylinder 24 | 0.12 then 0.2 | 330 | 336 | yes | 0 / 2 |
| sphere 24x16 | 0.12 then 0.2 | 1281 | 2322 | yes | 0 / 2 |
| prism | 0.12 then 0.2 | 78 | 84 | yes | 0 / 2 |

## Tool 4: bevel reads the layer (2026-12-07)

Bevel asked each edge for its faces by walking the edge's triangle list and mapping every triangle to
its face. It now asks the layer: an edge carries `f0`, `f1` and `extra`, so the faces beside it come
straight off the edge. The material probe still asks the edge's own triangles which material a face
has - that is a material question, not topology, and it answers the same triangle the walk used.

Gate, bevel with the default width on every edge (or eight sampled edges on the sphere and torus),
flag off against flag on:

| shape | edges beveled | positions | index | hash flag off = flag on |
|---|---|---|---|---|
| cube | 12 | 72 | 132 | yes |
| cylinder 24 | 72 | 576 | 1140 | yes |
| sphere 24x16 | 8 sampled | 1620 | 2532 | yes |
| prism | 9 | 54 | 96 | yes |
| torus 24x16 | 8 sampled | 1506 | 2628 | yes |
| plane | 4 | 12 | 6 | yes (bevel refuses a lone plane, both paths) |

The layer is actually being used, not just present: on a cube with all 12 edges beveled the counter reads
12 layer lookups with the flag on and 0 with it off, and the result is the same mesh either way
(V24 E48 F26 T44).

What is not migrated in bevel: the corner patch and the strips still build from `cell()` and positions,
and the profile sampling is untouched. Bevel's own geometry is the parked VMesh work in
test/vmesh-plan.md, which is a separate effort.

## Where the migration stands (2026-12-07)

On the layer: loop cut's ring (including the live path), inset, bevel, and every tool that asks
`loopVerts` for a face outline, since that answers from the layer first. Still walking triangles:
subdivide, extrude, bridge, knife, spin, symmetrize.

## Tool 5: subdivide reads the layer (2026-12-07)

With faces selected, subdivide cuts only the edges on the border of the selection. It found that border
by counting each edge's triangles per face; it now asks the layer for the faces beside the edge and
counts those, which is the same question with no triangle list walked. The triangle-based count is
kept as the fallback when the layer is not built.

Gate, two passes per shape - subdivide with face 0 selected, then subdivide with every edge selected -
flag off against flag on:

| shape | face pass: positions / index | edge pass: positions / index | hash flag off = flag on | layer lookups (off / on) |
|---|---|---|---|---|
| cube | 39 / 66 | 87 / 162 | yes | 0 / 12 |
| cylinder 24 | 165 / 318 | 447 / 882 | yes | 0 / 72 |
| sphere 24x16 | 1155 / 2298 | 4248 / 8430 | yes | 0 / 696 |
| prism | 39 / 66 | 75 / 138 | yes | 0 / 9 |
| torus 24x16 | 1167 / 2334 | 4617 / 9228 | yes | 0 / 768 |
| plane | refused, no cut edge | 27 / 24 | yes | 0 / 4 |

The plane's face pass is refused in both paths for the same reason: every edge of its only face is
inside the selection, so there is no border edge to cut. That is the tool's own rule, not this change.

## Tool 6: extrude reads the layer (2026-12-07)

Extrude builds a wall on every edge of the selection that still has a face outside it. It found those
by walking every triangle of the mesh into an edge map (triangle count, whether a triangle is outside
the selection, which faces). With the layer built, the record comes from the edge itself: its faces,
and whether it has one on each side. The triangle map stays as the fallback when the layer is not
built, and the decision rules above it are untouched.

Gate, four passes per shape on one page - extrude 0.2 on face 0, slide 0.35, extrude along normals on
face 1, extrude individual on face 2 - flag off against flag on:

| shape | extrude | slide | along normals | individual | hash flag off = flag on | layer edge lookups (off / on) |
|---|---|---|---|---|---|---|
| cube | 96 / 60 | 96 / 60 | 150 / 96 | 204 / 132 | yes | 0 / 20 |
| cylinder 24 | 342 / 312 | 342 / 312 | 378 / 336 | 414 / 360 | yes | 0 / 16 |
| sphere 24x16 | 1347 / 2298 | 1347 / 2298 | 1383 / 2322 | 1419 / 2346 | yes | 0 / 56 |
| prism | 90 / 60 | 90 / 60 | 126 / 84 | 165 / 108 | yes | 0 / 17 |
| torus 24x16 | 1323 / 2328 | 1323 / 2328 | 1359 / 2352 | 1395 / 2376 | yes | 0 / 16 |
| plane | 48 / 30 | 48 / 30 | 84 / 54 | 120 / 78 | yes | 0 / 16 |

(numbers are positions / index count)

## Tool 7: bridge reads the layer (2026-12-07)

Bridge winds each new quad against the faces already on the rims: for every rim edge it asks which way
round that face runs the edge. It answered by taking the edge's first triangle and searching its three
corners for the pair; with the layer it reads the face's own ring, on the face that triangle belongs to,
so the sign cannot flip. The triangle walk stays as the fallback.

Gate, cube with four faces deleted so two opposite quads are left, all eight boundary edges selected,
bridge, flag off against flag on:

| | positions | index | verts | edges | tris | open | non-manifold | euler | layer winding reads |
|---|---|---|---|---|---|---|---|---|---|
| flag off | 24 | 36 | 8 | 18 | 12 | 0 | 0 | 2 | 0 |
| flag on | 24 | 36 | 8 | 18 | 12 | 0 | 0 | 2 | 12 |

Same position and index checksums, same topology, and the layer answered all twelve winding questions.

A second case - cube with two opposite faces deleted, so the two rims of a tube are bridged to each
other - is degenerate, and both paths give the same degenerate answer (euler 4, four edges carrying more
than two faces), because each rim edge already has two faces before the bridge adds a third. It is
recorded here so nobody reads it as a bridge regression: the two paths agree, the case itself is the
problem, and the earlier retraction of "bridge leaks non-manifold edges" was the same lesson.

## Tool 8: spin, symmetrize and knife - nothing to move (2026-12-07)

These three do not derive topology by walking triangles, so there is no edge-to-face or ring derivation
to move onto the layer. What they read is:

- spin: `core.F[fi].t` for the triangles of the faces being spun, and `core.T[F.t[0]]` for a material.
  That is the face record the core already keeps, not a triangle walk.
- symmetrize: one pass over `core.T` to mirror the whole mesh. That is every triangle, not an edge's
  neighbours, and the layer does not change it.
- knife: takes a face and two edge ids and hands them to `knifeSplit`, which splits along the face.

So they are unaffected by the layer, and the gate confirms it rather than assumes it. Cube, one pass
each, flag off against flag on:

| tool | positions | index | hash flag off = flag on |
|---|---|---|---|
| spin (face 0) | 108 | 138 | yes |
| symmetrize (face 0) | 48 | 84 | yes |
| knife (face 0, edges 0 and 3, t 0.5 both) | 42 | 48 | yes |

## Migration summary (2026-12-07)

On the layer: loop cut's ring (live path included), inset, bevel, subdivide, extrude, bridge, and every
tool that asks `loopVerts` for a face outline, since that answers from the layer first. No tool derives
topology from triangles any more except where the question is which triangles make up a face.

Still to do before the flag can flip: a sweep of every tool against every shape with the flag on and the
flag off on the same build, and a decision on whether the flag becomes the default.

## The sequential sweep, and the two defects it caught (2026-12-07)

Per-tool gates were not enough. Running the tools one after another on the same object - inset, subdivide,
extrude, bevel, loop cut, symmetrize, spin - with the flag off and then on found two defects that no
single-tool gate could see, because both need a mesh an earlier tool has already edited.

1. A face can have two boundary rings. The border strip an inset leaves around its inner face is a ring
   with a hole, and the boundary walk answers with only one of its two rings, so the layer claimed a
   ring that was half the face. That showed up as four edges with a single face where the core has two,
   a ring area 2.2x its triangles, and subdivide then refusing a selection it should have cut. A face
   whose ring does not cover every boundary edge of the face now stays out of the layer, and an edge
   whose layer record has one face while the edge has two triangles is answered by the triangle walk
   instead of being reported with a face missing.

2. The order the faces come back in matters. The triangle walk returned an edge's faces in the order the
   edge's own triangles meet them; the layer returned them as f0 then f1. Bevel emits geometry in that
   order, so with the layer on the cube came out with identical vertex positions and a different index
   buffer - same shape, different triangle order, which is a failed gate and would have made every later
   comparison noisy. The layer's faces are now ordered the same way, by where the edge's own triangles
   meet them.

After both fixes, the full chain on every shape is identical with the flag off and on:

| shape | chain result (positions / index, after all seven tools) |
|---|---|
| cube | 219 / 438 |
| cylinder 24 | 858 / 1722 |
| sphere 24x16 | 5424 / 10620 |
| prism | 306 / 630 |
| torus 24x16 | 4944 / 9894 |
| plane | 201 / 378 |

Same position count, same position checksum, same index checksum at every step of the chain, not only
at the end.

## The sequential sweep, and the two defects it caught (2026-12-07)

Per-tool gates were not enough. Running the tools one after another on the same object - inset, subdivide,
extrude, bevel, loop cut, symmetrize, spin - with the flag off and then on found two defects that no
single-tool gate could see, because both need a mesh an earlier tool has already edited.

1. A face can have two boundary rings. The border strip an inset leaves around its inner face is a ring
   with a hole, and the boundary walk answers with only one of its two rings, so the layer claimed a
   ring that was half the face. That showed up as four edges with a single face where the core has two,
   a ring area 2.2x its triangles, and subdivide then refusing a selection it should have cut. A face
   whose ring does not cover every boundary edge of the face now stays out of the layer, and an edge
   whose layer record has one face while the edge has two triangles is answered by the triangle walk
   instead of being reported with a face missing.

2. The order the faces come back in matters. The triangle walk returned an edge's faces in the order the
   edge's own triangles meet them; the layer returned them as f0 then f1. Bevel emits geometry in that
   order, so with the layer on the cube came out with identical vertex positions and a different index
   buffer - same shape, different triangle order, which is a failed gate and would have made every later
   comparison noisy. The layer's faces are now ordered the same way, by where the edge's own triangles
   meet them.

After both fixes, the full chain on every shape is identical with the flag off and on:

| shape | chain result (positions / index, after all seven tools) |
|---|---|
| cube | 219 / 438 |
| cylinder 24 | 858 / 1722 |
| sphere 24x16 | 5424 / 10620 |
| prism | 306 / 630 |
| torus 24x16 | 4944 / 9894 |
| plane | 201 / 378 |

Same position count, same position checksum, same index checksum at every step of the chain, not only
at the end.

## The layer is the default (2026-12-07)

`?osh=0` (or `window.OSH=0` before md-edit.js runs) puts the triangle walks back; with no parameter the
layer is built. Verified after the flip:

- The full chain (inset, subdivide, extrude, bevel, loop cut, symmetrize, spin) on all six shapes gives
  the same position count and the same position and index checksums as `?osh=0`: cube 219/438,
  cylinder 858/1722, sphere 5424/10620, prism 306/630, torus 4944/9894, plane 201/378.
- Prism rim cut: 0 open, 0 non-manifold, euler 2 on both paths.
- Cylinder vertex tap on the cap centre: with the layer, the orphan centres are listed (48, 49) and a tap
  there selects 28, a real corner. With `?osh=0` there is no orphan list and the old pick runs.

## Cost of building the layer (what entry and every tool commit pay)

Measured on a scratch copy of the tree (a `window.__bench={buildCore,meshesOf}` line added inside the
IIFE only in `/tmp/kk-t`, never in the repo), so `buildCore` and `core.oshMake()` could be timed
directly. Same page, alternating `window.OSH=1` / `window.OSH=0` per iteration, median of the last 8
of 12 runs, so heap and JIT state are shared. Headless Chrome + swiftshader on the dev box, not the phone.

| object | tris | edges | faces | buildCore off | buildCore on | layer alone (`oshMake`) |
|---|---|---|---|---|---|---|
| ClassicNightstand_01 | 2002 | 2579 | 1345 | 31.8 ms | 37.8 ms | 5.4 ms |
| Sofa_01 | 4101 | 4853 | 2565 | 79.6 ms | 118.1 ms | 24.0 ms |
| ArmChair_01 | 5625 | 7626 | 4538 | 144.5 ms | 144.5 ms | 27.7 ms |
| sphere | 720 | 696 | 338 | 8.2 ms | 6.8 ms | 1.3 ms |
| sphere, 3 subdivides | 9315 | 5884 | 338 | 153.7 ms | 159.9 ms | 12.5 ms |
| sphere, 5 subdivides | 36988 | 23220 | 338 | 842.3 ms | 990.0 ms | 77.3 ms |

The layer's own cost tracks edges, about 3.3-5 us per edge on this machine (4853 -> 24 ms, 7626 -> 28 ms,
23220 -> 77 ms). The end-to-end `buildCore` delta is inside the noise band (+-20-30 ms) on the small
objects and only separates cleanly at 37k tris (+148 ms against a 77 ms layer), so the `oshMake` column
is the number to trust.

`buildCore` runs on entry (line 602) and again after every tool commit, so this is paid per entry and
per tool click, never per frame: the slide drags use geometry snapshots and do not rebuild the core.

Heaviest object he would realistically open: Poly Haven ArmChair_01, 5625 tris -> entering edit mode
goes from 144 ms to about 172 ms of core work, +28 ms. The 37k-tri sphere is a synthetic stress case,
not a room object.

Fix if the phone shows a pause: build the layer lazily on the first layer read instead of inside
`buildCore` (the `core.ringLayer` pattern already at line 1333), which puts entry back at flag-off cost
and moves the work to the first tool that reads the layer; or move `oshMake` off per-edge object
allocation into typed arrays.
