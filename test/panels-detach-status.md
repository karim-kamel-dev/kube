# panels-detach status — where the panel decoupling stands

Branch `panels-detach`, off `866956d`. Head at the time of writing: `d88c6c2`.
Local only: nothing pushed, nothing merged, nothing deployed. `main` is still `9bee949`.

## Rules this branch works under (from Karim)

- "مفيش رفع دلوقتي. الفرع يفضل محلي لحد ما كل المشاكل تخلص، وبعدها نرفع. متعملش push ولا merge ولا نشر."
- "قواعد زي ما هي: مفيش رفع، مفيش merge، مفيش نشر، مفيش بانل اتشال، ومفيش لمس للـquick wins."
- `ready-room.html` stays untouched. Only `ready-room-v2.html` changes.

## What the work is

The old page had one large inline script where every control handler read and wrote the panel's DOM
directly (`$('id').value` inside the handler, then pushed the value into the 3D scene). That made a
control impossible to drive from anywhere except its own input element, and impossible to test
without a real tap.

The branch turns each panel into: a small state object, one painter that writes the panel's DOM from
that state, and handlers that take a value and update state. Every action is reachable as a function,
not only as a click. Nothing was removed from the page: all nine `.panel` divs are still there.

## Panels — all nine decoupled

| panel | state | commit |
|---|---|---|
| shell action registry (40 tags, panel toggles, view switches, transform ops, add/save/open/screenshot) | `ACT` / `kkAct` | `e8685f7` `6e6d1ba` `cd192c0` `ac5b2e8` `9204d8e` |
| fedit + quality | `FE`, `Q` | `f3d50a8` |
| faces | `FXS` | `b59beef` |
| lights | `LS` | `351a2f4` |
| video | `VP` | `2d24c71` |
| timeline / keyframes | `KF` + `kf*` flags | `3b6c3e7` |
| bottom (add path, catalog) | `CAT`, `BOTS` | `b63d0e0` |
| top (room dimensions) | `ROOM` | `23ef343` |
| character panel, 6 slices | `CHS`, `POSE`, `FT`, `HS`, `BT` | see below |

Character panel slices:

1. `f31ada9` clips and transforms read state, `chPaint` is the only painter
2. `b8099fd` add/import read state, status goes through `chInfo`
3. `6af4236` pose mode reads `POSE`, `posePaint` is the only painter
4. `b530ecb` face transform and colour read `FT` (`ftPaint` writes the ten sliders, `fsv`, `ftc`)
5. `5097d78` hair and outfit read `HS` (`hPaint`; wig install and colour take state, not inputs)
6. `af77feb` body tone reads `BT`; `faceBuild` writes the detected face tone into state instead of the input

A panel is "done" when no handler function in it reads its own DOM. What is left in the file is the
wiring lines that hand the event's own value to the function (`$('fe').oninput=()=>ftEdge(+$('fe').value)`),
which is the shape we want.

## Real defects found and fixed on the way

- `16064bd` — the character height slider threw on every move: its label element is `chyv` in the HTML
  but the code looked up `cyhv`. One-character typo, fixed on its own, nothing else touched in the panel.
- Inside `b530ecb` — the button path and the function path could disagree on the on-screen slider value,
  because the function path never repainted the inputs. `ftPaint` is now called from `facePlace`, `ftEdge`
  and `ftColor`, so state is the single source and the panel always shows it. Same class of fix for the
  hair controls in `5097d78` and the body tone in `af77feb`.

## How it was tested

Every slice was checked button-against-function on the real page served from this working tree, in
headless Chrome at phone viewport: do the same action once by clicking or moving the real control, once
by calling the function, then compare the resulting model state (and, where it exists, the object's
transform) rather than the pixels.

- shell: 40 tags detached, each fires its function
- fedit, quality, faces, lights, video, timeline, bottom, top: same action both ways, identical state
- character panel: clips/transform, add/import, pose, 12 face controls, 5 hair/outfit cases, 4 body-tone
  cases — all identical both ways, run with a real character plus a real wig (`md-w0`) and outfit (`md-o0`)
- smoke pass at `af77feb`: all nine panels present, 68 wired actions fire, zero page errors

The harness scripts are not in the repo; they live beside the working copy and are throwaway.

## Suggested next steps, in order

1. Karim looks at the live page on his phone: all nine panels, every control, before anything else. He
   judges by eye, and this branch changed how every control is wired, so an eye pass is the real gate.
2. Anything he flags gets fixed in its own commit on this branch, same one-commit-per-fix rule.
3. Only then the decision about removing the old panels / the old shell path. Not started, not decided.
4. The quick wins list: untouched, waiting for Karim's word.
5. Push and deploy: only after he says so.

## Open decisions (Karim's, not mine)

- Whether the old panels get removed, and when.
- What goes in the quick wins pass.
- When the branch goes up.

## Quick wins pass (branch `panels-detach`, after `879fe5f`)

| # | item | state |
|---|---|---|
| 1 | cull what is outside the view | done, `879fe5f` — characters/wigs/outfits cull with a x2 bounding sphere, behind the "قص خارج الكادر" toggle in the quality panel. Measured: one off-screen character drops from 5 calls / 13,746 tris to 3 calls / 2 tris. In view from 4 angles, and while playing Walk, it stays at 18 calls / 14,758 tris (no pop-out). |
| 2 | character shadow as a blob | done, `5113903` — characters, wigs and outfits no longer cast into the shadow map; the blob shadow (`addShadow`) carries them. Measured on a full character with wig and outfit: 10 meshes, 0 casting, 1 blob plane. |
| 3 | auto-select the new faces after a bevel | **already the behaviour, no code change needed.** Measured on a cube: single-edge bevel → the selected face has a diagonal normal (-0.71, 0, -0.71), i.e. the new chamfer; full-cube bevel (12 edges) → 26 faces, 20 selected, all 20 diagonal, 0 axis-aligned. Blender does the same thing by tagging the faces it creates so the operator can select them (`bmesh_bevel.cc`, "so the operator can select newly created geometry"). |
| 4 | reset-to-original button | done, `d88c6c2` — every added object (built-in shape, catalog model, character) snapshots its mesh geometries plus position/rotation/scale on add; the edit tab gets a `رجوع للأصل` action that restores all of it, clears the edited flag and re-enters edit mode. Measured: box 120 verts → bevel 109 verts (3 of 5 mesh geometries changed) → revert 120 verts, every position array byte-identical to the snapshot, transform back to 0,0,0 / 0 / 1, and the internal scale back to 1 so the next `كبّر` step is 1.1, not 1.54. Character: moved to 2,0,1 rot 1.1 → revert to spawn -0.6,0,0.4 rot 0. |
| 5 | undo must not merge two nearby edits | done, `9ce7ffa` — `flush()` runs before every gesture; two edits 60ms apart are two steps (baseline merged them into one). |

### Open question for Karim: bevel face selection

Item 3 measures as correct on a cube (single-edge and full-cube bevel), so no code was changed. If he
still has a case where the faces he expects after a bevel are not the ones that end up selected, the
case itself is what is missing: which object (a room shape, a catalog model, a character mesh, an
imported GLB), which edge or edges he bevels, and what he expects to be selected afterwards. With that
I can reproduce it instead of guessing at the rule.

### Temporary measurement hooks

`window.kkR` (renderer), `window.kkCam` (camera), `window.kkPerf` / `window.kkCullState` (the culling
toggle) were added to `ready-room-v2.html` for the draw-call measurements above. They have no UI and
draw nothing, but they are measurement scaffolding and should be removed in a cleanup commit once the
perf work is signed off.

## Section 6 item 1: one shared number in the edit bar (2026-12-07)

The ten always-visible per-tool boxes are gone. The bar now has one field, and its label, step and range
follow the tool that last ran - Blender's idea is the operator's number in the Adjust Last Operation panel;
on a phone the same thing has to be one control, not a wall of them. Drag the label to scrub (8 px per step),
type in the box to set it exactly, ↺ puts the tool back on its own automatic value. The value is still the
per-tool store (`kk-ed-params` in localStorage) that the tools already read, so nothing about how a tool
consumes its number changed.

The field follows: سحب (extrude), إنسِت (inset), حلقة (loop cut), دمج (merge), زاوية اللف (spin),
زاوية (auto smooth), طيّة (crease). Bevel keeps its own three boxes in its own row, and the toggles
(طيّة / تساوي / فردي / متصل) stay where they were.

Measured (`num3.js`, cube, edit mode):
- stored `{"extrude":0.12}` survives a reload and shows as 0.12 on entry;
- extrude with 0.12 in the field lifts the top face exactly 0.12 (y 1.02 -> 1.14), and with the field
  cleared the same tap gives the automatic 0.17 (12% of the 1.414 diagonal);
- ↺ empties the field and the store goes back to `{}`;
- a 40 px drag on the label moves 0.01 x 5 = 0.05 and stores it;
- after each tool the label reads its own name: حلقة / دمج / زاوية / زاوية اللف.

Not done: dragging the field does not re-run the last operation live (Blender's panel does); the knobs
under the tools (the bevel width slider, the loop-cut drag, the extrude/inset drag) are still the live
scrub path. Recorded, not hidden.

## Section 6 item 2a: a face selection subdivides the face, not just its border

Blender hands `subdivide_edges` the edges of the selected faces, interior ones included. Ours added only
the edges on the selection's border, and that had two visible consequences:

- a face on a plane or on a wall panel did nothing at all. Every edge of that face is a mesh boundary edge
  with a single face beside it, and the old test read "all faces beside this edge are selected" as "this
  edge is interior", so the cut set came out empty;
- selecting every face gave an empty cut set too, so "subdivide the whole object" was a no-op with an
  alert.

Now every edge with at least one selected face beside it is cut. Measured (`grid1.js` / `grid2.js`):

| object | selection | cuts | tris | verts | euler | boundary | non-manifold | winding |
|---|---|---|---|---|---|---|---|---|
| plane | 1 face | 1 | 2 -> 8 | 9 | 1 | 8 | 0 | ok |
| plane | 1 face | 2 | 2 -> 18 | 16 | 1 | 12 | 0 | ok |
| plane | all faces | 1 | 2 -> 8 | 9 | 1 | 8 | 0 | ok |
| cube | 1 face | 1 | 12 -> 22 | 13 | 2 | 0 | 0 | ok |
| cube | 1 face | 2 | 12 -> 36 | 20 | 2 | 0 | 0 | ok |
| cube | 2 faces | 1 | 12 -> 32 | 18 | 2 | 0 | 0 | ok |
| cube | all 6 faces | 1 | 12 -> 48 | 26 | 2 | 0 | 0 | ok |
| cube | all 6 faces | 2 | 12 -> 108 | 56 | 2 | 0 | 0 | ok |

The counts are the grids the numbers imply: a quad with one cut per edge is 8 triangles and 9 verts, six of
them on a cube is 48 and 26 (8 corners + 12 edge points + 6 centres), and at two cuts 108 and 56
(8 + 24 + 24). A plane stays a disk (euler 1) with its perimeter split into 8 and 12 edges.

### The grid has to be recorded as cut lines, or the core merges it away

Filling the face with a lattice is not enough: `buildCore` merges coplanar triangles into one face, so on the
very next rebuild the new cells went straight back into the face that was cut. Measured before the fix: a cube
face with one cut went 12 -> 22 triangles and the edge count rose 12 -> 20, but the face count stayed at **6** -
the grid existed only as triangles, and nothing new could be selected or tapped.

The lattice lines are now added to `seams` and, like extrude's, saved on the object as `edSeams` so they
survive leaving and re-entering edit mode. Measured after the fix (`grid4.js`, one face selected):

| object | cuts | tris | faces before -> after | edges before -> after | faces after exit+re-enter |
|---|---|---|---|---|---|
| cube | 1 | 12 -> 22 | 6 -> 9 | 12 -> 20 | 9 |
| cube | 2 | 12 -> 36 | 6 -> 14 | 12 -> 32 | 14 |
| plane | 2 | 2 -> 18 | 1 -> 9 | 4 -> 24 | 9 |
| prism | 1 | 12 -> 22 | 5 -> 8 | 9 -> 17 | 8 |

4-1+4 = 9 cells for one cut and 4-1+9 = 14 for two, which is what the counts show.

Integrity on the curved shapes, one face selected, 1 and 2 cuts (`grid5.js`): sphere 720 -> 766 / 814 tris,
cylinder 96 -> 106 / 120, torus 768 -> 778 / 792, prism 12 -> 22 / 36 - all euler 2 (torus 0), 0 boundary,
0 non-manifold, winding ok, 0 degenerate.

**Limit, recorded:** a face with more than four sides still has no lattice (Blender's `subdivide_face_center`
covers that case with a fan through the centre). The sphere is the visible one - its faces merge into quads of
five or six boundary verts, so subdividing one adds the cut points along its border and leaves the face whole:
720 -> 766 triangles, faces unchanged at 338, no new cells.

## Section 6 item 3: symmetrize's axis and side are bar controls now

They were `window.SYM_AXIS` / `window.SYM_DIR` only, which meant a phone could not reach them at all - the
tool always used whatever the console had set. Blender has the same two as the operator's direction enum and
its axis (`bmesh_opdefines.cc:2878`). Two buttons in the params row: «محور X/Y/Z» cycles, «جهة +/−» flips, both
stored with the rest of the per-tool values so the choice survives a reload.

Measured (`sym2.js`; cube with its top face extruded 0.4, so the shape is asymmetric in Y, then all faces
selected and symmetrized):

| axis | side | tris | verts | euler | boundary | non-manifold | winding | size after |
|---|---|---|---|---|---|---|---|---|
| X | + | 20 -> 44 | 24 | 2 | 0 | 0 | ok | 1 x 1.17 x 1 |
| Y | + | 20 -> 28 | 16 | 2 | 0 | 0 | ok | 1 x 1 x 1 |
| X | − | 20 -> 44 | 24 | 2 | 0 | 0 | ok | 1 x 1.17 x 1 |

The axis is doing the work: symmetrizing across X leaves the 0.17 Y overhang alone, symmetrizing across Y
cuts it away and mirrors the other half. The buttons cycle X -> Y -> Z -> X and + -> −, and both land in
`kk-ed-params`.

### Bridge, open chains: recorded, no code change

The refusal stays and it is not laziness. Two open chains that are already joined by faces are the case that
was tried before and failed: bridging across them makes a quad over a face that already exists, which leaves an
edge carrying three faces. A version that is safe needs a guard that refuses when any existing face already
holds vertices from both chains, and a reachable case to test it on - inside this app there is not one: two
separate patches in one object each have a closed border, and the rims a modeller bridges are closed loops.
`twist_offset` is already shipped (`window.BRIDGE_TWIST`); `use_merge` is the remaining piece and it is a
different operator in Blender (weld instead of bridge), not a flag.

## Spin: the pivot follows the cursor, but the swept geometry is not clean yet (reverted)

Blender spins around the 3D cursor. Wiring that here is three lines - use `window.cur3.p` when a cursor is
placed, keep the world origin otherwise - and it works: a cube's top face spun 90 degrees in 4 steps moves from
a 2.91 x 1 x 1.64 bounding box around the origin to 2 x 1 x 1.41 around a corner where the cursor was placed.

Reverted anyway, because the measurement underneath it is bad in both cases. Same face, 90 degrees, 4 steps,
`spinSel` as it stands: 12 -> 46 tris, 24 verts, **euler 3**, **4 non-manifold edges**, winding ok around the
origin and **winding false** around a placed cursor. A swept fan of quads that meets itself along the axis
leaves edges with more than two faces, and the pivot decides where they meet. Moving the pivot only chooses a
different place for the same defect, so it is not worth shipping until the sweep's topology is fixed: the wall
between two steps has to be built from the boundary the region had before the spin, the way Blender's
`bmo_dupe.cc` spin builds it from the source geometry, instead of being swept as one closed ribbon.

That is the real remaining item on spin, and it is bigger than a pivot switch.

## Knife: a tap snaps to the nearest vertex, then the nearest edge

Blender's knife snaps the click before it becomes a point: `knife_snap_update_from_ob` in
`editmesh_knife.cc` projects every vertex, every edge and the faces under the cursor and takes the closest
candidate inside its epsilon. Ours took the raw raycast point, so a tap a few pixels off a corner cut wherever
the finger happened to land - and the finger cannot correct that.

`kpSnap` now runs on every tap before the point is stored: nearest vertex within 15 px, else nearest point on
an edge within 11 px, else the point stays on the face. The thresholds are in pixels, so they mean the same
thing at any zoom.

Measured (`kn5.js`; cube, edit mode, knife armed, two taps at the two diagonal corners of the top face, each
tap offset by +6/+4 px):

| | points recorded | faces | tris | verts | result |
|---|---|---|---|---|---|
| before | (-2.4026, 1.0200, 1.3756) and (-1.4891, **0.9707**, 2.2614) | 6 -> 6 | 12 -> 12 | 8 -> 8 | nothing cut; the second tap had fallen onto the side face 5 cm below |
| after | (-2.4891, 1.0200, 1.3257) and (-1.4891, 1.0200, 2.3257) | 6 -> 7 | 12 -> 12 | 8 -> 8 | the two taps are the exact corners, and the cut runs corner to corner |

Both points in the after row are the cube's own corner coordinates. The triangle count stays at 12 because the
corner-to-corner cut on a quad lands on the diagonal the two triangles already shared; the face count going
6 -> 7 is the cut becoming a real edge, and no vertex is created because both ends were existing corners.

Not done: snapping to a vertex or edge that is *inside* the face under the cursor (Blender snaps to any
candidate, ours only to the boundary of the face the ray hit). Recorded, not hidden.

## Spin: the target topology, written down before the rewrite

Blender's spin is not one ribbon swept in a loop. `bmo_spin_exec` (`bmo_dupe.cc`, 547) walks the steps and, for
each one, runs `extrude_face_region` on **the geometry the previous step produced** (`geom_last.out`), then
rotates that new geometry by `angle_total * (a+1) / steps`. The extrude is called with
`use_keep_orig = use_merge`, and `use_merge` is only true when the caller asks for it *and* the sweep is a full
360 with `steps >= 3`. At 90 degrees it is false, so the first step consumes the input face and every step after
it extrudes the cap the step before left behind.

What that means for the cube's top face (the case the gate measures), 90 degrees, no twist. The input face is
consumed by the first extrude, so the four edges of the start ring keep two faces each - the cube's side face
and the first wall - and the shell stays closed:

| steps | new verts | tris | euler | boundary | non-manifold |
|---|---|---|---|---|---|
| 4 | 16 | 44 | 2 | 0 | 0 |
| 12 | 48 | 108 | 2 | 0 | 0 |

Tris are `5 cube faces x 2 + 4 x steps walls x 2 + 2` for the cap; verts are `8 + 4 x steps`. A face selected
on its own, with nothing around it, instead gives an **open boundary ring of 4 edges** at the start (euler 1,
boundary 4): the same tube with one lid. Both are correct for their input; the cube case is the one the gate
checks, because the input face there has neighbours to stay attached to.

A full 360 with `use_merge` on would instead splice the last ring's verts and edges back onto the first
(`BM_vert_splice`, then the edge loop), giving euler 2, boundary 0, verts `4 * steps`, faces `4 * steps`, and
that is the case to check after the 90 degree case works.

Measured today, same harness (`spin4.js`, cube top face, 90 degrees):

| steps | verts | edges | tris | euler | boundary | non-manifold |
|---|---|---|---|---|---|---|
| 4 | 24 | 67 | 46 | 3 | 0 | 4 |
| 12 | 56 | 163 | 110 | 3 | 0 | 4 |

Fixed the same night: `spinSel` now skips the input face's triangles, which is Blender's `use_keep_orig = false`.
Measured after: 4 steps 44 tris / 24 verts / euler 2 / boundary 0 / non-manifold 0, 12 steps 108 / 56 / 2 / 0 / 0,
winding consistent. The four non-manifold edges are gone because the ring-0 edges dropped back to two faces. Edge
counts (66 and 162) are higher than a hand count suggests only because every quad is stored as two triangles;
euler, not the edge count, is the check that holds.

The ring count is already right (24 = 4 + 4 x 5, 56 = 4 + 4 x 13). The damage is in the faces and edges: the
ribbon closes the start end, adds 6 faces over the target at both step counts, and leaves 4 edges carrying more
than two faces - the seam where the ribbon meets itself. Those 4 edges are what a finger sees as the crumple.

Success for the rewrite is the first table: at 4 steps 20 verts / 36 edges / 17 faces / 34 tris / euler 1 /
boundary 4 / non-manifold 0, and at 12 steps 52 / 100 / 49 / 98 / 1 / 4 / 0. Anything else is a different shape
of wrong, and the numbers say which way.

Two limits found while verifying that, both recorded rather than fixed:

- **Pivot on the face's own centre, a square face, 90 degrees.** The last ring lands exactly on the first ring -
  a square is symmetric under a quarter turn - and the sweep's position dedupe merges the two, so the four edges
  come back carrying three faces (verts 20 instead of 24, non-manifold 4) and the winding test goes inconsistent.
  Blender leaves the two rings coincident and unmerged, so it keeps 24 verts and no shared edge. This only bites
  when the pivot sits on the selection's centre and the angle is a multiple of the face's symmetry; the shipped
  bar spins around the vertical axis through the object's origin, which is the case measured clean above.
- **Framing the result on the phone.** `edApi.screen()` projects the core's own points and ignores the object's
  transform, so it cannot be used to work out where the mesh lands after the object is moved. Framing for the
  screenshot was done by hand from the render.

## Subdivide on a face with more than four sides: not a gap, parity

The audit recorded "grid fill has no lattice for a face with more than four boundary vertices" as a missing
feature. Read against the pinned source it is not missing: `bmo_subdivide_edges_exec` matches a face against
`patterns[]`, and every pattern's `len` has to equal `face->len` (`bmo_subdivide.cc`, the `pat->len == face->len`
test). The only patterns registered are the four-sided ones and `tri_1edge` / `tri_3edge`. A face with no match
falls through to `if (!pat) { continue; }` - its edges are still cut, and nothing is added inside it.

Measured, ours: cylinder cap (24 boundary vertices), face selected, 2 cuts - verts 50 -> 97, tris 96 -> 190,
faces stay 26. The border is cut and the cap stays one face. Blender does the same thing for the same reason, so
there is nothing to fix here and the audit entry should say so.

## Subdivide with exactly two edges split in a face: the cut across is missing

The one real gap in that path. Blender's four-sided two-edge patterns all carry `seledges = {1, 1, 0, 0}`
(`quad_2edge_path` 544, `quad_2edge_innervert` 588, `quad_2edge_fan` 621) - that is two **adjacent** edges, the
corner case, and our code already takes it. Two **opposite** edges of a quad match no pattern at all, so they
fall to the generic `fd->totedgesel == 2` branch (`bmo_subdivide.cc`, the `!pat && totesel == 2` block), which
walks the two split edges and connects them across the face with `numcuts` links. Ours cuts the two edges and
connects nothing, so the face keeps its shape and only gains points on its border.

Measured: cube, edge mode, the two opposite edges of the top face selected, 1 cut. Verts 8 -> 10, faces 6 -> 6,
tris 12 -> 16, euler 2, 0 open, 0 non-manifold - the top face became a 6-gon instead of two quads, and no edge
crosses it. Blender splits that face in two. Nothing is broken, but the cut a finger expects is simply absent,
which is the "silently did nothing" class.

Fixed the same night, in this same commit. A face carrying exactly two cut edges that do not share a corner is now split
at the two cut points, one link per cut, pairing the point nearest one end of the face with the point nearest the
other, and the link is recorded in `seams` the way the grid's lattice lines are - without that the two halves are
coplanar and the core merges them straight back into one face.

Measured, cube, the two opposite edges of the top face, 1 cut: verts 8 -> 10, edges 12 -> 15, faces 6 -> 7, tris
12 -> 16, euler 2, 0 open, 0 non-manifold, winding clean. Tris are 16 and not 14 because the two side faces that
carried the cut edges each gain a vertex, so each becomes a five-sided face at three triangles: 4 for the two new
top quads, 6 for the two sides, 4 for the two untouched sides, 2 for the bottom.

One more thing the same measurement turned up, not fixed: the adjacent-edge case (`quad_2edge_path`) builds its
two halves but does not record its chord in `seams`, so on a coplanar face the halves merge back and the face
count does not rise - the cut exists as triangles but not as an edge. Same one-line fix, different path.

## The adjacent-edge cut's chords are not recorded, and fixing that moves other counts

Measured while trying the one-line fix on the `quad_2edge_path` path: adding the chords to `seams` there does make
the cut real, and it also changes every face count the one-cut-edge path produces, because those chords had been
merging back too. With the fix in place, the opposite-edge cube case goes from 7 faces to 11 and edges 15 to 19
(verts 10, tris 16, euler 2, 0 open, 0 non-manifold either way), and a single cut on one edge of a face now gives
three faces where it gave one - which is what `quad_1edge_split` actually does, since for an odd count it connects
the middle point to both corners.

That is the right behaviour, but it moves numbers that earlier reports were built on, so it does not belong in a
one-line commit at the end of a session. The change was made, measured, and reverted; the tree is back to the state
the opposite-edge commit left. The next piece is that seam fix, with the one-cut-edge counts re-measured and
reported as a change, not slipped in.

## A surface: the connected run of faces whose shared edges bend less than the threshold

Blender's nearest thing is "Select Linked Flat Faces" (`editmesh_select.cc`,
`edbm_select_linked_flat_faces_exec` 5693): a stack walk from each selected face, pushing every neighbour
whose normal is within the limit **of the face on top of the stack**, and its `sharpness` property defaults
to 1 degree. Ours is the same walk (`surfaceFaces` in `md-edit.js`), with the limit as a number in the shared
field (`surfang`, default 30 degrees) so it is one thing to drag.

Measured at 30 degrees, one face tapped per shape, surface size in faces:

| shape | faces | a flat face | a side face | a cap | at 5 degrees |
|---|---|---|---|---|---|
| cube | 6 | 1 | 1 | - | 1 |
| cylinder | 26 | - | **24** (the whole side) | 1 | 1 |
| sphere | 338 | 338 (the whole sphere) | - | - | 1 |
| torus | 384 | 128 (one ring run) | - | - | 1 |
| prism | 5 | 1 | 1 | 1 | 1 |
| plane | 1 | 1 | - | - | 1 |

The cylinder is the case that matters: the side comes back as one thing of 24 faces while both caps stay
separate, because the cap-to-side bend is 90 degrees. The prism's side faces stay separate at 30 degrees
because an equilateral prism bends 60 between them - a hard corner, which is what should stop a surface.

Tapping behaves the way the brief asks: the first tap on the cylinder's side selects all 24 and the readout
says `سطح · 24 وش`, a second tap on the same place steps down to `أوش 1`, so a face inside a surface is never
out of reach. Dragging the field re-cuts the same surface live.

### The beveled cube case cannot be done with an angle alone, and the numbers say why

A one-segment chamfer on a cube bends **45 degrees to the flat beside it** and **60 degrees to the chamfer next
to it** around a corner. Any threshold that joins the chamfer's own pieces to each other (above 60) also
swallows the flats (45), and any threshold that keeps the flats out (below 45) also splits the chamfer into
four separate faces. Measured: at 30 degrees all 10 faces of a chamfered cube are their own surface; at 70 the
whole cube is one surface. A rounded chamfer is worse, not better - with N segments the band's internal bend is
45/N and its bend to the flat is 45/(2N), so the band always merges with the flat before it merges with itself.

So "the chamfer is its own surface and the flat faces are not" needs a second signal, not a different number:
either a sharp-edge mark the user sets (Blender's answer) or a rule that prefers the tightest run. The angle
alone gives the honest result, which is that a chamfered cube has ten surfaces at 30 and one at 70.

### Found while testing the surface on a real tool: extruding a closed band tore it

Surface selection is only useful if the tools take it, so: cylinder, side selected as one surface (24 faces),
extrude. Faces 26 -> 28, verts 50 -> 98, euler **-2**, **16 boundary edges** - the band tore instead of
extending. Not new: `extrudeSel` already did that with 24 faces selected by hand.

The cause is the region normal. It is the area-weighted average of the selected faces' normals, and a closed
band's normals cancel out to zero. Blender's `extrude_face_region` translates along that average, so on a band
it moves nothing; our code fell back to the first face's normal, which shears the whole ring along one side and
tears it.

Fixed: the average is now kept even when it is zero, and a zero average refuses the op with a tip
(`سطح مقفول · استخدم سحب فردي`) instead of quietly doing nothing or quietly tearing. Measured after: the mesh is
untouched (verts 50, edges 72, faces 26, euler 2, 0 open, 0 non-manifold) and the call returns false. The chain
gate is green on all six shapes.

What that leaves is a decision, not a defect: on a closed band the honest region extrude does nothing, and the
useful move under a finger is probably "along normals" (the band grows outward). That changes what the سحب +
button means on a surface, so it is Karim's call, not something to switch silently.

## سحب + on a closed band: growing it outward is not a fallback, it is a piece of work

Karim's answer is that a closed surface should grow outward instead of being refused, so the refusal was turned
into a fallback to the along-normals path. It runs, and the numbers are clean - cylinder, side selected as one
surface of 24 faces, extrude: verts 50 -> 98, edges 72 -> 166, faces 26 -> 72, tris 96 -> 192, euler 2, 0 open,
0 non-manifold, winding clean - but the shape is wrong on screen: the band flares up and down into a barrel
because every vertex on the two cap rings carries the cap faces in its vertex normal, so it leaves at 45 degrees
instead of straight out. The caps stay where they were and the walls lean away from them.

That is not something to slip in behind a fallback. A band that grows evenly needs the ring vertices moved along
the band's own direction (radial, from the axis of the run) rather than the mesh vertex normal, which is a
different normal to compute and a different wall to build. The fallback was reverted; the refusal from
`8e08883` is what ships until that is built properly.

## The sharp mark: an edge the user marks as a surface boundary

Karim's override, and the thing that actually delivers the chamfer case. `حد السطح` in the bar takes the edges
the user marked - the selected edges in edge mode, or the boundary of the selected faces in face mode - and
stores them on the object in world space (`userData.edSurf`), the same shape as `edSeams`, so they survive a
rebuild and a re-entry. `surfaceFaces` stops at a marked edge before it even looks at the angle. Pressing it
again on an already-marked selection clears the marks.

Measured on a chamfered cube (top face's four edges beveled, one segment), 8 boundary edges marked:

| threshold | chamfer band | top flat | side flat |
|---|---|---|---|
| 30 | 1 | 1 | 1 |
| 70 | **4** (the whole band) | 1 | 1 |

At 70 with the marks the chamfer is one surface of four faces and both flats stay single faces - the case that
was impossible with the angle alone. The angle decides the default; the mark decides the exception.

### The "tightest run" default: no rule I can write produces it, and the numbers say why

On a chamfered cube the chamfer bends 45 degrees to the flat beside it and 60 to the chamfer next to it. A walk
that joins anything below the threshold has to pick one number: above 60 the flats come in too (45 < 60), below
45 the band splits into four. "Prefer the tightest run" cannot rescue it either, in any reading I can make
concrete:

- tightest = smallest internal bend: the flat-plus-chamfers run bends 45, the band bends 60, so the tightest is
  the one that includes the flats - the opposite of what is wanted;
- tightest = fewest faces: the answer is a single face, so the band never forms;
- follow the smallest bend first: from a chamfer that is 45, straight into the flat, and the walk spreads from
  there.

So the mark is not a fallback for an awkward case; for a chamfer it is the only mechanism. The default stays the
angle (30), and the plane and the sphere are untouched by any of this: a plane's run is its whole face and a
sphere's is the whole sphere at 30, measured again after the mark went in.

## Band grow, second attempt: the ring is right, the caps are not

The radial normal was the right fix for the flare: taking only the selected faces around each ring vertex
(not the caps) leaves a radial direction, and the band then grows evenly - measured radius 1.597 -> 1.698 at
scale 0.5, which is the step the tool asks for, instead of the 45-degree flare the mesh vertex normal gave.

But the caps are dragged with it: the picture shows the top cap pulled in and up into a tent over the new ring,
so the result is wrong in a different place. The walls are built from the original ring to the new one while the
cap's own triangles are re-emitted against the moved ring - the cap has to stay on the original ring and the wall
has to bridge to the new one, and that is the rebuild to get right.

Reverted again. Two attempts, two different failures, both recorded with numbers; the refusal from `8e08883` is
what ships. The next attempt starts at the cap, not at the normal.

## The adjacent-edge chords are seams now, and the face counts move (this is the change, not a bug)

The `quad_2edge_path` pieces and the `quad_1edge` chords were built but never recorded in `seams`, so on a
coplanar face the pieces merged straight back and the cut existed as triangles but not as an edge. Fixed: every
chord is now added to `seams` and to `edSeams`, the way the grid's lattice lines are.

Measured after, all four cases clean (euler 2, 0 open, 0 non-manifold, winding consistent):

| case | faces before | faces after |
|---|---|---|
| cube, one face selected, 2 cuts (grid fill) | 14 | 14 (no change) |
| cube, two opposite edges, 1 cut | 7 | **8** |
| cube, two adjacent edges, 1 cut | 6 | **9** |
| cylinder, cap face selected, 2 cuts | 26 | **73** |

The cylinder is the one to look at: every edge of the cap is cut, so each of the 24 side faces has exactly one
cut edge on its border and Blender's `quad_1edge` splits it into three. Before this the pieces merged back and
the side stayed 24 flat faces. 73 is what Blender produces for the same operation; the old 26 was the merging
bug wearing a smaller number.

## Band grow, third attempt: the caps were never dragging

The two failures before this were the same mistake read twice: the mesh vertex normal, then the rebuild. The
rebuild was already right - the wall's foot is the original vertex and the cap keeps the original ring, so the
cap stays put and the wall bridges out to the new one. What made it look like a tent was the camera: a band
growing from a radius of 1.6 by a step of 0.2, seen from a low angle at close range, with the old cap rings still
drawn as points inside the new outline.

The piece that was actually missing is the normal, and it is the one from attempt two: on a closed band only the
band's own faces count around each ring vertex, so every vertex of the ring leaves radially instead of at the
45 degrees the caps pull it to. With that in place:

- cylinder, side selected as one surface (24 faces), سحب +: verts 50 -> 98, edges 72 -> 166, faces 26 -> 72,
  tris 96 -> 192, euler 2, 0 open, 0 non-manifold, winding consistent.
- the band grows outward by the step the tool asks for and the two caps stay at their original radius, joined by
  a flat ring at each end - a top hat, which is what extruding a band along its normals means.

The refusal stays for the case where the region direction cancels AND the along-normals path cannot produce a
direction either; it should not be the normal outcome any more.

### The band fallback across the whole shape set

سحب + on the largest surface each shape has at 30 degrees, then the mesh checked (`bandsweep.js`):

| shape | faces in the surface | verts | faces | tris | euler | open | non-manifold | winding |
|---|---|---|---|---|---|---|---|---|
| cube | 1 | 8 -> 12 | 6 -> 10 | 20 | 2 | 0 | 0 | clean |
| cylinder | 24 (the side) | 50 -> 98 | 26 -> 72 | 192 | 2 | 0 | 0 | clean |
| sphere | 338 (all of it) | 362 -> 360 | 338 | 716 | 2 | 0 | 0 | clean |
| torus | 128 (one ring run) | 384 -> 448 | 384 -> 436 | 896 | **0** | 0 | 0 | clean |
| prism | 1 | 8 -> 12 | 5 -> 7 | 20 | 2 | 0 | 0 | clean |
| plane | 1 | 4 -> 8 | 1 -> 5 | 10 | 1 | 4 | 0 | clean |

The torus coming back at euler 0 is the check that the fallback is not just closing things blindly: a ring run
on a torus is a tube, and a tube is genus 1, so euler 0 is the right answer there while every closed shape gives
2 and the open plane gives 1 with its four boundary edges. The sphere is the extreme of the same path - every
face selected, the region normal cancels exactly as a band's does, and it inflates evenly.

## Karim's six-step tip, run in kk-capture (12-segment cylinder, panels-detach)

Target: the tip image (cylinder, delete the cap fan, close the hole with Grid/Patch, Iron,
Bevel Mode Solid, subdivision surface). One fresh 12-segment cylinder per step, page reloaded
between steps so no step inherits another's damage. Numbers are `edApi.state()` plus the
index checksum (verts, euler, boundary, non-manifold).

| step | what the tip does | what we ran | verdict | numbers |
|---|---|---|---|---|
| 1 | cylinder, 12 rotation segments | `mdSegApply(12)` on أسطوانة | works | V26 E36 F14 T48, euler 2, boundary 0, non-manifold 0, 12 sides |
| 2 | slide the cap edges, delete the fan | delete the top cap face | works (the fan is one face here) | F 14→13, T 48→36, V 26→25 (the fan's centre vertex goes with it), boundary 12, euler 1 |
| 2b | slide an edge along its neighbours (Blender GG) | no op: only `loopslide` (slides a new loop cut), `extrudeslide`, `insetslide` | does not exist | API has no plain edge slide |
| 3 | close the hole, Grid / Patch | `bridge` on the 12-edge rim; scan for a fill op | fails | bridge → false, alert "محتاج سلسلتين بس، لقيت 1"; no key matching fill/grid/patch/hole/addFace; state unchanged (boundary 12, euler 1) |
| 4 | Iron (LoopTools: flatten a selection onto its plane) | scan for a flatten op | does not exist | no key matching flat/iron/planar/align/straight |
| 5 | Bevel, Mode: Solid | select all 36 edges, `bevel`, width 0.03 | works | V 26→96, E 36→120, F 14→26, T 48→188, euler 2, boundary 0, non-manifold 0 |
| 5b | bevel an open boundary loop (Blender allows it) | the 12 edges of the deleted cap's rim | declined, silently | `bevel` → false, no alert, state unchanged |
| 6 | subdivision surface (Catmull-Clark modifier) | `subdivide` on all 14 faces | does not exist; nearest is a cut | V 26→72, F 14→50, T 48→140, max radius still 0.5000 (silhouette still a 12-sided prism) |

So of the six: 1 and 5 work as the tip shows; 2 works as a deletion but the "slide" half has no
equivalent; 3, 4 and 6 do not exist here. The nearest thing to 6 (`subdivide`) only cuts: it adds
140 tris and moves no vertex off the original surface, where Catmull-Clark would pull the
silhouette inward and round the 12-gon.

## قفل (fill): closing an open boundary loop — targets written before the run

Blender's op is `edgeloop_fill` (bmo_fill_edgeloop.cc: verts == edges, every vertex on exactly two
selected edges, each ring becomes one n-gon, skip if the face already exists) with `holes_fill`
(bmo_fill_holes.cc) as the boundary-edge version. Ours takes the selected boundary ring and makes
one n-gon, winding decided by the faces already on the rim.

Targets to hit, measured before the code is trusted:

| case | target |
|---|---|
| 12-segment cylinder, top cap deleted, rim filled | V25 E36 F14 T46, euler 2, boundary 0, non-manifold 0 (was T36, euler 1, boundary 12) |
| cube, one face deleted, rim filled | V8 E12 F6 T12, euler 2, boundary 0 |
| an intact cylinder's top rim (a face already uses those verts) | refused, nothing changes: "الخرم مقفول أصلاً" |
| an open chain of edges, not a ring | refused: "الحلقة مش مقفولة" |

### Measured after the run

| case | result |
|---|---|
| cylinder, cap deleted, rim filled | V25 E36 F14 T46, euler 2, boundary 0, non-manifold 0, winding consistent — target hit |
| cube, face deleted, rim filled | V8 E12 F6 T12, euler 2, boundary 0 — target hit |
| refill the closed top | refused, "الخرم مقفول أصلاً", nothing changes |
| an open chain | refused, "الحلقة مش مقفولة: 5 ضلع و 10 راس" |
| full chain gate (sweep4, six shapes, flag off vs on) | green after the commitMesh change |

Two defects the picture caught that the counts did not:

1. The first version left the top looking open. The mesh was closed (euler 2, boundary 0) and the lid was in
   the buffer, but its corners merged with the rim vertices, so it inherited their sideways normals and
   shaded like a piece of the wall. Fixed by giving the polygon its own normal (Newell over the ring) and
   letting commitMesh keep per-corner normals for a triangle that brings them (`n3`, and such a corner no
   longer merges with a neighbour's).
2. The new face was selected by the tail of the index buffer, but commitMesh regroups triangles by
   material, so the tail was the bottom cap and the highlight landed on the wrong face. The fill now
   selects the face whose ring is the ring it just made.

## The 15-panel car progression, run in the app

Panels 1-4 build, panel 5 fails, panels 6-14 not run, panel 15 depends on 5.

| panel | move | verdict | numbers |
|---|---|---|---|
| 1 | box made a slab | works | V8 E12 F6, euler 2 |
| 2 | subdivide into a grid, twice | works, repeatable | V98 F54, euler 2 / boundary 0 / non-manifold 0 after every pass |
| 3 | extrude a block up from the top | works | V105 F58, block welded to the slab |
| 4 | subdivide the block | works | clean checksum |
| 5 | dome from the subdivision surface | fails | slab tears into spikes, block comes away as a blob |

Two causes, both in md-subd.js:

1. `meshFaces` merges coplanar neighbours into one polygon before subdividing (the `.9995` normal
   test), so every interior edge of a flat region is discarded and the cage's density buys nothing.
   A cube subdivided twice (96 quads) subsurfs to a blob with its widest point at 0.508 where the
   cage corner is 0.707, the same as a plain cube.
2. A coplanar face with a hole (the slab's top around the extruded block) has two boundary loops.
   The loop walk takes one (`cn` counts edges used once, then walks from the first), so the face is
   rebuilt as a polygon covering the hole and the surface tears.

The deeper point: the app stores triangles, so the polygon cage only exists in `core` during an edit
session (`core.loopOf`). A faithful subsurf needs that cage persisted on the object, otherwise
`meshFaces` has to reconstruct polygons from triangle adjacency and will keep collapsing flat regions.

## Persisting the polygon cage (Karim picked option 1) — targets before the run

commitMesh records the cage it writes: every triangle that came from a polygon keeps that polygon's
ring (local mesh space), and a triangle written on its own is its own ring. Stored on the mesh as
userData.edCage. md-subd's cageSurf reads it and hands it to Catmull-Clark; the triangle-merging path
stays as the fallback for meshes that were never through a commit.

Targets, to be checked on the page:

| case | before (merge path) | target (cage path) |
|---|---|---|
| cube, level 2 | blob, widest 0.455-0.508 | blob, same 0.455 — a cube's cage IS 6 quads |
| cube subdivided twice (96 quads), level 2 | blob, widest 0.508 (density lost) | stays near the cube: widest ≈ 0.70, the cage holds |
| slab with a block extruded on it, level 2 | slab tears into spikes, block floats | slab stays a slab, block domes, no tear |
| every other tool | — | unchanged: the full chain gate must stay green |

## Polygon cage persistence (subd, `36249b7` + kk-start-1)

The subdivision surface now smooths the polygon cage, not the triangle soup.
`writeBack` stamps `polyId`/`ring` on every triangle it emits; `commitMesh`
collects those rings into `m.userData.edCage={rings:[...]}`; `md-subd.js`
`cageSurf(m)` rebuilds a Catmull-Clark-ish surface from the rings and
`meshFaces` prefers it over the triangle mesh.

| case | before | after | verdict |
|---|---|---|---|
| cube, level 2 | maxR 0.455-0.508 (shrinks) | maxR 0.707 | holds |
| cube subdivided twice (96 quads), level 2 | maxR 0.455-0.508, density lost | maxR 0.707 | holds |
| slab + block, level 2 | spikes / tear | maxR 0.570, no tear | holds, shading fringe |

`cage2.js`: cage stores 24 quad rings, maxR 0.707, `subdApi.dbg` faces 6 at
level 1 = 48 quads. Full chain gate `sweep4.js` on six shapes (flag off vs on,
index checksum): all same.

Note: the page loads `models-data/kk-start-*.js`; `md-subd.js` is a duplicate
copy. Both carry the change.

Two shading fixes after this table:
- `buildFor` no longer transfers the nearest original vertex's normal onto the
  cage surface (07d151d). That transfer blotched a cube face (the nearest corner
  flips across the face). The cage keeps its own normals now.
- `commitMesh` reuses the previous cage ring for a triangle the op did not touch,
  and `doExtrude` stamps one ring per side wall. Before this, any op that rewrote
  one face dropped the whole mesh's cage to one ring per triangle: slab+block
  after an extrude was 201 rings of 3; it is 101 rings of 4 now, and the sawtooth
  along every original triangle edge is gone.

Measured after both: cube 24 rings of 4 / maxR 0.707; dense cube 96 rings of 4 /
maxR 0.707; slab+block 101 rings of 4 / maxR 0.570, topology unchanged
(V105 E156 F58 T206). Full chain gate green after each change.

## Subdivide hands its cells to the cage (12-08)

The subdivide op emitted its new cells as bare triangles, so the cage it left
behind was one ring per triangle and Catmull-Clark rippled along every cell
edge. Both lattice branches (the triangular lattice and the ear-clip fan) now
carry the cell's ring, and the whole ear-clipped face shares one ring.

Measured on the same build (P1-P4 of the car progression):

| step | rings before | rings after |
|---|---|---|
| subdivide 1 | 24 quads | 24 quads |
| subdivide 2 | 96 quads | 96 quads |
| extrude | 101 (100 quads + 1 octagon) | same |
| subdivide the block's 37 faces | 153 = 80 tris + 48 quads + 20x12 + 5x16 | 145 = 64 tris + 56 quads + 20x12 + 5x16 |

Mesh unchanged by the fix: 446 tris, 225 verts, euler 2, boundary 0,
non-manifold 0. Panel 5 drops 3082 -> 3010 surface verts and panel 7 5254 -> 5182.

Still not clean: panel 5 keeps the serrated fringe where the block meets the
slab and the hairs on the slab's bottom corners, and panel 7 keeps the radial
spikes on the column. So the subdivide ring is one cause removed, not the whole
cause. The three cage cases are unchanged by this commit (cube 24x4 / 0.707,
dense cube 96x4 / 0.707, slab+block 101 rings / 0.570), and the full chain gate
is green.

Open lead for the remaining fringe: the extrude leaves one octagon ring for the
block's cap (8 points, four of them mid-edge and collinear with the corners, all
at y 1.46). A ring with collinear corners gives zero-area quads at the first
Catmull-Clark step, which is the shape of the artefact at that join.

## Collinear ring points dropped before subdividing (12-08)

An extrude cap carries the edge mid-points of the face it came from, so the
block's cap ring is an octagon with four collinear corners. Catmull-Clark turns
a collinear corner into a zero-area quad at the first step. `cageSurf` now drops
a ring point that sits on the line between its neighbours (repeat while dropping
opens a new one), so the cap subdivides as the quad it is.

| case | before | after |
|---|---|---|
| panel 5 surface | 3010 verts / 5888 tris | 2321 / 4224 |
| panel 7 surface | 5182 / 9120 | 4722 / 8032 |
| cube, level 2 | 24 rings of 4, maxR 0.707 | unchanged |
| dense cube, level 2 | 96 rings of 4, maxR 0.707 | unchanged |
| slab+block, level 2 | 1634 verts, maxR 0.570 | 1626 verts, maxR 0.570 |

Panel 5 improved: the block now rounds cleanly and the serrated fringe at its
walls is gone. Still dirty: the slab keeps hairs and speckles on its bottom
corners, and panel 7's column is unchanged (radial fans down its walls).

Stopping the guessing here. To see the rest instead of guessing again, the app
needs a cage debug view: draw every stored ring as a closed line over the object,
one colour per ring, with the ring index on hover, plus a dump of the ring that
owns a picked face. The slab's bottom face and the column's walls are the two
rings to look at, and nothing in the current build shows them.

## Cage debug view (built)

`models-data/md-edit.js` ends with a self-contained IIFE that hangs a debug view on
`window.cageDbg`. It draws every ring stored on the mesh (`userData.edCage.rings`) as a
closed line over the object, one palette colour per ring plus a dot on each corner, and
a panel (`#cagedbg`, opened by the `وجوه` button at left/bottom 196px) listing every ring
with its colour, index, vertex count and flags: `تكرار` repeated vertex, `تقاطع`
self-crossing, `صفر` zero-length edge, `مسطح` straight (collinear) corner.

API: `on() off() toggle() isOn() rebuild() rings() pick(i) pickFace(fi) dump(i)`.
`rings()` returns `{i,n,rep,self,degen,col,area,dev,mat}` per ring. `pickFace(fi)` takes an
edit face index, collects every ring whose corners all lie on that face, and picks the
worst by `rep*3+self*3+degen*2+col` then by distance to the face centre. `on()` also clears
`selF/selE/selV`, because the selected mesh draws its own wireframe that hides the rings.
`edApi.vpos(i)` was added so a face can be mapped to its cage cells without going through
`edApi.pts()` (which depends on `selV` and returned every vertex).

### Measured on the car progression (P1-P4, 145 rings)

| measure | result |
| --- | --- |
| rings | 145: 64 of 3 verts, 56 of 4, 20 of 12, 5 of 16 |
| repeated vertex / self-crossing / zero-length edge | 0 of 145 |
| out-of-plane deviation | 0 on every ring (all planar) |
| 20 rings of 12 | 8 collinear corners, area 0.125 (four of them 0.478), 12 edges all 0.125 long |
| 5 rings of 16 | 12 collinear corners, area 0.25, 16 edges all 0.125 long |
| 8 quads with one collinear corner | e.g. edges 0.25 / 0.125 / 0.125 / 0.3536, area 0.0313: a right triangle stored with a redundant midpoint on one leg |
| slab bottom face -> `pickFace` | 4 cells of 3 verts, no flags |
| column wall -> `pickFace` | 4 cells of 3 verts, no flags |

So the cage is geometrically clean: nothing repeats a vertex, nothing folds, every ring is
planar and every edge on the split rings is the same length. The oversized rings are plain
rectangles whose edges were split by their neighbours, and the eight odd quads are
triangles carrying one extra midpoint. The remaining fringe on the slab's bottom corners
and the fans down the column walls are not bad rings: the faces they own are built from
3-vertex cells, so the defect is in how the fill triangulates a ring with split edges.

## Subdivision surface: the cage is closed again

The debug view showed the cage itself was clean, so the hairs on panel 5 had to come from the surface
built on it. Measured on the car build at subd level 2: 784 edges used by only one triangle, 778 of them
with no partner within 1e-3. Four separate faults in `cageSurf`/`levelsOf`/`buildFor` (`models-data/kk-start-1.js`,
the copy the page loads, and `models-data/md-subd.js`):

| fault | measured |
| --- | --- |
| the collinear-point drop ran per ring, so a point was dropped from one cell and kept by the cell across the edge | 148 cage edges that only one face touched, and the surface opened along every one |
| the cage was split into one surface per material index, each with its own vertex set | 64 open edges at level 1, all on a material border of the same mesh |
| `buildFor` welded by a rounded string (`toFixed(5)`), so two corners either side of a rounding boundary stayed separate | hairline cracks between quads that looked joined |
| the single-surface rewrite gave every face its own id space | every edge used once (found by the 544-vertex count on 145 faces) |

The fix: one weld rule for the whole pipeline (`weldAt`, snaps to a 1e-4 grid and checks the 26 cells
around it), the flat-point drop is global (a point goes only when every face that uses it sees it as
flat, and then it goes from all of them), and one surface with the material kept on each face.

Result on the same build: cage 145 faces / 129 verts / 272 edges, every edge used by exactly 2 faces;
level 1 is 544 quads with every edge used twice; level 2 is 4352 triangles with **0 open edges**
(was 784). Panel 5 renders clean: no hairs, no speckles.

Still open: panels 7 and 15 carry 120 open edges. After panel 6's extrude the cage is 162 faces in **two
components (124 + 38)** with 20 edges owned by one face, so the extruded patch never joins the body's
rings and the surface cannot close there. The render shows it plainly: a detached tower over a detached
tray. That is the extrude's ring writing, not the subdivision.

## Extrude: the cage stays one piece

Panel 7's 120 open edges were not the subdivision. After panel 6's extrude the cage was 162 faces in
two components (124 + 38) with 20 edges only one face touched, and the render showed a detached tower
over a detached tray. Measured on the extrude step alone: 32 open edges in the mesh itself and in the
cage, two components. Two faults in `doExtrude` (`models-data/md-edit.js`):

| fault | measured |
| --- | --- |
| the extrude kept the snapshot it took before the *previous* extrude, so the next drag restored the mesh from before it and replayed the earlier selection | the second extrude in a session silently threw the first one away; the harness's panel 6 was re-extruding panel 3's patch 2.24 up instead of the two faces it had selected |
| the cap was built from `core.loopOf(fi)`, one ring of the face, while every triangle of the face was dropped | a face with a hole - the collar an extrude leaves round its raised part - lost its other half: 32 open edges round the top plane, the moved piece in its own component |

The fix: every gesture takes its own snapshot (the pointerdown handler always starts a fresh extrude,
and `extrudeSel` always re-snapshots), and the cap walks the face's own boundary. One ring keeps the
single-polygon cap it had; a face with several rings is capped by its own triangles with the points
moved, which cannot leave a hole because the boundary edges are the same ones the walls were built on.

Measured, same build:

| step | mesh open edges | cage open edges | cage components |
| --- | --- | --- | --- |
| after the panel 3 extrude | 0 | 0 | 1 |
| after the panel 6 extrude, before | 32 | 32 | 2 |
| after the panel 6 extrude, now | 0 | 0 | 1 |

Full 15-panel chain, open edges per object: panel 5 **0**, panel 7 **0**, everything else 0.

## Still open: the bevel

The panel-6 arch step also bevels the rim of the extruded faces, and that op opens the mesh on its own.
With the bevel in the chain panels 7 and 15 carry 168 open edges; without it, 0. It is independent of
the extrude and of the width: a plain subdivided cube with one eight-edge loop beveled comes out with
6 open edges at two of the loop's corners, and the same 6 for any width (the width argument the caller
passes is not read; the offset comes from the mean edge length). The render shows it: the collar's four
walls no longer meet at the corners. The corner patch at those two vertices is built (eight rings, none
missing), so the missing piece is one triangle per corner, between the patch's ring and the strips.

## Bevel: one corner bug fixed, the collar still tears

The corner patch of a beveled vertex is a ring walked from the strip ends and the points each face
kept. When the walk reached its next column through the face fallback instead of an exact end match,
it dropped the column's near point - it assumed the ring already ended there, because that point is on
the same face, while the ring actually ended at another of the face's points. The patch then came out
with two points, nothing was written for it, and the surface kept a triangular hole.

Measured on a plain subdivided cube with one eight-edge loop beveled: 6 open edges at two corners
before, **0** after. The car's collar is unchanged at 32, so there is a second cause there:

- all 32 beveled edges report two faces and both are rebuilt, 32 strips are built, 24 corner patches,
  10 faces rebuilt (182 triangles skipped, 182 in those faces);
- the triangles left open are the collar's wall triangles from the extrude, which are still the
  originals: their face was not among the rebuilt ten, yet every beveled edge says both of its faces
  were. So the layer's idea of which face a triangle belongs to does not match the triangles the
  bevel skips, and a face whose outline holds a beveled edge can be rebuilt while its own triangles
  are left in place.
- the older non-VM path tears the same collar (160 open edges instead of 168), so this is not the
  VM port alone.

Next: the face-to-triangle bookkeeping in the layer (`core.F[fi].t` versus the outline `loopOf`
walks), which is the same "share by index" step the plan already lists first.

## Subdivision surface: the cage is closed again

The debug view showed the cage itself was clean, so the hairs on panel 5 had to come from the surface
built on it. Measured on the car build at subd level 2: 784 edges used by only one triangle, 778 of them
with no partner within 1e-3. Four separate faults in `cageSurf`/`levelsOf`/`buildFor` (`models-data/kk-start-1.js`,
the copy the page loads, and `models-data/md-subd.js`):

| fault | measured |
| --- | --- |
| the collinear-point drop ran per ring, so a point was dropped from one cell and kept by the cell across the edge | 148 cage edges that only one face touched, and the surface opened along every one |
| the cage was split into one surface per material index, each with its own vertex set | 64 open edges at level 1, all on a material border of the same mesh |
| `buildFor` welded by a rounded string (`toFixed(5)`), so two corners either side of a rounding boundary stayed separate | hairline cracks between quads that looked joined |
| the single-surface rewrite gave every face its own id space | every edge used once (found by the 544-vertex count on 145 faces) |

The fix: one weld rule for the whole pipeline (`weldAt`, snaps to a 1e-4 grid and checks the 26 cells
around it), the flat-point drop is global (a point goes only when every face that uses it sees it as
flat, and then it goes from all of them), and one surface with the material kept on each face.

Result on the same build: cage 145 faces / 129 verts / 272 edges, every edge used by exactly 2 faces;
level 1 is 544 quads with every edge used twice; level 2 is 4352 triangles with **0 open edges**
(was 784). Panel 5 renders clean: no hairs, no speckles.

Still open: panels 7 and 15 carry 120 open edges. After panel 6's extrude the cage is 162 faces in **two
components (124 + 38)** with 20 edges owned by one face, so the extruded patch never joins the body's
rings and the surface cannot close there. The render shows it plainly: a detached tower over a detached
tray. That is the extrude's ring writing, not the subdivision.

## Extrude: the cage stays one piece

Panel 7's 120 open edges were not the subdivision. After panel 6's extrude the cage was 162 faces in
two components (124 + 38) with 20 edges only one face touched, and the render showed a detached tower
over a detached tray. Measured on the extrude step alone: 32 open edges in the mesh itself and in the
cage, two components. Two faults in `doExtrude` (`models-data/md-edit.js`):

| fault | measured |
| --- | --- |
| the extrude kept the snapshot it took before the *previous* extrude, so the next drag restored the mesh from before it and replayed the earlier selection | the second extrude in a session silently threw the first one away; the harness's panel 6 was re-extruding panel 3's patch 2.24 up instead of the two faces it had selected |
| the cap was built from `core.loopOf(fi)`, one ring of the face, while every triangle of the face was dropped | a face with a hole - the collar an extrude leaves round its raised part - lost its other half: 32 open edges round the top plane, the moved piece in its own component |

The fix: every gesture takes its own snapshot (the pointerdown handler always starts a fresh extrude,
and `extrudeSel` always re-snapshots), and the cap walks the face's own boundary. One ring keeps the
single-polygon cap it had; a face with several rings is capped by its own triangles with the points
moved, which cannot leave a hole because the boundary edges are the same ones the walls were built on.

Measured, same build:

| step | mesh open edges | cage open edges | cage components |
| --- | --- | --- | --- |
| after the panel 3 extrude | 0 | 0 | 1 |
| after the panel 6 extrude, before | 32 | 32 | 2 |
| after the panel 6 extrude, now | 0 | 0 | 1 |

Full 15-panel chain, open edges per object: panel 5 **0**, panel 7 **0**, everything else 0.

## Still open: the bevel

The panel-6 arch step also bevels the rim of the extruded faces, and that op opens the mesh on its own.
With the bevel in the chain panels 7 and 15 carry 168 open edges; without it, 0. It is independent of
the extrude and of the width: a plain subdivided cube with one eight-edge loop beveled comes out with
6 open edges at two of the loop's corners, and the same 6 for any width (the width argument the caller
passes is not read; the offset comes from the mean edge length). The render shows it: the collar's four
walls no longer meet at the corners. The corner patch at those two vertices is built (eight rings, none
missing), so the missing piece is one triangle per corner, between the patch's ring and the strips.

## Bevel: one corner bug fixed, the collar still tears

The corner patch of a beveled vertex is a ring walked from the strip ends and the points each face
kept. When the walk reached its next column through the face fallback instead of an exact end match,
it dropped the column's near point - it assumed the ring already ended there, because that point is on
the same face, while the ring actually ended at another of the face's points. The patch then came out
with two points, nothing was written for it, and the surface kept a triangular hole.

Measured on a plain subdivided cube with one eight-edge loop beveled: 6 open edges at two corners
before, **0** after. The car's collar is unchanged at 32, so there is a second cause there:

- all 32 beveled edges report two faces and both are rebuilt, 32 strips are built, 24 corner patches,
  10 faces rebuilt (182 triangles skipped, 182 in those faces);
- the triangles left open are the collar's wall triangles from the extrude, which are still the
  originals: their face was not among the rebuilt ten, yet every beveled edge says both of its faces
  were. So the layer's idea of which face a triangle belongs to does not match the triangles the
  bevel skips, and a face whose outline holds a beveled edge can be rebuilt while its own triangles
  are left in place.
- the older non-VM path tears the same collar (160 open edges instead of 168), so this is not the
  VM port alone.

Next: the face-to-triangle bookkeeping in the layer (`core.F[fi].t` versus the outline `loopOf`
walks), which is the same "share by index" step the plan already lists first.

## 05:35 - the layer's rings, and the collar closes (781edd8)

The collar's tear was the layer answering with one boundary ring per face. `buildCore`'s face is a
coplanar patch, and the collar an extrude leaves round its raised part is an annulus: two boundary
rings, 64 triangles behind a 16-corner outline. `loopOf` can only walk one of them, so a rebuild read
the outer ring, covered the hole, and re-emitted the whole face as one flat fan - its walls and
interior dropped, the chamfer strips left with nothing to close against.

What changed:
- `loopsOf(fi)` in `buildCore`: every boundary ring of a face, walked the same way `loopOf` walks one
  and kept on the face beside it.
- the bevel reads all of a face's rings (`loops`, `cenF`, `fv`, `loopAt`, `facePts`/`faceRings`), and
  a face with two rings is rebuilt as a band: both rings ordered by angle about the band's centre,
  then walked together one point at a time. Every collar edge stays an edge the strips and the walls
  also hold, and no edge jumps over a point. A face with more than two rings goes in as one polygon
  plus its holes (`triPolyHoles`), bridged the way `triRegion` bridges; no face in this model reaches
  that path yet.
- `writeBack` carries `rings` (one per boundary) and `commitMesh` stores one cage ring per boundary,
  so the cage holds the collar's opening open instead of capping it.
- `commitMesh` no longer reuses a stored ring once the tool has moved one of its points, and splits a
  cage edge at any cage point lying on it, which closed the last 10 cage seams on the raised part's
  vertical corners (the collar's corner lines carried three overlapping segmentations:
  0.25-1.101262, 0.25-0.728441, 0.489221-1.101262 in world y).

Measured (`car60.js`, `car110.js`, `car66.js`, `car64.js`), open edges, subd level 2 unless said:
- 15-panel chain with the bevel step: panel 7 168 -> 0, panel 15 168 -> 0, panel 5 0.
- bevel step alone on panel 6: mesh 168 -> 0, cage 10 -> 0; extrude step before it 0.
- plain subdivided cube with one 8-edge loop beveled: 0.

Next: the plan's step 2, the in-memory osh layer, then the tools one by one behind a flag.

## 05:39 - the ripple on the same shot, measured

collar-chain.png at subd level 2 shows a shallow wave on the base's side faces. Measured, not guessed:
- real geometry, not shading: the x- face carries points at -0.4897, -0.4906, -0.4912, -0.4928,
  -0.4968 ... where a flat face holds one value; spread 0.008 on a 1-unit cube;
- the middle of the front face is exactly flat (39 points, all 0.5000), so the wave sits in the bands
  next to the rounded rims;
- NOT point spacing: every edge of the 12-gons and 16-gons is 0.125, perfectly even.
The cage at the bevel step is 378 rings: 276 triangles, 82 quads, 4 pentagons, 12 twelve-gons,
4 sixteen-gons. 168 of the triangles are written solo by the extrude and the bevel (a side wall and a
chamfer strip go in as two triangles), and a rebuilt face becomes one n-gon over its outline, which
fans from its centre instead of keeping the quad grid it had.

Tried and reverted: merging coplanar cage triangles into quads in `cageSurf` (both copies). It took
level 2 from 0 open edges to 422, so the merge as written breaks the cage. `git checkout`, tree clean.

Next: write an extrude's side wall and a bevel's chamfer strip as quads instead of two triangles; if
that is not enough, rebuild a face from its own triangles (interior points unmoved, boundary points
moved) instead of one n-gon over the outline.

## 05:42 - the ripple is in the subdivision itself, not in the tools

Chamfer strips now go in as one four-cornered ring instead of two triangles (the extrude's side wall
already carried a four-point cage ring - `md-edit.js` line ~1584). Measured after: the wobble is
unchanged, all open-edge counts still 0 (panels 5/7/15, bevel alone on 6, plain cube).

Where the wobble really comes from, measured:
- identical numbers with the bevel, without the bevel, and with no extrude at all;
- a plain subdivided cube (subdivide tool twice, then subd level 2) dips to 0.4936 inside a flat face
  that should sit at 0.5000 - 171 points across the face, many distinct values;
- that cube's cage is 96 quads, every one exactly 0.25 x 0.25, no creases (`edCreases` empty, so
  `creaseFn` returns null);
- the raw cube (one quad per face, same subd level) is clean: two distinct values per face,
  -0.4922 and -0.5000.
A regular, flat, valence-4 interior must stay flat under Catmull-Clark, so the dip is made by the
subdivision rule in `levelsOf` (md-subd.js / kk-start-*.js), not by any tool.

Next: read the vertex rule in `levelsOf` against Blender's `subdiv_ccg`, on this plain subdivided
cube as the test (cage 96 uniform quads, target: every interior point at 0.5000).

## keep faces as their own cells (attempt 2, from the face's own triangles)
Built: cellsOf(fi,m,rec) pairs each quad's two core triangles back into its quad, inserts this op's cut
points on each cell edge, falls back to the n-gon ring when a face has no triangles on that mesh.
poly()/writeBack() carry the cells as the polygon's rings (mesh unchanged, one polygon per keep face).
Also fixed: cellOf's cut-point insertion compared world-space cut points against mesh-local ring points,
so on a scaled object it never inserted anything (now converted through rec.inv before the test).
A/B: plain 481/19/3 tilts/0.04534/cage 96 quads. toponly 489 verts / 42 depths / 3 tilts / 0.04534 /
cage 79 four + 10 five + 1 six. Panel 5: 0 open, 5216 tris. Panel 7: 128 open. Unshippable as it stands.
Diagnosis (measured, both trees, same chain):
- cage at P4 in this variant: 167 rings, 0 edges used by one ring, 0 used by three -> proper closed manifold
- cage after the P6 extrude: 317 rings, 40 edges used by exactly one ring, 50 used by three, all on x=+-0.5
  example: edge (0.5,0.25,0.5)-(0.5,0.25,0.375) is in ring 10 (4 pts), ring 38 (7 pts, a keep cell with an
  inserted cut point) and ring 40 (3 pts)
- committed tree at the same step: 171 rings, 0 and 0 -> clean
- ringFor at P6: 600 ok, noRing 0, multi 0, dead 0 -> the lookup is not the fault
- those 40 boundary edges are the cracks: 160 open edges at level 2, all in that region
Cause: the extrude writes its own collar/cap rings for the faces it rewrites while the keep cells for the
same area stay in the cage, so two ring sets cover one area. Next: drop the keep cells for any face an op
rewrites and keep them only where the mesh is untouched, so exactly one ring set covers each area. The
A/B (489/42 vs plain 481/19) is a second, separate gap to close before the gate passes.
Variant saved at /tmp/md-edit.owncells2; tree reverted to 3a85228.

## one ring set per area (attempt 3)
Added: commitMesh's cage assembly, for a triangle with no ring of its own, adopts the smallest existing
cell it sits in (ringFor on its own corners) instead of pushing its bare three corners. Cage-only.
Measured on the panel-6 chain, per commit:
- after P4 (both variants): 167 rings, 0 edges used once, 0 used three times - a closed manifold cage
- level-2 round trip up/down: cage unchanged, still 0 and 0
- after the extrude commit: 317 rings, 40 edges used once, 50 used three times. The slide commit and the
  exit change nothing, so the extrude's single commit is what creates it
- the committed tree at the same step: 171 rings, 0 and 0
Provenance of one edge, (0.5,0.25,0.5)-(0.5,0.25,0.375), measured by tagging each cage ring with the id it
was written under:
- at P4 the edge is in ring 10 (4 points, from polygon 26) and ring 24 (7 points, from polygon 74): two,
  which is what a closed cage should have
- after the extrude it is in ring 10 ('c10', preserved), ring 38 ('c24', the same 7-point keep cell,
  preserved) and ring 40 ('tri', a triangle written with no ring)
So the intruder is a triangle the extrude writes with no ring at all, and its other two edges are the 40
edges used once, i.e. the holes the level-2 surface opens along (128 open edges on panel 7).
Open question for the next measurement: with the adopt change in place ringFor reports 232 reused and zero
misses, zero ambiguous, zero stale at that same commit, yet a 'tri' ring still appears - so the adopt path
either is not reached for that triangle or the counters do not cover the path that pushes it. Instrument
the cage assembly inside the extrude commit and log the provenance of one 'tri' ring before changing more.
State: models-data/md-edit.js reverted to 3a85228, tree clean, main/origin 9bee949, nothing pushed.
Variants saved at /tmp/md-edit.owncells2 (no adopt) and /tmp/md-edit.owncells3 (with adopt).

## attempt 4: adopt the cell the commit itself wrote, plus a post-pass
Two more tries, both reverted:
- adopt: a triangle with no ring takes the smallest existing cell (ringFor on its own corners). Measured:
  the branch runs 136 times at the extrude commit and every one of them still ends as a bare triangle,
  while ringFor at that same commit reports 232 successes and zero missing / zero ambiguous / zero stale.
  So the cells a written triangle could adopt are not in the pool it is looking at (prevCage only), which
  is the thing to change next: let the pool be the rings this commit has already written as well.
- a global post-pass dropping a bare triangle when another ring holds all three of its points, run after
  the existing T-junction repair: panel 7 got worse (128 -> 168 open), so the fix has to be at the source.
Panel numbers for this variant: panel 5 0 open (5216 tris), panel 7 128 open (12880 tris), fifteen total
128. A/B 489 verts / 42 depths / 3 tilts / 0.04534 against plain 481 / 19.
State: reverted to 3a85228, tree clean, nothing pushed. Variant at /tmp/md-edit.owncells4.

## attempt 5: the cell search also sees the rings this commit wrote
Change: a triangle written with no ring first looks for a 4-16 point ring already in this commit's cage
that holds all three of its corners, then the previous cage, and adds no ring when either covers it.
Measured: panel 5 0 open (5216 tris), panel 7 128 open (12880 tris), fifteen total 128. Identical to
before the change, so the 136 bare triangles at the extrude commit are in an area no cell ring covers at
all, not an ordering problem. Next question for the next run: at that commit, which faces do those 136
triangles belong to (they are the extrude's own new geometry, walls or cap), and what ring does the op
hand them.
State: reverted to 3a85228, tree clean, nothing pushed. Variant at /tmp/md-edit.pool.

## who the ring-less triangles are (measured)
Instrumented the extrude commit on the panel-6 chain:
- the extrude hands a ring to every triangle it writes: 56 written, 24 with a 5-point ring, 32 with a
  4-point ring, all with a polyId. None of the ring-less triangles are the op's own geometry.
- the 136 ring-less triangles carry no record at all (ref:false, no ring, no rings, no polyId): they are
  untouched triangles on the two side faces in the y 0.5..0.375 band, the band the panel-4 subdivide
  rewrote. Sample: (0.5,0.5,0.125) (0.5,0.5,0.25) (0.5,0.375,0.25).
- their three corners do not fit inside any single previous-cage cell, because that op wrote the face as
  one polygon, so the mesh's triangles there are ear-clipped and no longer line up with the cells. The
  cells do exist (167 rings, closed manifold) - 136 of the base triangles straddle them.
Tried: skip such a triangle from the cage when all three of its corners are already ring points. Panel 7
went 128 -> 576 open (88 edges used once), because a cell whose triangles all straddle then never gets its
ring written. Reverted.
Next design, not built: build the cage as the previous rings that still have a triangle inside them plus
the op's written rings, so a straddling triangle contributes nothing and no cell is lost.
State: reverted to 3a85228, tree clean, nothing pushed. Variant at /tmp/md-edit.coveredskip.

## the cage as "previous rings that still have a triangle inside them" (attempt 6)
Built in commitMesh: an untouched triangle no longer asks for one ring that holds all three of its corners.
Instead every previous ring the triangle lies in (centroid inside the ring's polygon, in the ring's own
plane) is marked, and after all triangles are seen those marked rings are written to the cage, then the
op's own rings. A triangle that lies in no cell at all still becomes its own three-point ring.
Measured, panel-6 chain, extrude commit: rings 317 -> 232, bare three-point rings 160 -> 68, edges used
once 40 -> 37, edges used three times 50 -> 6. Panels: panel 5 0 open (5216 tris), panel 7 108 open
(11336 tris), fifteen total 108 - down from 128 but not closed. A/B 489 / 42 depths / 3 tilts / 0.04534.
Variant tried and reverted: also keep every cell sharing an edge with a triangle that lies in no cell
(markNear). That over-marks: panel 7 went to 608 open. Reverted.
What is left: 68 triangles whose centroid lies in no cell, 37 edges used once, 6 used three times.
State: reverted to 3a85228, tree clean, nothing pushed. Variant at /tmp/md-edit.wantcells.

## where the centroid-outside triangles sit (measured at the extrude commit)
- 44 logged at that commit (68 across both commits), on all four side planes: x=+-0.5 and z=+-0.5, in the y
  band -0.08 .. 0.21, i.e. the band the panel-4 subdivide rewrote, just below the top face.
- every corner of those triangles lies on 2 to 11 cage rings (10 corners on 2, 29 on 3, 23 on 4, 34 on 5,
  36 on 11). They are at vertex fans where many cells meet, so no single cell holds all three corners.
- sample: (0.5,0.25,0.125) (0.5,0.25,0.25) (0.5,0.125,0.25), corners shared by 3, 5 and 11 cells.
The 6 edges used three times, with the rings on them:
- (0.5,0.25,-0.125)-(0.5,0.25,0): rings of 3, 5 and 6 points; the 6-point one is a cell marked from the
  previous commit
- mirrored at x=-0.5, and (0.125,0.25,0.5)-(0,0.25,0.5) and (-0.125,0.25,-0.5)-(0,0.25,-0.5) with 3/5/6
- (±0.25, 0.973)-(±0.25, 0.5, 0.25) with 6/4/4 and 8/4/4 on the top face
Tried: drop a wanted cell when its points contain a smaller wanted cell. No effect at all (232 rings, 37
and 6, panel 7 still 108), so these are three genuinely different cells meeting on one edge, not a
containment case.
State: reverted to 3a85228, tree clean, nothing pushed. Variant at /tmp/md-edit.wantcells2.

## Attempt 7 — covered-ring drop (reverted, measured worse)

Rule: drop a ring when all of its samples (corners, edge midpoints, centre) lie inside another ring
in the cage, in that ring's plane. Applied on the wantCells2 base, after the T-junction repair.

| | wantCells2 | covered drop |
|---|---|---|
| cage rings at the extrude commit | 232 | 218 |
| edges used once | 37 | 87 |
| edges used three times | 6 | 4 |
| bare 3-point rings | 68 | 68 |
| panel 5 open | 0 (5216 tris) | 0 (5216 tris) |
| panel 7 open | 108 (11336 tris) | 312 (9248 tris) |

Cause: the intruding triangle is deleted, but the cells that appear to cover it do not have its third
corner (0.5,0.125,0.25) as a point, so the surface has a hole where that corner was. Level 2 opens
where it used to tear. The intruder has to be absorbed (its corners inserted into the covering ring's
edge) rather than dropped.

Reverted: models-data/md-edit.js back to 3a85228.

## Attempt 8 — absorb: every cage ring takes the other rings' corners on its own edges (reverted)

Cut-point insertion applied to the cage rings, before the T-junction repair.

| | wantCells2 | absorb |
|---|---|---|
| cage rings at the extrude commit | 232 | 232 |
| edges used once | 37 | 37 |
| edges used three times | 6 | 10 |
| panel 5 open | 0 (5216 tris) | 0 (5216 tris) |
| panel 7 open | 108 (11336 tris) | 156 (11208 tris) |

Cause: the cage rings now agree with each other, but the mesh's own triangles at that spot still do not
carry the inserted points. Adding a collinear point to a cell's ring while the triangles under it keep
their old corners raises edges used three times from 6 to 10, and panel 7 goes 108 -> 156. The points
have to be inserted in the triangles as well as in the rings, or not at all.

Reverted: models-data/md-edit.js back to 3a85228.

## Attempt 9 — insert the cage points in the triangles as well as the rings (reverted)

On the wantCells2 base: every triangle that carries a ring is split into a fan at the cage points lying
strictly inside its edges, and every ring takes the other rings' corners as points on its own edges.
Tried with the ring insert before and after the T-junction repair; identical both ways.

| | wantCells2 | mesh insert |
|---|---|---|
| cage rings at the extrude commit | 232 | 232 |
| bare 3-point rings | 68 | 48 |
| edges used once | 37 | 37 |
| edges used three times | 6 | 26 |
| panel 5 open | 0 (5216 tris) | 0 (5376 tris) |
| panel 7 open | 108 (11336 tris) | 204 (11768 tris) |
| A/B plain | 481 / 19 / 3 tilts / 0.04534 | 481 / 19 / 3 / 0.04534 |
| A/B toponly | 489 / 42 | 489 / 42 |

Cause: splitting removes 20 bare triangles but edges used three times goes 6 -> 26. The pieces keep the
ring the triangle had, so that ring now holds more triangles on the same edge, and the neighbouring ring
does not gain the same points at the same places. More disagreement along shared edges, so more tearing:
panel 7 108 -> 204. The insertion has to make both rings and both triangle fans agree on the same edge,
not only add the point on the side being visited.

Reverted: models-data/md-edit.js back to 3a85228. Variant kept at /tmp/md-edit.meshinsert.

## Attempt 10 — one point list per cage edge, same list into both rings and both triangles (reverted)

Post-pass after the cage is made consistent: for every cage edge take the union of the cage points lying
strictly inside it, then split every mesh triangle edge at exactly that list (uv and normal interpolated).
Ring side unchanged - the T-junction repair already makes the rings agree.

| | wantCells2 | per-edge union |
|---|---|---|
| panel 5 open | 0 (5216 tris) | 0 (5216 tris) |
| panel 7 open | 108 (11336 tris) | 276 (8816 tris) |
| fifteen total | 108 | 276 |

Worse again, and level 2 now makes fewer triangles (11336 -> 8816), so the split is changing the cage the
surface reads rather than only the triangles.

## Where the remaining 108 open edges sit (wantCells2, panel 7 at level 2)

All on the side plane x=0.5, as short segments of the subdivided surface (1/32 in y or z), in two bands:
  y 0.25 -> 0.50 at z=0.25
  z 0.125 -> 0.25 at y=0.25
  plus the diagonal strip y 0.25, z -0.25 -> 0.25
They are subdivision-scale segments, not cage edges, which is the signature of two rings over one area
with different point counts: the two surfaces meet along the same line with different vertices, so every
level-2 segment along it opens.

## The band on x=0.5, compared: committed 3a85228 vs wantCells2 (panel 7, cage rings, (y,z) pairs)

Committed 3a85228: 354 rings, panel 7 0 open at 9792 tris. In the band it carries the merged cells:
  n=12 [[0.5,0],[0.5,0.125],[0.5,0.25],[0.375,0.25],[0.25,0.25],[0.25,0.125],[0.25,0],[0.25,-0.125],
        [0.25,-0.25],[0.375,-0.25],[0.5,-0.25],[0.5,-0.125]]
  n=12 [[0,0.25],[0.125,0.25],[0.25,0.25],[0.25,0.375],[0.25,0.5],[0.125,0.5],[0,0.5],[-0.125,0.5],
        [-0.25,0.5],[-0.25,0.375],[-0.25,0.25],[-0.125,0.25]]
  n=16 [[0.25,0],[0.25,0.125],[0.25,0.25],[0.125,0.25],[0,0.25],...,[0.25,-0.125]]
plus the small quads, and no three-point rings.

wantCells2: 411 rings, panel 7 108 open at 11336 tris. The same band instead carries
  n=6 [[0.25,-0.25],[0.5,0],[0.5,0.125],[0.5,0.25],[0.25,0],[0.25,-0.125]]
  n=7 [[0,0.5],[0,0.25],[0.125,0.25],[0.25,0.25],[0.25,0.375],[0.25,0.5],[0.125,0.5]]
  n=3 [[0.25,0.125],[0.25,0.25],[0.125,0.25]]
  n=3 [[0.25,0],[0.25,0.125],[0.125,0.25]]
The 12- and 16-point merged cells are gone, and two bare three-point triangles appear inside the area the
7-point ring covers. The triangles under that area still follow the merged layout, so the smaller cells
meet them with different points: that is the tear.

Conclusion from the measurement: the committed 3a85228 is closed on every panel (0 open, panel 7 9792
tris) and every keep-face variant built so far opens it. On the A/B side 3a85228 is 484 / 35 against
wantCells2's 489 / 42, so wantCells2 is worse on both gates.

## Attempt 11 — merged cells get an interior quad fill (reverted, gate broken)

First measurement, the free interior ring: a quad inside a 12-point merged cell with no point on its
outline. The cage holds it (355 rings) and level 2 opens along its whole boundary: panel 7 0 -> 16 open
(9792 -> 9824 tris), the 16 open edges being the injected quad's own four sides subdivided, plus a
detached patch inside the cell. In md-subd.js cageSurf every ring becomes one face of ONE surface, so a
ring that touches nothing has boundary edges: a free-floating interior ring cannot be used.

Then the connected fill: each merged cell (n>=6) keeps its outline exactly and its interior is split into
quads joined to one interior point (the corner average when it is inside the cell, otherwise the nearest
inside sample of a grid over the cell). 33 cells filled.

| | 3a85228 | cell fill |
|---|---|---|
| panel 5 open | 0 (3968 tris) | 300 (6376 tris) |
| panel 7 open | 0 (9792 tris) | 0 (13248 tris) |
| A/B plain | 481 / 19 | 481 / 19 |
| A/B toponly | 484 / 35 | 488 / 37 |

Panel 5 breaks, so the gate fails and the route stops here.

Two runs before this one measured the fill as doing nothing at all (panel numbers identical to 3a85228,
A/B identical). The cause was an arity bug in the inside test: it was declared with a parameter it never
used, so every cell read as "centre outside" and 0 of 105 cells were filled. Identical numbers meant the
code path never ran, not that the change was harmless.

Reverted: models-data/md-edit.js back to 3a85228. Variant kept at /tmp/md-edit.cellfill.

## Attempt 12 — the cell's own triangles paired into quads along interior diagonals (reverted, gate broken)

Ear-clip each merged cell (n>=6) along its interior diagonals, pair the triangles across those diagonals
into quads, and let the tiling be the cage ring. No point added, moved or dropped; every piece inside the
cell; a cell whose triangles do not pair up completely keeps its n-gon (a leftover triangle is not a cage
face). Fired: 30 cells filled, 164 pairs, 5 cells bailed.

| | 3a85228 | paired quads |
|---|---|---|
| panel 5 open | 0 (3968 tris) | 0 (6720 tris) |
| panel 7 open | 0 (9792 tris) | 64 (12288 tris) |
| A/B plain | 481 / 19 | 481 / 19 |
| A/B toponly | 484 / 35 | 487 / 73 |

Panel 7 opens (64 edges, all on the mirror side plane x=-0.5) and the A/B depth spread goes 35 -> 73, so
the gate fails on both counts.

## Three directions, and what each produced

| direction | panel 5 | panel 7 | A/B toponly |
|---|---|---|---|
| A. replace the merged cell with the face's own cells | 0 | 108-312 | 489 / 42 |
| B. structure the cell interior from one interior point | 300 | 0 | 488 / 37 |
| C. pair the cell's own triangles into quads | 0 | 64 | 487 / 73 |
| committed 3a85228 | 0 | 0 | 484 / 35 |

A fails because the smaller cells sit over triangles that still follow the merged layout: a second ring
set over an area the mesh does not have (measured directly: the 12- and 16-point cells are replaced by
6- and 7-point ones plus two bare triangles, and that is exactly where level 2 tears).
B fails because a fan from one interior point only stays inside a convex cell; the collar cells are bands
and L-shapes, so the fan folds across the concave part.
C fails at the interior diagonals: each cell is tiled on its own, so the new interior edges and their
vertices do not agree with what the neighbouring cells' surfaces do along the same lines, and the opens
sit on the plane x=-0.5. Whether the paired quads are also non-planar is not measured - that is a
hypothesis, not a result.

## Attempt 13 — the keep face is tiled as it is written (reverted: panels pass, A/B fails)

In the subdivide op's keep path the merged face was written as ONE polygon; it is now ear-clipped along its
own interior diagonals and paired into quads at write time, and the write-back gets one quad at a time.
Each quad's two triangles carry that quad as their cage ring, so the mesh and the cage are the same thing
inside the cell from the start and the outline is untouched. 25 keep faces: 130 quads written, 1 face kept
its n-gon (its triangles did not pair up completely).

| | 3a85228 | source tiling |
|---|---|---|
| panel 5 open | 0 (3968 tris) | 0 (6720 tris) |
| panel 7 open | 0 (9792 tris) | 0 (11680 tris) |
| all fifteen | 0 | 0 |
| A/B plain | 481 / 19 | 481 / 19 |
| A/B toponly | 484 / 35 | 487 / 73 |

Panels pass, A/B fails: 487 / 73 against the 484 / 35 limit. Same A/B numbers as attempt C, which is what
you would expect now that the tiling is in the mesh instead of only in the cage.

Reverted: models-data/md-edit.js back to 3a85228. Variant kept at /tmp/md-edit.srctile.

## Attempt 15 — prototype: merged cells creased round their own outline (not committed)

Subdivision-side change, geometry untouched. In buildFor (kk-start-1.js live copy and md-subd.js) every
edge of a merged cell (cage ring with n>=6) gets crease weight 1, so its edge points sit at the midpoints
and its corners use the crease vertex rule; ordinary quads keep the rule they had. 320 cell edges creased.

| | 3a85228 | cell crease |
|---|---|---|
| panel 5 open | 0 (3968 tris) | 0 (3968 tris) |
| panel 7 open | 0 (9792 tris) | 0 (9792 tris) |
| all fifteen | 0 | 0 |
| A/B plain | 481 / 19 / 3 / 0.04534 | 481 / 19 / 3 / 0.04534 |
| A/B toponly | 484 / 35 | 484 / 35 |

Panel 6 renders: level 0 pixel-identical (mean |diff| 0.0); level 2 7.75% of pixels changed, mean |diff|
2.98 of 255.

By eye: the ribs are gone and the big body panels are flat - the first change that does that. The price is
the crease edge itself: the cabin rim and the crown come out serrated, with steps along the creased outline.

The plain cube at level 2 is untouched: no merged cell on it, so 0 cell edges creased, and its A/B numbers
are identical to 3a85228.

First run measured nothing (creaseCells 0, all numbers identical): the wrapper assigned to a `const cr`, so
the assignment threw and the catch swallowed it. `const` -> `let` and it fired.

Prototype kept at /tmp/kk-start-1.crease and /tmp/md-subd.crease; both files reverted to 3a85228.

## Attempt 17 - keep every ring corner (reverted)
dropFlat collapsed each cell's collinear corners, so the rib cells reached the subdivision as a
5-gon (16-corner ring, face point at -0.05,0) and two hexagons (12-corner rings, 0,+/-0.375).
Keeping all corners makes them true 16- and 12-gons with the face point on the ring centre.
Measured: rib amplitude 0.0062 -> 0.0047, ribs still visible at level 2; fifteen panels still
0 open (panel 5 5504 tris, panel 7 10688); A/B plain cube 481/19/3 unchanged; A/B toponly
484/35 -> 484/59 with tilts 3 -> 9. Reverted: not worth the cube regression for 24% amplitude.
Also established: ccStep is textbook Catmull-Clark in both md-subd.js and kk-start-1.js (identical
text), so the face rule itself is not the cause. The earlier "10 interior points" reading was the
ring outline, not a face: each ring outline contains exactly one cage face, and a face has exactly
one interior point at level 1.

## Measurement 0 - reference Catmull-Clark (no code change)
Exported the body cage (245 V, 354 F, 591 E) and ran an independent CC written from the standard
rules (/tmp/pt/refcc.py, no shared code with ccStep). Level 2 amplitude matches ours to four
decimals in every band: body side 0.0095, cabin 0.0174, whole side 0.0062. So the subdivision is
not the cause; the cage is. Cage facts: Euler 8, 0 boundary edges, 18 edges with more than two
faces (all in the cabin), strip reduced to a 5-gon at z 0 and 6-gons at z +/-0.375 by dropFlat
(kk-start-1.js:970 called at :1048).

## Measurement 1 - ownership of the strip's corners (reverted, analysis only)
Level 1: every strip vertex, corner, edge point and face point, is exactly on the plane (dx 0).
The only body-side vertices off the plane by >0.004 are six at z about +/-0.48: two edge points of
two-triangle edges (0.0104) and four four-face corners (0.018-0.020). Level 2 spreads that into a
0.06-period wave through the vertex rule. Peaks therefore do not sit on the strip's shared edge
points; the deviation starts at the ends of the side.

## Measurement 2 - local dropFlat along the strip only (reverted)
Strip corners become a 16-gon at (0.5,0,0) and 12-gons at (0.5,0,+/-0.375). Whole-side amplitude
0.0062 -> 0.0047 but body side unchanged 0.0095 and cabin unchanged 0.0174. Panels 5 and 7 each
open 84 edges (T-junctions where the strip keeps corners its neighbours drop). A/B: plain 481/19/3,
toponly 484/35/3 - no cube cost. Reverted: it tears the mesh and does not reduce the body-side ribs.

## Map of the 18 non-manifold edges (read-only, no change)
All 18 sit on the cabin walls (x = +/-0.25, z = +/-0.25, y 0.5 to 2.2). Each edge is shared by a
panel triangle and a merged polygon on the same wall, both exactly coplanar (plane deviation
0.0000), so every wall is double-covered. Two faces are exact duplicates with opposite winding:
90/287 = {118,120,133}, 103/291 = {137,138,146}.
Options measured on the exported cage (faces / one-face edges / more-than-two edges):
nothing 354/0/18; drop duplicates 352/0/18; drop polygons 344/16/12; polygons+dups 342/16/6;
drop triangles 316/51/3; triangles+dups 316/51/3. None reaches zero without a hole, so the choice
of which layer owns the wall is a model decision. Asked main; waiting.
Six vertices off the plane at the ends of the side (level 1): v7, v11 (4 faces: 2 tri + 2 hex),
v19, v21 (4 faces: 4-gon, 6-gon, 4-gon, 6-gon), and the edge points of cage edges (7,8) and
(10,11) at (0.49,-0.354,+/-0.49), each shared by a triangle and a hexagon.

## Attempt 18 - ring containment dedupe in commitMesh (reverted, both directions fail)
Added a guard in commitMesh's cage push loop (md-edit.js 1216-1240, before the cage is stored at
1326), driven by window.CAGE_DEDUPE, accepting a ring drop only when over-covered edges fall and no
single-ring edge appears. Measured on the exported ring set (354 rings, 18 over, 0 single):
greedy largest-first: nothing dropped (18/0). greedy smallest-first: nothing dropped (18/0) -
each over-covered edge has four rings, so one drop leaves three and never lowers the count.
per-plane keep-polygons: 16 dropped, 338 rings, 13 over, 21 single. per-plane keep-triangles:
10 dropped, 344 rings, 12 over, 16 single. Quads as polygons too: 13/21 and 12/16.
Both directions are worse than the current 18/0. The coverings interlock: a triangle's centroid is
inside the merged polygon but two of its corners are outside, so neither layer can be removed
cleanly. Cabin 0.0174, body side 0.0095, whole side 0.0062, panels 0 open, A/B 481/19/3 and
484/35/3 all unchanged because the filter never fired in the app. Reverted.

## Measurement 3 - merged polygon vs the union of its triangles (read-only)
For the 10 merged polygons on the 18 edges, taking the triangles whose centroid falls inside each
(same plane) as "the triangles it merged": covered area runs from 0% (polygons 289 and 293 contain
no triangle centroid at all) through 78-84% (polygon bigger than its triangles) to 109-176% (polygon
295: its triangles have 1.76x its area). 24 distinct triangle corners lie outside their polygon.
All 10 differ, so it is 10 walls out of 10. The union boundary cannot be recovered after the fact:
the polygon ring carries only the outline, and the polyId link from writeBack lives for one commit.

## Attempt 19 - merge records its selection and builds the ring from the union boundary (flag MERGE_UNION)
Built in md-edit.js: core.unionLoops(tis) walks the boundary of a bag of triangles one directed edge
at a time, so a corner may belong to two rings and a bag that is several pieces answers one loop per
piece; poly() carries {src, holes}; the keepFaces merge records the bag it replaces and, with
MERGE_UNION on, takes its ring from that bag. writeBack and commitMesh carry src onto the cage ring.
Harness car224.js, old path vs new, same build: rings 354 / edges 647 / over 18 / single 0 / histogram
{3:236,4:90,5:12,12:12,16:4} in BOTH. 18 over-covered edges before, 18 after: the merge is not the
cause. The audit says why: of 67 faces, loopOf and unionLoops agree in sequence on 66; the 67th has a
hole and loopOf returns exactly the outer ring unionLoops returns first. And on the 18 bad edges the
48 rings are 38 triangles, 6 quads, 4 pentagons - none of the 16 merged polygons (the 12 and 16 gons)
sits on any of them. The earlier note that the wall is double-covered by the merged ring plus triangle
rings was wrong: the overlap is inside the subdivide's own split pieces.

## Attempt 19b - which op makes the 18 edges (cage counted after every op, car225.js)
P2 two subdivides 96 rings 0 over 0 single; P3 extrude 101/0/0; P4 subdivide 121/0/0; P6 cabin extrude
171/0/0; P6alt bevel 0.12 on the cabin top ring (32 edges) 354 rings 18 over 0 single; P7 level 2
354/18/0. The bevel makes them in one op: it writes its strips and corner patches as polygons over a
wall where the untouched triangles keep their own rings.

## Bevel trace (read-only, car226.js + bev_before/bev_after.json)
bevelSel at md-edit.js:2968. Its triangle writer (3018, push at 3026) carries no ring and no polyId, so
each triangle it writes becomes its own cage ring. Its polygon writer is at 3030. Faces it rebuilds:
3210 plain polygon, 3221 polygon with holes, 3248 ear-clipped triangles tagged 'face', each followed by
rec.skip of that face's triangles (3212/3222/3250). Chamfer strips 3343, corner patch 3395-3498 then
3543-3547 or 3576 and the patch polygon 3585. Written at 3590 and 3762.
Before 171 rings 0 over 0 single; after 354 rings 18 over 0 single. 132 old rings kept, 39 gone, 222 new
(212 triangles, 6 quads, 4 pentagons). Coverage on the same plane: 84 new rings fully covered by other
new rings, 34 partly (5-99%), and ZERO of the 132 old rings covered at all - all 48 rings on the 18 bad
edges are new. Removing the 84: over 18->0 but 36 edges with a single face; removing 84+34: 58 single.
So a containment rule opens what it closes. Areas: 89 (0.0299) in 286 (0.0598) = 2.00x, 296 (0.1196) in
295 (0.2392) = 2.00x, 76 (0.0299) in 282 (0.1064) = 3.56x, not a whole number, so a patch is not
reliably the union of the rings under it. Two coincident duplicate triangle pairs exist (90/287,
103/291) and 6 of the 18 bad edges sit on one of them.

## Attempt 20 - bevel: face ring, exact duplicates, safe covered-ring removal
Three changes in md-edit.js, each behind a flag, plus one measurement per mode (car224/car228).
1. bevel tri() can carry a ring (BEVEL_FACE_RING=1): the ear-clip face path hands every triangle of a
   rebuilt face the face's own boundary, so the whole rebuild is one cage ring. Measured: 354 -> 249
   rings, but 24 edges over two faces AND 24 edges with a single face - it opens the cage, so it is off
   by default. Reason: the wall's rebuilt ring covers the whole wall while some of that wall's own
   triangles are also rebuilt as separate small faces inside it, so the big ring overlaps them and
   their edges lose their partner. A face is rebuilt more than once over the same surface.
2. CAGE_RING_FIX (default on): a ring whose points are exactly another ring's is the same face twice,
   and a ring every one of whose edges already has two other owners adds no face. Both rules are safe
   by construction - an edge can never fall to a single owner. Result: 2 exact duplicates + 2 covered
   rings dropped, 354 -> 350 rings, over 18 -> 14, single 0 -> 0.
3. Amplitudes in the 14 state: whole 0.0062, body side 0.0095, cabin 0.0174, all unchanged. Panels 0.
   Level-2 body triangles 9792 -> 9696 (6 duplicate triangles gone). The cabin render is byte-identical
   to the baseline, so the silhouette difference is 0. Max nearest-vertex displacement 0.0759 (old->fix)
   which the render does not show; the nearest-vertex measure is coarse where the vertex sets differ.
Remaining: 14 edges the safe rule cannot touch without opening the cage. They need the bevel to write
the union boundary for the faces it rebuilds, which needs the double rebuild fixed first.

## The six end-of-side vertices (read-only, l1_p6.json + bev_before.json)
Cage before the bevel, run through dropFlat as md-subd.js does, then the standard rules recomputed by
hand against the app's level 1:
v7/v11 (0.5,-0.25,+-0.5) standard (0.48177,-0.21354,+-0.48177) = actual to 0.000000;
v19/v21 (0.5,0.25,+-0.5) standard (0.48047,0.20312,+-0.48047) = actual to 0.000000;
the two corner-line edge points standard (0.48958,-0.35417,+-0.48958) = actual to 0.000001.
All four vertices are valence 4: two faces on the end plane (normal +-x), two on the side plane
(normal +-z), every corner angle 90 deg, and the +y/-y edges collinear through the vertex - a vertex on
a sharp uncreased crease. So the departure is the cage's own geometry, not the rule and not a face
count. Creasing the two corner lines would pin them: (6P+m1+m2)/8 gives v7/v11 (0.5,-0.2578,+-0.5),
v19/v21 unmoved at (0.5,0.25,+-0.5), edge points at the plain midpoints (0.5,-0.375,+-0.5).
Caveat reported: a plain plane test finds 156 interior vertex/plane pairs leaving a +-0.5 plane.

## Corner crease test (window.CORNER_CREASE, default 0; md-subd.js and kk-start-1.js, same block)
First wiring was inert: creaseFn (md-subd.js:181) multiplies the stored segments by m.matrixWorld
before comparing, so the segments are in the mesh's own space, not world. Second detail: the segments
must be built from the cage being divided (the bevel writes edCage without commitMesh), so the block
now lives in buildFor and emits one segment per corner line.
                       off        +x lines   all four
whole side             0.006196   0.006196   0.006196
body side              0.009450   0.009450   0.009450
cabin                  0.017420   0.017420   0.017420
rings/over-two/single  350/14/0   350/14/0   350/14/0
fifteen panels open    0          0          0
A/B plain              481/19/3   481/28/7   481/28/7   maxTilt 0.04534 -> 0.72819
A/B toponly            484/35/3   484/44/7   484/44/7
v7 level 1             (0.48177,-0.21354,0.48177) -> (0.5,-0.23438,0.5): the crease pins it.
Level-2 shape: 170 vertices move (mode 1), 340 (mode 2), max 0.0352 at the corner.
Vertex/plane pairs leaving a +-0.5 plane at level 1: 560 of 992 off, 488 mode 1, 416 mode 2.
Largest departures unchanged and off the corner lines: 0.08333 (1/12) on y=+0.5 at the top face
corner, and at the far end on x=-0.5 / z=+-0.5 at y=2.275. So the corner is one piece, not the cause.

## Blender itself (bpy 5.0.1, standalone CPython 3.11.18; pip install bpy on 3.10 has no wheels)
Same cage (350 rings, welded 1e-4, dropFlat), Subdivision Surface CATMULL_CLARK level 2:
                       ours       blender default   blender limit surface off
whole side             0.006196   0.007314          0.006198
body side              0.009450   0.009400          0.008008
cabin                  0.017420   0.019016          0.017422
v7 level 1 with the limit surface off is (0.48177,-0.21354,0.48177), our value exactly; v19
(0.48047,0.20312,0.48047). Default (limit surface on) rounds more: 0.02546 off both planes vs our
0.01823. Creasing the 16 corner edges to 1.0 pins them on the planes and moves no amplitude, in
Blender exactly as in the app. Blender's subdivision ignores the sharp-edge flag; crease is the knob.

## Object model, read from the code (no change made)
Multi-object is already supported: items (md-nav.js:8), per-object editing through edApi.enter ->
buildCore, per-mesh cage in m.userData.edCage (md-edit.js:1357), per-object level in
userData.__subdLevel (subdApi.level, kk-start-1.js:1365). The only join is doJoin (kk-start-1.js:3519,
md-qx.js:193), quad mode only, button 'اضم المحدد': it appends the other objects' cage quads as one
join op with fresh uids and 4-decimal coordinates and welds nothing. What welds later is the
subdivision (weldAt 1e-4 on the cage path, RK's rounded 1e-4 key on the triangle path). No object-level
join exists for the cage/triangle objects the main editor and subdivision use.

## Object join with a weld (edApi.join, commit c30238c on panels-detach)
joinObjects(tol,list,target) in md-edit.js: gathers every part's triangles and cage rings into the
target mesh's space, welds by distance (default 1e-4 = the subdivision's own tolerance, window.JOIN_TOL
to change it, window.CAGE_JOIN=0 to switch the tool off), removes a cage ring another part repeats
exactly plus the triangles whose three corners sit on it, then drops the other objects from the scene
and from items and resets the target to level 0. Only duplicates from different parts are removed, so
an object's own inside/outside pair survives.
Two subdivided cubes sharing x=0 exactly: 52 -> 43 points, 96 -> 80 triangles, 48 -> 40 rings;
level 0 and level 2 both open 0, over 0, one connected surface. The same pair 1e-3 apart: nothing
welds (52 points, 96 triangles, 48 rings) and both levels stay two surfaces.
Known limit: the wall is recognised by matching cage rings, so parts with different density at the
seam, or a partial overlap, weld their points but keep both walls.

## Split-then-join on the real car (test only, no code change)
The car cage decomposes cleanly into two parts with no hand-authored boundaries: a search over every
ring-centroid height for a threshold whose shared edge set is a single closed loop (every seam point
degree 2) returns 16 candidates; the natural beltline is the flat 32-point collar at cage y = 0.5, the
plane the cabin was extruded from. Body 100 rings / 328 tris / 32 open, cabin 250 rings / 270 tris /
32 open, seam loop identical on both sides point for point. No wheels exist in this cage (cube +
extruded cabin + bevel), so the split is body + cabin, not three parts.

Cage-level join (split, join at 1e-4, then subdivide): join audit 2 parts, 301 verts, 598 tris,
dupTri 0, wallTri 0, 350 rings, 1 object removed; result 598 tris / 897 edges / 0 open / 0 over /
350 rings, the unsplit cage exactly. Level 2: whole 0.006198, body side 0.009453, cabin 0.017422,
4792 verts, 9696 tris / 14484 edges / 0 open / 56 over, and all 4792 level-2 vertices coincide with
the unsplit car's to 1e-6. So the seam welds and the wall is gone.

Correction, second pass (the first correction was itself wrong). Measured with tolerance-based
matching instead of 4-decimal keys, the joined object's level-2 mesh is identical to the unsplit
car's: 9696 triangles matched, 0 unmatched, max centroid distance 2.41e-7, amplitudes unchanged.
The tear is a draw defect, not geometry. buildFor grouped triangles with
`let g=GRP.find(x=>x.materialIndex===mi); if(!g){GRP.push({start:at,count:3,...})}else g.count+=3`
(md-subd.js:356), which assumes every material's triangles are contiguous. The join reorders the cage
rings, so the per-face material values interleave and the ranges stop tiling the index buffer: on the
joined car the six ranges covered 23520 of 29088 indices, leaving 1856 triangles in no group, and
three.js never draws them. That is the torn cabin.
Ring order alone is harmless: sorting the 350 rings by centroid moves 347 of them and changes 0 of
9696 triangles, and rotating one ring's point list changes nothing either. Ring order matters only
because it reorders the material runs.

Fix (window.GRP_RUNS, on by default, `=0` restores the old form; patched in md-subd.js and the
duplicate copy in kk-start-1.js): one group per contiguous run of the same material. The joined car
then gets 7 groups that tile the buffer exactly (29088 of 29088 covered, no overlap) and renders
smooth; the unsplit car keeps the same 6 ranges, the same triangles, and renders pixel-identical with
the flag off and on (0 differing pixels). Split, join at 1e-4, subdivide: 9696/9696 triangles within
2.41e-7, whole 0.006198 / body side 0.009453 / cabin 0.017422, A/B plain 481/19/3, toponly 484/35/3,
maxTilt 0.04534, all unchanged.

Separate subdivision (split, subdivide each part to level 2 on its own): the collar boundary becomes
80 edges on the body side and 128 on the cabin side, and the two surfaces pull apart, max gap
0.019531, mean 0.007254 (195x the 1e-4 weld). Joining those surfaces at 1e-4 welds nothing
(dupTri 0, wallTri 0) and leaves 128 open edges and 56 non-manifold edges: the crack survives. The
cage rings still weld, so the object claims one surface while its geometry has the gap. Wave after
that path: whole 0.005850, body side 0.009609, cabin 0.013672, surface departing from the unsplit
car by up to 0.102776.

Two join defects measured on the way: the joined object's local geometry sits 0.52 lower in y than
the original cage (same size; cause not traced, uniform so it does not affect shape comparisons), and
after joining subdivided parts the object does not render, because a subdivided mesh carries a
7-material array with 6 groups and the joined geometry has 0 groups (the screenshot forced a single
material; no code changed).

## Is the wave geometry or shading (test only, no code change)
Same camera, same material, unsplit car at level 2, three normal sets.
App normals vs normals recomputed from the subdivided triangles on a fresh copy: 66 pixel-equivalents
of 1.88M differ (0.0035%), RMSE 0.48%. The app already draws triangle-derived normals; the
inherit-from-the-old-mesh branch (md-subd.js:363) is skipped whenever the object has a cage.
App normals vs per-face normals, nothing welded across any seam: 8112 pixel-equivalents (0.43%),
RMSE 1.06%, and the ripple survives, silhouette included. So the wave is geometry: the tracked
profile is positions only (whole 0.006198, body side 0.009453, cabin 0.017422) and the slab's face
normals tilt up to 2.6 degrees (maxTilt 0.04534 rad).
Valence of the largest departures, cage with edges deduped (301 points, 647 edges, 350 rings): only
97 of 301 points are regular, valence 4. (0.5,0.5,0) and the mirrored top-plane corners are valence
3; (+/-0.5, 2.275, 0) are valence 5. Both extraordinary. The cage also carries points of valence 2
(56 of them) and up to 25, which a clean quad cage should not have.

## Valence trace: which operation makes the bad points (2026-12-08)

The ripple was measured as geometry, not shading (app normals vs triangle-derived normals:
66 of 1.88M pixel-equivalents differ, 0.0035%). This traces the cage valence through the
build, one operation at a time, on the real car cage (`/tmp/pt/car258.js`, `car261.js`).

Cage valence histogram per stage (distinct points, deduped edges, tol 1e-4):

| stage | op | rings | points | edges | valence hist | max |
|---|---|---|---|---|---|---|
| S0 | cube | 0 | - | - | no cage yet | - |
| S1 | subdivide all x1 | 24 | 26 | 48 | {3:8, 4:18} | 4 |
| S2 | subdivide all x2 | 96 | 98 | 192 | {3:8, 4:90} | 4 |
| S3 | cabin extrude +0.5 | 101 | 105 | 204 | {3:16, 4:85, 5:4} | 5 |
| S4 | subdivide faces above y>0.16 | 121 | 225 | 344 | {2:96, 3:36, 4:77, 5:16} | 5 |
| S5 | level 2 | - | - | - | same as S4 | 5 |
| S5b | level back to 0 | - | - | - | same as S4 | 5 |
| S6 | second extrude +0.45 | 171 | 281 | 448 | {2:60, 3:128, 4:73, 5:20} | 5 |
| S7 | bevel 0.12 (width used 0.0364, clamped) | 350 | 301 | 647 | {2:56, 3:41, 4:97, 5:80, 6:14, 7:2, 10:1, 11:3, 16:2, 17:2, 19:1, 20:1, 25:1} | 25 |

Reading:
- The cube, subdivide-all, and both extrudes never produce a valence-2 point. Level changes
  never touch the cage.
- The 96 valence-2 points appear in one step, S3 to S4, the partial subdivide (only the faces
  above y>0.16 are split, so the faces below keep their unsplit edges).
- Every valence above 5 appears only at S7, the bevel.

Structure at the bad points (`car261.js`, rings that contain the point, and any ring edge that
passes through it without having it as a corner):

S4, the valence-2 points: valence 2, exactly 2 faces touch each, both large polygons
((0.5,0.5,0) and (0.5,0.5,0.125): two 12-gons; (0.5,0.25,0.125) and (0.5,0.25,0): a 12-gon
and a 16-gon; (0.5,-0.25,0.125): a 5-gon and a 16-gon; (0,0.5,-0.25): two 12-gons). No other
face's edge runs through the point (0 passing edges at all 7 probes), so this is not a face
edge passing over a stray vertex: only two edges meet there and the surface pinches at that
point.

S7, the same points after the rest of the build: (0.5,0.5,0) and (0.5,0.5,0.125) are now
valence 3 (two quads and one 12-gon); (0.5,0.25,0.125), (0.5,0.25,0) and (0.5,-0.25,0.125)
are still valence 2. (0,0.5,-0.25) is 17 triangles at one point, valence 16.
(-0.0228,3.2323,-0.25) is 25 triangles at one point, valence 25. Coincidence check: the 25
ring corners at that position are one distinct position, max pairwise distance 0, so the pole
is many ring corners landing on the same coordinate, not a 25-edge fan of distinct points.

What a clean cage looks like there:
- At the partial-subdivide boundary: the vertex should be a corner of the faces on both sides,
  so it carries 4 edges (2 along the split edge plus 1 into each side), i.e. valence 4, the
  standard interior vertex of a quad cage. That requires the neighbour faces' edges to be
  split through the new point as well (subdivide the whole mesh, or split the neighbour loop
  through the midpoint).
- At a bevel corner: distinct strip-end points closed by a corner face. Measured reference,
  Blender 5.0.1 (bpy), all 12 cube edges beveled, width 0.3, 1 segment: 24 verts, every one
  valence 4, faces = 18 quads + 8 corner triangles, max valence 4. No point where more than
  four edges meet.

Where the app differs from the standard bevel: `meetP` in `models-data/md-edit.js` collapses
a face's corner to a single point whenever both of that face's edges at the corner are beveled
and the corner is sharp (`out=[pt]`, placed on the bisector at D/sin(angle/2)). Every face
around a vertex computes that point from its own two edges and they land on the same
coordinate, so all strips and the corner patch converge on one point. The comment says so:
a single point "is what lets a fully beveled corner close with no duplicate edges". Blender
instead keeps the strip ends apart and closes the corner with a vertex mesh (corner face).
That is the difference: single-point miter at every corner, versus a corner patch with
distinct points.

Consequence for the wave: Catmull-Clark's vertex rule is (Q + 2R + (n-3)P)/n. At n=2 that is
(Q + 2R - P)/2, which extrapolates away from P, and the largest departure measured earlier
(1/12 at (0.5,0.5,0)) sits on exactly such a point: valence 2 at S4, created by the partial
subdivide. So the partial subdivide is the root cause of the largest departure; the bevel is a
second, independent source of extraordinary vertices (16 to 25) at the corners. No code
changed.

## SUBD_CELLS: the partial subdivide no longer collapses the cage (2026-12-08)

Flag: `window.SUBD_CELLS`, on by default; `=0` restores the old merged boundary ring. Change is in
`models-data/md-edit.js`: the kept-n-gon path (`keepFaces`) now hands the cage the cell rings of the
triangles it merges (each with this op's cut points inserted) instead of the merged boundary, carried
through `poly(...,{cellRings})` and `writeBack`. Triangles are untouched: 446 before and after at S4.

Stage S4 (subdivide faces above y>0.16), cage valence histogram:

| | rings | points | edges | valence hist |
|---|---|---|---|---|
| SUBD_CELLS=0 | 121 | 225 | 344 | {2:96, 3:36, 4:77, 5:16} |
| SUBD_CELLS=1 | 153 | 161 | - | {3:36, 4:109, 5:16} |

Zero valence-2 points, and the 12-gons and 16-gons the merge used to leave are gone; the largest ring
is the one pre-existing octagon. The pentagons are cut points landing on an unsubdivided neighbour's
edge, which is Blender's own behaviour (measured in bpy 5.0.1: a hexagon with every edge cut comes back
as one 12-gon face, and the neighbour faces take the split vertex).

Probe at the bad points (cage valence / faces at the point):

| point | before | after |
|---|---|---|
| (0.5,0.5,0) | 2, two 12-gons | 4, four pentagons |
| (0.5,0.25,0) | 2, 12-gon + 16-gon | 4, two quads + two pentagons |
| (0,0.5,-0.25) | 2, two 12-gons | 4, two quads + two pentagons |
| (0.5,0.25,0.125) | 2, 12-gon + 16-gon | 4, four triangles |
| (0.5,-0.25,0.125) | 2, 5-gon + 16-gon | 4 |
| (0.5,0.5,0.125) | 2, two 12-gons | 4 |

After the bevel (S7) those same points read valence 4 where before they were 2 or 3, and the bevel's
poles are untouched: 25 at (-0.0228,3.2323,-0.25), 20, 19, 17, 16 as before.

Density-matched A/B on the cube scene (`car266.js`, plain = no partial subdivide, toponly = the partial
subdivide above y>0.16, level 2, near-face slab):

| case | slab | distinct depths | tilts | maxTilt |
|---|---|---|---|---|
| plain, either flag | 481 | 19 | 3 | 0.04534 |
| toponly, SUBD_CELLS=0 | 484 | 35 | 3 | 0.04534 |
| toponly, SUBD_CELLS=1 | 481 | 19 | 3 | 0.04534 |

The partial subdivide now leaves the surface identical to not subdividing it: same 19 depths, same
distribution, same tilt count.

Car body at level 2 (`car268.js`), near-face slab. The cage is denser after the fix, so counts are not
density-matched and only maxTilt is comparable:

| | surface verts | slab | distinct | tilts | maxTilt | cage |
|---|---|---|---|---|---|---|
| SUBD_CELLS=0 | 1986 | 765 | 176 | 29 | 0.05207 | {3:24,4:64,5:8,12:20,16:5} |
| SUBD_CELLS=1 | 2498 | 919 | 184 | 29 | 0.05769 | {3:24,4:96,5:32,8:1} |

maxTilt rises 0.05207 to 0.05769 (2.98 to 3.31 degrees) on the denser cage. The 1/12 departure at
(0.5,0.5,0) is not demonstrated gone: the Catmull-Clark step displacement at that vertex reads 0.04419
in both states, so the point is no longer a valence-2 pinch but the local displacement is unchanged by
this measure. Needs an eye check or a density-matched measure before it is claimed as fixed.

## Density-matched verdict on the car, and the bevel comparison image (2026-12-08)

Vertex counts are not comparable across the two states (2498 against 1986 surface verts), so the car
was measured with rays instead: a fixed grid of rays along +x over the near face, the same (y,z) sample
points in both states, against the level-2 surface. Each hit gives depth behind the near plane
(d = x_hit - min x) and the surface tilt there. Tessellation cannot enter the number.

Flat footprint (samples sitting on the near plane, d < 0.02): same in both states, y -0.43..0.47,
z -0.47..0.47. Interior window: central 60 percent of it, 784 samples over 0.3136 area, identical in
both states.

| interior window | dmax | d99 | mean | maxTilt |
|---|---|---|---|---|
| SUBD_CELLS=0 | 0.000193 | 0.000111 | 0.000002 | 0.01822 |
| SUBD_CELLS=1 | 0 | 0 | 0 | 0 |

Whole near slab (all samples, rim included): off 3488 samples, dmax 0.49939, mean 0.095815; on 3590
samples, dmax 0.491986, mean 0.091572.

The 1/12 corner, nearest grid point (0.49,-0.01) to (0.5,0.5,0): off depth 0.081901, tilt 0.9469;
on depth 0.088011, tilt 0.8692. The corner departure is essentially unchanged and is a corner effect,
not the wave. The wave was inside the flat face, and it is gone.

Verdict: the fix helped on the car (interior ripple 1.9e-4 with a 0.018 tilt, to exactly zero), and did
not touch the corner departure. The earlier vertex-based maxTilt 0.05207 to 0.05769 measured different
vertex sets at the rim and is not used as the verdict.

Image: `/downloads/bevel-corner-ours-vs-blender.png`, left = our car roof corner drawn as cage rings
(25 converging at one point, 33 rings within 0.14), right = Blender 5.0.1 cube with all 12 edges
beveled, width 0.3, one segment, drawn as a wireframe copy (24 verts all valence 4, 18 quads, 8 corner
triangles). Harnesses: `car270.js` (ray measure), `car271.js` (corner render), `/tmp/bev_corner.py`
(Blender render).

## Bevel parity against bpy, case by case (2026-12-08)

Blender side: bpy 5.0.1, cube size 2, `bpy.ops.mesh.bevel(offset=w, segments=s, affect='EDGES',
clamp_overlap=True)`. Ours: the app's cube (edge 1), so a Blender width w on edge 2 is our w/2.
Flag: `window.BEVEL_FACE_RING`. It only changes the cage rings; the face layer is the same either way.

| case | Blender verts/edges/faces | Blender faces | Blender valence | ours verts/edges/faces | ours faces | ours valence | match |
|---|---|---|---|---|---|---|---|
| C1 all 12 edges, 0.3, seg 1 | 24/48/26 | 8 tri, 18 quad | {4:24} | 24/48/26 | 8 tri, 18 quad | {4:24} | YES |
| C2 seg 2 | 56/108/54 | 54 quad | {3:8, 4:48} | 48/84/38 | 30 quad, 8 hexagon | {3:24, 4:24} | NO |
| C2b seg 3 | 96/192/98 | 8 tri, 90 quad | {4:96} | 72/120/50 | 42 quad, 8 nonagon | {3:48, 4:24} | NO |
| C3 partial, 3 edges at one corner | 13/21/10 | 1 tri, 6 quad, 3 n-gon | {3:10, 4:3} | 13/21/10 | 1 tri, 6 quad, 3 pentagon | {3:10, 4:3} | YES |
| C4 w 0.9 (45% of edge) | 24/48/26 | 8 tri, 18 quad | {4:24} | 24/48/26 | 8 tri, 18 quad | {4:24} | YES |
| C4 past the limit, w 1.2 and 2.0 | 24/48/26 | 8 tri, 18 quad | {4:24} | 14/24/14 | 8 tri, 6 quad | {3:8, 4:6} | NO |

Cage (what Catmull-Clark uses) on C1:
- BEVEL_FACE_RING=1: 26 rings (8 tri, 18 quad), 24 points, 48 edges, valence {4:24} - identical to the
  face layer and to Blender.
- BEVEL_FACE_RING=0: 32 rings (20 tri, 12 quad), 24 points, 54 edges, valence {4:12, 5:12} - six extra
  edges, the six shrunk faces represented as triangles with a diagonal, twelve vertices pushed to 5.

C3 cage with the flag on: 10 rings (1 tri, 6 quad, 3 pentagon), 13 points, 21 edges, {3:10, 4:3}, also
identical to Blender.

Clamping: Blender does not clamp at 0.9 or 0.99 of a half-edge; it clamps at 50% of the edge (offset
1.0 on edge 2, corner vertex lands at (0,0,1)) and keeps the full 24/48/26 connectivity even then. Ours
clamps at the same 50% (asked 0.6 and 1.0 on the unit cube, used 0.5) but drops the six collapsed faces,
so at the clamp our counts are 14/24/14.

On the car the flag is not usable yet: at S7 with BEVEL_FACE_RING=1 the roof corner point
(-0.0228, 3.2323, -0.25) becomes valence 2 with two merged rings, a 17-gon and a 28-gon, where the flag
off gives the 25-triangle pole. Both are wrong; the flag fixes the cube and breaks the car.

## Corner patch, attempt 1: reverted (2026-12-08)

Blender's vertex mesh measured (bpy 5.0.1, cube, offset 0.3), corner at (1,1,1), patch ring points
0.3 from the corner on the shrunk faces:

- 2 segments: 7 points (6 on the ring + 1 centre at (0.873,0.873,0.873)) and 3 quads, each
  [face corner, next side point, centre, previous side point].
- 3 segments: 12 points (9 on the ring + 3 inner at (0.843,0.843,0.921), (0.921,0.843,0.843),
  (0.843,0.921,0.843)) and 7 faces: 3 corner quads [face corner, next side point, its inner, previous
  side point], 3 side quads [last side point, first point of the next side, next inner, this inner],
  and 1 centre triangle over the 3 inner points.
- The inner points are not affine combinations of the patch corners: the patch is a curved surface on
  the bevel profile, so matching their positions needs the profile sampling, not barycentric
  interpolation.

Attempt: the 2-segment grid built as three quads round a ring centroid. Cage came out 54 quads, 56
points, 108 edges, which is Blender's face, point and edge count exactly, but the valence histogram was
{3:20, 4:24, 5:12} against Blender's {4:48}, and the face layer did not pick the new patch up at all
(38 faces, 30 quads + 8 hexagons, unchanged), so the two layers disagreed. The 3-segment version
produced the right face count per patch but its non-planar quads split into triangles: 56 tris against
Blender's 8. Reverted rather than leave it behind a flag. BEVEL_FACE_RING parity on case 1 is intact
after the revert (26 rings, 24 points, 48 edges, {4:24}).

What it needs: the patch built through the polygon write-back the strips already use, with the old
patch face added to `rec.skip`, so the face layer and the cage are the same set of faces.

## Grid Fill corner patch (2 and 3 segments) - parity on the cage

Blender's bevel does not cover a corner with one n-gon above 1 segment. For a 3-way corner whose
edges meet at right angles, `adj_vmesh` (bmesh_bevel.cc:5082) calls `tri_corner_adj_vmesh` (4953):
the corner's vertex mesh is the unit-cube-corner grid pushed through `make_unit_cube_map(va,vb,vc,vd)`
with its centre at `M_SQRT1_3`, then snapped to the profile. `bevel_build_rings` (5888) makes the
faces: 2 segments = one quad per side round the centre; 3 segments = a corner quad and a side quad
per side plus a centre triangle.

Implemented in the corner block of `bevelSel`, flag `window.BEVEL_GRIDFILL` (on by default, `=0`
restores the single n-gon). Cage, ours vs Blender (bpy 5.0.1, cube size 2, offset 0.3, ours is the
unit cube at 0.15):

| case | ours (V/E/F, faces, valence) | Blender | verdict |
|---|---|---|---|
| 12 edges, seg 1 | 24/48/26 (8 tri 18 quad) {4:24} | same | match |
| 12 edges, seg 2 | 56/108/54 (54 quad) {3:8, 4:48} | same | match |
| 12 edges, seg 3 | 96/192/98 (8 tri 90 quad) {4:96} | same | match |
| 3 edges at one corner, seg 1 | 13/21/10 (1 tri 6 quad 3 n-gon) {3:10, 4:3} | same | match |
| width 0.45, seg 1 | 24/48/26 {4:24} | same | match |

The 8 valence-3 points at seg 2 are the eight patch centres, exactly as in Blender.

Face layer is a separate matter: our triangle mesh splits the non-planar patch quads, so seg 2 reads
78 faces (48 tri + 30 quad) against Blender's 54 quads. Same defect class as the neighbour faces
being split into triangles instead of staying pentagons - a face-layer item, not a hole.

Geometry still differs at the corner: our strip end column bulges along the beveled edge as well as
across it. At width 0.2 the mid point is (0.2172, 0.4414, 0.4414) where Blender's is
(0.4414, 0.3, 0.4414) - the profile-plane coordinate is 0.083 short. Counts are unaffected; this is
the corner shape, and it is the next shape item after the clamp case.

## Clamp default off, and the tear at widths past the local edge length

Blender's clamp_overlap default is False, so the app's clamp now defaults off (BEVEL_CLAMP===1 turns it
on; the تداخل button still toggles it). Car, same build both states:

| width asked | clamp | width used | mesh | cage |
|---|---|---|---|---|
| app's own (0.0364) | on | 0.0364 | 598 tri, 897 e, 0 open, 0 non-manifold | 425 rings, 301 pts, valence {2:20,3:26,4:103,5:82,6:40,7:6,8:2,9:2,10:14,14:6} |
| app's own (0.0364) | off | 0.0364 | identical | identical |
| 0.12 | on | 0.0656 | 582 tri, 873 e, 0 open, 0 non-manifold | 421 rings, 293 pts |
| 0.12 | off | 0.1200 | 563 tri, 871 e, **53 open**, 0 non-manifold | 452 rings, 301 pts, one 21-valent point |

So the clamp never binds at the width the app picks, and past the local edge length our bevel tears
while Blender stays closed (it self-intersects instead of leaving holes).

Where the 53 open edges are: two closed rectangles of unmatched edges, one on the roof plane y=3.2323
and one on the cabin top y=2.2754, e.g. (-0.2, 3.2323, -0.25)-(0.2, 3.2323, -0.25) and its three
counterparts. Those are the boundaries of the two large top panels, so those panels' polygons no
longer match the strips that should meet them.

Ruled out: the vertex merge tolerance. Raising addV's position key from 1e-4 to 1e-6 leaves the mesh
byte-identical (563 tris, 53 open), so coincident-point welding is not the cause. (Probe reverted.)

Next: dump the shrunk roof polygon's ids and points at that width and see whether doShrink drops it or
emits it with a boundary the strips do not share. The roof's boundary is subdivided into segments as
short as 0.023 while the offset is 0.12, so the shrunk points overshoot their neighbours.

## BEVEL_FACE_RING on the car: it was never the flag

Same car input, same width, both states: the mesh is identical (598 tris, 897 edges, 0 open, 0
non-manifold, 301 cage points). Only the cage grouping changes: 526 rings {3:424,4:90,5:12} with the
flag off, 425 rings {3:318,4:90,5:8,13:4,17:4,28:1} with it on, worst valence 25 vs 14. The 28-ring is
the roof perimeter at y=3.2323, the four 17-rings are the wall panels, and the 20 valence-2 points sit
mid-edge between two panels. Nothing merged across faces; the earlier reading was wrong.

Tear diagnosis, second pass (width 0.12, clamp off, car): the panels are not missing. Cage rings lying
flat in the roof plane y=3.232: 16, and in the cabin top y=2.275: 60, largest ring still 28 points.
So the roof polygon exists; what is missing is the strip over the roof's boundary edge. The unmatched
long edges, e.g. (-0.2, 3.2323, -0.25)-(0.2, 3.2323, -0.25), are the side wall's own top edge, still
whole, with no strip quad consuming it. Next: instrument the strip builder for those edges at that
width (does it skip the edge, or are its quads dropped because their ids collapsed?).

Tear diagnosis, third pass: the strips are not skipped. Instrumented every silent return in the strip
builder and ran the car at width 0.12 with the clamp off: 32 beveled edges, 32 strips built, zero
skipped (arr/skReb/skT/skRec/skAB all zero, noLoop 0). So every strip exists and its end points are the
same meetP points the panels keep. The break is therefore in how the panel polygon itself is written:
at that width its shrunk points overshoot their neighbours along a boundary subdivided into 0.023
segments, the polygon self-intersects, and the write-back's ear-clip-then-fan does not leave its
boundary closed. Next run: compare the emitted triangles of one roof-adjacent panel against its own
boundary loop, and make the fallback keep the boundary (fan from a corner, or split at the crossing)
instead of dropping the closing edges. Instrumentation reverted.

Tear diagnosis, fourth pass: the panel ring is not simple. Dumped the roof ring (28 points) at width
0.12, clamp off. Its point order is scrambled along the boundary: the points on the x=-0.25 side come
out as z = -0.011, -0.114, +0.114, +0.011, +0.239, i.e. not monotonic, and the ring jumps from
(-0.05, -0.25) to (-0.2, -0.25) and then into the interior at (-0.175, -0.136). Cause: the roof's
boundary is subdivided into 0.023 segments, and at a nearly straight vertex where both edges are
beveled meetP takes the two-point branch, sliding each point D=0.12 along its own edge. Every vertex's
two points therefore land past its neighbours, so the ring crosses itself. Blender produces the same
crossing with clamp_overlap False, but keeps the face and lets it self-intersect; our write-back then
leaves boundary edges unmatched (the long 0.4 edges with one triangle each). Fix goes in the polygon
write-back for a non-simple ring: fill it so every boundary edge is used once, overlapping triangles
allowed, the way Blender keeps a self-intersecting face closed.

Tried the obvious fix and it did not move the number: added a non-simple-ring check to writeBack and
fanned such rings from their first point instead of ear-clipping. Car at 0.12 with the clamp off is
still 563 tris / 871 edges / 53 open, and the cube battery is unchanged (C1 26F, C2 54F cage, C3 10F,
C4 26F). So the roof and wall panels are not going through the single-ring path in writeBack: either
they arrive as a multi-ring polygon (ringsX longer than one, which goes to triPolyHoles) or they are
pushed as several polygons. Next run starts there - log which branch each panel takes. Change reverted.

Branch logging, and it moves the diagnosis again: the roof panel is ONE polygon of 16 points in the
write-back (297 polygons total, none with holes, none above 20 points), while the cage ring built from
it has 28. So the panel's ring loses points before it is written: its boundary has 28 vertices at that
width but the polygon handed over has 16. The strips over the beveled boundary segments then attach to
points the panel no longer carries, which is the open seam. Next run: dump the roof face's meetP output
per loop vertex against ringsX length at width 0.12 to see which points the dedupe or the two-point
branch drops. Instrumentation reverted.

## Section 6 item 1: one shared number in the edit bar (2026-12-07)

The ten always-visible per-tool boxes are gone. The bar now has one field, and its label, step and range
follow the tool that last ran - Blender's idea is the operator's number in the Adjust Last Operation panel;
on a phone the same thing has to be one control, not a wall of them. Drag the label to scrub (8 px per step),
type in the box to set it exactly, ↺ puts the tool back on its own automatic value. The value is still the
per-tool store (`kk-ed-params` in localStorage) that the tools already read, so nothing about how a tool
consumes its number changed.

The field follows: سحب (extrude), إنسِت (inset), حلقة (loop cut), دمج (merge), زاوية اللف (spin),
زاوية (auto smooth), طيّة (crease). Bevel keeps its own three boxes in its own row, and the toggles
(طيّة / تساوي / فردي / متصل) stay where they were.

Measured (`num3.js`, cube, edit mode):
- stored `{"extrude":0.12}` survives a reload and shows as 0.12 on entry;
- extrude with 0.12 in the field lifts the top face exactly 0.12 (y 1.02 -> 1.14), and with the field
  cleared the same tap gives the automatic 0.17 (12% of the 1.414 diagonal);
- ↺ empties the field and the store goes back to `{}`;
- a 40 px drag on the label moves 0.01 x 5 = 0.05 and stores it;
- after each tool the label reads its own name: حلقة / دمج / زاوية / زاوية اللف.

Not done: dragging the field does not re-run the last operation live (Blender's panel does); the knobs
under the tools (the bevel width slider, the loop-cut drag, the extrude/inset drag) are still the live
scrub path. Recorded, not hidden.

## Section 6 item 2a: a face selection subdivides the face, not just its border

Blender hands `subdivide_edges` the edges of the selected faces, interior ones included. Ours added only
the edges on the selection's border, and that had two visible consequences:

- a face on a plane or on a wall panel did nothing at all. Every edge of that face is a mesh boundary edge
  with a single face beside it, and the old test read "all faces beside this edge are selected" as "this
  edge is interior", so the cut set came out empty;
- selecting every face gave an empty cut set too, so "subdivide the whole object" was a no-op with an
  alert.

Now every edge with at least one selected face beside it is cut. Measured (`grid1.js` / `grid2.js`):

| object | selection | cuts | tris | verts | euler | boundary | non-manifold | winding |
|---|---|---|---|---|---|---|---|---|
| plane | 1 face | 1 | 2 -> 8 | 9 | 1 | 8 | 0 | ok |
| plane | 1 face | 2 | 2 -> 18 | 16 | 1 | 12 | 0 | ok |
| plane | all faces | 1 | 2 -> 8 | 9 | 1 | 8 | 0 | ok |
| cube | 1 face | 1 | 12 -> 22 | 13 | 2 | 0 | 0 | ok |
| cube | 1 face | 2 | 12 -> 36 | 20 | 2 | 0 | 0 | ok |
| cube | 2 faces | 1 | 12 -> 32 | 18 | 2 | 0 | 0 | ok |
| cube | all 6 faces | 1 | 12 -> 48 | 26 | 2 | 0 | 0 | ok |
| cube | all 6 faces | 2 | 12 -> 108 | 56 | 2 | 0 | 0 | ok |

The counts are the grids the numbers imply: a quad with one cut per edge is 8 triangles and 9 verts, six of
them on a cube is 48 and 26 (8 corners + 12 edge points + 6 centres), and at two cuts 108 and 56
(8 + 24 + 24). A plane stays a disk (euler 1) with its perimeter split into 8 and 12 edges.

### The grid has to be recorded as cut lines, or the core merges it away

Filling the face with a lattice is not enough: `buildCore` merges coplanar triangles into one face, so on the
very next rebuild the new cells went straight back into the face that was cut. Measured before the fix: a cube
face with one cut went 12 -> 22 triangles and the edge count rose 12 -> 20, but the face count stayed at **6** -
the grid existed only as triangles, and nothing new could be selected or tapped.

The lattice lines are now added to `seams` and, like extrude's, saved on the object as `edSeams` so they
survive leaving and re-entering edit mode. Measured after the fix (`grid4.js`, one face selected):

| object | cuts | tris | faces before -> after | edges before -> after | faces after exit+re-enter |
|---|---|---|---|---|---|
| cube | 1 | 12 -> 22 | 6 -> 9 | 12 -> 20 | 9 |
| cube | 2 | 12 -> 36 | 6 -> 14 | 12 -> 32 | 14 |
| plane | 2 | 2 -> 18 | 1 -> 9 | 4 -> 24 | 9 |
| prism | 1 | 12 -> 22 | 5 -> 8 | 9 -> 17 | 8 |

4-1+4 = 9 cells for one cut and 4-1+9 = 14 for two, which is what the counts show.

Integrity on the curved shapes, one face selected, 1 and 2 cuts (`grid5.js`): sphere 720 -> 766 / 814 tris,
cylinder 96 -> 106 / 120, torus 768 -> 778 / 792, prism 12 -> 22 / 36 - all euler 2 (torus 0), 0 boundary,
0 non-manifold, winding ok, 0 degenerate.

**Limit, recorded:** a face with more than four sides still has no lattice (Blender's `subdivide_face_center`
covers that case with a fan through the centre). The sphere is the visible one - its faces merge into quads of
five or six boundary verts, so subdividing one adds the cut points along its border and leaves the face whole:
720 -> 766 triangles, faces unchanged at 338, no new cells.

## Section 6 item 3: symmetrize's axis and side are bar controls now

They were `window.SYM_AXIS` / `window.SYM_DIR` only, which meant a phone could not reach them at all - the
tool always used whatever the console had set. Blender has the same two as the operator's direction enum and
its axis (`bmesh_opdefines.cc:2878`). Two buttons in the params row: «محور X/Y/Z» cycles, «جهة +/−» flips, both
stored with the rest of the per-tool values so the choice survives a reload.

Measured (`sym2.js`; cube with its top face extruded 0.4, so the shape is asymmetric in Y, then all faces
selected and symmetrized):

| axis | side | tris | verts | euler | boundary | non-manifold | winding | size after |
|---|---|---|---|---|---|---|---|---|
| X | + | 20 -> 44 | 24 | 2 | 0 | 0 | ok | 1 x 1.17 x 1 |
| Y | + | 20 -> 28 | 16 | 2 | 0 | 0 | ok | 1 x 1 x 1 |
| X | − | 20 -> 44 | 24 | 2 | 0 | 0 | ok | 1 x 1.17 x 1 |

The axis is doing the work: symmetrizing across X leaves the 0.17 Y overhang alone, symmetrizing across Y
cuts it away and mirrors the other half. The buttons cycle X -> Y -> Z -> X and + -> −, and both land in
`kk-ed-params`.

### Bridge, open chains: recorded, no code change

The refusal stays and it is not laziness. Two open chains that are already joined by faces are the case that
was tried before and failed: bridging across them makes a quad over a face that already exists, which leaves an
edge carrying three faces. A version that is safe needs a guard that refuses when any existing face already
holds vertices from both chains, and a reachable case to test it on - inside this app there is not one: two
separate patches in one object each have a closed border, and the rims a modeller bridges are closed loops.
`twist_offset` is already shipped (`window.BRIDGE_TWIST`); `use_merge` is the remaining piece and it is a
different operator in Blender (weld instead of bridge), not a flag.

## Knife: a tap snaps to the nearest vertex, then the nearest edge

Blender's knife snaps the click before it becomes a point: `knife_snap_update_from_ob` in
`editmesh_knife.cc` projects every vertex, every edge and the faces under the cursor and takes the closest
candidate inside its epsilon. Ours took the raw raycast point, so a tap a few pixels off a corner cut wherever
the finger happened to land - and the finger cannot correct that.

`kpSnap` now runs on every tap before the point is stored: nearest vertex within 15 px, else nearest point on
an edge within 11 px, else the point stays on the face. The thresholds are in pixels, so they mean the same
thing at any zoom.

Measured (`kn5.js`; cube, edit mode, knife armed, two taps at the two diagonal corners of the top face, each
tap offset by +6/+4 px):

| | points recorded | faces | tris | verts | result |
|---|---|---|---|---|---|
| before | (-2.4026, 1.0200, 1.3756) and (-1.4891, **0.9707**, 2.2614) | 6 -> 6 | 12 -> 12 | 8 -> 8 | nothing cut; the second tap had fallen onto the side face 5 cm below |
| after | (-2.4891, 1.0200, 1.3257) and (-1.4891, 1.0200, 2.3257) | 6 -> 7 | 12 -> 12 | 8 -> 8 | the two taps are the exact corners, and the cut runs corner to corner |

Both points in the after row are the cube's own corner coordinates. The triangle count stays at 12 because the
corner-to-corner cut on a quad lands on the diagonal the two triangles already shared; the face count going
6 -> 7 is the cut becoming a real edge, and no vertex is created because both ends were existing corners.

Not done: snapping to a vertex or edge that is *inside* the face under the cursor (Blender snaps to any
candidate, ours only to the boundary of the face the ray hit). Recorded, not hidden.

## Spin: the target topology, written down before the rewrite

Blender's spin is not one ribbon swept in a loop. `bmo_spin_exec` (`bmo_dupe.cc`, 547) walks the steps and, for
each one, runs `extrude_face_region` on **the geometry the previous step produced** (`geom_last.out`), then
rotates that new geometry by `angle_total * (a+1) / steps`. The extrude is called with
`use_keep_orig = use_merge`, and `use_merge` is only true when the caller asks for it *and* the sweep is a full
360 with `steps >= 3`. At 90 degrees it is false, so the first step consumes the input face and every step after
it extrudes the cap the step before left behind.

What that means for one quad face, 90 degrees, no twist:

| steps | rings | verts | side quads | cap | faces | edges | tris | euler | boundary | non-manifold |
|---|---|---|---|---|---|---|---|---|---|---|
| 4 | 5 | 20 | 4 x 4 = 16 | 1 | 17 | 36 | 34 | 1 | 4 | 0 |
| 12 | 13 | 52 | 12 x 4 = 48 | 1 | 49 | 100 | 98 | 1 | 4 | 0 |

The start of the sweep is an **open boundary ring of 4 edges**, not a cap: the input face was consumed by the
first extrude. The far end is capped by the last extruded face. That is why euler is 1 and not 2 - the result is
a tube with one lid. Edges are `4 * rings` along the sweep plus `4 * steps` across it.

A full 360 with `use_merge` on would instead splice the last ring's verts and edges back onto the first
(`BM_vert_splice`, then the edge loop), giving euler 2, boundary 0, verts `4 * steps`, faces `4 * steps`, and
that is the case to check after the 90 degree case works.

Measured today, same harness (`spin4.js`, cube top face, 90 degrees):

| steps | verts | edges | tris | euler | boundary | non-manifold |
|---|---|---|---|---|---|---|
| 4 | 24 | 67 | 46 | 3 | 0 | 4 |
| 12 | 56 | 163 | 110 | 3 | 0 | 4 |

The ring count is already right (24 = 4 + 4 x 5, 56 = 4 + 4 x 13). The damage is in the faces and edges: the
ribbon closes the start end, adds 6 faces over the target at both step counts, and leaves 4 edges carrying more
than two faces - the seam where the ribbon meets itself. Those 4 edges are what a finger sees as the crumple.

Success for the rewrite is the first table: at 4 steps 20 verts / 36 edges / 17 faces / 34 tris / euler 1 /
boundary 4 / non-manifold 0, and at 12 steps 52 / 100 / 49 / 98 / 1 / 4 / 0. Anything else is a different shape
of wrong, and the numbers say which way.

## SUBD_CELLS rebuilt on recovery-wip (2026-12-08, second agent)

The patch was lost with the first agent's box. Rebuilt from the current code, not from the patch text,
because later snapshot restores had rewritten the three sites it touched:

- `poly` in `subdivideSel` had lost its `meta` argument, so `poly(rec,outer,mat,N,1,{src,holes})` was
  passing `src` and `holes` into nothing. It takes `meta` again and stores `src`, `holes` and `cellRings`.
- a new `cellOf(m,rec,[v0,v1,v2])` returns the cage cell a triangle belongs to, read from the cage the
  mesh already carries (`m.userData.edCage.rings`), with this op's cut points inserted wherever one
  lands on a cell edge.
- `keepFaces` hands those cell rings to the polygon, and `writeBack` gives the cage `pl.cellRings`
  instead of the merged boundary ring.

Flag: `window.SUBD_CELLS`, on by default; `=0` restores the merged boundary ring.

Measured on the car build (`node car.js 0.12 0 1`), cage read at S4 (subdivide the top faces):

| | rings | ring sizes | points | edges | valence |
|---|---|---|---|---|---|
| SUBD_CELLS=0 | 209 | {3:208, 32:1} | 121 | 328 | {3:16, 4:18, 5:2, 6:69, 7:16} |
| SUBD_CELLS=1 | 217 | {3:208, 6:4, 8:5} | 129 | 344 | {2:4, 3:16, 4:14, 5:10, 6:69, 7:16} |

The kept face's 32-point merged ring is replaced by its cells (four 6-gons, five 8-gons). Triangles are
untouched: 208 written, 238 total, and the face layer is identical both ways (38 faces, 121 verts).
The four valence-2 points are cut points on the kept face's outer boundary whose neighbour across that
edge is a fan face, and the fan path still writes its triangles without a ring.

Unchanged by the flag, measured on the same tree:

- car at 0.12, clamp off, seg 1: 588 triangles, 236 edges, 0 open, 0 non-manifold, 296 verts, 62 faces.
  Same with BEVEL_FACE_RING=0/1 x SUBD_CELLS=0/1 (all four 588), so this fix does not move that number.
- cube bevel battery with BEVEL_FACE_RING=1, width 0.15: C1 26 faces (8 tri, 18 quad) {4:24}; C3 10
  (1 tri, 6 quads, 3 pentagons) {3:10, 4:3}; C4 26. C2 at 2 segments: cage 54 quads, 56 points, 108
  edges, {3:8, 4:48} = Blender exactly, but the face layer reads 78 (30 quads + 48 triangles) because
  the corner patch's three non-planar quads per corner are coplanar-merged into two triangles each.
- cube partial subdivide, one face: 1 cut 13 verts / 17 faces (12 tri + 5 quads) {3:4, 4:1, 5:8} /
  0 open; 2 cuts 20 verts / 22 faces (8 tri + 14 quads). Two faces: 18 verts / 16 faces when the pair
  is opposite (16 quads, {3:8, 4:10}); the adjacent pair gives 17 verts / 18 faces. All 0 open, 0
  non-manifold. These come out the same with the flag on or off, because in those scenes every cut
  face is a quad or a triangle, so the kept-n-gon path never runs.

## The bevel hole at the roof corners: real, and where it comes from (2026-12-08)

Reader (justified, independent of the app's core): walk the geometry's index buffer, key every corner
by position at 1e-4, count how many triangles use each undirected edge. An edge used by exactly one
triangle is a boundary edge; more than two is non-manifold. Then walk the boundary edges into loops.

Harness: `node car_tear4.js <BEVEL_D> <clamp> 1` (`0` as the width means do not set BEVEL_D, i.e. the
automatic width). Note that `car.js 0.12 0 1` does NOT apply 0.12: `bevelSel` ignores its argument and
uses `window.BEVEL_D` when set, otherwise 22% of the average selected edge, which on this car is
0.0528.

| BEVEL_D | clamp | tris | edges | open | non-manifold | boundary loops |
|---|---|---|---|---|---|---|
| auto (0.0528) | off | 588 | 882 | 0 | 0 | 0 |
| 0.05 | off | 588 | 882 | 0 | 0 | 0 |
| 0.08 | off | 564 | 860 | 28 | 0 | - |
| 0.12 | off | 529 | 816 | 45 | 0 | 4: sizes 14, 14, 3, 14 |
| 0.16 | off | 547 | 836 | 31 | 0 | - |
| 0.20 | off | 497 | 783 | 105 | 15 | - |
| 0.24 | off | 567 | 868 | 35 | 0 | - |
| 0.45 | off | 567 | 868 | 35 | 0 | - |
| 0.45 | on | 548 | 846 | 48 | 0 | - |

The mesh is closed at every stage before the bevel (S1 0, S2 0, S3 0, S4 0, S6 0 open) and tears only
in S7. At 0.12 the four holes sit at (0.5, 2.031, 0.044), (-0.5, 2.031, -0.044), (-0.1, 2.031, -0.5),
(-0.011, 2.031, 0.5): the four corners of the cabin roof, three with 14 boundary edges and one with 3.

So the old harness's "53 open edges" was this defect at a wider setting, not a reader artifact. The
arithmetic closes: a 25-triangle patch with 11 interior edges has 3*25-2*11 = 53 boundary edges, and
removing it takes 882-11 = 871 edges, which is exactly the old pair of numbers. The old "563 triangles"
is that torn surface, not a target.

## The face layer from the written polygons (OSH_FACES), 2026-12-08

Flag: `window.OSH_FACES=1`, off by default. `buildCore` builds `core.F` by merging triangles whose
normals agree to 0.9995, so a face the operations wrote as one polygon but which is not planar (a bevel
corner patch on the rounded profile) reads as two faces. With the flag on, a triangle joins the smallest
polygon the mesh already carries (`userData.edCage.rings`, rings of 4 or more points) that holds its
three corners; every triangle no polygon covers still goes through the merge, so a mesh written without
rings behaves as before. A three-point ring is a lone triangle, not a polygon, and is left to the merge.

Cube bevel battery, width 0.15 (BEVEL_D, so the width is the one asked for), BEVEL_FACE_RING=1:

| case | flag off (face layer) | flag on (face layer) | cage, both |
|---|---|---|---|
| C1, 1 seg | 26 (8 tri, 18 quads) | 26 | 26 |
| C2, 2 seg | 78 (30 quads, 48 tris) | 54 quads, {3:8, 4:48} | 54 quads, {3:8, 4:48} |
| C3, 3 edges at a corner | 10 (1 tri, 6 quads, 3 pentagons) | 10 | 10 |
| C4, overlap | 26 | 26 | 26 |

C2 now reads Blender's 54 faces. Cube partial subdivide is unchanged by the flag: 17 / 22 / 18 faces,
0 open, 0 non-manifold.

Render comparison, same page, same scene (cube, all 12 edges bevelled, 2 segments, width 0.15),
screenshots 520x760: run to run 0 differing pixels, flag off against flag on 0 differing pixels of
395,200. The surface is pixel-identical.

Existing model (built-in 🚗 سيدان, 2025 triangles, 575 faces):

- entering edit mode: identical state (1030 verts, 1484 edges, 575 faces, 2025 tris). The render differs
  in 43 pixels of 395,200, one small patch of the cage overlay.
- after subdivide with every face selected: identical mesh (2935 verts, 5819 triangles) but the face
  layer differs by 4 faces (2161 against 2165) and the cage by 13 edges, so the edit-mode overlay
  differs in 1384 pixels of 395,200 (0.35%). The surface is the same.

So on a real model the mesh is identical and only the overlay moves. The car harness diverges far more
(588 to 1092 triangles) for a different reason: it selects its top band by face centroid, and with the
polygon face layer that band is 16 faces instead of 1, so the extrude acts on 16 faces. That is the
harness leaning on the merged layer, not a rendering change. Off by default until the tools and the
harness are re-based on the polygon layer.
## Band selection, re-based on the layer (this pass)

The old band pick was `centroid.y >= thr && n.y > 0.5`. That reads the merged layer: with the polygon
face layer the same band comes back as 16 quads instead of 1 face, and everything downstream inherits
the difference. The new pick is granularity-free: take the highest plane of the mesh, then select every
face whose normal points up and whose vertices all lie on that plane (1e-3). It names a region, not a
face count, so both layers hand it the same surface.

`test/harness-band/car_stage2.js` runs the car through S1 (subdivide all), S2 (subdivide all),
S3 (extrude the top band 0.20), S4 (subdivide the band), S6 (extrude the band 0.20), S7 (bevel every
edge) with OSH_FACES on or off, and prints state, distinct vertex positions and a position hash per
stage. `band_probe.js` dumps the top plane itself.

Band, S2, both flags, highest plane y = 0.51:

| flag | top-plane faces | by sides | area |
|---|---|---|---|
| OSH_FACES=0 (merged layer) | 9 | {4:4, 6:4, 8:1} | 1.68 |
| OSH_FACES=1 (polygon layer) | 16 | {4:16} | 1.68 |

Same plane, same area, same 16 boundary edges. The merged layer is not one clean face there: the
coplanar merge leaves four quads, four hexagons and one octagon covering the same 1.68.

Car through the stages, automatic width, 1 segment:

| stage | flag off V/E/F/T | flag on V/E/F/T | shared positions | only off | only on |
|---|---|---|---|---|---|
| S1 | 26/48/24/48 | 26/48/24/48 | 26 | 0 | 0 |
| S2 | 98/144/54/192 | 98/192/96/192 | 98 | 0 | 0 |
| S3 | 113/124/38/222 | 114/148/53/224 | 113 | 0 | 1 |
| S4 | 121/140/38/238 | 170/252/101/336 | 121 | 0 | 49 |
| S6 | 153/144/38/302 | 202/256/101/400 | 153 | 0 | 49 |
| S7 | 296/236/62/588 | 548/976/414/1092 | 0 | 296 | 548 |

Width used, S7: 0.052803 (off), 0.045643 (on). Neither was passed; both are 22% of the average selected
edge, and the average differs because the S6 edge sets differ.

Reading:

- S1 and S2 are identical in geometry: same 98 positions, same hash, same 192 triangles. The flag changes
  the face layer only, which is the intent.
- S3 extrudes the same region (area 1.68, 16 boundary edges) and lands within one point: the flag-on run
  carries one extra vertex. 9 faces against 16 quads is why the bridged band is not identical.
- From S4 on the flag-on mesh is a strict refinement: every position the off run has, it has, plus 49
  more from subdividing 16 quads instead of the ragged 9. That is the finer layer doing its job, not a
  defect, but it means the two runs cannot be compared by triangle count past S3.
- S7 shares nothing with the off run because the bevel runs on a different edge set and the automatic
  width lands elsewhere (0.0456 against 0.0528). Any comparison at S7 has to pin the width.

So the harness band pick is fixed and the surface up to the extrude is the same. The triangle counts
cannot match across the flag while the ops act on faces, because the merged layer's own top band is
nine ragged n-gons. A like-for-like car measurement under the flag needs the width pinned and the band
selected by region, both of which the new harness does.

### Open item: one extra vertex at S3 under the flag

The extrude of the top band under OSH_FACES=1 lands 114 verts / 224 tris against 113 / 222. One vertex,
no missing points. Parked by decision (main, 14:23): not worth chasing in a harness-built scene; come
back only if the same shape shows up on a real model.

### The four roof corners, width pinned

`test/harness-band/car_corner4.js` reproduces the car and dumps every corner vertex the bevel patch
layer sees: bevelled edges at the vertex, columns, ring length, ids length, whether the Grid Fill gate
passed, whether a patch was built or the fallback n-gon ran. Width pinned at 0.12, BEVEL_CLAMP=0,
DUSED 0.12 on both runs.

Corner vertices seen, 108 total:

| class | count | Grid Fill gate | path |
|---|---|---|---|
| 3 columns, 4-point ring | 8 | false | fallback n-gon |
| 3 columns, 3-point ring | 8 | false | fallback n-gon |
| 2 columns, 3-point ring | 64 | false | fallback n-gon |
| 4 columns, 4-point ring | 28 | false | fallback n-gon |

The gate is `(SEG===2||SEG===3) && cols.length===3 && ids.length===3*SEG`. At 1 segment it is false for
every corner in the model, and at 2 segments the four-point ring still fails it (4 against 6). So Grid
Fill never runs at a roof corner, at any segment count.

No patch is dropped: every corner reports patched=false, fallback=true, ids all valid. The n-gon is
written over the ring and the hole survives it.

Tear at width 0.12: 1 segment 529 tris, 229 edges, 45 open edges in 4 loops of 14, 14, 3, 14 centred at
(0.5, 2.031, 0.044), (-0.5, 2.031, -0.044), (-0.1, 2.031, -0.5), (-0.011, 2.031, 0.5). 2 segments
1223 tris, 1262 edges, 56 open edges in 52 loops of one or two edges, 159 non-manifold edges.

The distinguishing fact: three bevelled edges at the corner, four points in the ring. Three columns
should give three points. Two strips are ending on the same column there, so the ring walk visits one
column twice and the patch gets a four-point hole where it expects three.

Caveat for the next run: the corner records carry `core.V[vi].p`, which is not in the loop centres'
space (topmost record reads y 1.276, the loops sit at 2.031), so the roof corners were picked by
three columns plus highest y, not by exact coordinate match. Mapping the two spaces is the first step.

### Blender's own rule for these corners (bmesh_bevel.cc, main, 8485 lines)

- `tri_corner_test` (line 5000) is the gate for Grid Fill: `bv->vmesh->count != 3` returns 0, so the
  corner must have exactly three BoundVerts; every beveled edge must carry the same offset
  (`compare_ff(e->offset_l, offset)`) or it returns -1; an edge with `|angle| <= 45deg` counts as
  in-plane and `in_plane_e` must equal `edgecount - 3`, so a valence-3 corner must have none; the
  total face angle must be within 45deg of 270deg; and finally `edgecount == 3 && selcount == 3`.
- So for a valence-3 corner with all three edges beveled, Blender's ring is three points. Three
  segments means nine, two means six. There is no configuration in which Blender's ring at such a
  corner is `3*SEG + 1`.

  CORRECTION (see "The corner is a pipe vertex" below): this holds only for a corner whose edges are
  not collinear in pairs. `pipe_test` accepts 3 or 4 boundary verts, so a straight-through corner may
  legitimately carry four.
- The two-strips-one-column case the source comment describes is Blender's weld: `build_vmesh`
  (line 6462) takes `selcount == 2 && vm->count == 2` as "just two beveled edges welded together",
  calls `move_weld_profile_planes` (2428) so both strips share one profile plane, and
  `bevel_vert_two_edges` (6401) closes a boundary-only vertex. It needs selcount 2. Our roof corner
  reports selcount 3 (three bevelled edges, three columns), so the weld path does not apply to it and
  the extra ring point is not a weld.

### Same cause at two segments

Corner classes at width 0.12, 2 segments:

| class | count | gate | path |
|---|---|---|---|
| 3 columns, 7-point ring | 8 | false | fallback n-gon |
| 3 columns, 6-point ring | 8 | true | Grid Fill, patched |
| 2 columns, 5-point ring | 64 | false | fallback |
| 4 columns, 8-point ring | 28 | false | fallback |

The eight malformed corners are the same eight at both segment counts, and their ring is `3*SEG + 1`
(4 at one segment, 7 at two). The eight well-formed three-column corners patch correctly at two
segments. So the two-segment damage is the same duplicate column, not a second cause; its different
shape (56 open edges in 52 loops of one or two edges, 159 non-manifold edges) comes from the finer
strips around the same holes. Not yet proven that all 52 loops belong to those eight corners.

### The fourth ring point is distinct, not a duplicate

Ring points of the eight malformed corners (core space, 5 decimals), width 0.12, one segment. First one:

```
(-0.19457, 0.265, 1.05537)
(-0.19457, 0.385, 1.05537)
(-0.19457, 0.385, 1.29537)
(-0.19457, 0.265, 1.29537)
```

All four share x = -0.19457. y takes two values 0.12 apart, exactly the bevel width. z takes two values
0.24 apart, two bevel widths. Minimum pairwise distance 0.12; no two points closer than 1e-4. So the
ring is a rectangle where a three-point corner ring is an L, and the fourth point is a real, separate
position, one bevel width off the third.

Consequence: the extra point is not a double push or a failed dedupe in the ring walk. The vertex mesh
itself carries four boundary verts at this corner where Blender builds three. The fix belongs upstream
of the walk, in whatever produced four strip ends here.

### Where the fourth point comes from: the three strip ends are a C, not a triangle

The three strip ends (columns) at one malformed corner, width 0.12, one segment, core space:

```
col0: (-0.19457, 0.265, 1.05537) -> (-0.19457, 0.385, 1.05537)   runs in y at z = 1.05537
col1: (-0.19457, 0.265, 1.29537) -> (-0.19457, 0.385, 1.29537)   runs in y at z = 1.29537
col2: (-0.19457, 0.265, 1.29537) -> (-0.19457, 0.265, 1.05537)   runs in z at y = 0.265
```

col2 shares one end with each of the other two, so the three columns close a triangle only if col0 and
col1 share their far end. They do not: col0 ends at (0.385, 1.05537), col1 at (0.385, 1.29537), one
profile width apart in z. The ring therefore holds four points, the four corners of a rectangle whose
fourth side has no column at all.

So the walk is appending a point that exists in the columns. The emitter is upstream: two strip ends
are produced where the corner needs one, offset from each other by 2w in z. This is close to the case
the source comment describes, except there the two strips end on the SAME column and the guard
`cols.every(sameCol)` catches it; here they end on two different points 2w apart and nothing catches it.

Measured, hard-skipping the walk's column append (line 3541):

| | tris | edges | open | loops |
|---|---|---|---|---|
| append as written | 529 | 229 | 45 | 4 (14, 14, 3, 14) at the roof |
| append skipped | 521 | 253 | 69 | 12: the four roof loops plus eight 3-edge holes at y = 0.09 |

The eight malformed corners become three-point rings when the append is skipped, which proves the
append is what adds the fourth point, but eight other corners then lose a point the append was
supplying. The append stays; the fix belongs where the strip ends are built, and the two y-parallel
columns are what to look at.

Debug payloads `ringPts`, `colPts`, `fpts` on `window.__vmdC` are measurement hooks, undefined in
normal use. `test/harness-band/car_fpts.js` prints them.

### The corner is a pipe vertex: Blender has a path for four boundary verts

The corner vertex is at (-0.19457, 0.385, 1.17537). Its three bevelled edges run to:

```
(-0.19457, 0.385, 0.91287)   along -z
(-0.19457, 0.385, 1.43787)   along +z
(-0.19457, 0.260, 1.17537)   along -y
```

Two of them are collinear: the corner sits straight through on the z line and carries a branch in y.
`pipe_test` (bmesh_bevel.cc:4347) is Blender's test for exactly this: "3 or 4 beveled edges, 2 in line
with each other... the vertex boundary should have 3 or 4 vertices in it, and all of the faces involved
should be parallel to the pipe edges." When it returns a pipe, `build_vmesh` hands the corner to
`bevel_build_rings(..., vpipe)` and `pipe_adj_vmesh` (5196) snaps the vertex mesh to the profile plane
perpendicular to the pipe. Its own comment names both counts: with `n_bndv == 3` it is "the triangular
corner between the two pipe profiles", with four it is the "4-way intersection".

So the four-point ring is not proof of a malformed corner. At a pipe vertex Blender builds four
boundary verts and covers them with an ADJ mesh snapped to the pipe profile. Our code has no pipe
concept at all: `cols.length===3` cannot see that two of the three edges are collinear, the tri-corner
gate then fails on the count, and the corner falls through to one n-gon over the four-point ring.

What that means for the fix: it is not "make the ring three points". It is to detect the collinear pair
the way pipe_test does, and build the corner the way pipe_adj_vmesh does, instead of covering it with a
single face.
