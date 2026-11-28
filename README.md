# Nature Quest 2 — Outdoor Adventure

A photo scavenger hunt for curious explorers. Twenty missions, a field journal, and four badges. HTML, CSS and vanilla JavaScript; **no build step, runtime dependencies, accounts, analytics, backend, recognition service or photo uploads**.

## A separate second adventure

Cloned from the unchanged original Nature Quest (commit `407c13c9341c72c3a36f26c8ff704e99d442b534`). Core game mechanics, styling, photo processing and offline logic are preserved. This edition changes the 20 mission definitions and visible app name, and uses its own `nature-quest-2` IndexedDB database. Its service worker/cache is scoped to `/nature-quest-2/`. Starting or resetting this game does not modify the original game's database. This is logical separation on a shared origin, not a security boundary; clearing all site data can remove both adventures.

Fresh missions: Cloud Shape, Tree Shadow, Grass Close-Up, Bark Texture, Tiny Stone, Yellow in Nature, Seed Pod, Curled Leaf, Visible Roots, Climbing Vine, Leaf Windows, New Growth, Dragonfly, Two-Tone Leaf, Animal Tracks, Natural Spiral, Camouflage, Miniature Landscape, Three Textures and Nature Pattern. Same 460-point maximum base score. Adults can decide what counts; do not leave safe paths or approach wildlife to complete a challenge.

## Play on all three iPads

1. Open **https://mbulek2020.github.io/nature-quest-2/** in Safari on each iPad, in normal (not Private) browsing. Each device has a completely separate adventure. Source repository: https://github.com/mbulek2020/nature-quest-2.
2. Choose a nickname and an explorer buddy, read the safety promise together, tick the promise and tap **Start Adventure**.
3. Stay online until the header says **✓ Offline ready**. The indicator confirms a controlling service worker and every required cached app asset, not merely that registration began.
4. Optional: Safari’s Share menu → **Add to Home Screen** → Add. Open the home-screen app once while online and wait for **Offline ready there too**. Storage may differ between a browser tab and an installed app on some iPadOS versions; check your progress in the place you intend to play before heading out.
5. Test before leaving: turn on Airplane Mode, ensure Wi-Fi is off, close and reopen the app, then attach a test photo, reload, review it and check Results. Turn connectivity back on afterward. Do this on **each** iPad.
6. Tap any mission’s camera control. Safari may offer Take Photo, Photo Library or a chooser; the app requests the rear-facing camera but cannot force the system chooser. Stop walking first. A photo only counts after its IndexedDB transaction completes.

Use one active game window per device. Keep important original photos in the Photos app; a web game is not permanent storage.

## Missions, scores and photos

- All 20 mission definitions are in `missions.js`. Stable ids preserve saved associations. The maximum base score is calculated from the definitions (currently **460**).
- Play in any order; filter All missions, Incomplete or Completed. “Completed” means submitted and not rejected, **not** approved.
- Photos are decoded and re-encoded locally as JPEG Blobs. Longest edge is capped at 1600 pixels. Compression aims below 500 KB (often 200–500 KB for detailed photos; simple photos can be much smaller without artificial padding). Browser encoding and scene complexity vary.
- Canvas re-encoding drops the original filename and original image metadata. Only the resized result is stored; enlarged views show the full stored version, not an original-resolution backup.
- JPEG/PNG and other browser-decodable still images are supported. HEIC depends on the device/browser. SVG and GIF are rejected, as are corrupt, empty, >30 MB or >50-megapixel images. A failed/cancelled attempt keeps the previous discovery untouched.
- Retake/replace overwrites the record for that mission; it never adds a second score. Replacing a reviewed photo returns it to pending and discards its previous approval and manual adjustment.
- Removing a photo requires confirmation and removes its points. Reset requires a separate explicit **Delete adventure** confirmation and atomically clears this device’s profile and mission records.
- Badges use the current submitted count: **5 Junior Explorer**, **10 Nature Detective**, **15 Wilderness Adventurer**, **20 Nature Champion**. Rejected/removed discoveries stop counting until retried. Completing all 20 triggers a brief reduced-motion-aware celebration.

### Parent review and comparing iPads

Open **Parent review**. Every mission shows its description and base points; saved submissions include a photo, status, Approve/Reject and a points field. Review is deliberately a family screen, **not a PIN lock**.

- Provisional points sum the base values of pending and approved discoveries.
- Approved points sum **only** approved discoveries; submitted does not mean approved.
- **Save points** sets an absolute manual value (whole numbers **0–999** per mission), not a bonus to add repeatedly. It does not implicitly approve a photo. Overrides only count while approved and can take the final total above the base maximum.
- Reject excludes the discovery from submitted count, points and badge thresholds, but keeps its photo visible for discussion. Retake it from Missions to resubmit for a fresh review.
- Open **Results** to compare nickname, submitted count, approved count, approved final score and badges across the three devices. No leaderboard or synchronization is provided. Gallery labels include base/approved points and review status; tap a thumbnail to enlarge it.

## Privacy, storage and limitations

The profile, mission status, score overrides and **photo Blobs** are stored in IndexedDB on the device. Scores are derived from saved records, never incremented counters. App files and icons live in a separate service-worker cache. No children’s nicknames or photos are written to this repository or sent to hosting. All app requests are same-origin GET requests for static resources; CSP forbids third-party resources and form submissions. There is no telemetry.

The static hosting provider still receives ordinary page/asset requests and may maintain its own access logs (such as IP address). The app does not send photo data, filenames or nicknames in URLs or requests. Local website data is **not encrypted or access-controlled by this app**. Anyone using the same device/browser profile, or other code hosted on the same origin, may be able to access it. Browser storage is scoped to an origin, not a repository directory. Do not host untrusted apps on the same origin if that matters to your family.

Safari can evict website data. Private browsing, low storage, clearing website data, deleting an installed app, switching browser/origin/address or device policies may lose or separate progress. “Offline ready” is a verified cache snapshot, **not a permanent-storage guarantee**. It is rechecked on reopening, returning to the app and connectivity changes. Normal browsing is recommended. Save important originals in Photos; optional export/share and a full-game backup are **not implemented**. Use screenshots of Results if you want a comparison record.

Photo failures, unsupported formats, unavailable IndexedDB and aborted writes show a clear message and do not falsely award success. Actual device quota exhaustion, iCloud photo-library delays, HEIC orientation variants, Safari eviction and hardware camera permission dialogs still require real-device checks.

### Safety promise

Take pictures, not souvenirs. Do not touch unfamiliar plants, mushrooms, berries or animals. Do not chase or disturb wildlife. Stay away from lake and pond edges. Stay close to parents. Look where you walk and stop walking before using the camera. Have fun exploring!

## Run locally

From this directory:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000/`. `file://` does not support this app’s modules/service worker. Localhost is suitable for desktop development; another device accessing a plain HTTP LAN address will not get the required secure service-worker context. Use the deployed HTTPS address on iPads.

All app paths are relative, including manifest start/scope and service-worker registration. This supports repository-based hosting at `/nature-quest-2/`. Publish the static root with all JS/CSS, `sw.js`, `manifest.webmanifest`, `.nojekyll` and `icons/`; the tests/tools/docs are not needed at runtime. There is no server-side logic to configure.

## Offline behavior and updates

`sw.js` precaches the complete app shell with atomic `cache.addAll`. An asset failure prevents initial offline readiness. The page asks the controlling worker to confirm every required cache entry. Missing cache assets can be repaired online; a missing entry never yields a ready indicator. Reload online if setup fails. Do **not** clear website data just to update the app, since that deletes discoveries.

Cache-first resources provide consistent offline versions. On an update, bump `VERSION` in `sw.js` whenever any app asset changes. A new worker waits while old app windows are open; close **all** Nature Quest 2 tabs/home-screen windows, then reopen online to activate it. Only old Nature Quest 2 caches for this scope are cleaned up. IndexedDB is never automatically erased or reset during updates. Future schema changes must use non-destructive IndexedDB version migrations.

## Automated tests

Test-only tooling: Python 3.10+, Playwright and Pillow. No Node/npm needed.

```sh
python3 -m venv .venv
.venv/bin/pip install -r requirements-test.txt
.venv/bin/playwright install chromium webkit
# On Linux, if the host lacks browser libraries:
# .venv/bin/playwright install-deps chromium webkit

.venv/bin/python tests/test_browser.py
NQ_BROWSER=webkit .venv/bin/python tests/test_browser.py
```

Tests serve this directory under **`/nature-quest-2/`** on a random localhost port, create synthetic images in memory, use isolated browser profiles and keep screenshots outside the repo. WebKit uses a fresh persistent (non-private) profile per test because the Linux WPE ephemeral store cannot save IndexedDB Blobs; each profile is deleted afterward. This does not substitute for real iPad Safari testing.

For the deployed site, rerun the same suite against its exact URL (the only deliberately failing HTTP-server fixture is skipped there):

```sh
NQ_BASE_URL=https://YOUR-HOST/nature-quest-2/ .venv/bin/python tests/test_browser.py
NQ_BASE_URL=https://YOUR-HOST/nature-quest-2/ NQ_BROWSER=webkit .venv/bin/python tests/test_browser.py
```

These public-URL tests create test data **only in isolated local browser storage**, not on the server. Never run them with your real browser profile. `NQ_ARTIFACTS=/absolute/path/outside/repo` selects screenshots; by default they go to a `nature-quest-2-artifacts` directory under the system temporary directory. `NQ_WEBKIT_EXECUTABLE` optionally supplies a local WebKit wrapper on minimal Linux hosts.

See `TESTING.md` for actual execution results and limitations. Tests cover catalog, profile restoration, real file inputs, image compression/Blobs, exact scoring, all badge boundaries, approval/rejection/adjustments, replacement/duplicate prevention, gallery/enlargement/removal, reset, invalid files, transaction aborts, unavailable storage, missing/failed caching, offline reload and new-tab reopening, manifest/icons, responsive sizes and no outgoing uploads/third-party requests.

Optional icon regeneration (Pillow required): `python tools/generate_icons.py`. All icons are original geometric artwork. Emoji use system fonts; no font downloads occur.
