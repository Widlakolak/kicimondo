# Cat companions — approved design

Etap 12 wprowadził zaufanie, zaproszenia i podążanie. Etap 13 dodał poziomy, talenty i trening. Etap 14 dodaje zadania z umiejętnościami w terenie. Etap 15 wprowadza ciekawość, odpoczynek i powrót kota do domu.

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

There is one active companion at most. A cat has one authoritative assignment: resident/visitor at its original home, invited at its assigned home, companion, training, or returning. No duplicated cats in the scene, visitor rotation or training station. Choose/switch at home (interior rooms, basement/workshop and garden form the home area; orchard onward is expedition territory). The home Kicipedia offers all available cats, even if they are in another room. A visitor's invitation gives it a fixed accessible indoor home spot; original resident homes remain unchanged. Other uninvited visitors retain the existing fair garden rotation and habitat rules. A player may always explore alone. No mandatory companion for the existing 100 quests.

## Ability model (Stage 13 onward)

| Ability | Level | Handwriting family | Home training | Field use |
| --- | ---: | --- | --- | --- |
| Long jump | 2 | Acute angles and zigzags | Playroom platforms | Reach distant ledges or objects |
| Climb | 3 | Vertical lines and stairs | Beside the restored garden scratching post | Tree and high shelf secrets |
| Purr | 4 | Loops and gentle arcs | Living room cushions | Friendly fictional riddles and sound puzzles |
| Swim | 5 | Rounded waves | Fictional bathroom water station | Retrieve objects from an island while the player stays on land |

Bursztynek naturally purrs, Puszek swims, Łatka climbs and Migotka jumps. Cień and Iskierka have no innate talent in the current skill set. Any cat may learn any of the four skills. Talent takes zero exercises, affinity takes one and ordinary mastery takes three distinct successful exercises in sequence. The [Stage 13 specification](stages/13-cat-training.md) defines initial affinities, one cat per station, 12 patterns and the precise training loop. No chance rolls, waiting hours, paid shortcuts, strict tracing requirement or rewards for training. Use a finite roster of stable exercise IDs; deterministic variants and accessible alternative. Select a cat at home and send it to the relevant unlocked station, then practise together there. Cancel training explicitly or finish mastery to return the cat to its assigned home; successful exercises are retained. The cat cannot be a companion and train simultaneously. Switching assignment is explicit and reversible. Store successful training evidence, not arbitrary skill flags; derive mastery and level gates.

## Sekrety w terenie

Towarzysz pomaga zauważyć wskazówkę. Po jej zapisaniu odpowiedni kot i poziom pozwalają uruchomić gest z rodziny danej umiejętności. Wydobycie zapisuje się przed animacją. Zadanie przy wskazówce pozostaje dostępne przy innej obsadzie lub w samotnej wyprawie. Osiem zadań daje po jednej gwiazdce za ukończenie. Gest, obserwacja i powtórka nie dają dodatkowych nagród. [Katalog, współrzędne i weryfikacja](stages/14-world-secrets.md)

## Ciekawość (etap 15)

Każdy kot zaczyna ze 100 ciekawości. Pierwsze trwałe zadanie z gwiazdką na wyprawie odejmuje towarzyszowi 20 i przywraca po 25 odpoczywającym zaprzyjaźnionym kotom w domu. Sekret ma koszt dopiero po ukończeniu właściwego zadania. Czas, ruch, gest i powtórki nie zmieniają licznika. Trening jest możliwy przy zerowej ciekawości po zakończeniu powrotu.

Przy zerze gracz wybiera **Zostaję tutaj** lub **Wracam z kotkiem**. Kot wraca do własnego przypisanego domu. Wspólny powrót prowadzi przez rzeczywiste przejścia i można go pominąć po wyborze tej opcji. Samodzielne odejście kota zachowuje pozycję gracza. Gra wznawia decyzję i wspólny powrót po ponownym uruchomieniu. W obszarze domowym **Odpocznij z kotkiem** przywraca 25 ciekawości bez dodatkowej gwiazdki. [Zasady i kroki odbioru](stages/15-curiosity-return.md)

## Kocie Spa (etap 16)

[Plan etapu 16](stages/16-cat-spa.md) przewiduje dodatkowy kącik w salonie od 40 gwiazdek. Trzy krótkie aktywności mają przywracać po 50 ciekawości. Zwykły odpoczynek i regeneracja po zadaniach pozostają na poziomie 25. Spa nie wymaga nowej waluty, przydziału kota ani nagrody.

## Delivery sequence

- 12: companion eligibility, invitations, fixed home placements, choice, following, dismissal, persistence and child-friendly Kicipedia. No ability, level, curiosity or auto-return implementation yet.
- 13: levels, natural talents, training stations and four skill families.
- 14: authored secret interactions, movement animations and new optional activities.
- 15: curiosity, recovery, explicit stay-or-follow choice, and automatic following with optional skip only after the player chooses to return.
- 16: Kocie Spa i dodatkowe aktywności odpoczynku w salonie.
- 17+: village, academy and further world. Public Android release and commercial feasibility remain deferred.

Each stage needs its own acceptance specification. Preserve offline play, child safety, 100 original stars, existing practice and downloadable educational v4 packs. Use typed local commands and versioned saves; do not add server dependencies or a second source of progression truth. Test each stage on a compatible family APK; physical tablet acceptance is separate from CI.
