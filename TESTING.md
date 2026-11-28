# Executed test report

**Local verification: November 28, 2026. Runtime files frozen for deployment after the passing runs below.**

## Deployed-site verification by parent

Live game: https://mbulek2020.github.io/nature-quest/
Repository: https://github.com/mbulek2020/nature-quest

GitHub Pages reported `built` for runtime commit `f4a859e39c857fa16b028bba92e8219d4faa3b39`; the public HTTPS HTML was fetched successfully.

The parent independently executed the full suite against the public HTTPS URL:

- Chromium: 14 passed, 0 failed, 1 skipped; 14.400 seconds.
- WebKit: 14 passed, 0 failed, 1 skipped; 49.528 seconds.
- The skip is the intentional local HTTP-503 fixture, which must not mutate public hosting.
- Parent also reran local Chromium: 15 passed, 0 failed; 12.981 seconds.

The first public WebKit attempt failed before loading the app because the extracted Linux environment lacked TLS module discovery. Setting `GIO_EXTRA_MODULES` to the extracted `usr/lib/x86_64-linux-gnu/gio/modules` directory resolved it; the subsequent full public-site run passed. No application or TLS-verification bypass was needed.

Public-site screenshots: `$HOME/.hermes/cache/scratch/nature-quest-live-artifacts/`. Physical iPad checks remain unperformed.

## Actual local browser results

| Engine | Version | Result | Latest duration |
|---|---|---|---|
| Chromium | 159.0.8154.6 | **15 passed, 0 failed, 0 skipped** | 12.649 seconds |
| Playwright WebKit (Linux WPE) | 27.2 | **15 passed, 0 failed, 0 skipped** | 48.777 seconds |

Both commands exited **0**. These are real automated browser executions against a localhost HTTP server serving the app under `/nature-quest/`, not invented output or physical-device testing.

### Covered by `tests/test_browser.py`

1. Aborted IndexedDB Blob transactions: no provisional success, and failed replacement preserves an already approved photo/score.
2. All 20 missions, every intermediate score, all badge thresholds at 5/10/15/20, exact **460 provisional and approved points**, final counts, nickname and result badges.
3. Initial precaching failure (intentional HTTP 503 for a required PNG): never reports offline ready.
4. Completed/incomplete filters, correct Bird association, gallery points/status, photo enlargement/closing, cancelled removal and confirmed removal with persistence.
5. Deleted required cache entry: readiness becomes false, online reload repairs it and readiness returns.
6. Non-image, corrupt JPEG, SVG and GIF rejection; cancelling file selection preserves the previous record.
7. Manifest relative scope/start URL, standalone mode, real 192/512 PNG dimensions and 180-pixel Apple touch icon.
8. Invalid manual point values (blank, negative, fractional, >999), and valid zero-point approval.
9. Service-worker full-resource caching, offline reload, attachment, parent approval, Results, reload, and closing/reopening a page while network is disabled.
10. Parent approval, persisted manual override, replacement invalidating approval/override, rejection excluding progress/points, retry and no duplicate records/points.
11. Real camera-enabled file input attachment, locally compressed JPEG Blob in IndexedDB, maximum dimensions/size, correct thumbnail and refresh persistence.
12. Reset cancellation and explicit confirmation, then direct readback proving both profile and records deleted.
13. Player setup, safety text, all 20 camera inputs, dynamic maximum and profile restoration.
14. Touch-target dimensions and no horizontal overflow at 820×1180, 1180×820 and 390×844; screenshots.
15. Unavailable IndexedDB: actionable error, no false dashboard start.

**Every test also checks that observed app requests are same-origin GET or local Blob reads: no uploads or third-party requests.** Tests use a generic synthetic explorer and in-memory synthetic images, not real children’s data. Screenshots and browser profiles stay outside the public project; temporary WebKit profiles are deleted after each test.

### Other checks executed

- `node --check` passed for all six JavaScript files: app, missions, offline, photos, storage and service worker.
- Static runtime audit found no external URLs, localStorage calls, XMLHttpRequest, sendBeacon or hardcoded credentials.
- Repository-image audit found only the three original application PNG icons; no test photos or screenshots.
- Screenshots were visually inspected: rendered nature emoji, readable forest-green UI, landscape/portrait layout, and the final 460-point Results screen.

## Reproduce

Standard host setup and public-site commands are in `README.md`. The test script automatically starts/stops its own localhost server if `NQ_BASE_URL` is unset.

```sh
.venv/bin/python tests/test_browser.py
NQ_BROWSER=webkit .venv/bin/python tests/test_browser.py
NQ_BASE_URL=https://YOUR-HOST/nature-quest/ .venv/bin/python tests/test_browser.py
NQ_BASE_URL=https://YOUR-HOST/nature-quest/ NQ_BROWSER=webkit .venv/bin/python tests/test_browser.py
```

Against a public URL, the local-only intentional HTTP-503 fixture is skipped; the other **14 tests** run against that site without writing anything to its server. Synthetic names/photos live only in the automated browser’s local IndexedDB.

### This WSL session’s test environment

Test Python environment: `$HOME/.hermes/cache/scratch/nature-quest-test-env/bin/python`.

Linux browser libraries were downloaded and extracted under `$HOME/.hermes/cache/scratch/nature-quest-browser-libs` instead of installing packages globally. Set:

```sh
export LD_LIBRARY_PATH="$HOME/.hermes/cache/scratch/nature-quest-browser-libs/usr/lib/x86_64-linux-gnu"
export FONTCONFIG_FILE="$HOME/.hermes/cache/scratch/nature-quest-fonts.conf"
export GIO_EXTRA_MODULES="$HOME/.hermes/cache/scratch/nature-quest-browser-libs/usr/lib/x86_64-linux-gnu/gio/modules"
export NQ_ARTIFACTS="$HOME/.hermes/cache/scratch/nature-quest-artifacts"
export NQ_WEBKIT_EXECUTABLE="$HOME/.hermes/cache/scratch/nature-quest-webkit"
PY="$HOME/.hermes/cache/scratch/nature-quest-test-env/bin/python"
"$PY" tests/test_browser.py
NQ_BROWSER=webkit "$PY" tests/test_browser.py
# After deployment, use either command with NQ_BASE_URL set to the public URL.
```

WebKit’s bundled launcher overwrites `LD_LIBRARY_PATH`; the local scratch wrapper supplies the extracted dependencies without modifying the browser bundle. WPE ephemeral/private contexts reject IndexedDB Blobs with `UnknownError: Error preparing Blob/File data to be stored in object store`. A direct comparison proved that isolated persistent normal-mode profiles store the same Blobs successfully; the suite therefore uses and cleans up a fresh normal-mode profile per WebKit test. Chromium uses fresh isolated contexts.

## Retained artifacts (outside the public project)

Directory: `$HOME/.hermes/cache/scratch/nature-quest-artifacts/`.

- `chromium-tests.log`, `webkit-tests.log`: raw latest successful execution output.
- `{chromium,webkit}-setup.png`
- `{chromium,webkit}-ipad-portrait.png`
- `{chromium,webkit}-ipad-landscape.png`
- `{chromium,webkit}-phone.png`
- `{chromium,webkit}-results.png`

`.gitignore` excludes test profiles, photos, screenshots, generated reports, caches, virtual environments and logs if inadvertently placed inside the project.

## Explicitly not verified

- No physical iPad, iPadOS Safari, hardware camera, system photo chooser, Home Screen installation or actual Airplane Mode test was performed. Linux WebKit is useful engine coverage, **not proof of iPad hardware behavior**.
- Browser network-offline emulation was exercised, including new-page reopening; device reboot, browser-process restart offline and long-term Safari eviction were not simulated.
- Genuine disk exhaustion/quota eviction was not forced. Real IndexedDB transaction aborts and unavailable storage were injected instead.
- HEIC variants, photo-library cloud-download delays and all EXIF orientation combinations require device checks. JPEG/PNG synthetic attachment is exercised.
- Optional photo export/share and full-game backup are not implemented. Keep originals in Photos.
- No GitHub authentication, repository operations or deployment were performed by this implementation task. Public deployment verification belongs to the parent task.
