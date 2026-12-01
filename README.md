# Kicimondo

Kicimondo is a 2D adventure game for children in the first years of primary school. I started it for my daughter, who loves cats. The idea is to make learning part of exploring a world, completing everyday tasks and creating places where cats want to spend time.

## Status

Play in portrait or landscape in a browser or installed web app. The Android APK opens in landscape. The camera follows your character. Tap the floor to walk. Cat paws and bright corners mark unfinished activities. Tap a nearby marked object to try it. Fullscreen has optional on-screen arrows. The short introduction shows new players where to start. The pause menu has an optional music toggle. Music starts off and plays from a bundled loop after interaction.

Meet Bursztynek, the resident cat. Reveal a path to put away the clothes, count drops for the water bowl and match words to pictures to prepare the cat bed. Bursztynek roams, uses restored spots and shows when he is ready for petting. The first independence star opens the upstairs landing.

At eight stars the stairs open to the ground floor. At 16 stars the hall opens to the garden. At 32 stars the basement stairs open. The house and garden offer 35 stars, so three activities can wait. The basement adds a corridor, material storage and a workshop. Find six material kits and build a hideout, ball, mat, ramp, scratching board and tunnel. Meet Iskierka in the workshop alongside Bursztynek and the four garden visitors. Approach a cat to reveal its Kicipedia entry.

At 40 stars, the garden gate opens into the orchard and meadow. The forest opens from the meadow at 64 stars. Follow the trail to a clearing, a stream with a bridge and a grove. Meet four fictional woodland animals and solve nature riddles. The adventure offers 100 independence stars across 18 locations.

After meeting a cat and earning two trust events, choose the cat as a companion in **Kicipedia**. Garden visitors can first accept an invitation to live indoors. Choose, switch or dismiss one companion anywhere in the house, garden or basement. The selected cat follows between locations, and all 100 stars remain available for solo play.

**Poćwicz** opens **Kocie zeszyty** from the welcome screen or the pause menu. Draw 30 patterns, all ten digits and eight introductory capitals on a large board. Play bundled maths, matching and ordering exercises or replay a completed adventure task. Practice keeps the current room and earns no stars. The adult menu offers an on-device practice summary with a JSON export.

Lifetime stars determine the player level. Open **Umiejętności** in a cat’s Kicipedia profile to see its natural talent, affinity and training progress. Send a cat to one of four stations at home and practise short paths together. Training works offline and earns skill progress without awarding stars.

The browser stores the profile, quest progress, location, discoveries, trust, companion choices and training evidence in IndexedDB. Earlier saves carry over on the same origin and browser profile. The adult menu offers a two-step restart that keeps the avatar, nickname and downloaded educational pack.

The production web build is installable on supported browsers and plays offline after “Gra gotowa do działania bez internetu” appears. The Android debug build bundles the game for a first launch in airplane mode. Android and browser saves are separate. MediaPad T5 device acceptance is pending. See the [installation and upgrade guide](docs/DEPLOYMENT.md#android).

The optional Java content service publishes compatible math variants. With an API configured, an adult can download a pack from the main menu and use it offline after restart. The bundled game and its save work with no configured backend. See the [local content service guide](docs/DEPLOYMENT.md#local-content-service).

Stage 12 is merged and release db46a869 is running on QNAP, with all three containers healthy and backend UP, as confirmed by the owner. The NAS deployment script pulled the GHCR images by commit and pinned their digests, backed up PostgreSQL and replaced only the application containers. Owner gameplay, tablet acceptance, actual NAS content import and restore verification remain pending. See the [QNAP deployment guide](docs/DEPLOYMENT.md#qnap-family-web-release).

## Future ideas

The next planned stage will let companions use their learned skills to retrieve hidden educational activities, with eight optional secrets in the existing expedition maps. Each cat will have 100 curiosity points, spending 20 for a new task completed together on an expedition. When curiosity runs out, the cat will return home. The player can stay and explore alone or choose to follow the cat automatically, with an option to skip the return journey. A future cat spa will help cats recover. There is no combat or enemy system. See the [companion design](docs/COMPANIONS.md).

A public Android release is a future option, not the next milestone. For now I am developing and testing the game with my family. If it proves useful to other families, I may explore a paid release or optional paid expansions for parents. No commercial model has been chosen. The family version remains free of ads, tracking and purchases.

## Getting started

Use Node.js 24.13.1 or a later 24.x release, with npm 11.11.0 or a later 11.x release. CI uses Node.js 24.13.1 (see `.nvmrc`) and npm 11.11.0 with the committed lockfile.

```sh
cd frontend
npm ci --engine-strict
npm run dev
```

Open the local address printed by Vite. Tap or click the floor to walk. Tap a quest object again after approaching it. You can also move with arrows, WASD or the on-screen controls and interact with E or **Sprawdź**.

## Checks

Run these commands from `frontend/`.

```sh
npm run lint
npm run typecheck
npm test
npm run contracts:check
npm run build
npx playwright install chromium
npm run test:browser
```

The browser suite serves the production build. On Linux, use `npx playwright install --with-deps chromium` when browser system libraries are missing. Where browser downloads are restricted, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to an installed Chromium executable before running the suite.

## Documentation

- [Game design](docs/GAME_DESIGN.md)
- [Cat companion design](docs/COMPANIONS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Education](docs/EDUCATION.md)
- [Content](docs/CONTENT.md)
- [Roadmap](docs/ROADMAP.md)
- [Testing](docs/TESTING.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Privacy](docs/PRIVACY.md)
- [Originality](docs/ORIGINALITY.md)
- [Asset licenses](ASSET_LICENSES.md)
- [Development instructions](AGENTS.md)
- [Architecture decisions](docs/adr/0001-local-first-web-client.md)
- [Stage 01](docs/stages/01-room-prototype.md)
- [Stage 02](docs/stages/02-first-quest.md)
- [Stage 03](docs/stages/03-first-cat.md)
- [Stage 04](docs/stages/04-android-pwa.md)
- [Stage 05](docs/stages/05-house-expansion.md)
- [Stage 06](docs/stages/06-garden-kicipedia.md)
- [Stage 07](docs/stages/07-java-content-backend.md)
- [Stage 08](docs/stages/08-qnap-family-release.md)
- [Stage 08.1](docs/stages/08-1-kids-ux.md)
- [Stage 09](docs/stages/09-basement-workshop.md)
- [Stage 09.1](docs/stages/09-1-clarity-audio-hotfix.md)
- [Stage 10](docs/stages/10-education-practice.md)
- [Stage 11](docs/stages/11-forest.md)
- [Stage 11.1](docs/stages/11-1-movement-hotfix.md)
- [Stage 12](docs/stages/12-cat-companions.md)
- [Stage 13](docs/stages/13-cat-training.md)
- [Stage 14](docs/stages/14-world-secrets.md) (planned)
- [Codex task prompt](docs/CODEX.md)

The game uses Polish text. Code and technical documentation are in English. Names other than Kicimondo and Kicipedia are provisional. No open-source license has been selected.
