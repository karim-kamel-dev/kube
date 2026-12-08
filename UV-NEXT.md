# UV: what the engine does now, and the decisions that are Karim's

Tonight's work is engine only. Nothing below draws a control, a panel or a button.

## Done (engine)

- `models-data/md-subd.js`: the subdivision surface carries a texture mapping. Catmull-Clark now
  subdivides the uv per face corner (the way Blender does), so a seam stays a seam and a face keeps
  its own mapping. The cage the edit tools leave (`userData.edCage`) carries points only, so its uv
  is read from the triangles under it (`uvLook`, also exposed as `window.kkUV.look`).
- `models-data/md-edit.js`: every face tool that writes through `commitMesh` now carries the mapping
  the mesh already had. Each new point is read in the plane it lies in; a point that sits on no face
  plane (the middle of a two-segment bevel profile, the middle of a corner patch) blends the two
  nearest face mappings. Before this, a new corner was handed the uv of the vertex it was cut from,
  so a chamfer sat on one texel.
- `models-data/md-mdl.js`: `window.uvApi` — `checker(true[,obj])`, `grid(true[,obj])`,
  `off()`, `dump([obj])` (every vertex and corner with its uv), `report([obj])` (density spread,
  collapsed faces, corners outside the 0..1 square, uv islands, seam edges).

## Measurements (headless Chrome, the real page, the app's own tools)

Cube, checker material, before -> after:

| case | uv attribute | tris | uv islands | collapsed uv faces | corners outside 0..1 |
|---|---|---|---|---|---|
| cube (control) | yes | 12 | 6 | 0 | 0 |
| subdiv level 1 | **was: no uv at all** -> yes | 48 | 6 | 0 | 0 |
| subdiv level 2 | yes | 192 | 6 | 0 | 0 |
| subdiv level 3 | yes | 768 | 6 | 0 | 0 |
| bevel 0.12 seg 1 | yes | 44 | 1 | 12 (the chamfer band) | 0 |
| bevel 0.12 seg 2 | yes | 108 | 1 | 48 (the chamfer band) | 0 |
| bevel then subdiv 1 | yes | 216 | 1 | 48 | 0 |

- Every uv island of the subdivided cube is still exactly the unit square, at every level: the
  mapping is not smeared, it is subdivided.
- Every corner of the six flat faces of the beveled cube sits on the cube's own box mapping with
  error 0.0000 (36 of 36 corners checked).
- The collapsed chamfer faces are the cube's own six uv islands: the two faces either side of an
  edge sit in different squares, so the strip between them has nowhere to go. Blender does the same
  on a box-mapped cube. A real unwrap (below) is what removes it.

## The decisions that are Karim's, with a recommendation each

1. **Unwrap method.** Automatic per-face projection + packing (Blender's Smart UV Project) as the
   default single action, angle-based, with island margin; LSCM/angle-based unwrap of a marked seam
   network as the second option. *Recommend: smart project first* — it needs no seam drawing and it
   is what a phone user can run with one tap.
2. **Seam marking.** *Recommend: the crease tool's shape* — edge mode only, weight/flag in the
   existing bar, so seams are painted exactly like creases and cost no new UI language.
3. **Where uv lives.** (a) a separate UV workspace like Blender, (b) an island list inside the
   material panel, (c) a 2D overlay in Edit Mode. *Recommend (c) later, nothing now*: the engine is
   ready either way, and (a) is the biggest build.
4. **Seeing it.** The checker / uv-grid path exists as `uvApi`. *Recommend one button in the material
   sheet* («شبكة UV») that swaps the selected object's material for the checker, because checking a
   texture by hand is a thing he does every day.
