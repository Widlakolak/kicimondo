# Stage 09.1 — Clarity, calm music and basement hotfix

Stage 09 is merged in PR #10. This polish pass covers tap routing, rendering, task markers and optional music. It retains the 50-star world, crafting prerequisites, save schema 3/content 5 and education pack compatibility v4.

## Felt-basket reproduction

On main at `6a1d116`, the corridor's solid basket ends at y=78. Its stand point is (239, 92), leaving eleven pixels beyond the avatar's three-pixel collision margin. A tap on the basket resolves to this valid anchor.

The full tour changes its viewport just before approaching the basket. A delayed ResizeObserver can run after the tap has set a route. Before the fix, that callback called RoomInput.clear, changing the input revision. The next game tick discarded the accepted route. A local reproduction stopped near (143, 91). Resizing now preserves the route. The window resize cancels a screen tap whose pointer is still down. Pausing, rotating to portrait and using manual navigation retain the existing cancellation rules. Camera size and the touch transform continue to refer to the same canvas.

The hosted job failed during Playwright. Its trace and raw logs require access unavailable in the implementation environment. The local browser regression recreates the delayed notification and asserts arrival at (239, 92) and opening the felt activity. [Hosted baseline run](https://github.com/Widlakolak/kicimondo/actions/runs/46259674377/job/141336231918)

## Rendering and cues

The existing Canvas renderer fits one bounded logical view. Every world pixel maps to an integer number of device pixels, with a small margin where needed. The camera uses the top-left origin to avoid a half-pixel offset on odd dimensions. Coordinates passed back from touch use the visible canvas bounds. The HUD retains the star counter and the same fullscreen and touch controls.

Dark-backed paws identify unfinished actionable tasks, including the off-screen quest hint. The hint gives partially visible paws room at the camera edge. Four static corners stay visible around the prop. A short accent by one corner gently fades over a 3.6-second cycle and stops under reduced motion. Completed objects lose both marks. Waiting recipes keep the parcel cue and their material instructions.

## Music

The pause menu has a Polish music toggle. Music defaults to off and the preference survives reloads and game resets on the same origin. A trusted interaction enables playback. The quiet, original mono MP3 is about 19 seconds and 77 KB. It loops through one audio element, stays available offline, and pauses in the main menu or when the page or native app goes into the background. The pause dialog lets the player hear the change immediately.

The score can be regenerated with `python3 frontend/scripts/create-calm-loop.py` and FFmpeg with libmp3lame. The PWA precaches the fingerprinted asset and the Android APK includes it locally. Android uses versionName 0.9.1 and versionCode 10.

## Verification

| Check | Local result |
| --- | --- |
| `npm ci --engine-strict`, `npm run lint`, `npm run typecheck`, `npm run contracts:check`, `npm run build` | Passed with Node.js 24.13.1 and npm 11.11.0. |
| `npm test` | 98 passed. |
| `npm run test:browser -- --workers=3 --reporter=list,html` | 34 passed, including the complete offline 50-star tour and the forced felt-basket resize. The isolated hotfix regression also passed three consecutive runs. The Playwright download CDN returned HTTP 403, so the local runs used system Chromium 156. |
| Chromium 80.0.3987.0 smoke | The local web build restored music after an offline reload, started playback after interaction and reached a task by touch. |
| `./gradlew --no-daemon --max-workers=2 test bootJar --rerun-tasks` from `backend/` | 9 passed, including the 5 PostgreSQL integration tests. |
| `node scripts/qnapSmoke.mjs` from `frontend/` with locally built images | Passed, including offline update, previous assets, persistence, backup/restore and rollback. The Docker daemon has no cgroup driver. The test checked the configured limits. Enforcement remains pending. |
| `npm run build:android`, `./gradlew assembleDebug`, `bash scripts/verify-apk.sh` | Passed. The APK contains the MP3 and uses minimum API 24, target API 36 and the existing application ID. |

Screenshots cover landscape sizes from 640 × 360 to 1920 × 1200, a 1280 × 720 laptop view and fullscreen with the arrows hidden. The bedroom paws, inset direction cue, felt route, pause control, workshop and recipe states were reviewed. Frontend CI collects the screenshots under `stage-09-1-visual-review` and `stage-09-visual-review`.

In a local idle-bedroom comparison at 844 × 390 and DPR 2, both builds had a 16.7–16.8 ms 95th-percentile animation frame interval with 4× Chromium CPU throttling. This comparison does not measure Android WebView or audio decoding during gameplay. Physical tablet testing, music volume approval and in-place upgrade verification remain pending.

## Owner review

- At the smallest landscape size, look for paws over tasks and stars in the HUD. Finish a task and confirm that the paw and its corners disappear.
- Open fullscreen, hide the arrows and tap a visible object. Show the arrows again, then return to standard view. Check clarity with the tablet's usual display settings.
- From the basement corridor, tap the felt basket and activate it after approaching. Try changing the viewport during the approach.
- Use **Pauza → Muzyka**. Check that the track sounds gentle, that the toggle survives a restart, and that sound stops when Android backgrounds the app.
- Review the test APK on the tablet in airplane mode. An in-place update requires the same signing certificate as the installed APK. Clearing app data or uninstalling can delete the local save. [Android installation guide](../DEPLOYMENT.md#android)
