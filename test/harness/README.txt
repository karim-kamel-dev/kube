kk-capture measurement harness (rebuilt 2026-12-08, second agent)

Setup: put this folder at /tmp/pt, then
  cd /tmp/pt && npm init -y && npm i puppeteer-core
It needs /usr/bin/google-chrome. The scripts require '/tmp/pt/node_modules/puppeteer-core' by
absolute path, so keep the folder at /tmp/pt or edit that line.

Run (one server per shell call, in the same call as the test, or the server dies with the shell):
  node srv.js 9097 &            # static server, root /tmp/kk-capture
  node car.js 0.12 0 1 9097     # the car: width 0.12, clamp off, bevel seg 1 -> MESH {tris,...}
  node cube.js 9097             # cube bevel battery C1..C4 (BEVEL_FACE_RING=1, width 0.15)
  node cube2.js 9097 1          # same battery with BEVEL_VM=1
  node subd.js 9097             # cube partial subdivide: one face 1 cut, 2 cuts, two faces
  node car_s5.js 0.12 0 1 9097 0.40 0   # car to S4, then cage/face dump; last arg = SUBD_CELLS
  node car_s5.js 0.12 0 1 9097 0.40 1

readers.js: __f() = face layer (edApi.faceLoops) verts/edges/face sizes/valence + open and
non-manifold from the core edge table; __c() = cage from every mesh's userData.edCage.rings
(rings, ring-size histogram, points, edges, valence).
boot.js: launches chrome, loads the page, injects the readers, makes and drops a cube.

Later additions (2026-12-08, second agent, after the rest of this folder): car_stage2.js,
band_probe.js and car_corner4.js.

The reference numbers in this repo were produced by Blender 5.0.1 headless, importing the exported
OBJ and beveling at 0.12, 1 segment, clamp_overlap off, miter SHARP, vmesh_method ADJ.
