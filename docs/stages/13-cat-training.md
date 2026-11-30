# Stage 13: Player levels and cat training

## Objective

Stage 12 is merged in PR #15. Release db46a869f70f1f105f8d901b37a60779d6abe528 is deployed on QNAP with all three containers healthy, as confirmed by the owner on 2026-11-30. Frontend (186 unit, 51 browser), Backend, Production images and Release images passed. The owner approved continuing. Physical tablet, same-certificate upgrade and gameplay acceptance are still pending.

Implement levels and training from [the companion design](../COMPANIONS.md). Keep all 100 original stars and 18 locations. No field secrets or special field actions yet.

## Levels and skill catalog

Derive level from lifetime stars, never store a separate XP or level counter. Use the existing thresholds 0, 8, 16, 32, 64, 100, 128 and 256 for levels 1–8 respectively. Level 6 has no new ability yet. Village and academy are not shipped. Preserve every area gate, including 40 stars for the orchard. Show a compact Polish level indicator, next threshold and calm one-time feedback on a genuine level increase. Do not trigger feedback on load or repeat practice. Show no unavailable future destination as open. At 100 stars show the current adventure's maximum level.

| Skill ID | Polish label | Level | Station | Handwriting |
| --- | --- | --- | --- | --- |
| jump | Daleki skok | 2 | Playroom, platforms | Acute angles and zigzags |
| climb | Wspinaczka | 3 | Garden, restored scratching post | Vertical paths and stairs |
| purr | Mruczenie | 4 | Living room, cushions | Loops and gentle arcs |
| swim | Pływanie | 5 | Bathroom, fictional water station | Smooth waves |

All six cats can learn all four skills. Initial balancing for this stage:

| Cat ID | Natural talent | Affinity |
| --- | --- | --- |
| amber | purr | climb |
| puszek | swim | purr |
| latka | climb | jump |
| cien | none among these four | jump |
| migotka | jump | climb |
| sparkle | none among these four | purr |

Cień's tracking and Iskierka's sound talent remain future ideas, not implemented skill IDs. A natural talent needs zero exercises; affinity needs one; ordinary skill needs three distinct exercises. Each family has three stable, authored, progressively varied patterns (12 total). Affinity uses the first; ordinary uses all three in order. Never require training an innate skill. Talent/mastery does not bypass the player's level. Expose a pure reusable ability eligibility query for Stage 14: valid household cat, selected as companion, mastered skill and sufficient player level. No field ability activation UI yet. Show talent even before the required level, with lock explanation. Store evidence, derive skill status, no random failures. Balance can be revisited with owner approval.

## Training loop

Choose a discovered eligible household cat in Kicipedia at home. Respect existing trust >=2 and visitor invitation requirements. Show four skill cards with icon, label, talent/affinity, progress (e.g. 1/3), required level and destination. Natural talent, learned skill, available training and level-locked skill must be distinguishable. Use short Polish text, accessible names and at least 48 CSS px controls. A cat that is training cannot be selected as the companion until explicitly returned home or training finishes. A selected companion cannot be sent to training without explicit confirmation that the current expedition assignment ends; atomically dismiss and assign if confirmed. Preserve other active companion when assigning an idle cat.

Allow one cat per station and one training assignment per cat. Multiple different stations may be occupied; no timers or automated progress. Occupied station shows its cat and a clear reason another cat cannot be sent. Do not silently evict. Sending is allowed from any home region when skill, prerequisites and destination are reachable; no remote assignment while away. Cat moves to the station immediately as a local assignment, not simulated cross-map walking. Show where to go. Visit the actual station, approach and interact to start the next exercise. Keep the assigned cat visible there with original art and a clear training marker. No duplicate home, visitor, follower or training actor. Keep original cats and garden rotation working. Training cats are not solid, do not claim normal attraction slots or earn trust via greeting. No collisions or quest priority regression.

Choose and validate authored station anchors and nearby safe cat positions in existing maps. Reuse the restored garden-post prerequisite; its original quest and replay must remain accessible. Use a distinct nearby training marker/anchor or explicit disambiguation, no overlapping interaction radii or false unfinished-star marker. For climb, restoration is mandatory even at level 3; no workshop alternative yet. Other three stations need only level and reachable room. Add small original props if needed without blocking existing routes. No new required world quests, no modified gates, no new rooms. Validate all interactions, spawns, home/training cat occupancy and legal paths, including companion arrival with an occupied station. Preserve Stage 11.1 navigation fixes.

Use existing Challenge/TraceChallenge and StrokeGuide; large landscape board, learning mode, ordered trace, numbered accessible alternative, hint/demo, pause and rotation support. Each family must look distinct and actually practise its named movement. Prefer wide guides (~2.4:1) with varied shapes and appropriate tolerance, not strict tracing. No countdown. Do not force the child to repeat a completed pattern. A failed, cancelled or interrupted attempt grants no mastery credit. Numbered alternative counts equally. Completion writes unique evidence atomically, shows progress/next exercise, and automatically returns cat to its assigned home when mastery is achieved. A short animation/positive feedback is welcome; no mandatory wait. Partial training persists when leaving or cancelling the assignment. Explicit cancel from Kicipedia at home or station returns cat home, preserving successful exercises. No reward, PS, trust, kit, quest completion or curiosity change. Do not modify Kocie zeszyty/report semantics or count training as notebook practice in this stage. Existing exercises remain independently replayable.

## Persistence and architecture

Use typed local state and domain commands (assign, cancel, complete exercise) with durable commit only, including the App fallback rules. Reuse current generation-protected transactional repository and backup. One authoritative assignment across home/visitor/following/training; use a bounded per-assignment monotonic token/revision to reject stale completions after cancel/reassign, wrong cat/skill/station/location, duplicate evidence or another tab changing assignment. Do not save raw traces or coordinates. Validate actual station proximity and challenge completion at UI boundary, validate stable IDs, level, prerequisites, assignment identity and ordered next evidence in domain. No arbitrary mastery flags. Bound evidence to catalog size, reject corrupted/unknown IDs, impossible training assignments, duplicates and incompatible versions. Migration from schema 4/content 6 preserves invitations/active companion plus all earlier progression, initializes empty training and evidence. Use schema 5/content 6, education compatibility 4 and existing IndexedDB version 2. Level and talent derive from catalog/save. Preserve schema 1–4 decoding, previous snapshot, reset generation and practice/cache behavior. Reset clears training and evidence with companion state; old clients must not overwrite newer schema. Test reload at station, away with cat assigned, after completion and failed commit; no duplicate actors. No backend changes.

## Acceptance

- Unit: level thresholds (including 7/8, 15/16, 31/32, 63/64, 99/100), derived level after migration, natural talent locked until player level, all 24 cat/skill combinations, affinity/ordinary ordered evidence, station prerequisites/occupancy, training exclusivity, cancel/resume, stale tokens and duplicate completion, corrupt save, reset/recovery/concurrent tabs and no change to stars/trust/quests. Validate 12 guides, map anchors, legal station routes, occupied companion spawns, original 100-star graph.
- Browser: earn level 2 through actual quests, assign an eligible cat to jump station, walk there, complete real trace and numbered alternative, cancel/resume; train ordinary and affinity skills to mastery; verify all four station types and all four innate talents, garden-post locked/unlocked, two cats at different stations while a third accompanies the player, occupied station rejection, explicit dismissal of active cat before training, no duplicates, reload/offline/pause/native lifecycle/rotation, failed write and stale commands. Test Kicipedia at home/away, no training UI for unknown/uninvited cats, no level bypass. Keep the full 100-star solo tour and Stage 12 all-18-location companion routes, stream and felt-basket regressions. Use fixtures for later thresholds, not as substitute for actual training.
- Visual: 640x360, 844x390, 960x600, 1920x1200, 1920x1080; check level HUD, card fit, station marker, progress, completed/locked/talent states, occupied/cancel states, large board, fullscreen/hidden controls/portrait. Capture and inspect screenshots. Measure rendering and route work on documented environment; Chromium 80 smoke where feasible, no physical tablet claims.
- Run strict npm install, lint, typecheck, unit, contracts check, build, complete Playwright, backend, production smoke and Android APK verification. VersionName 0.13.0, versionCode 15 or next monotonic value. Preserve API24, app ID, native origin, offline PWA and cached pack. Report real results, external download problems and physical test limitations.
- Read AGENTS, README, COMPANIONS, ROADMAP, GAME_DESIGN, EDUCATION, CONTENT, ARCHITECTURE, TESTING, PRIVACY, DEPLOYMENT, Stage 10, 11.1 and 12. Start latest main; one focused PR on stage-13-cat-training. Update actual docs, links, tests and owner acceptance checklist. Polish UI/report, concise English code/docs. No changes to server infrastructure, no release publish, merge or deployment. Stop for owner review.
- Out of scope: new secret quests, field ability gestures/animations, additional rewards, new areas, curiosity/return choice/spa, additional skills, combat, network features and store publication.

## Implementation

Player levels are derived from 0, 8, 16, 32, 64 and 100 lifetime stars. The catalog reserves 128 and 256 for future levels. The current HUD ends at level 6. Feedback appears once on a committed crossing. The standard dock puts optional room facts and longer status text in a flexible scrolling pane so the level and 48 px movement controls fit at 640 × 360.

Choose **Umiejętności** in a known cat's Kicipedia profile. Cats need two trust events and garden visitors also need a home invitation. View skills away from home or send an eligible cat from home. Available cats move to the station as soon as the assignment commits. Use **Ćwicz** beside the station. Its rounded teal skill badge distinguishes it from a rewarded paw marker. Cancel from the station or the skill card at home. A cancelled assignment keeps completed exercises. Mastery frees the station and returns the cat to its assigned home.

Station positions use logical map pixels. The anchor radius is 14 px and the props have no collision. Build validation checks furniture, existing interaction radii, cat activity stops, reachable routes in both directions and room arrivals for a companion when a station is occupied.

| Skill | Room | Interaction anchor | Cat position | Prerequisite |
| --- | --- | --- | --- | --- |
| jump | Playroom | (119, 132) | (109, 111) | Level 2 |
| climb | Garden | (216, 117) | (230, 106) | Level 3 and restored garden scratching post |
| purr | Living room | (115, 162) | (128, 147) | Level 4 |
| swim | Bathroom | (219, 125) | (235, 113) | Level 5 |

| ID | Polish exercise | Movement |
| --- | --- | --- |
| jump-01 | Dwa podesty | Two angular hops with straight approaches |
| jump-02 | Skoki nad szczelinami | Three changes of height and landing width |
| jump-03 | Zygzak na podeście | Alternating rises, a pause on a ledge and a low landing |
| climb-01 | Dwa stopnie | Two broad steps with vertical rises |
| climb-02 | Drabinki różnej wysokości | High rise, controlled descent and a second rise |
| climb-03 | Schodki i półki | Short steps, a shelf, a descent and a final rise |
| purr-01 | Łagodne łuki | Gentle arcs with a rounded trough |
| purr-02 | Pętelka na poduszce | One broad loop joining two arcs |
| purr-03 | Pętla i kołysanie | A loop, a direction change and smaller arcs |
| swim-01 | Łagodna fala | One broad rise and trough |
| swim-02 | Dwie fale | Two varying waves |
| swim-03 | Trzy małe fale | Three shorter waves with alternating directions |

The station uses the same wide SVG viewBox, pointer input, demonstration and numbered alternative as handwriting practice. It starts in **Nauka**. Talent is derived without exercises. An affinity requires the first exercise and ordinary mastery requires all three in order. A completion stores only the cat and exercise IDs. The training command commits assignment changes, dismissal and evidence through the local save transaction. The assignment token and reset generation protect against stale submissions. Training requires a durable write and leaves stars, trust, materials, quest state and practice history intact.

Save schema 5 keeps world content 6, educational compatibility 4 and IndexedDB version 2. Loading schema 4 preserves the active companion, invitations and previous progression, with empty training. Earlier migrations, practice history and its revision, the recovery snapshot, reset generation and existing educational downloads remain supported. Stage 12 can preserve a newer unsupported record during rollback. Continue current training with a compatible Stage 13 build on the same origin.

## Owner acceptance

- Load a known save and compare stars, room, trust, invitations and notebook history. On a fresh profile, earn the eighth star and check that the level message appears once. At 100 stars, check the maximum-level message.
- At home, open Kicipedia, select Bursztynek and choose **Umiejętności**. Compare innate purring, affinity for climbing, normal jumping and the level requirement for swimming.
- Send Bursztynek to the playroom. Follow the marker to the platforms and try **Ćwicz** with a finger. Lift, resume and try the numbered alternative. Leave after one success and return to check the next exercise.
- Cancel before mastery, then send the same cat back and check that its exercise progress remains. Finish the remaining guides and confirm that the cat returns home, the skill is mastered and the star and trust counts are unchanged.
- With one active companion, send two different eligible cats to separate stations. Visit each in turn and check that the follower remains present. Try to fill an occupied station and verify that the current cat stays there.
- Try to send an active companion to training. Choose **Zostań z kotkiem** once, then confirm the transfer on a second attempt. Inspect the restored garden scratching post and its separate climb station.
- Open the bathroom station, read the fictional-water note and exercise in fullscreen with controls hidden. Use Android Back, pause, rotate and resume. Repeat while offline and reopen the application at the station.
- With a matching signing certificate, verify a Stage 12 to Stage 13 APK upgrade in place. Check app restart and airplane-mode startup on the Huawei MediaPad T5.
