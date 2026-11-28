# Nature Quest 2 test report

This is the second-list clone, not a modification of the original game.

## Executed so far

- Local Chromium: all 17 browser tests passed (14.322 seconds).
- Test-first new catalog check failed against the original mission list, then passed after replacement.
- Test-first storage-isolation check failed when the clone opened the original database, then passed after changing only the clone to its own database.
- The full suite covers the 20 missions and 460-point total; all badge thresholds; profile restoration; photo compression and IndexedDB persistence; approval, rejection, adjustment and replacement; gallery; confirmed reset; failure handling; offline cache readiness/reopening; and responsive touch layouts.
- A new regression seeds synthetic original-game data in an isolated browser, starts and resets round two, then reads back the original profile, approved record and Blob unchanged.
- Browser requests are checked for third-party traffic and uploads in every test.

Public-site verification and WebKit results will be recorded after execution. No real children's data, test photos or browser profiles are published. No physical iPad, camera chooser, Home Screen or Airplane Mode testing has been performed by the agent for this edition.

## Reproduce

Install test-only dependencies from requirements-test.txt and Playwright browsers as explained in README.md. Run `python tests/test_browser.py`, optionally with `NQ_BROWSER=webkit`. Set `NQ_BASE_URL=https://mbulek2020.github.io/nature-quest-2/` for public-site tests. The intentional local HTTP-503 fixture is skipped against public hosting.

On this WSL host, the existing isolated test environment and extracted libraries are reused from the first game. WebKit needs `GIO_EXTRA_MODULES` pointing to the extracted `usr/lib/x86_64-linux-gnu/gio/modules` directory for HTTPS support and the existing `NQ_WEBKIT_EXECUTABLE` scratch wrapper. Artifacts are outside the repository under `$HOME/.hermes/cache/scratch/nature-quest-2-artifacts/`.
