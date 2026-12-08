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

## The seg-1 rim at 0.12: the rebuilt face ring doubled back on itself (2026-12-08)

`weldTJunctions` closed the car's 45 open rim edges at 0.12 but added 62 non-manifold ones, and the
guard reverted it. The fan was not the cause. The rebuilt roof face covered its own plane twice: the
47 coplanar triangles at y = 1.2755 summed to 3.1585 of area where their union was 1.6543.

The roof face is a rectangle whose boundary runs along the rim, and every rim vertex is a
straight-through vertex: its two loop edges are collinear. `meetP` had one branch for "both loop
edges beveled", and it cut the corner back along BOTH edges by `capFor(edge)` each. On a collinear
pair those two points lie on the same line, 2*d apart, so the ring wrote ... 0.3991, 0.6391, then
the next vertex's 0.5304, 0.7704 ...: the chain walked back over the segment its neighbour had just
written instead of partitioning the line, and ear-clipping a ring that overlaps itself produces
triangles that overlap too. The cut points also landed on the rim between the wall's own vertices,
which is what the 45 open edges actually were; the weld then split the rim at those points and the
fan's diagonals went non-manifold.

Blender replaces a beveled corner with its boundary ring chain instead of keeping the corner and
supplementing it (bmesh_bevel.cc, `bev_rebuild_polygon`). The chain that lies in the face at a
straight-through vertex is the offset of the face's own boundary line, so the vertex now becomes
that one point: `v + in*d` per edge, which for clamp_overlap off is the same point from both sides.

Measured on the car, 0.12, one segment, clamp off:

| | before | after |
|---|---|---|
| roof plane triangles | 47 | 30 |
| sum of their areas | 3.1585 | 1.1016 |
| union area, 200x200 grid | 1.6543 | 1.0993 |
| coverage (sum / union) | 1.91 | 1.002 |
| open edges | 45 | 0 |
| non-manifold edges | 0 | 0 |
| weld candidates | 81 | 8 |

The bevel now closes the rim on its own: at 0.12 the mesh is closed and manifold before the weld
runs. The weld still finds 8 points - a vertex lying inside an edge at the four bottom corners,
where a corner patch edge (0.255 to 0.015 on the corner line) overlaps the bottom band's own edge
(0.13 to 0.015). Splitting those adds 8 non-manifold edges, so the untouched guard reverts and the
weld is a no-op. The pinch predates this change (the same two edges exist on 28d5f96) and belongs to
the corner patch, not to the face ring.

Rest of the acceptance set, same run:

| case | before | after |
|---|---|---|
| 0.06 | 588 tris / 296 verts / 0 open, no split points | 572 tris / 288 verts / 0 open, no split points |
| 0.24 | 35 open, weld 26/90, reverts | 25 open, weld 123/145, reverts |
| 0.12 seg 2 | 56 open + 159 non-manifold before the split, 86/299, reverts | 0 open / 0 non-manifold, weld 20/40, reverts |
| cube 0.12 | 44 tris / 26 faces / 0 open | 44 tris / 26 faces / 0 open |
| sedan 0.12 | 663 open / 10 non-manifold | 663 open / 10 non-manifold |

0.06 loses 8 verts and 16 triangles because a straight-through vertex now writes one ring point
instead of two, and the mesh stays closed. 0.24 is still open: at that width the offset runs past
the 0.1313 spacing of the roof's own boundary vertices, so a vertex nearer the corner than the
corner's meet point writes its offset point beyond the corner's and the ring doubles back again.
That is the clamp_overlap-off regime - the chamfer pushed past the geometry it would overlap - and
closing it needs the corner's ring chain to own those neighbouring points, which is the patch's job.

Coverage probe: `test/harness/rim_probe.js` (area sum, union, coverage histogram for the roof
plane). Frame at the end of the run: `test/harness/shot.js`.
