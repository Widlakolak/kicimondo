# Architecture

Stage 08.1 adds a landscape game shell, adaptive camera, direct world input and a transactional new-game command to the web and Android game.

## Stack and boundaries

The game runs in a React and TypeScript client built with Vite. It uses Phaser 3.x and Tiled JSON. Java 21 and Spring Boot 4.2 provide an optional math content service. PostgreSQL and Flyway handle server data. Gradle Kotlin DSL and the wrapper keep builds reproducible. Capacitor packages the same client for Android.

Phaser scenes own map rendering, animations, input and collisions. React renders the profile, menus, educational overlays and parent settings. A typed, disposable bridge carries interaction requests and results; neither side reaches directly into the other's internals. Pure TypeScript domain functions decide whether an interaction is eligible, validate challenges, complete quests and update world state. No game state is derived from sprite visibility alone.

The content backend is a modular monolith. Its content feature separates the read-only API, transactional publication and queries, domain validation and math generation, and JPA persistence. Flyway owns the PostgreSQL schema, and Hibernate validates it. The database stores one immutable row per pack ID and version. The API sends metadata and the exact normalized JSON bytes without exposing persistence entities.

One Phaser scene loads the current location from the Tiled map registry and resolves movement against map rectangles with pure TypeScript rules. The scene reports eligible interaction anchors through the room bridge. React selects a quest view by its challenge type and presents tracing, maths, matching, sequencing or category sorting. The quest, transition and dialogue definitions connect stable anchor IDs to challenge data, prop effects, destination spawns and contextual hints. Once a quest is committed, the existing scene redraws props and updates its active anchors. A location transition starts the same scene at the destination spawn. The cat population owns independent state machines keyed by stable IDs. Restored tags enable visitors and an active-time queue admits up to three. Each visitor claims an activity spot before walking and keeps it until returning to its greeting spot. The build validates direct routes and the simulation falls back to the cat's resting point when its preferred spots are taken. The scene draws frames and sends encounter and accepted greeting events through the bridge. React receives nearby cue changes and saved discoveries. Cat simulation pauses during modal overlays, backgrounding and hidden pages.

The Phaser canvas uses up to 512 × 256 logical pixels. The reference is still a 384 × 216 view in fullscreen at 1920 × 1080. The renderer fits a whole number of physical pixels per logical pixel and centres the result on the device grid. The CSS scale floor is 1.35. The camera follows past a dead zone of up to 24 world pixels on each axis, interpolates over a 65 ms time constant and rounds scroll to pixels. Reduced motion applies the target immediately. The camera clamps large worlds and centres any axis with room to spare. Resize and fullscreen change the visible bounds of the existing scene. A pending screen tap ends on resize and existing world-space routes continue. The original nine maps retain their 320 × 240 geometry. The basement maps use 416 × 256, 448 × 256 and 448 × 288 logical pixels. The six outdoor maps use bounds of 416–480 by 304–336 logical pixels. Their editable object geometry holds the bridge passage, tree footprints, fixed props and walkable anchors. The Tiled reader accepts finite orthogonal maps of other dimensions with 16 px tiles and at most 4,096 tiles.

Screen-space overlays remain in React. A pointer tap maps from client coordinates into the current canvas viewport, adds camera scroll and checks world-space furniture and interaction radii. Routing tries a straight segment, then searches an eight-neighbour grid of 8 px cells and simplifies the result. Each candidate segment checks the full foot rectangle against solids, including obstacle corners. Held manual input and pause/lifecycle events invalidate the route. The scene draws quest and door markers. A search across open transitions chooses an exit when the room has no remaining tasks. The resident cat cycles through validated roaming destinations, using restored spots when available.

## Repository layout

    frontend/             game client and Android wrapper
      src/game/           Phaser scenes, input and Tiled maps
      src/core/           game rules and domain state
      src/content/        canonical definitions and remote pack validation
      src/challenges/     shared educational components and tracing board
      src/practice/       notebook navigation, practice sessions and adult summary
      src/storage/        local gameplay saves and separate pack cache
      src/i18n/           Polish strings
    backend/              optional Spring Boot content service
    contracts/            pack schema, shared fixtures and generated manifest
    infrastructure/qnap/ production images, Compose and operator scripts
    docs/                 design, decisions and stages

## Persistence and offline

The client is authoritative for single-player state. The game stores one local profile with a versioned gameplay record in IndexedDB. On first load, it imports a valid Stage 01 localStorage profile when the database is empty and preserves the original profile entry. Save schema 3/content 6 stores the profile, checkpoint, quest IDs, reward and prop ledgers, trust and discoveries. Explicit migrations accept Stage 02 schema 1/content 1, Stage 03–05 schema 2/content 2 or 3, Stage 06–08.1 schema 3/content 4, and Stage 09–10 schema 3/content 5. Completion IDs and checkpoint arrivals are checked against the source world version. Reachability includes crafting prerequisites and the current ledger. A previous accepted greeting establishes Bursztynek's discovery. The next successful change writes the migrated record. Profile changes and location transitions preserve valid progress and checkpoints.

Each command reads the current record inside an IndexedDB read-write transaction. The client queues passive encounters alongside interaction commands without disabling movement. Concurrent tabs read the latest record inside the transaction. Quest completion adds its ID, unique reward, world effects and any associated restoration trust in the same transaction. The first accepted pet interaction adds its own trust event. The restored prop ledger also stores organization effects. Each resident attraction and each newly eligible visitor habitat has its own trust event. Trust is derived from unique event IDs and persists independently of PS. Lifetime PS comes from the ledger. Door access uses the resulting point total. The previous valid snapshot is retained in the same transaction. A malformed record can be recovered from that snapshot. Unsupported versions and records with no recoverable snapshot are preserved for a compatible reader. If a write fails, the UI warns that later changes last only for the current session.

The IndexedDB database is version 2. Each material kit is available when its source quest is complete and its recipe remains open. Completion validates the prerequisite inside the same transaction as the star, built object and trust effects. Save decoding checks when each quest was introduced and computes which recorded quests can be reached through gates and fulfilled prerequisites. The adult reset writes a fresh bedroom record to both snapshots and increments a separate generation in one transaction. The transaction preserves the current profile and requires the expected generation. Open tabs on the same version reload after detecting a stale command. Older code requesting database version 1 receives a version error after the upgrade. Legacy profile import applies only before the first reset. Reset failure keeps the old data and reports an error. Only a committed unique quest award plays the reward animation, with the old point total read from the same transaction.

Practice sessions hold an explicit practice intent, a stable attempt token and a selected definition or remote variant fixed for the attempt. Practice renders through the same challenge components. Its completion callback receives the method and hint flag and can only write optional, bounded summary data. The summary has a separate key in the same IndexedDB store. Its revision and the game generation are checked in an atomic write. Clearing the summary increments its revision. Restarting the game deletes the summary and increments the game generation. Save schema 3, world content 5 and educational compatibility 4 continue to apply.

The production web build generates a manifest and a versioned service worker. The worker verifies integrity and precaches every emitted application file, including lazy chunks, before it can control a page. The old version continues serving its own cache while windows are open. A waiting worker activates after those windows close, then cleans up older caches within the scope. The menu shows update instructions; the app does not reload itself. IndexedDB stays independent of caches.

The Android build uses a separate output without a web manifest or worker. Capacitor serves bundled content under `https://localhost`. The application ID and origin stay stable for IndexedDB. Browser and APK data are separate. Capacitor App forwards Back and foreground state. The activity uses sensor-landscape orientation. The room bridge handles Back, pauses the world during dialogs and suspends rendering while backgrounded. Completed transactions survive normal restarts. Physical Android persistence and signing upgrades have their own acceptance checks. Save export/import remains deferred.

## Content and optional server

Build validation checks traversable map geometry, named arrival spawns, reachable anchors, usable return paths and rewards available before each gate. Save decoding checks that the completed quests could be reached with the saved ledger. Version and validate packs before activating them. Pin a challenge instance's content version and generated seed for the duration of the attempt. A pack update must not reuse IDs for a different task or invalidate existing rewards. Ship a fallback bundled pack. Do not execute downloaded scripts.

The frontend exports math challenge IDs, operation sequences and maxima from its bundled catalog. Both runtimes validate pack shape, references and generated questions against that catalog. The Java operator command imports local JSON and publishes it in a single transaction. The primary key and an insert-on-conflict statement serialize repeated publication. A repeat with the same normalized payload preserves the original publication timestamp. The database rejects updates and deletes of published rows.

The client only checks the API when an adult uses the main menu. Educational compatibility stays at version 4 and permits the original seven math challenges. World content version 6 has a separate lifecycle. The forest exercises ship in the game bundle. A download shares an eight-second request deadline across metadata and payload, limits bytes before JSON parsing and verifies SHA-256 with Web Crypto. The client activates the pack after the separate IndexedDB transaction commits. Each challenge attempt snapshots its selected seed when opened. A reload revalidates the cached bytes without contacting the service. Choosing bundled content deletes the cached selection without touching the gameplay database. The service worker caches the application assets and the optional music MP3. The audio preference lives in localStorage, and one HTML audio element starts after interaction and pauses when the game moves to the background.

Sync is deferred until there is a clear need. Model immutable completion events with profile ID, event ID, quest/reward ID and content version. Server deduplicates events and awards in a transaction; duplicate deliveries return the same outcome. Merge completed quest sets by stable IDs, avoid double rewards, and explicitly define conflicts for mutable settings and object placement before enabling multi-device sync. Authenticate ownership on every profile operation; never trust a client-supplied profile ID as authorization. No public writable APIs in the initial deployment.

## Production web boundary

The Linux amd64 frontend image serves the same-origin build through Nginx. It revalidates entry files and caches fingerprinted assets as immutable. At startup it archives the release's hashed assets into a project volume so a browser that already fetched an older entry page can finish loading after the image changes. The service worker still verifies the full release before installation and waits for open windows before activation.

Nginx queries Docker DNS at request time for content pack reads and returns a bounded 503 when the backend is unavailable. The frontend has an optional ingress network. Java joins a separate internal database network as well as the internal application network. PostgreSQL joins only the database network. The frontend has no startup dependency on Java. The content profile enables Java and PostgreSQL together.

An explicit main-branch workflow tests the checkout, promotes the exact tested images, writes their digests and leaves host deployment to the owner. The PostgreSQL volume stores the educational packs across image replacements. A backup uses `pg_dump` and records running images and Flyway versions. Restoring or rolling back the server does not change IndexedDB on clients.

## Performance

Render and simulate cats locally. Player path search runs only on a destination tap. Cats reuse bounded, validated routes. React receives interaction cues, position-independent HUD updates and committed changes. The Canvas renderer uses nearest-neighbour scaling and a low logical resolution. See the stage notes for desktop browser observations and pending device checks.

## Decisions

See [ADR 0001](adr/0001-local-first-web-client.md) and [ADR 0002](adr/0002-content-and-progression.md). Revisit decisions with evidence, not just to add portfolio technologies.

The outdoor rendering uses bounded static pixel geometry and the existing Canvas renderer. Routes still run on destination taps and pass through the same collision footprint checks. The forest maps add no cat populations. Animal riddles use stable quest references and a locale portrait, then offer a short follow-up on the same anchor. The durable reward receipt drives the orchard and forest unlock announcements.
