# Cat companions — approved design

The owner approved the design after Stage 11.1. Stage 12 implements friendship requirements, invitations, home assignments, selection and following. Stage 13 implements player levels, natural talents and training at home. Field skills, secrets and curiosity are planned. The curiosity capacity, cost, trust threshold, depletion trigger and return behaviour are approved. Other numerical details and content assignments are initial balancing proposals.

## Purpose

Cats help players explore the world, discover secrets and practise handwriting. A favourite cat can join an expedition, learn at home and use a movement or sound ability at a suitable object. There are no enemies, combat, hostile encounters or animal-repelling moves. This replaces the earlier encounter idea. Real cats must not be forced into water or trained through distress; swimming and sound puzzles belong to this fictional world.

## Progression

Lifetime independence stars remain the only world progression currency. Derive player level from stars rather than introduce farmable XP.

| Level | Minimum lifetime stars | Ability access |
| --- | ---: | --- |
| 1 | 0 | Friendship and companions |
| 2 | 8 | Long jump |
| 3 | 16 | Climb |
| 4 | 32 | Purr |
| 5 | 64 | Swim |
| 6 | 100 | Reserved for later abilities |
| 7 | 128 | Future village |
| 8 | 256 | Future academy |

All thresholds are cumulative. Preserve existing area gates (including orchard at 40). A natural talent means no training needed, not permission to bypass the player's level. No loss of levels, stars or trust. No player level as an assessment of real ability.

## Friendship and home

A cat needs a discovered Kicipedia entry and at least two existing trust events before becoming a companion. Existing resident cats become available once eligible. Garden visitors first need their original habitat and greeting, then an explicit invitation home. No extra trust from invitation, switching, training or repeated petting. Existing saves preserve discovery and trust; never automatically invite a garden visitor or choose a companion on migration.

There is one active companion at most. A cat has one authoritative assignment: resident/visitor at its original home, invited at its assigned home, companion, training (later), or returning (later). No duplicated cats in the scene, visitor rotation or training station. Choose/switch at home (interior rooms, basement/workshop and garden form the home area; orchard onward is expedition territory). The home Kicipedia offers all available cats, even if they are in another room. A visitor's invitation gives it a fixed accessible indoor home spot; original resident homes remain unchanged. Other uninvited visitors retain the existing fair garden rotation and habitat rules. A player may always explore alone. No mandatory companion for the existing 100 quests.

## Ability model (Stage 13 onward)

| Ability | Level | Handwriting family | Home training | Field use |
| --- | ---: | --- | --- | --- |
| Long jump | 2 | Acute angles and zigzags | Playroom platforms | Reach distant ledges or objects |
| Climb | 3 | Vertical lines and stairs | Beside the restored garden scratching post | Tree and high shelf secrets |
| Purr | 4 | Loops and gentle arcs | Living room cushions | Friendly fictional riddles and sound puzzles |
| Swim | 5 | Rounded waves | Fictional bathroom water station | Retrieve objects from an island while the player stays on land |

Bursztynek naturally purrs, Puszek swims, Łatka climbs and Migotka jumps. Cień and Iskierka have no innate talent in the current skill set. Any cat may learn any of the four skills. Talent takes zero exercises, affinity takes one and ordinary mastery takes three distinct successful exercises in sequence. The [Stage 13 specification](stages/13-cat-training.md) defines initial affinities, one cat per station, 12 patterns and the precise training loop. No chance rolls, waiting hours, paid shortcuts, strict tracing requirement or rewards for training. Use a finite roster of stable exercise IDs; deterministic variants and accessible alternative. Select a cat at home and send it to the relevant unlocked station, then practise together there. Cancel training explicitly or finish mastery to return the cat to its assigned home; successful exercises are retained. The cat cannot be a companion and train simultaneously. Switching assignment is explicit and reversible. Store successful training evidence, not arbitrary skill flags; derive mastery and level gates.

## Secrets (Stage 14 onward)

A suitable companion can notice a clue when near a hidden object. Display an understandable skill symbol/hint when a secret is known or the wrong ability/level is available. The discovery persists. To use the ability, complete a large tracing exercise from its family, using the existing forgiving mode by default and accessible alternative. On success animate the cat at a bounded authored target and reveal/retrieve the hidden activity. The avatar stays on safe walkable ground. No free traversal through water, collision walls or locked gates. The revealed activity remains known even if the cat changes; distinguish discovered from accessed and completed. The initial [Stage 14 specification](stages/14-world-secrets.md) proposes eight optional rewarded activities, two per skill, in existing expedition maps. Each completed activity earns one lifetime star, for 108 total (100 original and 8 optional); retrieval itself earns none. A revealed activity remains accessible at its ground-level clue even when the cat changes or the player explores alone. Existing numerical gates and levels remain unchanged; bonus stars count toward them. No original quest requires a companion. No repeat rewards or curiosity cost for failed/cancelled attempts. Validate all rewards and skill prerequisites against the attainable progression graph. These are Stage 14 planning choices subject to owner review.

## Curiosity (Stage 15)

Approved rules:
- Each cat starts with capacity 100.
- Charge 20 only for a newly completed, durably committed adventure task during an expedition with that active companion. No cost for walking, time, pause, offline time, failures, retries, notebook practice, training, hints, discovery or the ability gesture itself. Count a secret's eventual rewarded quest only once.
- At 20 show a calm warning. At zero finish the current activity and commit the reward and curiosity change atomically, then offer a required, neutral choice before moving the player: "Zostaję tutaj" (stay and explore alone) or "Wracam z kotkiem" (run home together). The cat returns home in either case. Staying preserves the player's location and control; detach the companion and return it safely to its assigned home. Only after choosing to follow does the player automatically run after the cat, with a visible "Pomiń drogę" option to reach the same legal home checkpoint. No race, fail state, lost cat or lost reward. Preserve the pending choice and return state through reload/background, including the decision once confirmed; prevent duplicate commands or rewards. Use actual reachable return edges; do not unlock gates or run through obstacles. A cat returning alone cannot simultaneously be selected, train or appear twice. It can rest once it arrives. Return cannot be interrupted into an invalid state. No forced player relocation or timeout on the choice.
- Switching cats is only available at home. No reset of curiosity by switching/reloading. A cat at zero cannot be selected until it recovers.
- Initial recovery proposal: each new task completed with another companion on expedition restores 25 curiosity to each resting cat at home, capped at 100. No wall-clock recovery or automatic daily obligation. Provide a repeatable, short optional home rest activity that restores curiosity even if there are no new quests left or all cats have zero. Set the exact recovery amount and rate after playtest; it must not grant stars, trust or training credit. Training and return states are not resting. Later Kocie Spa can increase recovery or offer new rest activities without payments or waiting timers.

Keep curiosity independent from trust, health and affection. The cat is never sick, unhappy with the child or permanently lost because of a low meter. No time pressure.

## Delivery sequence

- 12: companion eligibility, invitations, fixed home placements, choice, following, dismissal, persistence and child-friendly Kicipedia. No ability, level, curiosity or auto-return implementation yet.
- 13: levels, natural talents, training stations and four skill families.
- 14: authored secret interactions, movement animations and new optional activities.
- 15: curiosity, recovery, explicit stay-or-follow choice, and automatic following with optional skip only after the player chooses to return.
- 16: Kocie Spa and improved home rest options.
- 17+: village, academy and further world. Public Android release and commercial feasibility remain deferred.

Each stage needs its own acceptance specification. Preserve offline play, child safety, 100 original stars, existing practice and downloadable educational v4 packs. Use typed local commands and versioned saves; do not add server dependencies or a second source of progression truth. Test each stage on a compatible family APK; physical tablet acceptance is separate from CI.
