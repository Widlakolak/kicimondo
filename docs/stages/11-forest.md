# Stage 11: Forest exploration

## Objective and status

Stage 10 was merged in PR #12 (b8e3d23ac4240802c1edf8c4881576e6b3198b6d); all three PR workflows passed on head 2d0800e. Owner approved Stage 11. Main CI, current tablet acceptance and deployment beyond Stage 08.1 must be verified separately. Expand exploration with nature riddles and original outdoor environments while retaining the notebook and existing local-first adventure.

## Progression and content budget

- Preserve all 50 existing first-time quests, reward IDs, 12 locations, six cats, six recipes, all notebook activities and existing gates (1, 8, 16, 32).
- Add an orchard gate from the garden at 40 lifetime stars, with an always-open return. Orchard connects to meadow without another threshold. Add ten new quests in each of these two maps. The 40-star gate deliberately keeps the existing 35-star pre-basement budget unchanged; 50 stars are obtainable before the orchard gate and 70 before the forest gate. Neither outdoor gate consumes stars.
- At 64 lifetime stars, open a forest trail from the meadow; all forest paths have valid returns. Add four connected forest maps, with 8 + 8 + 7 + 7 first-time quests. No forest-internal star gate. Total exactly 18 maps and 100 distinct one-star quests. No village gate until sufficient content is implemented (future 128 stars).
- Prove actual reachability including crafting dependencies, not just count all quests. At least six pre-forest activities can remain unfinished at entry, and the player can always return to older areas. Keep guidance aware of accessible quests, material dependencies and open exits. Announce both newly unlocked areas once after durable completion.

## Proposed maps and educational content

| Map | New quests | Theme |
| --- | ---: | --- |
| Sad (orchard) | 10 | Fruit trees, baskets, sorting leaves and fruit, counting, paths and shapes, watering fictional plants |
| Łąka (meadow) | 10 | Flowers, patterns, butterfly wings, pictured nature sequences, simple observation and counting |
| Leśna ścieżka (forest trail) | 8 | Friendly forest animal riddles, signs, tracks, curving trails, sorting nature objects |
| Polana (clearing) | 8 | Woodland stories, picture matching, repeated patterns, counting and arranging objects |
| Strumyk (stream) | 7 | Visual sequences, counting stones, water-themed riddles, shape matching and tracing; safe fixed crossing |
| Zagajnik (grove) | 7 | Tree and leaf puzzles, acorn counting, letter-like paths, a short concluding woodland story |

These are design directions, not an instruction to copy worksheets or real locations. Define a concrete roster of 50 new objectives, unique stable IDs, illustrated prompts and distinct visible effects before implementation. At least 12 new rewarded tracing quests should be spread across the six new locations, with varied pre-writing shapes and a large board. Use existing TRACE_PATH, MATH_CHOICE, MATCH_PAIRS and SORT_ORDER; extend data and shared rendering as necessary, not a second challenge engine. Keep rewarded arithmetic within 10, use unambiguous original pictures/short Polish instructions, avoid unnecessary reading, keep intentional reading exercises accessible. Never require strict tracing to earn a star. Keep all completed tasks available for practice without progression rewards. Add a few short optional friendly animal dialogues integrated into the quests, with original fictional forest characters and clear expressions. Animals can ask riddles and respond with thanks; no combat or coercion. No dangerous real-world instructions (foraging unknown plants/mushrooms, approaching wild animals, crossing unsafe water). Nature facts should be accurate and reviewed; clearly distinguish fictional behaviour from real wildlife. No curriculum claims without review.

### Quest roster

Task and challenge IDs are shared. Each one-star reward ID adds the suffix `-first`.

| Quest ID | Activity | Visible result |
| --- | --- | --- |
| orchard-apple-basket | Count apples | Full apple basket |
| orchard-pear-crate | Add groups of pears | Filled pear crate |
| orchard-fruit-sort | Sort drawn fruit by whether it grows on trees or close to the ground | Sorted fruit bins |
| orchard-tree-cards | Match fruit to the orchard tree pictured with it | Labeled tree display |
| orchard-fruit-cycle | Order an apple bud, flower and fruit | Apple life-cycle display |
| orchard-fruit-sign | Read three fruit words and find the pictures | Finished fruit sign |
| orchard-rain-barrel | Count raindrops | Full rain barrel |
| orchard-crate-labels | Match three crate symbols | Labeled crates |
| orchard-watering-curve | Trace gentle bends along a watering path | Blue watering ribbon |
| orchard-post-ribbon | Trace alternating diagonal turns | Festive post ribbon |
| meadow-flower-basket | Count flowers | Flower-filled basket |
| meadow-wing-pairs | Match three butterfly wings to their mirrored halves | Completed butterfly display |
| meadow-flower-colours | Sort flower tokens by petal color with pattern cues | Ordered flower tray |
| meadow-opening-bud | Order a closed, opening and open flower | Finished flower book |
| meadow-stem-order | Arrange stems by height | Ordered stems |
| meadow-pattern-board | Match repeating patterns to their copies | Finished pattern panel |
| meadow-butterfly-count | Subtract departing butterflies | Finished butterfly counter |
| meadow-rabbit-riddle | Match animals to their ears with Kropka | Rabbit shows a picture card |
| meadow-wind-waves | Trace two broad wind waves | Wind ribbon |
| meadow-flower-loop | Trace a continuous garland of loops | Flower garland |
| forest-trail-squirrel-riddle | Match woodland animals to tails with Rudka | Squirrel shows a picture card |
| forest-trail-hedgehog-riddle | Match animals to body coverings with Gucio | Hedgehog shows a picture card |
| forest-trail-tracks | Match carved track signs to pictured prints | Finished track sign |
| forest-trail-pinecones | Count pine cones | Full pine-cone basket |
| forest-trail-sign-order | Arrange illustrated signs by number of dots | Ordered sign board |
| forest-trail-pine-counter | Add groups of pine sprigs | Filled pine tray |
| forest-trail-shady-bends | Trace an S-shaped trail | Shady trail ribbon |
| forest-trail-stone-loop | Trace a loop around a landmark | Finished stone marker |
| clearing-owl-riddle | Match picture symbols to silhouettes with Świetlik | Owl shows a picture card |
| clearing-picnic-story | Order pictures from the animals' fictional picnic | Story book open at the picnic |
| clearing-leaf-basket | Count fallen leaves | Basket filled with leaves |
| clearing-flower-sum | Add groups of flowers | Finished flower arrangement |
| clearing-shadow-cards | Match nature objects to shadow shapes | Organized shadow display |
| clearing-nature-sort | Sort drawings into leaves and stones | Two organized trays |
| clearing-loop-and-tail | Trace a loop followed by an exit tail | Completed ribbon on a post |
| clearing-arch-ribbon | Trace a straight-to-rounded line | Two-tone arch ribbon |
| stream-stone-count | Count stones in a picture | Filled stone tray |
| stream-reed-count | Subtract crossed-out reed drawings | Organized reed chart |
| stream-ripple-order | Arrange drawn ripples by size | Ripple panel |
| stream-water-shapes | Match water-themed picture symbols | Finished water sign |
| stream-pebble-sort | Sort pebble drawings by shape | Two labeled pebble trays |
| stream-wave-line | Trace a gentle repeating wave | Blue wave ribbon |
| stream-bridge-arches | Trace successive arches in a bridge drawing | Completed bridge sketch |
| grove-acorn-count | Count acorns | Acorn-filled basket |
| grove-leaf-pairs | Match trees to their illustrated leaves or needles | Finished leaf guide |
| grove-leaf-sort | Group drawings of lobed and needle-shaped leaves | Ordered leaf tray |
| grove-acorn-sum | Add groups of acorns | Filled acorn tray |
| grove-woodland-book | Order pictures about making a woodland book | A finished book for the fictional animals |
| grove-hill-writing | Trace an M-like pattern with alternating slopes | Finished hill banner |
| grove-hook-writing | Trace a hook flowing into a loop | Finished woodland trail marker |

## Outdoor game design

- Make terrain recognisable: grass, paths, trees, water and landmarks; distinct silhouettes, coherent original cozy art, high contrast for player, paws and props. Use canonical editable Tiled maps and the existing 16 px logical tiles; choose dimensions independently of viewport, bounded by existing map limits (4,096 tiles per map). Design connected compact areas rather than vast empty spaces. Avoid repeating the same prop in dozens of tasks. Maintain safe clear collision footprints, unobstructed transitions, spawn keys and reachable anchors. Use stable non-overlapping world coordinates and visible changes after quests.
- Preserve the dynamic camera, pixel-aligned rendering, touch routing through resize, optional fullscreen controls, screen-space HUD, reduced-motion paw accents, calm optional music, landscape behavior and large handwriting boards. Verify scenes on short landscape devices and large tablet displays; no new rendering engine or blanket art upscale in this stage. No runtime external assets.
- Preserve six existing cats, their Kicipedia entries, trust, residency, garden visitor fairness and workshop activities. Forest animals are friendly fictional NPCs, not additional collectible cats. No companion following or combat this stage.
- Future idea only: the README now documents choosing a favourite befriended cat for expeditions, helping with animal riddles and special traced moves to drive away unfriendly fictional creatures without harm. The companion selection, abilities, trust thresholds, encounters and nonviolent interaction rules need a later dedicated design; do not implement or add placeholder locks, stats, UI or enemies now. Preserve the existing no-combat design.

## Persistence and compatibility

- Introduce world content version 6; preserve schema 3 if shape unchanged. Add explicit schema 3/content 5 -> 6 migration plus existing earlier combinations. Validate introductions, reachable checkpoints and completed quest prerequisites against the source version, then preserve all old rewards, restored/hidden objects, discovery, trust, crafting, profile and checkpoint. No retroactive rewards. Existing practice history, report revision, generation and cached content remain intact. Reset and stale-tab protections cover new areas. Older versions must not overwrite incompatible newer saves.
- Keep downloadable educational compatibility version 4, seven supported math IDs, published packs and backend contract/DB unchanged. New forest math and tracing are bundled-only, no startup requests. Preserve all 48 handwriting activities, standalone math/matching/ordering, two tracing modes, replay and local parent summary/export. Verify old cached packs survive upgrade and offline play.
- Update content validators and hardcoded tests for version 6, 18 locations, six positive gates (1, 8, 16, 32, 40, 64), 100 obtainable rewards and the actual gate budgets above. Maintain explicit historical 25/50-star tests and migrations; do not weaken them just to adapt totals.

## Testing and delivery

- Read AGENTS.md, README and relevant design/content/education/architecture/testing/deployment/privacy and stage 08.1/09/09.1/10 docs. Work in one focused branch stage-11-forest and PR, incremental commits. Baseline current main checks before coding; resolve in-scope regressions and report separately. Do not mark deferred owner checks as passed.
- Validate all content, IDs, props, localizations, illustrations, quest dependencies, map bounds, walkable routes from spawns to every anchor/return and transition graph. Tests: 39/40 orchard locked/open, 63/64 forest locked/open, 35 pre-basement, 50 pre-orchard, 70 pre-forest, 100 total, six optional tasks left, no duplicates, actual route and return. Full offline browser tour to 100 stars through real world interactions, all new quests and representative genuine pointer tracing at each map, including prior felt-basket and compact tracing regressions. Use deterministic fixtures only for targeted boundary tests, not in place of end-to-end progression. Test replay of newly completed nature quests without reward/world mutation.
- Test save upgrade from Stage 10 with completed tasks, built items, all cats, history and active cached v4 pack. Verify reset, stale writes, cancellation, pause, viewport changes, offline update, native lifecycle and compatibility. Preserve previous tests. Include 640x360, 844x390, 960x600, 1920x1200 and desktop, hidden controls, normal/fullscreen, portrait pause and resume. Inspect actual screenshots of six maps, landmarks, gate states, new nature challenges, tracing and practice. Check rendering/pathfinding cost on representative runs, report measured environment and limits, not invented tablet FPS.
- Run lint, typecheck, unit, contracts check, production build, Playwright, backend tests, production smoke and Android APK verification. Android versionName 0.11.0, versionCode 12 or next monotonic value; retain app ID, native origin, API24 and Chromium80 target. Keep assets offline and lightweight. Update README, ROADMAP, GAME_DESIGN, CONTENT, EDUCATION, ARCHITECTURE, TESTING, DEPLOYMENT, ASSET_LICENSES and stage notes where relevant; preserve README Future ideas section as explicitly unimplemented. Polish UI/report, concise English code/docs. Report exact quest/map roster, gate proof, save/pack compatibility, test outcomes, visual/APK artifacts, known limitations and manual owner checklist.
- Out of scope: companions, unfriendly encounters, special moves, combat, village, academy, extra progression economy, accounts, remote saves/stats, ads, analytics, new paid services, public signed APK and infrastructure changes. Do not merge, publish images, deploy or start Stage 12. Stop for owner review.

## Implementation notes

### Map layouts and progression

| Location | Tiles | Logical pixels | Layout |
| --- | --- | --- | --- |
| Orchard | 30 × 20 | 480 × 320 | West return to the garden, apple and pear rows, eastern exit to the meadow |
| Meadow | 29 × 19 | 464 × 304 | West approach, flower beds and butterflies, forest gate in the northeast |
| Forest trail | 26 × 21 | 416 × 336 | Lower approach, winding path with the squirrel and hedgehog, clearing exit in the northeast |
| Clearing | 28 × 20 | 448 × 320 | Picnic rug in the center, owl in the north, grove and stream paths on the east |
| Stream | 28 × 19 | 448 × 304 | Two banks and one fixed wooden bridge, with tasks on both sides |
| Grove | 27 × 19 | 432 × 304 | An old oak in the center, leaf and seed stations around it, returning path to the clearing |

A fixed-point traversal starts in the bedroom. In each reachable set it counts only obtainable quests, including the six recipe dependencies. Removing the branch into each gated area proves 35 stars before the basement, 50 before the orchard and 70 before the forest. The outdoor branches stay reachable with six meadow tasks still open at 64 stars. The resolved graph contains 18 locations and 100 one-star rewards. The map tests route from each outdoor spawn to every interaction anchor and verify the single passable crossing of the stream.

Kropka compares ears, Rudka compares tails, Gucio compares body coverings and Świetlik compares shapes with their silhouettes. The four optional meetings use the normal picture-matching challenge. After completion the same character offers a short thank-you. The twelve new trace activities use the 2.4:1 board, both modes, visible start and finish cues and numbered actions. The notebook derives replay availability from saved quest IDs.

World content 6 retains save schema 3 and educational compatibility 4. The decoder checks both ends of checkpoint transitions against the source content version, validates prerequisite reachability and preserves eligible older checkpoints. The IndexedDB tests exercise all old rewards and cat discoveries, a prior practice revision, a failed write, snapshot recovery, reset and stale-tab rejection. The browser test keeps an active cached v4 variant for a completed Stage 10 task while offline.

### Verification

- With Node 24.13.1 and npm 11.11.0, `npm ci --engine-strict`, `npm run lint`, `npm run typecheck`, `npm test` (164 passed), `npm run contracts:check` and `npm run build` passed. The production worker precaches 12 files, including both game chunks. The baseline passed 158 unit tests and 42 browser tests.
- `npm run test:browser -- --workers=3 --reporter=list,html` passed 44 tests on Chromium 158.0.8127.0. The 100-star quest tour took 8 minutes 42 seconds from a fresh profile. It completed all 100 quests offline, drew all twelve new paths with touch input, reloaded the ledger, and crossed the stream in fullscreen with controls hidden. The felt-basket resize and compact handwriting tests also passed.
- Reviewed 25 captured images, including the six maps, both gate states, touch tracing, the compact owl riddle and hint, notebook replay, fullscreen and 640 × 360, 844 × 390, 960 × 600, 1920 × 1200 and 1920 × 1080. Frontend CI is configured to collect the forest captures in `stage-11-visual-review` and the APK in `kicimondo-debug.apk`. Local review and APK files are available. Hosted PR checks are pending.
- `./gradlew --no-daemon --max-workers=2 test bootJar --rerun-tasks` passed all nine backend tests, including five on Testcontainers PostgreSQL. Production Linux AMD64 images built locally. The Compose smoke scenario passed frontend-only and full startup, pack integrity, database recreation, retained hashed assets, the PWA update, backup/restore and rollback. The daemon validated configured memory values and lacked cgroup limit enforcement.
- The Android debug build uses versionName 0.11.0, versionCode 12, minimum API 24, target API 36 and the existing app ID with the native HTTPS localhost origin. The APK verification script checks the signed universal package and bundled assets. The API 26 emulator requires KVM on this host. Native runtime, physical MediaPad T5 performance, same-key upgrade and owner gameplay acceptance remain pending.
- Desktop Linux headless Chromium 80.0.3987.0 reloaded the stream offline and followed three touch routes, including the bridge. It also played a Stage 10 notebook trace offline. There were no page errors during these checks.
- The rendering sample used headless Chromium 158.0.8127.0 on an AMD EPYC 9V74 cloud host, in a 844 × 390 CSS viewport at device pixel ratio 2. In three 1.7-second samples during touch movement the stream used a 359 × 246 logical canvas. Rendering callbacks were 52.5–60.0 per second at normal speed and 46.6–55.9 with 4× CPU throttling. The first movement appeared within 83–167 ms under throttling, including browser input dispatch. This is a desktop browser observation.

### Owner acceptance

1. Keep the existing profile and verify the last room, rewards, crafted objects, Kicipedia and notebook history after updating on the same browser origin or with a matching Android signing certificate.
2. In a separate test profile, check the garden gate at 39/40 stars and the meadow gate at 63/64 stars. Leave six meadow tasks unfinished and enter the forest. Return for them later.
3. Follow the forest trail in both directions. From the clearing, visit and return from both the stream and grove. Tap the bridge floor and check that tapping water outside the bridge prevents crossing.
4. Try the four animal riddles with a child who wants to play. Review instructions and pictures for clarity, use the hint, and return to the character after completion.
5. Trace a wave and a loop in Nauka and try Wyzwanie if desired. Replay a completed task in Kocie zeszyty and verify that the result leaves the star total unchanged.
6. Test the Android APK in airplane mode before first launch on a compatible tablet. Use landscape in both directions, try Back from a riddle, resume the app, and reopen it at the saved checkpoint. Keep a separate test install when the debugging certificate differs.
