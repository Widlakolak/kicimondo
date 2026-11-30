# Stage 11.1 — Forest movement reliability

Stage 11 is merged in PR #13. The main Frontend run stopped at the approach to `stream-pebble-sort` during the offline 100-star playthrough. Investigate the actual touch, rendered camera, bridge collision and input lifetime for that route. Preserve the earlier felt-basket resize regression. [Failed job](https://github.com/Widlakolak/kicimondo/actions/runs/46382995977/job/141726331215) · [Diagnostics](https://github.com/Widlakolak/kicimondo/actions/runs/46382995977/artifacts/15360112032)

Keep the existing 100 quests, 18 locations, six cats and six recipes. Keep the camera, controls, replay, save schema 3, world content 6 and education compatibility v4. Update the family debug APK to 0.11.1 (versionCode 13). Store release, commercial features, companions, new content and deployment are outside the hotfix.

Verify repeatable touch and keyboard access to the pebble task, the full 100-star tour, the browser and unit suites, the backend and production smoke checks, and the debug APK. Review actual stream and bridge screenshots. Owner acceptance focuses on crossing from either bank, activating the task, and checking a landscape size change while walking. Follow the same-key guidance for in-place APK testing. [Android guide](../DEPLOYMENT.md#android)

## Reproduction and fix

The stream map has a walkable pebble anchor at (134, 252). The tray spans x=104–165 and y=213–240. With the player's footprint, its lower-right collision corner is (170, 243). Routes in both directions use the existing bridge. The expanded map test checks 922 arrival-to-anchor and anchor-to-anchor routes across the seven outdoor maps, including the garden.

The Playwright trace from CI records the failure at 844 × 390, with 84 stars and three stream activities unfinished. Successive taps took the player from the bridge at (184, 160) to (178, 217) and then to the tray corner at (171, 243). The scene diagnostics round these coordinates. The final tap at screen position (160, 224) briefly set the route to `walking`. The route cleared by the first poll, roughly 42 ms later. The player and camera stayed at the same coordinates until timeout. This matches the local collision reproduction below.

Two local reproductions exposed problems on the same approach:

- A touch on the pebble paw began while an earlier walk was crossing the bridge. The finger stayed still as the camera scrolled 40 world pixels. The release projected the selected point (135, 204) to (95, 204), where the willow blocks the player's footprint. The committed regression failed on main with `data-destination="blocked"` at (184, 160). The game now projects the world position when the touch starts and uses it on release. The existing gesture threshold, input cancellation and viewport changes still apply.
- At some frame cadences a valid route around the tray stopped before the lower-right corner. The segment from (176, 240) to (160, 248) touches that corner. Repeated interpolation introduced floating-point roundoff, and a subsequent collision check rejected a substep. The exact pair of substep coordinates reproduced the failure at 59 Hz. A local simulation replaying the workshop tap selection from the east bank reproduced immediate cancellation after another tap on the tray. It found 21 failing frame cadences in the original physics and zero with the fix across the same sweep from 25 to 144 Hz. Both position and swept-segment collision tests now account for roundoff of one billionth of a logical pixel. The regression also rejects an actual cut into the corner.

The main-branch 100-star tour also passed locally on Chromium 158. The CI trace captures rounded coordinates and route state, so the subpixel values come from the local reproduction. The pinned CI browser is Chrome Headless Shell 159.0.8154.6. Its download host returned HTTP 403 in this environment, so local Playwright used Chromium 158.0.8127.0.

## Local verification

- `npm ci --engine-strict`, `npm run lint`, `npm run typecheck`, `npm test` (165 passed), `npm run contracts:check` and `npm run build` passed with Node 24.13.1 and npm 11.11.0.
- `npm run test:browser -- --workers=3 --reporter=list,html` passed all 45 tests in 11.2 minutes. The unchanged 100-star offline tour completed in 8.6 minutes through movement and quest interactions.
- The new stream case and the previous felt-basket resize regression each passed eight consecutive runs in Chromium 158. The stream case passed another three runs on Chromium 156. Chromium 80.0.3987.0 crossed the bridge and opened the pebble activity by touch after an offline reload.
- `./gradlew --no-daemon --max-workers=2 test bootJar --rerun-tasks` passed all nine backend tests. The locally built Linux AMD64 images passed the Compose smoke scenario, including offline update, retained assets, backup, restore and rollback. The daemon checked configured memory limits and lacked cgroup enforcement.
- `npm run build:android`, `./gradlew --no-daemon --max-workers=2 assembleDebug` and `bash scripts/verify-apk.sh` passed. The debug APK has versionName 0.11.1, versionCode 13, minimum SDK 24 and target SDK 36. Physical Android play and same-key upgrades remain pending.
- Reviewed screenshots of the east bank, return across the bridge, pebble activity and fullscreen exploration with the directional controls hidden. The existing visual review workflow includes the new stream captures.

## Owner check

Cross the stream in both directions. While the character is moving, press the pebble paw and release after the camera follows the player. Confirm the character reaches the tray and that tapping the tray or pressing E opens **Kształty kamyków**. Scan the bridge and trees for unexpected movement into scenery. Try a landscape size change during a walk and repeat the route in the family APK in airplane mode.
