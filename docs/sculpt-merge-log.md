# kk sculpt inside kube: the merge log

> **Removed on 2026-12-20.** Karim asked for the sculpt workspace to be taken out on 13 Dec and the
> removal never reached the repo; it is out now: `models-data/md-sculpt-bridge.js`, its entry in the
> tool bar, its panel and its row are gone, and a saved scene that carries sculpt bodies loads with a
> notice instead of dropping them silently. This file stays as the record of how the merge worked.

What this branch is, what each piece promises, and the decisions behind them. Written for whoever
picks the work up next: read this before touching `models-data/md-sculpt-bridge.js`.

Branch `phase1-heavy-mesh`, based on main `72b0d8a`. Nothing is pushed or published; that waits for
Karim's word.

## Commits

| commit | what it does |
| --- | --- |
| `3dbb0ba` | phase 1: history for heavy meshes (`md-hist.js`), `md-ops` uses it, save keeps records by weight |
| `ad6c287` | phase 2: the bridge - a sculpt body is a kube object with its own save, load, import and export |
| `0f4110c` | the sculpt panel is Arabic and fits a 360 px screen |
| `14e5c25` | phase 3: eight brushes, the mask, pressure |
| (this one) | phase 4: layers, dynamic detail, multires levels |

## The contracts

**A sculpt body is a kube object.** `userData.sculpt=1` marks it and `userData.scl` holds its data.
It is *not* `userData.shape`: that field is kube's parametric shape name and `md-mdl` reads it in about
a dozen places (shapeLoad, extrude, the shape panel). Any new object type needs its own marker.

**`userData.scl`** is the whole body:

```
base    Float32Array  the positions the layers sit on
layers  [{n,d,v,s}]   d is a displacement per vertex; the body you see is base + every visible layer * s
act     int           which layer the brush writes into
mask    Float32Array  per-vertex 0..1, multiplied into every brush's weight as (1-mask)
idx     Uint32Array   triangles
mr      {cur,I,N,E,P0,D} or null   the multires stack, see below
```

**The mesh** is one `THREE.Mesh` with `position`, `normal`, `color` and an index. Colours are how the
mask is shown (vertex colours, `MeshStandardMaterial({vertexColors:true})`), so the body keeps kube's
lighting. The mesh carries `userData.lit=1` because the solid viewport mode (md-vmode) swaps every mesh
to flat grey, and that would take the mask's colours with it.

**The selection shell** (two MeshBasicMaterial copies at renderOrder 4 and 6) covers the body being
sculpted, so `shell()` hides it while the hand is down and puts it back on the way out.

**Undo.** A stroke is one step: `sclStrokeEnd` pushes `Hist` entries for the positions, the active
layer and the mask. A structural change (layer added, deleted, hidden, merged, baked; a level change;
levels dropped) cannot be measured vertex by vertex, so it brings its own undo and redo through
`opsApi.pushCustom(o, undo, redo, bytes)` and the two closures swap arrays that were copied on write.
`md-ops`' `apply()` runs `d.custom.undo`/`redo` after the state diff.

**Save.** `sceneData` writes the `scl` field next to the object; `loadRoom` reads it back through
`window.sclLoad`. The two live in the same commit or an unknown item name throws `CAT[name] is not a
function` and takes the whole scene down. A body **with levels** saves only the level stack (the
level-0 positions plus the detail of each level up to the current one) and rebuilds the current level
on load: that is about half the file of storing both. Its layers come back as one baked layer.

**Dynamic detail** splits the edges the brush touched that are longer than `radius*0.22/detail`, at
their midpoint, interpolating base, every layer, the mask and the colours. It stops at 250k points.
It is not an undo step of its own: the stroke's undo brings the shape back on the refined mesh.

**Multires levels** are the same surface at more than one resolution. Level 0 is the mesh when levels
were started; each level up is a linear midpoint split of the one below plus the detail stored at that
level (`D[j]`), so going down drops vertices without losing what was sculpted on them and going up
brings it back. Levels need the layers baked first (they refuse with a notice otherwise).

## Fixed after the phase-4 review

Three faults the screenshots caught, all of them real:

- **The selection shell was never hidden after a level change.** kube draws a selected object under two pink
  `MeshBasicMaterial` copies of its geometry, and it makes them children of the *body mesh*, not of the
  object, so `o.children` never contained them. Left on, the copies (still the old, coarser geometry) fought
  the body for the same pixels and the surface read as a dust of pink dashes. `shell()` now walks the whole
  subtree, and a per-frame guard keeps them away while the hand is sculpting, because kube re-creates them
  whenever it re-selects the object.
- **A level change replaced the body mesh and its geometry.** Anything that had cached them - kube's shell,
  the raycast tree - went stale. A level now fills the geometry that is already there (`fillGeometry` +
  `fillColours`), so the mesh, its material and its geometry keep their identity.
- **A stroke that added vertices turned the body black.** Dynamic detail built a fresh normal array and
  filled in only the vertices near the brush, so every other vertex kept a zero normal and rendered black -
  the surface looked almost black with a pale spot where the stroke was. The new normals now start from the
  ones the body already had.
- **The sheets could not open at all.** Their `display` was set with `!important` and toggled without it, so
  the important `none` always won. `toggleSheet` sets and clears it the same way.

The panels and sheets are anchored at the bottom (`bottom:74px`), above the shell's own bar, so the body
stays visible above them while a sheet is open.

## Why the panels were invisible in a capture (and would have been in real use)

kube's shell adopts the cards it finds on `document.body` into `#rs-live` inside `#ks-card`, which is
`position:fixed`, `overflow:auto` and, when no step is showing, 16 px tall. A `position:fixed` panel
parented there is clipped to that sliver: the layout says it is 219 px tall at the right place, and
almost none of it paints. The panel and both sheets are now appended to `document.documentElement`
instead, and a sheet and the brush panel are alternatives - opening one puts the other away - so
nothing is stacked on top of the thing the user needs to see. Both are anchored at `bottom:74px`, above
the shell's bar (measured: sheet bottom 726, bar top 744, no overlap).

A second capture lesson: a screenshot taken a few hundred milliseconds after a programmatic
`element.click()` can catch the frame before the sheet paints. The captures wait for the sheet's box and
its rows before shooting, and the saved PNG is checked by its pixels (bright content inside the sheet's
rectangle, and the two shots must differ) before it is sent anywhere.

## Phase 5, first slice: voxel remesh

`remesh(o,res)` ports kk sculpt's retopology: the body is voxelised by crossing parity along X, one vertex
goes in every cell that straddles the surface, a quad per grid edge whose two ends differ, then every new
vertex is pulled onto the source surface and two light smoothing passes follow, each re-projected. Faces
are wound consistently across shared edges and the global sign comes from the signed volume. It lives in
the detail sheet: a resolution slider (16-96, default 48) and a "ريميش" button that shows the current
triangle and vertex counts above it.

Measured on the 10,242-vertex sphere with one sculpted ridge:

| | before | after (res 48) | after (res 80) |
| --- | --- | --- | --- |
| vertices | 10,390 | 10,806 | 30,082 |
| triangles | 20,776 | 21,608 | 60,160 |
| boundary edges | 0 | 0 | 0 |
| non-manifold edges | 0 | 0 | 0 |
| pieces | 1 | 1 | 1 |
| time | | 589 ms | 1,612 ms |

Shape kept: mean radius 1.0005 before, 1.0001 after; max 1.0689 before, 1.0676 after; the projection
moved the new vertices 0.0476 at most and 0.005 on average; volume 4.182 against a sphere's 4.18879
(-0.16%). A remesh is one undo step (undo brings back 10,390 / 20,776, redo the new mesh), and the saved
scene reloads with the remeshed positions exactly (max delta 0).

A remesh has nothing to do with the old topology, so it bakes: the layers collapse into the new base, the
levels go, and the mask starts empty. The sheet says those as three separate lines, because they are three
separate effects and one sentence for all of them reads as one.

## Phase 5, second slice: decimate

`decimate(o,targetTris)` is quadric error collapse: every vertex carries the quadric of the faces around
it, an edge costs the error at its midpoint, and the cheapest edge collapses until the triangle count is
where the user asked. Two refusals keep the surface closed - a collapse that would turn a face inside out,
and a collapse that breaks the link condition (a and b may share only the vertices of the faces they already
share). It sits under the remesh row in the detail sheet: a "تخفيف لـ N%" slider (10-90, default 50) and a
"خفّف" button.

Measured on the same 42,434-vertex body (two layers, one level, a painted mask):

| | before | at 50% | then 20% of that |
| --- | --- | --- | --- |
| triangles | 84,864 | 42,432 | 8,486 |
| vertices | 42,434 | 21,218 | 4,245 |
| collapses / refused | | 21,216 / 2,015 | / 1,575 |
| boundary edges | 0 | 0 | 0 |
| non-manifold edges | 0 | 0 | 0 |
| pieces | 1 | 1 | 1 |
| time | | 823 ms | 396 ms |

The third column is measured on the mesh the second column produced, not on the original body - the run
decimated to 50% first and then asked for 20% of that result. Shape kept: mean radius 1.0005 before,
1.0007 after the 50% pass, 1.0005 after the second pass.

## Phase 5, third slice: boolean

kube already carries manifold-3d for its own boolean (`md-edit`'s `mfBool`), so a sculpt body is cut with
that library rather than a second implementation: `boolWith(o,op,target)` builds both operands at full
resolution, sends them in as world-space triangles and writes the answer back into the body's local space.
The row sits at the end of the detail sheet: a picker of the other bodies in the room and three buttons
ضم / اطرح / تقاطع.

Two things this had to get right, both found by measuring against the analytic answer for two unit spheres
one unit apart (union 7.069, difference 2.880, intersection 1.309):

- **The viewport shows a reduced level of detail.** The visible mesh of the sculpt body was 3,412 triangles
  while the body itself had 20,480; cutting the proxy threw the detail away (the first run returned the body
  unchanged). Both operands are now built at full resolution from the body's own arrays.
- **A proxy mesh needs its `matrix`, not only its `matrixWorld`.** `updateWorldMatrix` composes from
  `matrix`, so a proxy with an identity `matrix` came in at the origin and the tool missed the body.

Measured, two 20,480-triangle unit spheres one unit apart:

| | triangles | vertices | volume | analytic | time |
| --- | --- | --- | --- | --- | --- |
| union (ضم) | 31,364 | 15,684 | 7.0652 | 7.069 | 1,464 ms |
| difference (اطرح) | 21,100 | 10,552 | 2.8787 | 2.880 | 337 ms |
| intersection (تقاطع) | 10,836 | 5,420 | 1.3079 | 1.309 | 183 ms |

All three come back closed: 0 boundary edges, 0 non-manifold edges, 1 piece, genus 0, status NoError. The
tool object is hidden, not deleted, so undo brings the body back *and* shows the tool again (measured);
redo hides it again. A boolean replaces the topology, so it bakes like a remesh, and the warning block says
so.

**What a boolean does to the body's state** (measured, not assumed): before the cut the body had 2 layers
(displacement sum 2.137), one level of 2, and a mask (max 1, sum 230.53) over 42,434 vertices. After the cut:
one layer, no levels, empty mask, 15,215 vertices. Undo brings all three back exactly - 2 layers with the
same displacement sum, level 1 of 2, the mask - and shows the tool object again; redo returns to the cut
body and hides the tool again. The sheet's warning block names all three effects and now names the cut
alongside remesh and decimate.

**Limits, as tested:** both operands must be closed solids - manifold refuses anything else and the sheet
reports that instead of cutting. Only sphere-against-sphere was measured; a self-intersecting sculpt, an
open mesh and a very large body were not. The result is one piece; a cut that separates the body into two
islands was not tried.

Undo restores the whole state, not just the counts: from a decimated body, undo brings back 2 layers with
the same displacement sum (2.137), the level stack (cur 1 of 2 levels) and the mask (max 1, sum 230.53);
redo returns to the decimated body with one baked layer, no levels and an empty mask. The same check passes
for a remesh.

## Performance, measured in this harness

Headless Chrome with `--use-gl=swiftshader`, so these are software-rendering numbers and not a phone's:
room with no sculpt body 53 fps; sculpt mode with the 10,242-vertex sphere 14 fps; the same body hidden
55 fps; the same body with `castShadow`/`receiveShadow` off 29 fps; a three-level 163,842-vertex body
3 fps, and 9 fps with the shadows off. So the cost is the body itself and half of it is the shadow pass,
which scales with the vertex count. On a real GPU the absolute numbers are far higher, but the shape of
the cost is the same. Turning the body's shadow off while the hand is sculpting would roughly double the
frame rate at 10k and triple it at 164k; not done, because it changes what the user sees.

## Phase 5, fourth slice: UV (projection, not an unwrap) - **experimental, architecture undecided**

`projectUV(o)` gives the body a spherical projection: u from the angle around its vertical axis, v from its
height, both normalised to the body's own bounds. A face that crosses the seam at the back gets duplicated
vertices so its u runs past 1 instead of wrapping to 0 - the strip that would otherwise smear across the
whole texture. Duplicating vertices changes the topology, so it bakes like a remesh. The sheet has a "اعمل
UV" button, a count, and a "شبكة UV" toggle that puts a generated checker on the body - the only honest way
to see that a projection is right.

Measured on the 10,242-vertex sphere: 10,337 vertices after the projection (95 duplicates), 190 faces on the
seam, triangles unchanged at 20,480, u from 0.003 to 1.162 (past 1 is the duplicated side of the seam), v
from 0 to 1, 157 ms. Undo returns the 10,242-vertex body with no UVs, redo brings them back. The UVs are
saved with the body (packed) and a reload restores them exactly (20,674 floats for 10,337 vertices).

**The seam and follow-on operations.** The seam duplicates vertices, so a projected body has 192 open edges
along it - it is topologically open there, and a boolean or a remesh would see an open surface instead of the
solid it is. `closeForOps` welds the duplicated vertices back (positions are identical, so the weld is exact)
at the start of every operation that needs a closed solid: remesh, decimate, boolean. Measured after that:

| after a projection | result | boundary edges | non-manifold | pieces |
| --- | --- | --- | --- | --- |
| remesh at 48 | 10,842 verts / 21,680 tris | 0 | 0 | 1 |
| boolean union with a second sphere | 14,724 verts / 29,444 tris, volume 6.5649, NoError | 0 | 0 | 1 |
| decimate to 50% | 5,122 verts / 10,240 tris | 0 | 0 | 1 |

Undo of any of those three gives the body back *with its UVs* (10,337 vertices, 192 seam edges, u,v present),
because the weld's own snapshot is what the step restores; redo returns to the welded result. The textured
preview still works after the change (checker on the projected body, u from 0 to 1.162).

**What a mesh edit keeps and what it invalidates:**

- kept: a stroke (positions move, the vertex count does not), a layer add/hide/merge/bake, a save and a
  reload (the UVs are packed with the body and come back exact - 10,337 both sides);
- invalidated, with a notice: dynamic detail (it adds vertices), a level change, remesh, decimate, boolean,
  and the projection itself replaces the previous UVs. The reason is the same in every case: u,v is stored
  per vertex, so a different vertex set means the old values name the wrong points. Saving after such an
  operation saves a body with no UVs (measured: uv absent from the item and from the reload).

**A lasting fix needs a decision, so these are the options rather than a choice made here:**

1. **Per-corner UVs with a render-only expansion.** Keep the sculpt mesh closed and indexed, store u,v per
   face corner (3 per triangle), and build a separate non-indexed geometry for drawing and for the texture
   preview. Nothing splits, UVs survive every topology change that keeps the corner order - but the sculpt
   pipeline writes into the indexed geometry, so every brush, normal rebuild and history entry would need a
   second path for the expanded mesh.
2. **A shader-computed projection.** No seam at all: the material derives u from the local position
   (atan2), so the texture wraps continuously and no vertex is duplicated. Cheapest on the mesh, but the UVs
   are not data - they cannot be exported, edited, or packed with other islands, and this build already
   showed that a patched `MeshStandardMaterial` can compile without the attribute it was given.
3. **A real unwrap with an atlas (LSCM on marked seams).** The proper answer, and the largest: seams become
   edges rather than duplicated vertices, islands are packed, and the mesh stays closed. It is the piece kk
   sculpt itself never finished.

Each of these changes what a UV *is* in this app, which is why the current slice keeps the simple projection
and the weld, and why the choice belongs to Karim. **The spherical projection is recorded as experimental:
it is usable, saved and previewable, but it is not the unwrap the sculpt workspace will settle on, and the
decision above stays open in this file rather than being made in a conversation.**

## Failures leave everything as it was

`solidInput` prepares the welded arrays for an operation without touching the body, so a refused or failed
operation cannot leave a half-welded body behind. Measured with a body that had a layer, a mask and UVs
(10,466 vertices, 20,932 uv floats) and a second sculpt body beside it:

- a boolean with no tool chosen: refused, both bodies identical (same base sum, same layers, same UVs);
- a boolean against an open mesh (a single quad): refused with "Not manifold", both bodies identical and the
  quad still visible;
- a dab followed by leaving sculpt mode: the body is identical to before the dab (same base sum, same UVs).

The UV loss is now announced in the sheet *before* the press: a fourth line appears in the warning block only
when the body has UVs - "الـUV: هيتلغى - الإسقاط متخزن لكل رأس، والشبكة الجديدة رؤوسها مختلفة".

## Decisions, with reasons

- **The marker is `userData.sculpt`, not `userData.shape`.** `shape` is kube's parametric shape name,
  read by md-mdl in about twelve places; reusing it breaks shapeLoad, extrude and the shape panel.
- **Layers stay live** (Karim's call, 6:48 PM). A stroke writes into the active layer's displacement;
  bake and merge-down fold the *visible* result into the base or the layer below, so neither ever
  changes the shape on screen.
- **Vertex colours as paint are deferred** (Karim's call). They exist only as the mask's display.
- **Dynamic detail and levels above level 0 do not mix.** At level 0 a refinement is simply the new
  level 0, so the stack stays valid. Above it the new vertices are not midpoints of the level below,
  and nothing that goes back down could land on that shape again - so the levels are dropped with a
  notice and the body keeps what is on screen. kk sculpt clears its levels on a topology change too.
- **The levels are saved as a stack, not as a level plus its stack.** Measured on a three-level sphere
  (163,842 vertices): 14.25 MB saved the old way, 3.77 MB this way.
- **`pushCustom` records are cheap by construction.** The closures capture whole arrays that were
  replaced, never copied, so a layer step costs a reference, not a body.

## Panel and UI

Every panel and sheet carries `data-no-tr="1"`: kube's i18n rewrites Arabic into the app's language
and mangles custom panels without it (it has its own English for the same words - "Extrude" for a move
brush). The shell places any card it finds with `!important`, so these set their own place the same
way, and they are laid out for 360 px: one slider a row, `box-sizing:border-box`,
`max-width:calc(100vw - 16px)`, short labels.

`#sclbtn` (top left) is a placeholder entry point, not the shell integration. Phase 6 is the sculpt
workspace in `kk-steps`/`kk-toolstrip` with the shell's own i18n.

## Verifying

`node tools/bundle-startup.js` **twice**, then `--check` (the page's version hash feeds back into the
next hash, so one run is never enough). Then `npm test` (9/9) and `npx eslint models-data/*.js`.

The browser harness is `test/sculpt-phase4.js`; its header says how to run it. It drives the real page
in headless Chrome with swiftshader and prints the numbers the phase was accepted on.

## Phase 6, first slice: sculpt is a workspace in the shell

The way in used to be a button the bridge floated over the viewport. It is now a button in the shell's own bar
(kk-steps), next to the layers button, drawn with the same 44 px frame and the same `on` highlight, and the
floating one is hidden once the bar has its own. So there is one entry point and it says whether the hand is
in sculpt mode. Measured at 360x800 and 412x915 with real taps: the bar shows «نحت», a tap enters sculpt mode
(panel 507-726 above a bar at 744; 622-841 above a bar at 859), a second tap leaves it, and the button's `on`
state follows both. While sculpt mode is on, the shell's step row is hidden: behind the panel it showed as a
row of half-cut chips in the 18 px gap above the bar.

## Phase 6, second slice: the sculpt surfaces follow the app's language, and leaving sculpt mode puts the app back

kube's translator rewrites Arabic into the app's language, and on these words it picks its own English (it
reads a move brush as "Extrude"), so the sculpt surfaces had opted out of it with `data-no-tr` and stayed
Arabic inside an English shell. They now carry both languages themselves: Arabic is the authored text, English
comes from a table in the bridge (94 strings), and every other language falls back to kube's translator. The
panel, the layers sheet and the details sheet re-read the language on kube's own `kk-lang` event and on a
400 ms poll, and their direction follows it (`rtl` for Arabic, `ltr` otherwise).

Measured at 360x800 with the app in English (`kuT.cur()==='en'`): the panel reads "Raise | Clay | Inflate |
Flatten | Smooth | Pinch | Crease | Move | Clear mask | Invert mask | Size | Strength | Layers | Details |
Done" and the details sheet reads "Body details | Dynamic detail: on | Detail amount | 10,242 verts · no
levels | + Level | - Level | Drop levels | Mesh: 20,480 tris · 10,242 verts | Remesh resolution | Remesh |
Decimate to 50% | Decimate" plus the three-line warning. After `kuT.set('ar')` the same two surfaces read
Arabic again, direction `rtl`, and the shell reads «إضافة | الشخصيات | الطبقات | قياس».

Leaving sculpt mode restores what the app was on: with a cube selected, entering sculpt mode selects the
sculpt body (the sphere, 10,242 verts) and leaving selects the cube again - same tab, step row back, `scl-on`
cleared. Entering used to leave the sculpt body selected.

Still open in this phase: the brush, size and strength controls are drawn once, in the panel; the compact
step row is the next slice and will take them over so exactly one place owns them. Note for that slice: the
brush list has nine entries and the panel only ever rendered the first eight, so «ماسك» as a brush has no
button at all - only the clear and invert mask actions exist.

## Phase 6, third slice: the brushes live in the step row, one owner per control

The brushes were drawn in the panel. They are now drawn once, in the shell's own step row (`#ks-sclrow`,
same place and height as every other tool's step row), and the panel keeps only what is not a brush: the mask
actions, size, strength, undo, layers, details and done. The panel sits above the row, not on it (panel bottom
668, row top 686, bar 744 at 360x800). `BRBTNS` is the one list of brush buttons and `paint()` highlights
through it, so no second copy can drift.

The brush list has nine entries and the panel had only ever rendered the first eight, so «ماسك» had no button
at all. It has one now, and the row carries its own two languages: left to kube's translator it read "Smooth
shading" and "Extrude" for two brushes.

Measured with real touch input (CDP touch events, not the internal dab call) at 360x800:

- mask brush, one stroke across the body: 1,300 vertices masked, peak value 1.00;
- clay stroke over that same line, bucketed by the mask value: fully masked vertices (mask >= 0.95, 647 of
  them) mean displacement 0.000008 and max 0.00103 - float noise; partly masked (617) mean 0.003028, max
  0.00801 - the mask halves the effect as it should;
- clay stroke over an unmasked line: max displacement 0.0469, mean 0.001135 - the same stroke does move the
  body where there is no mask.

Changing language mid-stroke-free keeps the state: with brush `crease`, size 88 and strength 1.35 set, after
`kuT.set('ar')` and back to `en` the three values are unchanged, the highlighted chip is still `crease`, the
labels swap between «رفع…ماسك» and "Raise…Mask", and the row's direction follows the language. The bar's
sculpt button had the same leak in the other direction (it read «نحت» in an English shell) and now asks kube
for its word on every `kk-lang`.

The English warning no longer reads as if the change cannot be undone: "Levels: reset - subdivision levels
start again after this" and "UVs: dropped - the projection is stored per vertex and the new mesh has
different vertices".

## Phase 6, fourth slice: kube's own save carries a sculpt body

Root cause of the lost body on reload, reconciled against what phase 2 reported: the round trip that passed
then was the bridge's own `Scl.exportScene()`/`Scl.importScene()` (the kk-sculpt file), and `loadRoom` already
had its branch waiting - `else if(i.scl){if(window.sclLoad)window.sclLoad(i)}`. What was missing is that
`sceneData()` never wrote `scl` for a sculpt item, so kube's own save and autosave never had a body to hand
back. The item serializer now adds one field, `scl:o.userData.scl&&window.Scl?window.Scl.data(o):undefined`,
and the existing route does the rest: no schema rewrite, no change to the other item kinds.

Measured through the real app save (`kkSaveApi.save`, the same call autosave makes) at 360x800:

- before saving: 2 items in the room, 1 sculpt body, 1 layer, 1,148 vertices masked;
- newest stored record: 812,836 bytes, and exactly one item carries `scl`;
- after a browser reload: the default scene (1 item, 0 bodies) - the app offers the stored copy and restores
  only when taken, which is its existing behaviour;
- after `kkSaveApi.restore(newest)`, the call the app's «رجّع» button runs: 2 items, 1 sculpt body, 1 layer,
  1,148 vertices masked - the mesh, the layer and the mask all came back, and nothing was duplicated;
- entering sculpt mode on the restored body works (1 body, mask intact) and a stroke continues on it;
- a scene with no `scl` field (every save written before this) loads without an error and the sculpt body is
  skipped exactly as before, so old saves are not broken.

Note for later: in this build the boot prompt's «رجّع» button was not among the visible buttons after a
reload, so the restore was invoked through `kkSaveApi.restore` - the same function that button calls. That is
kube's own save UI, not part of the sculpt work.

## Phase 6, fifth slice: the restore path was never missing, and the panel is opaque

Two things were reported as blockers and both turned out to be smaller than they looked.

The restore prompt exists and works by touch: after a reload the app shows `#kksvtoast` reading "Autosaved work
from 20:34 — restore it?" with **Revert** and **New**. Earlier searches missed it because kube's dictionary
renders the Arabic «رجّع» as English "Revert", not "Restore". That wording is the only real problem left in it:
in English "Revert" reads like undo or discard rather than "put my work back", and changing it means changing
kube's shared dictionary, which is not the sculpt work's to change.

Autosave was checked at its trigger rather than through its helper: one mask stroke, then nine seconds of
waiting with no manual call, wrote three records about 2.5 s apart, the newest 812,836 bytes with exactly one
item carrying `scl`. A full touch path then worked: reload, tap **Revert**, and the body came back with its
layer and its 1,148 masked vertices, and a clay stroke continued on it.

The overlap in the earlier screenshot was the Create sheet showing through: the panel and the sheets were 97%
opaque (`#0d1420f8`), and bright icons behind them read as another panel underneath. They are fully opaque now
(`#0d1420`). Nothing moved: at 360 the panel is 523-668 with the step row 686-742 and the bar at 744; at 412
the panel is 638-783, the row 801-857 and the bar 859.

## Phase 6, sixth slice: the Create step carries sculpt, and kube's manual save paths hold a sculpt body

The way in from the app's own Create step is a button added to `#rs-grid`, first in the row so it is on screen
at 360 without a scroll (last position measured x=1533, off the screen), labelled «نحت» in Arabic and "Sculpt"
in English, and calling the same `setSculpt` the bar's entry calls - one state path, not a second one. The
shell moves that grid into its step row, so the button is a chip in the Create step. The app rebuilds the grid
when it switches steps, so a MutationObserver puts the button back instead of losing the way in.

Measured with real touch at 360x800, in a disposable scene:

- the Create chip (x=34 in the step row): a tap enters sculpt mode and makes the body (2 items, 1 body);
- a mask stroke, then nine seconds with no manual call: autosave wrote its records;
- the manual save bar lives behind the app's «⋯» button (fourth icon in `#rs-top`); opened by touch it shows at
  (30,61,313,100) - before that its container `#rs-pop-more` is `display:none` and its rect is 0x0;
- «⤓ Download a copy» by touch wrote `room.json` (794 KB); loading that file back through the app's own `#lf`
  input returned the body with its layer and its 1,148 masked vertices;
- «🕘 Versions» by touch opened the stored list (10 rows); the newest row's button, which reads "Revert" in
  English, restored the scene from a fresh reload (0 bodies) back to 1 body, 1 layer, 1,148 masked vertices;
- the chip reads «نحت» after switching the app to Arabic.

Wording gap in the app's own save UI (not sculpt's, and not to be fixed by editing the shared dictionary): the
versions header reads "🕘 Versions المحفوظة (آخر 16 from this session + 4 From اللي قبلها)" - kube's translator
only covers part of that sentence, so the English build shows a half-translated line.

## Phase 6, seventh slice: the Versions panel itself

Scoped fix inside kube's own saved-versions list, no shared dictionary change:

- **one language**: the header and the rows are built from the list's own two strings in the app's language
  (the dictionary covered only part of that sentence, which left "🕘 Versions المحفوظة (آخر 16 from this
  session + 4 From اللي قبلها)"), and the panel opts out of the translator so it cannot be half-translated
  again. Sizes read "794 KB" in English and «794 كيلو» in Arabic; the row action reads "Restore" or «رجّع».
- **no overlap**: it opens below the «⋯» menu it comes from (its own rect decides, since that menu is fixed and
  `offsetParent` is null), and it is attached to the root element instead of `body` - inside body's stacking
  context it could not outrank the sculpt panel that lives on the root, and its close button sat behind it.
  Its z-index is 2147483600, above every tool panel.
- **no clipping**: `left`/`right`/`width` are set with `!important` (the shell's card rule was overriding them
  and the rows ran 4 px past the screen edge), and each row's text is ellipsised inside its own box.

Measured with real touch at 360x800 (English) and 412x915 (Arabic): the list starts 8 px under the menu (313 vs
305; 265 vs 257), is 344 px and 396 px wide, no row is clipped, every Restore button and the ✕ Close are inside
the screen, and `document.elementFromPoint` at the close button and at the first Restore returns those buttons
themselves - before the fix it returned the sculpt panel's «Clear mask» and «امسح الماسك».

The «⤒ Restore from a file» button was verified as wired, not merely present: a tap on it reaches `#bl` (1
click) and then the hidden `#lf` file input (1 click). Chrome's native picker itself does not surface to the
automation, so the OS dialog is unverified here; the load path behind it was verified separately by handing a
real `room.json` to `#lf`, which brought the sculpt body back with its layer and its 1,148 masked vertices.

## Phase 6, eighth slice: the save strip says what it means

Two labels on kube's save strip were wrong in different ways: they were Arabic left to kube's translator, which
rendered them "Not saved yet" and "Versions (0)" even in the Arabic build, and neither was ever updated after
boot - the count was whatever the store held when the page loaded, and the note only ever changed when a save
failed. Measured before this slice: a strip reading "Versions (0)" over a store holding ten versions.

They are now written by the save module itself in the app's language (scoped strings, no shared dictionary
change) and repainted when the language changes:

- note: «💾 لسه» / "💾 not saved yet" before this session has saved; «💾 اتحفظ 21:10» / "💾 saved 21:10" after
  a successful save; the failure text stays as it was;
- count: «🕘 النسخ (n)» / "🕘 Versions (n)" with `n` read from the store at boot and refreshed after every
  successful save.

Measured at 360x800 with real input:

- before any save, a fresh profile: "💾 not saved yet" and "🕘 Versions (0)", store holds 0 - the label and the
  store agree;
- after the first autosave (one mask stroke, nine seconds, no manual call): "💾 saved 21:10" and
  "🕘 Versions (3)", store holds 3;
- after a reload with four stored versions, in Arabic: «💾 لسه» and «🕘 النسخ (4)», store holds 4 - the count is
  the real one and the note honestly says this session has not saved yet.

Seen while checking the Arabic shot, outside this slice's scope: the boot restore toast keeps the English text
it was given at boot ("Autosaved work from 21:10 — restore it?") after switching the app to Arabic, while its
two buttons switch to «رجّع»/«جديد». That is kube's toast machinery, not the strip.

## Phase 6, ninth slice: the restore prompt's sentence follows the language

The boot prompt that offers a stored scene kept the English sentence it was built with ("Autosaved work from
21:10 - restore it?") after the app was switched to Arabic, while its two buttons had already switched to
«رجّع»/«جديد». It is now built through the same scoped two-language helper the save strip uses, its span opts
out of the translator so it cannot be half-translated again, and it repaints on `kk-lang`. The two buttons keep
their own translation and their actions; the record they act on is held so the prompt can be rebuilt.

Measured at 360x800: on load in English the prompt reads "💾 Autosaved work from 21:13 — restore it?" with
"Revert"/"New"; after switching the app to Arabic the same prompt reads «💾 فيه شغل محفوظ تلقائياً من 21:13 —
ترجعه؟» with «رجّع»/«جديد»; tapping «رجّع» after the switch restores the scene (2 items, 1 sculpt body, 1,194
masked vertices) and the confirmation reads «✅ رجعت نسخة 21:13».

## Phase 6, tenth slice: the versions header cannot be read as a count

The header read "Saved versions (last 16 from this session + 4 from before)" above a list holding 7 rows. Both
numbers came from the code, but they meant different things: `keepPlan(size)` returns a **retention cap** for a
scene of that size (`{c:16,o:4}` for a scene between 512 KB and 2 MB, `{c:8,o:2}` up to 2 MB, `{c:3,o:1}`
above 8 MB, else `KEEP`/`OLDKEEP`), while the list holds however many records exist right now. Written as
"(last 16 ... + 4 ...)" the cap read as a count and contradicted both the rows and the strip.

The header now carries both facts, each with the word that makes it what it is, and the count is the same
array the rows are drawn from: "Saved versions · 7 now · keeps up to 16 from this session + 4 from before" /
«النسخ المحفوظة · 7 دلوقتي · بيسيب لحد 16 من الجلسة دي + 4 من اللي قبلها». The list is also re-rendered when a
save lands while it is open, so the strip's number and the header's number cannot drift apart.

Measured at 360x800 with real taps, in both languages: English strip "🕘 Versions (6)", header "· 6 now ·",
6 rows, store 6; Arabic strip «🕘 النسخ (7)», header «· 7 دلوقتي ·», 7 rows, store 7.

## Phase 7, first slice: sculpt mode gets its own light

Karim chose a dedicated sculpt light, not the normal view's light. Diagnosing why the surface read flat found
three separate causes, all in the code:

1. **The body's own albedo was almost white.** `paintColours` wrote .80/.75/.68 per vertex. Under the room's
   lighting that leaves almost no range for shading: a face turned away from the key still returns most of what
   a face turned towards it does.
2. **The room's lights are a wash.** `applyLight` (ready-room-v2.html) drives a hemisphere light at 0.55 white
   over 0x888888 ground, a sun at 1.55 and a fill at 0.40. A hemisphere light lifts every face by the same
   amount, so the sun only adds a soft gradient on top of a flat base. With ACES tone mapping at exposure 1 the
   bright end then compresses, and the lit half of a body reads as one pale mass.
3. **kube marks the selection with a glow, and the body is selected while it is sculpted.**
   ready-room-v2.html:1471 sets `emissive = 0x223355` on every mesh of the selected object. That is a constant
   blue self-light on the surface, so no shadow ever goes dark - it was the blue cast on the side turned away
   from the key, and it alone would have defeated any rig.

The mask tint did contribute, but only inside the mask: `paintColours` replaced the vertex colour outright with
.22/.34/.58, so a masked area was one flat blue patch with no shading across it. It is now mixed at 3/4 over
the surface colour, so masked areas keep their form.

What the slice changes, all of it inside `md-sculpt-bridge.js` and only while sculpt mode is on:

- a studio rig modelled on Blender's sculpt viewport light: key from the camera's left and above (0xfff4e6,
  2.35, elevation ~40 degrees), fill from the right and slightly above (0xdfe8f5, 0.60), rim from behind
  (0xffffff, 2.2) to hold the silhouette off the dark background, and the hemisphere cut to 0.26 over a dark
  0x4c545f ground so the underside goes dark instead of washing;
- the rig is built from the room's own three lights (the sun becomes the key, so its shadow keeps grounding the
  form) plus one added rim light, and the room's exact colour/intensity/position values are snapshotted on entry
  and restored on exit - leaving sculpt mode puts the light settings back exactly as they were;
- the rig turns with the camera (directions are built in view space from `kkCam()`), so the key stays on the
  left of whatever angle the body is orbited to; it is re-aimed every frame, which also re-asserts its values if
  anything re-applies the room lighting mid-session;
- the selection glow is taken off the body while sculpting and given back on exit;
- albedo .58/.54/.48 warm clay instead of .80/.75/.68, roughness 0.62.

An earlier attempt put the rig on its own render layer with only the body on that layer, to leave the rest of
the room alone. That cannot work in three.js: the renderer culls a light the camera's layers do not see, so the
rig lit nothing at all - the first before/after pair was identical for that reason. Recorded here so it is not
tried again.

Measured on the same form (13,314 vertices, four vertical grooves and three bumps, same camera [2.49,0.76,4.56])
against the live build, body region, 4 captures each side:

| width / language | before: mean, p99, edge energy | after: mean, p99, edge energy |
| --- | --- | --- |
| 360 en | 145, 197, 0.69 | 116, 185, 1.08 |
| 360 ar | 145, 197, 0.66 | 116, 185, 1.06 |
| 412 en | 143, 197, 0.67 | 116, 185, 1.05 |
| 412 ar | 143, 197, 0.67 | 116, 185, 1.03 |

Edge energy is the mean absolute Laplacian of the body region, i.e. how much the surface changes from pixel to
pixel: +55% at every size and language. Nothing clips: the brightest body pixel drops from 198 to 188 of 255,
so no carved edge blows out on a phone screen. The normal modelling view is untouched: the initial Modelling
frame is pixel-identical between the live build and this one (max channel difference 0 over the whole 720x1600
capture), which is expected, since every change is behind `Sculpt.set`.

## Phase 7, second slice: the standalone's specular on the sculpt body

The standalone kk sculpt draws its clay with Blinn-Phong and a small studio environment map, and that specular
is what makes a shallow carved line show a light edge and a dark edge at the same time. kube's body used a
MeshStandardMaterial, whose dielectric F0 is fixed at .04 and which had no environment here, so the same line
read as a soft diffuse gradient only. Measured on the identical mesh, the identical camera and the same on-screen
body size (240 px, from a body 300 px wide in kube's page and 219 px in the demo's stage): the demo's highlights
reach p99 211 / max 251 where kube's stopped at 184 / 188.

The body's material is now the standalone's: `MeshPhongMaterial` with the vertex colours kept, `shininess` 140 -
the demo's exponent at roughness .6, `mix(220,3,rough^2)` - a grey specular (`0x4f4f4f`), and the demo's own
512x256 studio gradient (sky #5d7fb0, bright horizon #e8eef6, ground #23262c, one warm sun) as an equirect
reflection with `reflectivity` .06, `combine: MixOperation`. The texture is built once and used by this material
only. Nothing else moved: not the renderer, not the tone mapping (ACES, exposure 1), not the shadows, not the
room's lights, not the normal modelling view.

Measured on the same panel pipeline as the slice above (object normalised to 240 px, circle radius 105 on the
body, edge energy = mean absolute Laplacian):

| | edge energy | mean | std | p99 | max |
| --- | --- | --- | --- | --- | --- |
| kube before the port | 1.50 | 124 | 42.2 | 184 | 188 |
| kube now | 1.73 | 128 | 43.8 | 217 | 227 |
| kk sculpt standalone | 1.51 | 118 | 39.6 | 211 | 251 |

Against the pre-port build: edge energy +15%, p99 +18%, max +21%. Against the standalone: p99 is level (+3%),
edge energy is higher (+15%), the brightest specular peaks 10% lower (227 against 251) because ACES compresses
the top end and the demo's `pow(col,0.92)` does not, and the surface is 8% brighter on average - the broad
highlight on the lit side is wider than the demo's. That is the remaining gap, and it is a character difference,
not a detail difference.

The normal modelling view is bit-identical to the live build: the only differing pixels in a 720x1600 capture of
the initial Modelling frame are the FPS counter's digits (123 pixels in a 31x15 box); outside that box the
maximum channel difference over the whole frame is 0.

Not verified in this slice: how the body reads with a painted mask under the new material (the mask is still the
same albedo mix), and whether the highlight swims while orbiting - both are visual checks that need a finger.
