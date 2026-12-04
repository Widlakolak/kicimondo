# Testing

## General

Use deterministic fixtures and fake clocks/seeds where needed. Report real command output and distinguish automated, manual and unrun checks. CI success does not replace a mobile playtest.

## Companions

Run the companion browser tests with `npm run test:browser -- e2e/companions.spec.ts`. They check a first discovery and greeting, all four invitations and a return trip through all 18 rooms. The suite also retains the separate 100-star solo playthrough. Set `KICIMONDO_VISUAL_REVIEW=1` to capture the companion HUD, Kicipedia and expedition screenshots. [Stage 12 acceptance](stages/12-cat-companions.md#owner-acceptance)

## Cat training

Run `npm run test:browser -- e2e/training.spec.ts` for an offline start from a fresh profile, four actual station interactions, affinity and ordinary mastery, cancelled and failed writes, reload, native lifecycle simulation, rotation and a five-size landscape matrix. Zrzuty tego scenariusza trafiają do artefaktu `gameplay-visual-review`. The synthetic late-game profiles exercise the same command and movement paths as the fresh-profile scenario. [Stage 13 owner checks](stages/13-cat-training.md#owner-acceptance)

## Ciekawość i powrót

`npm run test:browser -- e2e/curiosity.spec.ts` sprawdza pięć pierwszych nagród, niski stan licznika, obie decyzje, samodzielny i wspólny powrót, most, błąd zapisu kroku, zmianę rozmiaru, tło, ponowne otwarcie i pominięcie drogi do tego samego wejścia. `e2e/secrets.spec.ts` odróżnia gest i powtórkę od pierwszej nagrody. Scenariusze wypraw działają offline. [Kroki odbioru etapu 15](stages/15-curiosity-return.md#odbiór-ręczny)

`npm run test:browser` jest pełnym zestawem. `npm run test:browser:quick` pomija tylko oznaczone przypadki `@extended`. W pomiarze GitHub Actions szybkie 69 scenariuszy zajęło 5 min, a pełne 72 scenariusze 14 min 16 s. Dobór, pomiary i bramkę wydania opisano w [CI.md](CI.md#zmierzone-czasy-etapu-15).

## Client

Use Vitest for pure domain rules and React components where appropriate; Playwright for a small browser smoke suite as soon as the room is available. Test Phaser-independent functions directly. Browser smoke tests should verify meaningful visible behaviour through accessible controls and a minimal observable game state, not rely on brittle screenshots or arbitrary sleeps. Run lint, type checking, unit tests and the production build on every implementation PR. Add visual/manual checks for canvas interactions.

Critical regressions by stage:
- movement, collision, interaction range, input release and modal focus;
- tracing both paths with mouse and touch, same-gesture off-guide recovery, cancellation and resume, shortcut rejection, and the accessible alternative;
- one award per quest, correct threshold boundary, room object persistence, reload and malformed save recovery;
- valid quest/content references, sufficient reachable rewards, missing asset errors;
- cat eligibility, bounded visitors, trust, refusal to pet, no inactivity penalty;
- offline reload after initial cache, app background/resume and Android process restart;
- Polish labels, keyboard and touch controls, route cancellation, camera bounds and hit tests at nonzero scroll;
- first-minute onboarding, fullscreen and rotation, visual progression, and reset cancellation, transaction failure and stale tabs.

## Backend

JUnit 5, Spring Boot tests and Testcontainers PostgreSQL for migrations, repository behaviour and transactional deduplication. Test malformed content, schema/version incompatibility and API errors. If sync exists, test cross-profile access, concurrent retries and deterministic merge rules. Do not replace PostgreSQL tests with H2 when relying on PostgreSQL behaviour.

## Manual checks

Widok gry należy sprawdzić przy 640 × 360, 844 × 390, 960 × 600, 1920 × 1200 i 1920 × 1080, a także w wysokich oknach 360 × 640 i 1080 × 1920. W wysokim oknie panel pozostaje obok mapy. Sprawdzić ruch, pełny ekran z widocznymi i ukrytymi strzałkami, kontynuację ćwiczenia po zmianie rozmiaru, sekrety i stan zapisu. Na fizycznym Androidzie sprawdzić oba kierunki poziome, powrót z tła i Wstecz. Do dokumentacji odbioru nie dodawać danych identyfikujących dziecko.

Use the stage-specific checklist. Label owner acceptance separately from code completion and CI results.

`e2e/workshop.spec.ts` plays the original 50 quests and continues to all 100 offline from a fresh profile. It checks the 31/32-star boundary, return paths, kit guidance, touch traces, scenery and trust after reload, and movement with fullscreen controls hidden. The pack integration suite tests version 4 and 5 gameplay saves with an active version 4 educational pack while offline. The backend integration and production Compose suites still check the same published pack and byte checksum.

Set `KICIMONDO_VISUAL_REVIEW=1` when running Playwright to save screenshots in `frontend/test-results`. Frontend zbiera zrzuty uruchomionych scenariuszy w `gameplay-visual-review`. A failing run retains the report and traces in `playwright-failure`.

`e2e/clarity.spec.ts` delays the canvas resize notification after a real touch to exercise the felt-basket race. It also checks physical pixel alignment, task marker pixels before and after completion, reduced motion, and offline audio. The Android bridge test exercises audio suspension alongside the existing Back and canvas checks.

`e2e/practice.spec.ts` uses Chromium touch input to trace the new digits, letters and a pattern at each level. It checks interruption, replay against the entire saved adventure, a fullscreen landscape matrix and local export.

Stage 11 checks the orchard and forest threshold boundaries, the static bridge crossing, all twelve new touch traces and real return navigation. `e2e/forest.spec.ts` replays an outdoor task from the notebook at 640 × 360 and checks that the game returns to the same canvas and unchanged quest ledger.
