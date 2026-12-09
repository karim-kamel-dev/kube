# The face layer from the written polygons, on by default for non-planar rings (2026-12-09)

The bug: a face the operations wrote as one polygon came back as several faces. `buildCore` merges
triangles whose normals agree to 0.9995, so a written polygon that is not planar - every bevel corner
patch sits on the rounded profile - could only be split back into its triangles.

The fix, in `buildCore` (`models-data/md-edit.js`): a triangle joins the smallest written polygon
(`userData.edCage.rings`, 4+ points) that holds its three corners, as before, but a polygon whose
triangles all lie on one plane is released back to the merge. So the default path changes only the
faces the merge could not build: a flat-cell mesh (a subdivided face, the car) reads exactly as it
did. `window.OSH_FACES=1` keeps every ring authoritative; `=0` turns the layer off.

## Small shapes, every op, flag off against default

`test/harness/face_polys.js <port> '<shape>' '<op>'` enters the shape, runs the op, and reads the face
layer both ways. Shapes: مكعب أسطوانة كورة منشور طارة مستوى. Ops: plain inset extrude subd bevel.

Every op except bevel: identical face counts, identical face sizes, identical geometry checksums
(positions and index), both ways, on all six shapes. Bevel, width 0.15, 2 segments, all edges:

| shape | flag off | default | triangles | open | non-manifold | geometry |
|---|---|---|---|---|---|---|
| cube | 78 (30 quads + 48 tris) | 54 quads | 108 / 108 | 0 / 0 | 0 / 0 | identical |
| cylinder 24 | 363 (123 quads + 192 tris + 46 five-gons + 2 empty) | 218 (168 quads + 48 seven-gons + 2 empty) | 668 / 668 | 0 / 0 | 0 / 0 | identical |
| prism | 59 (21 quads + 38 tris) | 41 (39 quads + 2 tris) | 80 / 80 | 0 / 0 | 0 / 0 | identical |
| sphere 24x16 | 3773 | 3773 | 5660 / 5660 | 63 / 63 | 21 / 21 | identical |
| torus 24x16 | 4220 (1916 quads + 2300 tris + 4 empty) | 4220 (1724 quads + 128 five-gons + 64 six-gons + 2300 tris + 4 empty) | 6144 / 6400 | 0 / 0 | 0 / 0 | differs |
| plane | 1 quad | 1 quad | 2 / 2 | 4 / 4 | 0 / 0 | identical |

Cube at 0.15, 2 segments is the case OPEN-ISSUES.md §2 recorded: Blender 5.0.1 gives 54 faces, the
flag-off layer read 78, the default now reads 54. The surface is unchanged in every case above except
the torus.

The sphere's 63 open edges and 21 non-manifold edges are its own: both ways, before and after, and
its bevel is untouched by the layer.

The torus is the one shape whose geometry moves: the bevel reads the face layer while it runs, so the
larger polygons change what it builds - 6144 triangles against 6400, 4220 faces either way, closed
and manifold both ways. Not a tear; a different tessellation. Nothing here says which one Blender
gives (no Blender on this machine).

## The car, every stage

`test/harness/car_stage2.js 0 0 1 <port> <flag>`, flag 0 against -1 (default), on the base this commit
sits on (clamp on by default there, so the bevel width used is 0.0432):

| stage | flag off | default |
|---|---|---|
| S2 | 98 verts / 144 edges / 54 faces / 192 tris, hash -1096857227 | same |
| S3 | 113 / 124 / 38 / 222, hash -1018959310 | same |
| S4 | 121 / 140 / 38 / 238, hash -2097934252 | same |
| S6 | 153 / 144 / 38 / 302, hash -1321084412 | same |
| S7 | 189 / 208 / 31 / 374, hash -1143698654 | same |

Vertices, edges, faces, triangles and the position hash are equal at every stage including S1, and the
bevel width used is 0.0432 both ways. The car does not move.

## Why every ring is not the default

`OSH_FACES=1` makes every ring authoritative, and that does change results, because the app's write
back gives a subdivided face per-triangle cells rather than a grid:

| case | flag off | all rings | Blender |
|---|---|---|---|
| cube, all faces subdivided twice | 54 faces (24 quads + 24 six-gons + 6 eight-gons) | 96 quads | 54 quads |
| car harness S7 bevel | 572 triangles | 1020 triangles | 572 triangles |

So the all-rings mode is the right target once the write back writes one cell per face, and it is
measurably wrong before that. It stays behind the flag.
