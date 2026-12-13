# How to run kube

kube is a static page. There is no bundler and no build step for the app itself; the scripts below
are checks and packaging, not a compile step.

## Run the page

```
python3 -m http.server 8000
```

Then open http://localhost:8000/ready-room-v2.html

Opening the file with `file://` also works on desktop, but some browsers block the workers the
page uses, so serve the folder instead. On a phone, open the live GitHub Pages URL.

## Development checks

Node 22 or newer, then once:

```
npm install
```

| command | what it checks |
| --- | --- |
| `npm test` | the node test suite in `test/node` |
| `npm run check` | type check (`tools/check-types.js`) then eslint |
| `npm run bundle:check` | verifies the startup bundle is in sync with the modules |
| `npm run bundle` | rewrites the startup bundle after a module change |
| `npm run dead` | dependency-cruiser and knip, for dead files and cycles |
| `npm run gltf` | validates exported GLB files |
| `npm run size` | size report |

None of these change what the page loads; they only report.

## The APK

The Android app is a WebView around the same page. `android/README.md` has the details; the short
version:

```
node tools/apk-assets.js
```

copies `ready-room-v2.html`, `models-data/` and `fonts/` into `app/src/main/assets/www/`, vendors
three.js there, and fails if the copy still points at a CDN. Then build with the Android SDK
(platform 34, build-tools 34.0.0, JDK 17, gradle 8.7).

`.github/workflows/build-apk.yml` does all of that on GitHub and uploads the APK. It needs the
signing secrets set in the repository.

## Flags in the app

The build carries switches that change a tool's behaviour, mostly for measuring a change against
Blender. They are listed with their defaults in [OPEN-ISSUES.md](OPEN-ISSUES.md). They are set on
`window` before the app starts, for example `window.BEVEL_CLAMP=0`.

## Face capture

`face.html` is the one page that needs the network: it downloads MediaPipe and the face landmarker
model the first time it is opened. Everything else in kube runs offline.
