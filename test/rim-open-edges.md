# Open edges above seg 1 (fixed 2026-12-07, commit 5c01993)

State: fixed. The corner patch now walks a straight chain when a vertex has exactly one beveled
edge (the rim case) instead of sorting the ring by angle; the profile point that sits off both
face planes stays on the ring and gets two faces. Every case is clean at seg 1/2/4/8.

Before the fix - the cylinder rim case (7 top edges) was clean at seg 1 and open at seg 2/4/8:

| seg | tris | open | euler |
|-----|------|------|-------|
| 1   | 146  | 0    | 2     |
| 2   | 174  | 16   | -6    |
| 4   | 230  | 24   | -10   |
| 8   | 342  | 24   | -10   |

Cube cases were clean at every segment count. Only the rim above seg 1 was open.

After the fix (BEVEL_VM, 7 top rim edges):

| seg | tris | open | euler | volume |
|-----|------|------|-------|--------|
| 1   | 146  | 0    | 2     | 0.7763 |
| 2   | 174  | 0    | 2     | 0.7763 |
| 4   | 230  | 0    | 2     | 0.7763 |
| 8   | 342  | 0    | 2     | 0.7763 |

Cube all-12 / 1 edge / 3 corner and cylinder 7 vertical edges: open 0, euler 2, non-manifold 0 at
seg 1/2/4. BEVEL_VM is the default now; `?vm=0` returns the old single-chamfer path.

Known limit, not a rim defect: with clamp overlap OFF and a width the geometry cannot hold
(cylinder rim, width 0.3 on radius 0.5) the mesh goes non-manifold (37) and leaves 4 open edges.
Clamp on is clean. The cube stays clean either way.

## What has been ruled out by measurement

- Ring order: the walk closes at every corner, count unchanged.
- Duplicate ring points: welding the ring changes nothing.
- Patch fan missing triangles: patches built = touched vertices, patch tris = sum of ring
  lengths, misses 0. The patch is complete.
- Off-plane face points: `DBG.offPlane` is empty; face points do sit on their planes.
- Splicing the profile chain into the face boundary at a two-point corner
  (`attempts/rim-splice.diff`): the splice runs, adds triangles, and changes the open count by
  zero. It also needs a gate to corners where both loop edges are beveled, or cube_1edge breaks
  at seg > 1 (4/7/10 open at seg 2/4/8). With the gate, every other case stays clean.

## Why the splice cannot work, and the next step

The strip's column at a rim vertex runs from `cell(ei, f1, vi)` to `cell(ei, f2, vi)` - side face
to cap - so its interior points cross toward the other face. The face's two points at that vertex
belong to two different edges, so the face's chord runs between two different strips' start
points, not along either strip's route. A chain re-derived along that chord lands on a line nothing
else uses; the tagged probe shows exactly those inserted points as the open ones (touched by the
face alone).

Next step: the patch is the piece that owns the corner route. Build the strips' end columns before
the face rebuild (they need `rebuilt`, so compute that set in a pre-pass), then have the face take
the patch ring's own points that lie on its plane, instead of `meetP` plus a re-derived chain. That
makes the pairing structural rather than a float agreement.

Permanent check: `test/bevel-harness.js` at seg 1/2/4/8 on every case, plus a rendered frame at
each (numbers alone miss a folded fan that is topologically clean).
