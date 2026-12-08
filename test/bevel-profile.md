# Bevel profile: what Blender does, and the two attempts that failed (2026-12-07)

State: tree at 2ffbf45. Single-face case (one face's 4 edges, width 0.35) is topologically clean
at seg 1/2/4/8 (20/28/44/76 tris, 0 open, 0 non-manifold, euler 2), but the seg > 1 render still
steps out past the top face and notches at the bottom corner. Nothing in this note is shipped.

## What Blender actually does (spec: /downloads/blender-bmesh-modeling-spec-e86d3c00.md)

- The profile is not an arc about a centre point. `set_profile_params` (bmesh_bevel.cc:2262) sets
  the profile's three control points: `start` and `end` are the two BoundVert positions and
  `middle` is that midpoint dropped onto the beveled edge by `project_to_edge` (:2246).
- The plane is `cross(middle-start, middle-end)`; if the three are collinear the profile is moved
  into the plane of the vertex (`middle = bv->v->co`).
- `make_unit_square_map` (:2499) maps the unit square onto (start, middle, end);
  `calculate_profile` (:2698) samples a superellipse through it; at profile 0.5 the exponent is
  r = 2, a circle (`superellipse_co` :2591, `BM_mesh_bevel` pro_super_r).
- Samples are evenly spaced by chord length, not by parameter (`find_even_superellipse_chords`
  :7787), which is why a 2-segment round bevel looks even.
- Most important, and the reason this cannot be fixed by a formula: the corner and the rim strip
  are the SAME vertices, shared through canonical indices (`mesh_vert_canon` :4410,
  `is_canon` :4430, `vmesh_copy_equiv_verts` :4441). Spec 1.9.1: "Any port that builds the corner
  and the rim separately and then relies on coincident positions (or a later weld pass) has
  replaced a guaranteed invariant with a floating-point hope."

## Attempts made here, both measured, both reverted

1. Circular arc tangent to the face at the end that sits at the profile radius from C0, passing
   through the other end. Topology stayed clean, but the overshoot stayed: volume went 0.8375 at
   seg 2 to 0.868, and 0.8835 at seg 4, i.e. the band grew instead of settling.
2. Circle through (start, bulge, end) with the bulge = chord midpoint projected onto the strip's
   own edge, which is the placement rule above. Broke closure: 22 open edges at seg 2, 36 at seg 8, because the strip's points no longer coincide with the
   points the corner patch reads.

Both diffs are in `attempts/profile-arc.diff`.

## What to do instead

Follow the structure, not the formula: build the corner VMesh first, with the profile sampled once
per (boundvert, k) and shared between the strip and the corner by index (spec 1.9.1), then the
strip reads those same cells. That removes the coincidence requirement this app still relies on and
is the only way the terminating case can come out right.

## B3's last piece: the PATCH miter kind

Blender's `miter_outer` takes three kinds - SHARP / PATCH / ARC (`bmesh_opdefines.cc:2389`) - and
`adjust_miter_coords` (`bmesh_bevel.cc:3435`) is the only place they differ: PATCH adds one extra bound
vert at the end of the chain (and one more ring row), ARC slides the single miter point. We had SHARP (one
n-gon over the profile ring) and ARC (a fan through the profile centre). PATCH is new: one inner ring pulled
halfway to the corner point, the annulus filled with quads, the inner ring capped. The ring keeps its own
order and nothing is re-flipped by a normal test - the same trap that broke the first ARC attempt.

Measured, 1 m cube, one edge, D=0.14, profile 0.5, harness `b3p.js`:

| segments | miter | tris | verts | euler | open | non-manifold | winding | degenerate |
|---|---|---|---|---|---|---|---|---|
| 1 | sharp | 16 | 10 | 2 | 0 | 0 | ok | 0 |
| 1 | patch | 16 | 10 | 2 | 0 | 0 | ok | 0 |
| 4 | sharp | 28 | 16 | 2 | 0 | 0 | ok | 0 |
| 4 | patch | 48 | 26 | 2 | 0 | 0 | ok | 0 |
| 4 | arc | 32 | 18 | 2 | 0 | 0 | ok | 0 |
| 4, all 12 edges | patch | 188 | 96 | 2 | 0 | 0 | ok | 0 |

At 1 segment the patch is a no-op (the corner there is covered by the vertex-mesh cells, not by the ring
cap: `patches: 0`), which matches Blender - the miter kinds only matter with segments. On a full cube the
corner where three beveled edges meet is not a terminal miter, so the all-12-edges case is unchanged from
sharp (188/96, same as before). The patch fires only at the end of a bevel chain, which is the recorded
limit of this construction, not a new one.

Still not done: `spread` (there is no inner miter edge to slide) and Blender's vertex-mesh method.
