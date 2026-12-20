# Open issues

Where the modeler stands at this commit. Numbers only, no promises. Every figure below was
measured in the app with the harness in `test/harness/`. Blender is the oracle for every
number in this file: the reference counts come from Blender 5.0.1 headless, not from our own
measurements alone.

## Flags in this build

| flag | default | what it changes |
|---|---|---|
| `window.SUBD_CELLS` | on | the kept-n-gon path hands the cage the cell rings of the triangles it merges; `=0` restores the old merged boundary ring |
| `window.BEVEL_GRIDFILL` | on | the 2- and 3-segment Grid Fill corner patch; `=0` restores the single n-gon |
| `window.BEVEL_CLAMP` | on | the overlap clamp; `=0` turns it off for a test, the تداخل button still toggles it |
| `window.OSH_FACES` | non-planar rings | the face layer built from the polygons the operations wrote: on for a written polygon the merge cannot build (a bevel corner patch), a flat ring is left to the merge; `=1` makes every ring authoritative, `=0` turns the layer off (`test/osh-face-default.md`) |

## 1. What the bevel leaves along the cabin roof rim

What the bevel leaves: at width 0.12, one segment, clamp off, the bevelled car surface has 45 open
edges in 4 loops of 14, 14, 3 and 14. All four lie on the top rim lines of the cabin at y = 1.276,
each running the full length of its line, so the surface opens along each rim rather than at a
point. Blender 5.0.1 beveling the same face layer closes it completely: 288 verts, 226 faces, 572
tris, 512 edges, 0 open, 0 non-manifold, against 285 verts, 529 tris and 45 open here.

What is established: Blender's pipe conditions - a straight pair of edges within 2 degrees, every
involved face parallel to its pipe edge within 1e-4, equal offsets - are satisfied by 44 of the 108
corner records in this scene. That is a valid measurement of the corners and it does not explain the
four loops.

What the open edges are: a T-junction, measured over all 45 boundary edges. None has an
exact-position partner, and all 45 are fully covered by a chain of collinear edges with different
endpoints - so the surface exists on both sides, one side carrying a single long edge where the
other carries a chain, and the long edge pairs with nothing. Coverage runs above 1.0 in places (the
1.028-long rim edge is covered 2.27 times over by 13 edges), so the chain overlaps itself and any
split must dedupe. The failure moves with the width rather than sitting on one line: 0.06 gives 0
open edges, 0.12 gives 45 on the rim at y = 1.276, 0.24 gives 35 on the side face at x = -0.195. A
fully bevelled cube at 0.12 has 0 open edges, so nothing here is generic to the bevel - it needs
this geometry.

What is not established: whether splitting the long edge at the chain's vertices, deduped,
reproduces Blender's result. Three corner-side hypotheses were measured and dropped before this - an
extra ring point, a pipe cover, and collapsing a collinear pair; the last was implemented and
reverted, leaving the four loops untouched and opening eight new 5-edge holes at world y = 0.202. A
reviewer should start at the rim.

Status, measured after this entry was written (commit 2d3ab42): the recorded scene is not reproducible
from the harness in this repo. Rebuilding it from `test/harness/car_tear4.js` - cube 1.6 x 0.5 x 1.05,
subdivide every edge twice, extrude the top 0.20, subdivide the new top, extrude 0.20 again - gives 202
verts and 400 tris before the bevel, and 238 verts / 472 tris after it at 0.12 with the clamp off, 0 open
edges; the top rim of that build is at y = 0.65, where this entry records the loops at y = 1.276. A denser
build (three subdivisions, extrudes of 0.513, 690 verts / 1376 tris before the bevel) does tear, and the
sweep on it, every edge beveled, clamp off:
| width | verts | edges | faces | tris | open |
|---|---|---|---|---|---|
| 0.04 | 742 | 660 | 195 | 1480 | 0 |
| 0.06 | 742 | 660 | 195 | 1480 | 0 |
| 0.08 | 742 | 578 | 107 | 1450 | 34 |
| 0.10 | 742 | 610 | 107 | 1438 | 74 |
| 0.12 | 742 | 590 | 113 | 1420 | 68 |
| 0.20 | 670 | 556 | 116 | 1384 | 44 |
The count is not monotonic in the width, the tear starts just past the width the clamp allows, and from
0.08 up the bevel also writes faces with no sides. With the clamp on, the same scene at 0.04, 0.12 and
0.20 all land at the clamped 0.03: 742 verts, 632 edges, 167 faces, 1480 tris, 0 open. The clamp is now on
by default for that reason, and where it reduces a typed width the bar says both numbers.

## 2. The OSH_FACES face layer: on by default for non-planar rings (2026-12-09)

`buildCore` merges triangles whose normals agree to 0.9995, so a face the operations wrote as one
polygon but which is not planar reads as two faces. A triangle now joins the smallest polygon the mesh
already carries (`userData.edCage.rings`, rings of 4 or more points) that holds its three corners, and
a polygon whose triangles all lie on one plane is released back to the merge - so a flat-cell mesh
reads exactly as it did, and only the faces the merge cannot build change. `window.OSH_FACES=1` makes
every ring authoritative; `=0` turns the layer off. The measurements for the default are in
`test/osh-face-default.md`.

Cube, all 12 edges bevelled, 2 segments, width 0.15:

| | face layer | cage |
|---|---|---|
| flag off | 78 (30 quads + 48 triangles) | 54 quads |
| flag on | 54 quads, matching Blender's 54 | 54 quads |
| default (2026-12-09) | 54 quads, matching Blender's 54 | 54 quads |

Render, same page and same scene, 520x760: run to run 0 differing pixels, and flag off against flag
on 0 differing pixels of 395,200. The surface is pixel-identical.

Built-in sedan (2025 triangles, 575 faces): entering edit mode gives the same state either way
(1030 verts, 1484 edges, 575 faces, 2025 triangles). After subdividing every face the mesh is
identical (2935 verts, 5819 triangles), but the face layer reads 2161 faces against 2165 and the cage
is 13 edges apart, so the edit-mode overlay differs in 1384 pixels of 395,200 (0.35%).

It is off by default because the tools and the car harness read the merged layer: under the polygon
layer the car harness's band pick comes back as 16 faces instead of 1, and everything downstream
inherits that. The band pick has since been re-based on the mesh's top plane
(`test/harness/car_stage2.js`).

## 3. One extra vertex at S3 with the face layer on, unexplained

Car harness, extrude the top band 0.20 with `OSH_FACES=1`: 114 verts and 224 triangles against 113
and 222 with the flag off. One extra vertex, no missing points. Cause unproven, and it has not been
chased in a harness-built scene.

## 4. The bevel clamp now defaults off, and a typed width can tear

Blender's `clamp_overlap` default is False, so the app's clamp defaults off; `BEVEL_CLAMP=1` turns it
on and the تداخل button still toggles it. On the car, at the width the app picks (0.0364), clamp on
and clamp off are identical: 598 triangles, 897 edges, 0 open, 0 non-manifold. The clamp never binds
at that width.

At a typed width the bevel can tear at widths the local edges cannot hold. Car, clamp off:

| width | triangles | edges | open | non-manifold |
|---|---|---|---|---|
| 0.08 | 564 | 860 | 28 | 0 |
| 0.12 | 529 | 816 | 45 | 0 |
| 0.16 | 547 | 836 | 31 | 0 |
| 0.20 | 497 | 783 | 105 | 15 |
| 0.24 | 567 | 868 | 35 | 0 |
| 0.45 | 567 | 868 | 35 | 0 |
| 0.45, clamp on | 548 | 846 | 48 | 0 |

The mesh is closed at every stage before the bevel (S1, S2, S3, S4, S6 all 0 open) and tears only in
S7. Blender stays closed at those widths and self-intersects instead of leaving holes.

Ruled out: the welding tolerance. Raising the position key from 1e-4 to 1e-6 leaves the mesh
byte-identical at width 0.12.

## 5. The measurement harness

`test/harness/` holds it. It needs node with puppeteer-core and a local Chrome; the scripts require
puppeteer-core by absolute path from `/tmp/pt`, so keep the folder there or edit that line (its
README says the same). `car_tear4.js` prints DUSED, the width actually used, on every run, because a
width that never reaches `bevelSel` is what hid the tear for hours.

## 6. The bundle the page runs is ahead of the sources (measured 2026-12-09)

`ready-room-lab.html` and `ready-room-v2.html` run `models-data/kk-start-1..3.js`, not the module
files. `node tools/bundle-startup.js --check` fails on `kk-start-1.js`: the committed bundle is
stale against its sources.

Regenerated in a scratch copy and diffed: `kk-start-2.js` and `kk-start-3.js` come back
byte-identical, and `kk-start-1.js` differs by 22 lines. The difference is a shipped feature the
source does not have: the bundle's `md-mdl` carries `axSet` and types the three axis fields
(`mxv`, `myv`, `mzv`) as `<input type=number>` with a 0.05-20 m range and a toast on a bad value;
`models-data/md-mdl.js` still renders those three fields as `<span>` labels that only the +/- buttons
move.

Consequence: running `node tools/bundle-startup.js` as this repo documents would delete the typed
metre fields from the page, silently, and no test in `test/` would catch it.

Until this is reconciled, treat `models-data/kk-start-1.js` as the truth for the 29 modules it
carries (md-mdl .. md-fx) and do not regenerate the bundle. A fix is either porting the bundle's
`axSet` back into `models-data/md-mdl.js` or rebuilding the bundle deliberately and re-measuring
every number in this file.

Resolved 2026-12-09: the bundle's `md-mdl` section was copied back into `models-data/md-mdl.js`
verbatim (the diff was exactly three hunks - `axSet`, the three `<input type=number>` fields, and
`axUIv`/`axWire` - plus the generator's own marker and trailing `;`), and `node
tools/bundle-startup.js --check` now passes: all three bundles regenerate byte-identical to the
committed ones. The bundle files themselves did not change, so nothing the page runs changed.

The guard that keeps it from happening again: `node tools/bundle-startup.js` now refuses to write
when the regeneration would delete a line the committed bundle carries, names up to 20 of those
lines and exits 2. `--force` writes anyway when the deletion is intended. Tested by appending one
line to `kk-start-2.js` in a scratch copy: the run refused with exit 2 and named that line, and
`--force` wrote through.
## 7. The hole tool refused every closed mesh (fixed 2026-12-09)

`ringHole` measures its own result before committing it and undoes the write when it finds faces
inside out. The measurement was `F.n.dot(nrm) < 0.5`, where `nrm` is the average normal of the
selected block - the hole's own axis. On a plane every face points along that axis, so the test
works there by luck. On any closed mesh the rest of the surface points away from it, so the op
counted its own untouched faces as flipped and refused:

- plain cube, one top face selected: refused with "5 وش بيطلع مقلوب" - 5 is exactly the 5 faces
  the cube keeps (4 sides + bottom), and the advice to subdivide first cannot ever help.
- cube with all faces subdivided once (24 faces, 0 open, 0 flipped before the op), top 2x2 block:
  refused with 20 of 20 remaining faces "flipped".
- 4x4 plane, 2x2 block: passes (28 faces, 0 flipped). 8x8 plane, 3x3 block: passes (79 faces,
  0 flipped). So the op's geometry was fine; only the guard was wrong, and the 6-of-79 flip
  measurement this file recorded earlier no longer reproduces on the current code.

Fixed by measuring winding the way `topoAudit` does: an edge whose two triangles run it the same
way is an inside-out pair, counted before the write and after it, and the op is undone when the
count grows. Measured after the fix, all with 0 flipped edges / 0 flipped triangles / 0
non-manifold / 0 n-gons / 0 duplicate or zero triangles:

| case | faces before -> after | open after | flipped after |
| --- | --- | --- | --- |
| plain cube, top face (S=4) | 6 -> 13 | 4 (the hole's rim) | 0 |
| cube, 24 faces, top 2x2 (S=8) | 24 -> 36 | 8 | 0 |
| 8x8 plane, 3x3 block (S=12) | 64 -> 79 | 44 (32 border + 12 rim) | 0 |

The cube bevel battery C1-C4 is unchanged (26 / 54 / 10 / 26 faces, 0 open, 0 over).

## 8. A saved mesh came back with the cut cells merged again (fixed 2026-12-09)

Cylinder, one side edge, `حلقة` (loop cut): the live object reads 74V/120E/50F/144T. Save it, load
it, enter it again and it read 74V/96E/26F/144T - the vertices and the triangles all there, twelve
edges and twenty-four faces gone, and the shape back to the cylinder before the cut.

The measurement that settled it: the cage rings saved for that mesh are 144 rings of three points
each, so the face layer had nothing 4-sided to work from, and the live 50 faces come from the seam
set instead - `enter` rebuilds it from `userData.edSeams`, which the save never carried. Two defects
in the save path, both needed fixing:

1. `edSeams` was memory only. It is what stops the coplanar merge from folding a cut cell back into
   the face it was cut from, and the merge is right to do that when it does not know about the cut.
2. Saving the segments as coordinates was not enough. After the reload, 0 of the 48 saved segments
   landed on a vertex of the reloaded mesh: a shape reload rebuilds the geometry from `geoDump`,
   which writes positions at three decimals, while the seam set, the rings and the face layer all key
   points on the position rounded to 1e-4. The same 0-of-144 was true of the saved rings.

Fixed with two scene fields that ride as vertex indices and rebuild their points from the reloaded
geometry: `seam` (the cut lines) and `cage` (the rings, now index-backed). A save that carries only
points still loads the old way, and a save with no `ext` at all still loads.

Measured after the fix:

| case | live | after save + load |
| --- | --- | --- |
| cylinder + loop cut | 74V/120E/50F/144T | 74V/120E/50F/144T, 0 open, 0 flipped, 0 non-manifold, 2 n-gons |
| cube, bevel 0.15 s2 all edges | 56V/108E/54F/108T | 56V/108E/54F/108T, 0 open, 0 flipped, 0 non-manifold |
| cube bevel battery C1-C4 | 26 / 54 / 10 / 26 faces | unchanged |

`test/cc/mod-test.js`: 70 passed, 0 failed.

Found while measuring, fixed too: a shape reloaded 2 cm lower than it was. `shapeLoad` set
`m.position.y = -boundingBox.min.y` (0.50 for a unit cylinder) while `addShape` leaves the mesh at
0.52, and the mesh's own height was not in the save. `geoDump` writes `y` now and `shapeLoad` uses it
when it is there: a fresh cylinder and a cube come back at meshY 0.52 and world y [0.02, 1.02],
exactly where they were, and the cut cylinder keeps 74V/120E/50F/144T across the trip.

Known and left alone on purpose: `geoDump` rounds every position to three decimals, so an edited
shape comes back up to half a millimetre off. What depended on that precision - matching a saved
point to a vertex - now rides on vertex indices instead, and the owner is on a metered plan.

## 9. The inset ring came back as one n-gon (fixed 2026-12-09)

Inset on a cube face wrote its border as eight triangles and only marked the inner edge as a seam, so
the coplanar merge folded the four border quads into one 8-gon: 12V/16E/7F/20T with one n-gon, where a
face inset is one inner quad and four quads around it.

The border quads hang on two more edges each - the spokes from an outer corner to its inner corner -
and nothing marked those, so the merge had nothing to stop at. The inset now adds them with the inner
edge. Measured on a cube face: 12V/20E/10F/20T, all ten faces four-sided, 0 open, 0 flipped, 0
non-manifold.

Two adjacent coplanar faces in one region inset are better but not clean: 18V/35E/19F/32T with eight
faces still three-sided and one 6-gon. Before the change that case read 16V/20E/9F/30T with four
non-manifold edges, so it is no longer broken, but it is not the two inner quads and six border quads
it should be.

## 10. The subdivide guard's rollback never rolled anything back (fixed 2026-12-09)

`subdivide` is wrapped in a guard that compares the result with Blender's rule for a face selection
(`F - sel + sel*(cuts+1)^2`, so 9 faces for one cut on one face of a cube). When the result is wrong
the guard said "اترجع زي ما كان" and called `edApi.undo()`. That call cannot work there: `undo()`
needs a snapshot newer than the one it restores, and the op has not committed its snapshot yet, so it
returns false and the mesh stays exactly as the broken op left it.

Measured on a cube with one face selected: before the fix the op returned false and left 13V/28E/17F/
22T (12 of the 17 faces three-sided) while the message claimed the mesh was back; `undo()` afterwards
did nothing. Now the same op returns false and the mesh is back to 8V/12E/6F/12T, the state before it.

The subdivide itself still produces 17 faces where the rule wants 9 - that is the next thing to fix;
the rollback at least tells the truth while it is broken. `edApi.restore()` restores the current
snapshot and is what the guard uses now.

## 11. The subdivide guard expected 9 faces where Blender's rule gives 17 (fixed 2026-12-09)

The guard around `subdivide` counted only the selected face's cells: `F - sel + sel*(cuts+1)^2`,
which is 9 for one cut on one face of a cube. A cut edge belongs to two faces, and Blender splits the
face on the far side too - `bmo_subdivide.cc`, `quad_1edge_split`: "if it's odd, the middle face is a
quad, otherwise it's a triangle", giving numcuts+2 faces for an odd count and numcuts+1 for an even
one. On a cube that is 4 cells + four neighbours at 3 faces each + the face opposite = 17, and the
guard refused every one of those as a wreck.

The guard now counts the faces on the far side of every cut edge (four neighbours, gain 2 each at one
cut, so 9 + 8 = 17) and no longer demands that every face be four-sided, because Blender's own odd
pattern leaves triangles. Measured after: a cube with one face selected and one cut returns true and
lands 13V/28E/17F/22T (12 three-sided faces, 5 quads), 0 open, 0 flipped, 0 non-manifold, 0
duplicate, 0 zero-area. mod-test 70/0.

Still open: `undo()` after an op that came in through `edApi` answers false, so nothing goes back.
The ops are wrapped inside the closure to commit a snapshot, but `edApi` holds the unwrapped
function, so that path never commits. `histCommit()` was added to the edApi wrapper but this is not
proven yet - the probe could not read the stack (`edApi.hist` is not the stack object).

## 12. A stored undo stack outlives the meshes it was recorded on (hardened 2026-12-09)

The history stack is saved on the object (`userData.edHist`) and adopted again when the object is
entered. A snapshot holds `{m, g}` pairs - a mesh and a clone of its geometry - so after a save and a
load every snapshot in the adopted stack points at meshes the rebuilt object no longer has. Applying
one wrote the old geometry onto dead meshes while the live mesh, the seams and the face layer kept
their own state: the tester saw an undo turn 72E/18F/66V/116T into 55E/9F/98V/192T with 50 orphan
edges and a face holding a 20000-vertex ring.

`histAdopt` now adopts a stored stack only when every snapshot in it was recorded on a mesh this
object still has; otherwise it starts a fresh stack at the current state. Measured after: a cube with
two insets saved and reloaded stays 16V/28E/14F/28T through two undos, 0 orphans, 0 bad twins,
euler 2. Not reproduced here: the exact corruption the tester saw, so the case that produced it is
still open.

## 13. A restore rebuilt the inset's faces from the triangles and lost the cells (fixed 2026-12-09)

Four steps on the live page: an empty scene, add a cube, edit, tap one face, inset, reload the page,
then take the autosave prompt's «رجّع». Live 12V/20E/10F/20T; restored 12V/12E/6F/20T with 4 orphan
edges - the vertices and the triangles kept, the faces and the edges back to the cube's six.

A restore does not replay the operation: it rebuilds the face layer with `buildCore`, which merges
coplanar triangles and stops only at a seam. `loopCut` and `subdivide` write the lines they cut onto
the object (`userData.edSeams`, saved as the `seam` scene field); inset kept its seams in memory only,
so the saved mesh carried the rings and no seams. Every ring whose triangles are coplanar is released
back to the merge, so the four border quads folded into the face they were cut from. The in-page
`loadRoom` looked healthy only because that page still held the operation's own core.

`keepSeams` in md-edit now records the inner ring and the two spokes of every border quad on the
object, in the region path and in the each-face path. Measured after, same four steps: 12V/20E/10F/20T,
0 orphan, 0 bad twin, euler 2. Round trips now match live for cylinder + loop cut 74V/120E/50F/144T,
cube bevel 0.15 seg 2 56V/108E/54F/108T, cube face subdivide 13V/28E/17F/22T, inset twice
16V/28E/14F/28T, inset then subdivide 17V/36E/21F/30T. mod-test 70/0.

Still open: the page's KKV (`fd283745`) has to move before a browser fetches the new md-edit.js, since
the page asks for that file with the KKV as its query.

## 14. A refusal said nothing about the mode (fixed 2026-12-09)

In vertex mode, with a vertex selected, every wrapped tool answered «العملية دي مش ممكنة على الاختيار
ده» and nothing else. The op's own sentence («اختار ضلع أو وش الأول وبعدها تقسيم») does fire, but the
wrapper's generic toast lands second and replaces it, so the tester read the same useless line three
times and could not tell the tool wanted a face.

The wrapper now names the tool, what it needs and the mode the user is standing in: «التقسيم محتاج وش
مختار — إنت في وضع «رؤوس»، حوّل لوضع «وش» واختار وش». In edge/face mode with nothing selected it says
the tool found no face to work on and to select one first. Measured through edApi.subdivide in vertex
mode: before, one message, the generic one; after, the sentence above. mod-test 70/0, and every
round trip in §13 still matches live.

Still open, and a design call rather than a fix: the «وجوه» button at the bottom-left of the edit
screen is the cage-debug toggle (`cagedbgbtn`), not a mode switch. The tester tapped it three times
expecting face mode. The three mode buttons themselves are icon-only (a dot, a line, a filled square)
with a long-press tooltip, so nothing on screen reads as «وش».

## 15. A cut lost the seams that ran along the edges it split (fixed 2026-12-09)

The tester saw «حلقة» on a body that already had an inset come out 18V/28E/12F/32T with ten quads and
two eight-sided faces. The ring crosses the front face, and that face is an inner quad plus four border
quads; the cut split three of them, and the coplanar merge folded each half back together with its
border quad. A seam names two points, and the cut inserted a point in the middle of the seam it crossed,
so the stored segment no longer matched any edge of the mesh and the merge had nothing to stop at.

`seamCarry` (md-edit) re-seats the seams after a cut: every edge of the rebuilt mesh that lies along a
stored seam becomes a seam again. It runs in `doLoopCut` and `subdivideSel` before the face layer is
rebuilt. Measured on the same four steps: 18V/32E/16F/32T, sixteen quads, no n-gon. A plain cube's loop
cut is unchanged at 12V/20E/10F/20T, all quads, and every round trip in §13 still matches live
(cylinder + loop cut 74V/120E/50F/144T, bevel 56V/108E/54F/108T, subdivide 13V/28E/17F/22T, inset twice
16V/28E/14F/28T, inset then subdivide 17V/36E/21F/30T). mod-test 70/0.

## 16. Every page load wrote the default scene over the newest autosave (fixed 2026-12-09)

`boot()` seeded the "already saved" string (`last`) from the store, and left it empty when the store was
empty. Either way it described a copy in the database, never the scene on screen, so the first autosave
tick read the default room as a change and recorded it. Two loads in a row therefore left the empty room
in the newest slot: «رجّع» restored that, and each load ate one of the ten copies. The tester's numbers
on the same page: record 106 at 08:15:11 held the inset body (20 vertices / 10 faces), two reloads with
no touch produced record 107 at 08:16:10 holding the empty room (24 positions / 6 faces).

The baseline now comes from `seedLast()`: the scene on screen, sampled at boot and again at 300/900/1800
ms if the scene was not built yet, and again when «جديد» is taken. Measured after, same steps: the work
writes one record, a reload with no touch leaves the count at one, and «رجّع» restores the inset body
(2 items, 12V/20E/10F/20T). Before the fix the same run wrote two records for the work, a third on the
reload, and restored 12V/12E/6F/20T.

Also fixed here: `__kubeTopo` outside the editor rebuilt the face layer without loading the object's
stored seams, the way `enter()` does, so it reported the merged mesh (12V/12E/6F/20T for a cube with one
face inset). It now seeds the seam set from `userData.edSeams` for the duration of the call and puts the
set back afterwards.

## 17. A refused op put back the wrong state, and the cut count rule refused correct second cuts

Measured on the lab page, cube, one face cut, then the same face cut again: the op ran, the guard's
face count did not match, the refusal called `restore()`, and `restore()` answers the last *committed*
snapshot. An op that arrives through `edApi` commits nothing before it runs, so the refusal jumped back
over the first cut: 13V/28E/17F/22T became a plain cube 8V/12E/6F/12T and `undo()` answered false. The
refusal destroyed the work it exists to protect.

`edApi.cap()` / `edApi.put()` are the missing pair (the state now, put back later). The guard takes one
before every op it guards and puts that back on a refusal or a wreck. Measured after: cut, cut again ->
18V/40E/24F/32T; cut three times -> 178V/376E/200F/352T with euler 2, 0 T-junctions, 0 twinBad, 0
ringBad, areaMax 0. The five-case round-trip battery is unchanged and autosave is 9/9.

The same numbers showed the count rule refusing correct cuts on a mesh that already carries one: after
one cut the cube is 12 triangles and 5 quads, cutting one triangle came out 21 faces with euler 2, no
T-junction and no orphan while the rule wanted 26, and cutting all sixteen came out 56 against 67. The
rule was measured on a mesh of quads, so it now applies only when every face it touches is a quad;
`wreck()` guards the rest. `window.__guardOff` is the measurement switch those raw numbers were taken
with.

Persistence of a cut is not a problem: after a save the record carries `ext` with `grp, uv, idx, cage,
seam` (12 seam segments for one cut), and «رجّع» after a real page reload brings back 13V/28E/17F/22T
with its seams. A plain reload shows the default scene by design, which is what looked like a loss
until the restore was pressed.

## 18. weldTJunctions never split the edge it found the point on (2026-12-20)

The tool found the right points and then rebuilt the wrong triangle. Its fan started at `v0` whatever
edge the point sat on: on a triangle `(a,b,c)` with a point `p` on edge `a-b` it wrote `(a,p,b)` - a
zero-area sliver - plus `(a,b,c)` again, so the long edge `a-b` survived, the surface stayed open and
the op only added faces. Measured on the car body below: 18 points found, `F` 50 -> 61, open 32 -> 32,
and the rollback then threw the whole pass away and answered 0, which read as "no points found".

Fixed: the fan starts at the vertex opposite the edge that carries the points, and the points are
ordered by their distance from the triangle's own `a`, so a chain of them splits the edge into the same
segments the other side already has.

The second fix is a guard the op did not have. A vertex lying exactly on a boundary edge is only a
T-junction when the other side already owns the piece the split would create - edge `(a,p)` or `(p,b)`.
Without that test a stray vertex on a rim edge turns one boundary edge into two: measured, open
32 -> 51 and non-manifold 0 -> 39, which is what the rollback was hiding.

What is left, and it is the real answer for this scene: **on this build the bevel tear is not a
T-junction.** Car body 1.6 x 0.5 x 1.05, every face subdivided twice (98V/192E/96F/192T, 0 open), every
edge bevelled at 0.12 with the clamp off, gives 162V/256E/98F/296T with 32 open edges in 2 loops. Of
those 32 boundary edges, 12 carry a vertex exactly on them (distance 0, t = 0.30 to 0.70) and in every
case neither `(a,p)` nor `(p,b)` exists as an edge: the surface on the other side does not run along
that line at all. The loops are planar gaps, not slits - the first two walk as 3-edge loops with areas
0.033 m2 and 0.105 m2 at x = -1.79. Welding cannot close a gap that has nothing to weld to; that needs
a cap (a fill), and capping is a decision, not a repair: a room's open side is a boundary loop too.

The op now answers the number of points it welded, and 0 means what it says. `window.__tjOff=1` turns
the automatic pass off for a measurement (the bevel calls it at the end, as the fill does).

## 19. The GLB export carried the shadow quad (fixed 2026-12-20)

`glbExport` handed the object straight to `GLTFExporter`, so the object's shadow child went into the
file as a second mesh: a flat 4-vertex quad, 1 x 1 on a unit body, at y = 0. The other formats drop it
in `exportRoot()`; GLB did not. Anything that reads the GLB sees a stray sheet - and anything that
fills holes fills it: measured downstream, a hole-filler added 2 m2 of cap to a cube because of it.
Fixed by hiding the `shadow` and `bb` children for the length of the parse instead of cloning the
object, so an animation keeps the nodes it was bound to.
