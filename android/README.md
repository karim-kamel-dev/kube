# kube APK

The app is the page. A WebView opens `assets/www/ready-room-v2.html`, which is a copy of the
page plus `models-data/` and `fonts/`, with three.js vendored locally so nothing is fetched at
run time. The manifest does declare the INTERNET permission (added 2026-12-08 at Karim's
request), but nothing in the app uses it: every URL the page loads is a `file://` asset inside
the APK, so it runs the same with the phone offline.

## What a build needs

Nothing in this folder changes the web app. `node tools/apk-assets.js` builds the copy:

- copies `ready-room-v2.html`, `credits.html` and `face.html` into `app/src/main/assets/www/`
- copies `models-data/`, `fonts/` and `vendor/` next to them - vendor/ is where three.js lives now,
  so nothing is downloaded and the copy needs no rewriting
- reads every local script, stylesheet and font the baked page asks for and fails while one of them
  is not in `assets/www`, and fails if any script is loaded over the network

The WebView opens the page as `file://`, and the page fetches its own HDR environment files the way
it does on the web. `MainActivity` therefore sets `setAllowFileAccessFromFileURLs(true)`: without it
those fetches are refused and the environment backgrounds fail silently. Universal access stays off,
so a file:// page cannot reach the network through that setting.

`node tools/apk-assets.js --check` verifies an existing copy without rebuilding it.

## Building it

`.github/workflows/build-apk.yml`, run from Actions. It runs `node tools/apk-assets.js`, installs
JDK 17, the Android SDK (platform 34, build-tools 34.0.0) and gradle 8.7 (the repo has no
wrapper), builds, checks that the APK carries `assets/www/`, verifies its signature with
`apksigner`, and uploads it as the `kube-debug-apk` artifact (or `kube-release-apk` when a key
is present).

- **Run workflow** makes a test APK as a downloadable artifact.
- **Push a `v*` tag** also attaches the APK to a release. That release link is the delivery
  path: WhatsApp will not carry an `.apk`, so the link is pasted into Chrome on the phone and
  the download installs.

Signing: `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD` in Actions Secrets.
With the key present the workflow decodes it and builds `assembleRelease` with it. With no key
present it builds `assembleDebug`, signed with the debug key, so a test APK can be made before
the real key exists. A debug-signed APK cannot update over a release-signed one.

## Local state

The project is assembled on GitHub Actions only: there is no Android SDK on the machine it is
edited on. Verified locally: the baked page boots with every outside request blocked (three.js
r160 from the vendored file, cube added, edit mode entered), and the asset copy is complete.
The first real build is the `build-apk` workflow run; see the Actions tab for its log.
