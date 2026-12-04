# Roadmap

Stage 04 and Stage 05 are merged with green CI. Stage 05 owner gameplay review and physical MediaPad T5 acceptance remain deferred. Stage 06 adds the garden at 16 PS, four visitors and Kicipedia, with 25 PS available. PR #6 is merged with green CI. Stage 05/06 owner reviews, MediaPad T5 testing and native upgrade verification are pending. The owner approved proceeding to Stage 07. PR #7 is merged with green CI. The owner will review the optional math content service during Stage 08; physical device and earlier owner acceptance checks remain pending. Stage 08 production images are published and deployed on the QNAP. The owner confirmed all three containers healthy and the HTTPS family site at https://kicimondo.cc.cd works. NAS backup/restore, content import and physical device checks remain pending. Stage 08.1 is merged in PR #9; release ae144322 is published and running on the QNAP with all containers healthy and backend UP, as confirmed by the owner. The owner deferred gameplay/device acceptance until the next playtest and explicitly approved Stage 09 content development. NAS backup/restore and actual content import remain unverified. Stage 09 and 09.1 are merged in PRs #10 and #11. Main commit 9c80c4e passed Frontend, Backend and Production images. The owner is installing APK 0.9.1 and approved Stage 10 after child playtest feedback. Stage 12 supersedes the earlier NAS release: PR #15 merged, main and Release images CI passed, and the owner confirmed db46a869 deployed on 2026-11-30 with successful database backup and healthy services. Actual NAS restore and content import, gameplay and physical tablet checks remain pending. The owner approved Stage 13.

| Stage | Scope | Acceptance |
| --- | --- | --- |
| 00 | Project design and agent instructions | Documents consistent; initial stage ready for Codex |
| 01 | [Client and playable room](stages/01-room-prototype.md) | Merged. Owner confirmed local Windows play. Automated touch coverage used emulation. |
| 02 | [Tracing and progression](stages/02-first-quest.md) | Merged in PR #2. CI and all 14 owner checks passed. |
| 03 | [First resident cat](stages/03-first-cat.md) | Merged in PR #3. CI and all 19 owner checks passed. |
| 04 | [Android and offline web](stages/04-android-pwa.md) | Universal debug APK, PWA offline play and safe updates, MediaPad T5 lifecycle and save durability |
| 05 | [House expansion](stages/05-house-expansion.md) | Merged in PR #5 with green CI. Owner gameplay and device review deferred. |
| 06 | [Garden, visiting cats and Kicipedia](stages/06-garden-kicipedia.md) | Garden at 16 PS, eight restorations, four visitors and 25 total PS. Owner review pending. |
| 07 | [Java content backend](stages/07-java-content-backend.md) | Read-only REST, immutable math packs, operator import, offline client cache and PostgreSQL integration tests. Owner review pending. |
| 08 | [Family web release on QNAP](stages/08-qnap-family-release.md) | Isolated Compose, read-only content routing, offline update, backup/restore and rollback tested locally. GHCR published, NAS healthy and HTTPS confirmed by owner. Further owner checks pending. |
| 08.1 | [Kids UX and playtest fixes](stages/08-1-kids-ux.md) | Landscape camera, direct touch movement, visible quests, scratch tracing, cat roaming, reset and installation. Owner gameplay and physical device acceptance pending. |
| 09 | [Basement and cat workshop](stages/09-basement-workshop.md) | Merged in PR #10. 50 PS, basement at 32 PS, three new rooms, six recipes and Iskierka. Owner gameplay and physical device checks pending. |
| 09.1 | [Clarity, calm music and basement hotfix](stages/09-1-clarity-audio-hotfix.md) | Merged in PR #11 with green CI. Paw markers, crisp canvas scaling, optional music and resize-safe routes. Tablet acceptance pending. |
| 10 | [Kocie zeszyty: handwriting and reusable practice](stages/10-education-practice.md) | 30 patterns, 10 digits, 8 introductory letters, large board, forgiving/strict modes, repeatable exercises without stars, local skill summary and export. Merged in PR #12 with green PR CI. Physical device and owner checks remain pending. |
| 11 | [Forest exploration](stages/11-forest.md) | Merged in PR #13; 100 PS across 18 maps, orchard at 40 PS, forest at 64 PS, 12 outdoor traces and four fictional animal riddles. PR CI passed; post-merge Frontend failed on the stream-pebble-sort route (run 46382995977). Owner and physical-device checks pending. |
| 11.1 | [Forest movement hotfix](stages/11-1-movement-hotfix.md) | Merged in PR #14. Touch targets stay stable across camera motion and collision corner roundoff is handled. Main CI green after Android retry. Family APK 0.11.1; physical owner review pending. |
| 12 | [Cat companions](stages/12-cat-companions.md) | Merged in PR #15. Discovery and trust 2, four permanent invitations, Kicipedia selection, collision-aware following and save schema 4. Main CI and GHCR release passed; deployed on QNAP. Owner gameplay and tablet acceptance pending. |
| 13 | [Levels and cat training](stages/13-cat-training.md) | Merged in PR #16. Derived levels, four skills, four stations, 12 patterns and save schema 5. Main CI green after touch fix; GHCR release started by owner. QNAP update and gameplay/device acceptance pending. |
| 14 | [Sekrety świata](stages/14-world-secrets.md) | Scalony PR #17, main i Release images zaliczone, obrazy 0.14.0 opublikowane w GHCR; osiem opcjonalnych zadań z czterema umiejętnościami kota, 108 gwiazdek łącznie, zapis 6/7. Poziomy układ jest dostępny również w wąskim oknie. PWA preferuje poziom, APK używa `sensorLandscape`. Odbiór na urządzeniu pozostaje do wykonania. |
| 15 | [Ciekawość, odpoczynek i powrót](stages/15-curiosity-return.md) | Ciekawość każdego kota, odpoczynek, dwa sposoby powrotu do domu i zapis w schemacie 7. [Szybkie CI](CI.md) z pełnym zestawem przed wydaniem. Odbiór właściciela i fizycznego tabletu pozostaje do wykonania. |
| 16 | Cat spa | Better rest and recovery at home. |
| 17+ | Village, academy, further world | 128/256+ PS, cat pupils, optional building freedom, later sync if justified |

Stages 00–03 target a small family playtest, not a store-ready product. Stages 04 and 08 provide early mobile and web validation. The garden is the first full habitat loop. Public release depends on the quality and review of content, not merely a stage number.

For each stage, create a short specification before implementation: objective, scope, out of scope, design constraints, acceptance tests, commands and manual verification. A stage may be split if too large. Record changes in docs/stages/ and keep README status current. Do not advance without owner approval.

## Deferred

Public Android store release and commercial feasibility are deferred by the owner. Continue family APK builds and device testing; revisit signed AAB, device matrix, accessibility, privacy, licenses, current store policies and closed testing before any public release. A paid game or optional parent-purchased expansions may be evaluated later, with no advertising, tracking, child-directed sales pressure or payment system in the family build. No monetization model or publication date has been selected.

The [approved companion design](COMPANIONS.md) replaces the earlier animal-repelling idea with exploration, talents, training and hidden activities. Stages 13–16 require their own acceptance specifications. No combat.

Real-time multiplayer, public profiles, cloud accounts, user-generated content, AI tutors, free-form construction, full economy, large simulation, cross-device sync and iOS are not initial requirements. No monetization or advertising in the family release.
