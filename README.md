# kube

Room capture and 3D viewer, all on-device. Nothing is uploaded. No scans, keys or captures are stored in this repo.

Pages: `index.html` (redirect), `ready-room-v2.html` (app), `face.html` (face capture).

Everything the app needs is in this repo, including three.js (`vendor/three.min.js`, r160). The app page makes no network request to any other host. Exception: `face.html` downloads MediaPipe and the face landmarker model from the internet the first time it is opened, so face capture needs a connection.

Open issues, with the numbers behind them: [OPEN-ISSUES.md](OPEN-ISSUES.md).

## Porting note (web now, native Android later)

The code is split into small modules with plain data contracts, so each one can be rewritten in Kotlin without touching the others.

Modules: canonical mesh, floor detector, room pipeline, four exporters (GLB, OBJ, PLY, STL), session store, quality guard, keyframe filter.

Contracts:
- CaptureFrame { id, timestamp, imageRef, depthRef?, poseMatrix4x4, sharpnessScore, isKeyframe }
- RoomBuildConfig { targetKeyframeCount, voxelSizeMeters, wallSnapToleranceMeters, targetTriangleBudget, maxMemoryMb }
- RoomBuildProgress { stage: Ingesting | FusingDepth | DetectingFloor | BuildingMesh | Exporting, percent, statusMessage, canCancel }
- CanonicalMesh { vertices (meters), indices (consistent winding), normals, colorsRgba?, uvs? }
- ExportFormat: GLB | OBJ | PLY | STL

Estimated (plane-filled) geometry is marked as an estimate. Meshes are not claimed to be watertight.
