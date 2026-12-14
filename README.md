# kube

A 3D scene builder and modeller that runs in a browser, built for a phone. No install, no
account, nothing uploaded: every file it loads is served from this repository.

Live: https://karim-kamel-dev.github.io/kube/

<img width="390" height="844" alt="kube open on a phone: the 3D viewport with its toolbars" src="https://github.com/user-attachments/assets/aaaff1ed-6de2-4f56-b113-b4dc617f40ad">

**Status: experimental, incomplete.** This is a working prototype of a small Blender for a phone,
not a finished app. Many tools work, several do not, and the gaps are measured and listed in
[OPEN-ISSUES.md](OPEN-ISSUES.md) instead of being hidden here.

## What it is

- Build a room at real dimensions and put your own photos on its walls, floor and ceiling.
- Place objects, lights and cameras in the scene, then look through the camera.
- Edit-mode modelling with Blender-style tools: point, edge, face and object selection, bevel,
  loop, subdivide, dissolve, merge, bridge, crease, mirror, knife, cut plane.
- Sculpt mode with a brush set, masks, and a dedicated sculpt light rig.
- An outliner, an object list, a save strip with versions, and GLB, OBJ and PLY export.
- Arabic and English interface.

## What it cannot do

- It is not Blender and does not open `.blend` files. It imports only what its own loaders accept.
- Geometry is not guaranteed watertight. Bevel leaves open edges on some meshes; the exact counts
  are in OPEN-ISSUES.md.
- Dense meshes and large scenes slow down or fail on a low-end phone.
- No accounts, no cloud, no collaboration. Versions live in the browser's storage and clearing
  site data loses them.
- Not built yet: the add-on system, shader nodes, and a full timeline.

## How to run

Static site, no build step:

- Live: the link above.
- Locally: `python3 -m http.server` in the repository root, then open
  http://localhost:8000/ready-room-v2.html
- As an Android app: see [android/README.md](android/README.md). The APK is a WebView around the
  same page, with three.js and the model data inside it, so it runs offline.

Development checks, Node 22 or newer, `npm install` first: `npm test`, `npm run check`,
`npm run bundle:check`. Everything else, including the APK build and the flags in the app, is in
[HOW-TO-RUN.md](HOW-TO-RUN.md).

## Where things are

| path | what it holds |
| --- | --- |
| `ready-room-v2.html` | the app page |
| `index.html` | redirect to the app page |
| `face.html` | face capture page (needs a network connection the first time) |
| `models-data/` | the app's modules, model data and the sculpt bridge |
| `vendor/` | three.js r160 and the mesh BVH library, vendored so nothing is fetched at run time |
| `android/` | the WebView wrapper project and its APK build |
| `docs/` | notes kept while a branch is in progress |
| `test/` | node tests and the measuring harness |
| `OPEN-ISSUES.md` | what is broken or unfinished, with measured numbers |

## Licence

MIT, see [LICENSE](LICENSE). The MIT licence covers the project's own source code only.
Third-party models, textures and animations in this repository keep their own licences, listed in
`credits.html` and `models-data/LICENSES.txt`.
