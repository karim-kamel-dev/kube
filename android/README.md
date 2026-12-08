# kube APK

The app is the page. A WebView opens `assets/www/ready-room-v2.html`, which is a copy of the
page plus `models-data/` and `fonts/`, with three.js vendored locally so nothing is fetched at
run time. The APK has no INTERNET permission: it cannot reach the network even by mistake.

## What a build needs

Nothing in this folder changes the web app. `node tools/apk-assets.js` builds the copy:

- copies `ready-room-v2.html` into `app/src/main/assets/www/`
- copies `models-data/` and `fonts/` next to it
- downloads three.js 0.160.1 into `models-data/three.min.js` and points the copy at it
- fails loudly if the page stops loading three.js from the expected CDN URL, or if the copy
  still mentions the CDN

`node tools/apk-assets.js --check` verifies an existing copy without rebuilding it.

## Building it

`.github/workflows/build-apk.yml`, run from Actions:

- **Run workflow** makes a test APK as a downloadable artifact.
- **Push a `v*` tag** also attaches the APK to a release. That release link is the delivery
  path: WhatsApp will not carry an `.apk`, so the link is pasted into Chrome on the phone and
  the download installs.

Signing: `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD` in Actions Secrets.
With no key present the build still runs and signs with the debug key, so a test APK can be made
before the real key exists. A debug-signed APK cannot update over a release-signed one.

## Local state

No Android SDK and no Gradle on the machine this was written on, so the project has not been
assembled locally. What was verified locally: the baked page boots with every outside request
blocked (three.js r160 from the vendored file, cube added, edit mode entered), and the asset
copy is complete.
