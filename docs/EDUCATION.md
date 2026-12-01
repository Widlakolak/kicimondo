# Educational design

The game supports practice, not a substitute for school or an assessment tool. Initial content is Polish and aimed at early primary school, particularly first-year skills. Have a teacher review material and compare it with the applicable Polish curriculum before claiming curriculum alignment.

## Challenge types

| Type | Skills | Initial examples |
| --- | --- | --- |
| TRACE_PATH | Hand-eye coordination, pre-writing | straight/curved paths, waves, loops |
| MATH_CHOICE | Counting, addition/subtraction | objects and numbers within 10 |
| MATCH_PAIRS | Reading, vocabulary | match kot/pies to pictures; picture-to-picture alternative |
| SORT_ORDER | Logic, sequences, categories | colours, shapes, ordering daily actions |
| Later | Phonics, time, money, English | syllables, clock, coins, habitats |

Each task has a skill ID, difficulty, content version, a clear instruction, a hint and appropriate feedback. One short exercise is sufficient for a small quest. A failed attempt is not a failed quest: offer a useful hint, retry, simpler alternative or exit without penalty. Do not lock children out because of motor, reading or input difficulties.

Stage 09 uses illustrated pattern categories, geometric shape cues, familiar hygiene symbols and time-of-day picture sequences. Tube labels intentionally retain a short reading task. Counting and arithmetic use pictured crayons, apples, seed packets, felt and prepared boards. A hint pictures the operands and crosses out removed items. Workshop puzzles represent assembly with prepared pieces and tracing gestures. They introduce no real-world tools or procedures.

The orchard and forest add visual classification, picture sequencing, mirrored butterfly wings, recognizable silhouettes, and counting and arithmetic within ten. The orchard sign intentionally asks children to read three fruit names. Four fictional characters use illustrations to compare features such as rabbit ears, a squirrel’s tail and hedgehog spines. The picnic and picture book activities tell fictional stories. The plant activities use apple flowers and fruit, oak leaves, pine needles and fruit growing close to the ground. Stream tasks use pictures and a fixed bridge in the game world.

## Tracing

The clothes and tunnel use their original paths on a larger board. Twelve outdoor patterns use a wide viewBox with the same tolerance and ordered progress rules. Adventure tasks open in Nauka. Kocie zeszyty offers 30 original pre-writing patterns, all digits and eight introductory print capitals. Each stroke has its own start, direction, guide and finish. An optional slow demonstration follows the current stroke. The player may lift a finger between strokes or resume within one. **Nauka** keeps accepted ink during an excursion and shows the checkpoint. **Wyzwanie** uses a narrower corridor and clears all strokes only after a genuine off-guide move. SVG coordinates come from the current viewBox transform. Interpolation between pointer samples measures progress through an ordered path using each task's tolerance and coverage threshold. An excursion can be retraced with the same finger still down. Lifting or cancellation preserves the accepted section and shows where to resume. A stationary tap or shortcut that skips valid coverage earns no star. Reaching the endpoint after enough coverage completes the task during the stroke. The numbered alternative remains available with keyboard and touch controls. Tracing provides untimed coordination practice.

Cat training uses twelve original wide paths grouped by movement. Start with an angular jump, stairs, soft arcs or a wave. Later exercises add direction changes, stepped heights, loops or repeated waves. The numbered alternative counts toward the same training goal. Training and notebook practice use separate completion paths and training contributes no practice statistics. [Training exercises](stages/13-cat-training.md#implementation)

Gest do wydobycia sekretu używa jednego z dotychczasowych ćwiczeń treningu danej umiejętności. Można narysować szlaczek lub wybrać przyciski w kolejności. Gest zapisuje wydobycie bez zaliczenia treningu i bez wpisu do podsumowania ćwiczeń. Osobne zadanie z kartki można powtarzać w Kocich zeszytach po ukończeniu.

## Maths and matching

Generate seeded valid questions from bounded operands and a maximum result. No negative subtraction in the first level. Ensure distinct choices, exactly one correct answer and shuffled positions. Render objects clearly and offer a countable visual hint. Matching uses stable item IDs, unambiguous pictures, no duplicated labels and an accessible tap-select/tap-match option instead of drag-only controls. Polish spelling and diacritics must be correct.

Use responsive overlays with large choices and sans-serif instructions. Maths uses prominent numerals and visual counters. Matching preserves the intended Polish words and provides picture choices and an optional clue. Sorting pairs large illustrations with short labels. Incorrect choices offer another attempt. The first committed completion gives one independence star and updates the world.
## Difficulty and reporting

Children pick a level from fixed pools. The notebooks and adult summary offer optional suggestions based on the last three successful sessions and hint use. The summary keeps at most five results per skill and records completion through buttons as a separate method. The model measures coverage of a displayed guide. Teacher review, free-form handwriting assessment and curriculum alignment are outside this release.

## Review checklist

- One clear learning objective and age-appropriate wording.
- Correct expected answer and meaningful distractors.
- Clear image, adequate text size and touch targets.
- No reliance on colour alone; no unnecessary audio requirement.
- No unsafe real-world instructions, punishment or shame.
- Verify with an adult and test comprehension with the child voluntarily. Collect no identifying test data in the repository.
