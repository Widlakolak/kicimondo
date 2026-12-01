import { outdoorAnimals } from './outdoorChallenges.ts'
import { outdoorLocations } from './outdoorRoutes.ts'
import { validatePractice } from './practice.ts'
import { validateHandwriting } from './handwriting.ts'
import { clearCatRoute } from '../core/cat.ts'
import { mathQuestions } from '../core/education.ts'
import { canStand, nearbyInteraction, type Box, type Point } from '../core/room.ts'
import { organizedArt, solidsFor, type LocationMap } from '../core/tiledMap.ts'
import { pl } from '../i18n/pl.ts'
import { obtainableQuests, recipes } from './crafting.ts'
import { attractions, isVisitor, visitorHomes } from './catCatalog.ts'
import { companionSpawn } from '../core/companionFollower.ts'
import { routeTo } from '../core/navigation.ts'
import { skillIds, skills, trainingTraits } from './trainingCatalog.ts'
import { trainingPl } from '../i18n/trainingPl.ts'
import { starsForLevel } from '../core/playerLevel.ts'
import { reachableLocations } from './routes.ts'
import { fieldSecrets, secretsIn } from './secretCatalog.ts'
import { secretsPl } from '../i18n/secretsPl.ts'
import { cats, challenges, dialogues, locationIds, locations, mathOperations, originalQuests, pictureIds, quests, transitions, type Challenge, type LocationId, type SortChallenge } from './pack.ts'

const unique = (ids: readonly string[]) => new Set(ids).size === ids.length
const boxesOverlap = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height

export function validSort(challenge: SortChallenge): boolean {
  const ids = challenge.items.map(({ id }) => id)
  if (ids.length < 2 || ids.length > 6 || !unique(ids) ||
      !challenge.items.every(({ id, picture }) => Object.hasOwn(pl.sort.items, id) &&
        (picture === undefined || pictureIds.includes(picture))) ||
      !unique(ids.map((id) => pl.sort.items[id]))) return false
  if (challenge.mode === 'sequence') {
    return challenge.order.length === ids.length && unique(challenge.order) &&
      challenge.order.every((id) => ids.includes(id))
  }
  const { groups, assignments, groupPictures } = challenge
  if (groupPictures && Object.entries(groupPictures).some(([group, picture]) =>
    !groups.some((id) => id === group) || !pictureIds.includes(picture))) return false
  return groups.length >= 2 && unique(groups) && groups.every((group) => Object.hasOwn(pl.sort.groups, group) &&
    ids.some((id) => assignments[id] === group)) && unique(groups.map((group) => pl.sort.groups[group])) &&
    Object.keys(assignments).length === ids.length &&
    ids.every((id) => groups.some((group) => assignments[id] === group))
}

function walkableFrom(map: LocationMap, entry: Point) {
  const solids = solidsFor(map)
  const index = ({ x, y }: Point) => y * map.width + x
  const seen = new Uint8Array(map.width * map.height)
  const queue: Point[] = [entry]
  seen[index(entry)] = 1
  for (let i = 0; i < queue.length; i++) {
    const { x, y } = queue[i]
    for (const step of [{ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 }]) {
      if (step.x < 5 || step.x > map.width - 5 || step.y < 3 || step.y > map.height - 3) continue
      const key = index(step)
      if (seen[key]) continue
      if (canStand(step, solids)) queue.push(step)
      seen[key] = 1
    }
  }
  // Only tiles placed in the queue are reachable; visited walls stay at 1.
  for (const tile of queue) seen[index(tile)] = 2
  return (point: Point) => Number.isInteger(point.x) && Number.isInteger(point.y) && seen[index(point)] === 2
}

export function validateContent(maps: Record<LocationId, LocationMap>) {
  validateHandwriting()
  validatePractice()
  const require = (condition: unknown, message: string) => {
    if (!condition) throw new Error('Invalid content: ' + message)
  }
  for (const [id, challenge] of Object.entries<Challenge>(challenges)) {
    require(Object.hasOwn(pl.challenges, challenge.text), 'missing challenge text for ' + id)
    if (challenge.type === 'SORT_ORDER') {
      require(validSort(challenge), 'ambiguous sort solution for ' + id)
      continue
    }
    if (challenge.type === 'MATH_CHOICE') {
      require(Number.isSafeInteger(challenge.maximum) && challenge.maximum >= 2 && challenge.maximum <= 10 &&
        Number.isSafeInteger(challenge.seed) && (challenge.counter === undefined ||
          Object.hasOwn(pl.math.counters, challenge.counter)) &&
        (challenge.illustration === undefined || pictureIds.includes(challenge.illustration)) && challenge.operations.length > 0 &&
        challenge.operations.every((operation) => mathOperations.includes(operation)), 'invalid maths settings for ' + id)
      require(mathQuestions(challenge).every(({ answer, options }) => options.length === 3 &&
        new Set(options).size === 3 && options.filter((option) => option === answer).length === 1 &&
        options.every((option) => Number.isInteger(option) && option >= 0 && option <= challenge.maximum)),
      'invalid maths question for ' + id)
      continue
    }
    if (challenge.type === 'MATCH_PAIRS') {
      const { pairs, pictureOrder } = challenge
      require(pairs.length >= 2 && pairs.length === pictureOrder.length && unique(pictureOrder) &&
        unique(pairs.map((pair) => pair.id)) && unique(pairs.map((pair) => pl.match.words[pair.word])) &&
        unique(pairs.map((pair) => pair.cue ?? pair.word)) && unique(pairs.map((pair) => pair.picture)) && pairs.every(({ word, picture, cue }) =>
          (!cue || (pictureIds.includes(cue) && Object.hasOwn(pl.match.pictures, cue))) && Object.hasOwn(pl.match.words, word) && pictureIds.includes(picture) && pictureOrder.some((id) => id === picture)),
      'ambiguous matching pairs for ' + id)
      continue
    }
    const { path, tolerance, coverage, targets, width = 1 } = challenge
    require(width >= 1 && width <= 3 && tolerance > 0 && tolerance <= 0.15 && coverage >= 0.9 && coverage <= 1 &&
      path.length >= 3 && path.every(({ x, y }, index) => x >= tolerance && x <= width - tolerance &&
        y >= tolerance && y <= 1 - tolerance &&
        (!index || Math.hypot(x - path[index - 1].x, y - path[index - 1].y) > 0)),
    'invalid tracing parameters for ' + id)
    require(targets.length >= 2 && targets[0] === 0 && targets.at(-1) === path.length - 1 &&
      targets.every((target, index) => Number.isInteger(target) && (!index || target > targets[index - 1])),
    'invalid alternative targets for ' + id)
  }

  const stable = (ids: readonly string[]) => unique(ids) && ids.every((id) => /^[a-z][a-z0-9-]*$/.test(id))
  require(stable(Object.keys(challenges)), 'invalid challenge ID')
  require(stable(quests.map((quest) => quest.id)), 'invalid or duplicate quest ID')
  require(stable(quests.map((quest) => quest.reward.id)), 'invalid or duplicate reward ID')
  require(stable(cats.map(({ id }) => id)), 'invalid or duplicate cat ID')
  require(fieldSecrets.length === 8 && skillIds.every((skill) => {
    const uses = fieldSecrets.filter((secret) => secret.skill === skill)
    return uses.length === 2 && uses[0].variant !== uses[1].variant
  }) && fieldSecrets.every(({ id, location }) => Object.hasOwn(secretsPl.clues, id) &&
    quests.some((quest) => quest.id === id && quest.introduced === 7 && quest.location === location)), 'invalid secrets roster')
  const trainingExercises = skillIds.flatMap((skill) => skills[skill].exercises)
  require(trainingExercises.length === 12 && stable(trainingExercises.map(({ id }) => id)) &&
    unique(trainingExercises.map(({ guide }) => JSON.stringify(guide.strokes))), 'invalid training exercise roster')
  for (const skill of skillIds) {
    const { exercises, level, station } = skills[skill]
    const minimum = starsForLevel(level)
    require(Object.hasOwn(trainingPl.names, skill) && exercises.length === 3 && minimum !== undefined &&
      reachableLocations(minimum).has(station.location) && (!station.prerequisite ||
        attractions.some(({ object, location }) => location === station.location && object === station.prerequisite)),
      'invalid training station or requirement for ' + skill)
    exercises.forEach(({ id, guide }, index) => require(id === skill + '-0' + (index + 1) &&
      Object.hasOwn(trainingPl.exercises, id) && guide.tolerance >= .045 && guide.tolerance <= .075 &&
      guide.strokes.length === 1 && guide.strokes.every((stroke) => stroke.length >= 2 && stroke.length <= 128 &&
        stroke.every(({ x, y }, i) => x >= .08 && x <= 2.32 && y >= .08 && y <= .92 &&
          (i === 0 || Math.hypot(x - stroke[i - 1].x, y - stroke[i - 1].y) > .001))), 'invalid training guide ' + id))
  }
  require(cats.every(({ id }) => {
    const { talent, affinity } = trainingTraits[id]
    return !!affinity && talent !== affinity && skillIds.includes(affinity) && (!talent || skillIds.includes(talent))
  }), 'invalid training traits')
  require(Object.keys(visitorHomes).length === 4 && cats.every(({ id, requires }) => isVisitor(id) === Boolean(requires)) &&
    unique(Object.values(visitorHomes).map(({ location }) => location)), 'invalid visitor home assignments')
  require(unique(attractions.map(({ location, object }) => location + '/' + object)) &&
    unique(attractions.map(({ location, position: { x, y } }) => location + '/' + x + '/' + y)),
  'duplicate attraction object or activity spot')
  for (const spot of attractions) {
    require(Object.hasOwn(pl.attractions, spot.tag) &&
      maps[spot.location].furniture.some((prop) => prop.id === spot.object && prop.art === spot.art) &&
      quests.filter((quest) => quest.location === spot.location && quest.effects.some((effect) =>
        effect.type === 'RESTORE_ATTRACTION' && effect.object === spot.object)).length === 1,
    'missing restoration quest or art for ' + spot.object)
  }
  require(unique(cats.map(({ location, greet: { x, y } }) => location + '/' + x + '/' + y)),
    'duplicate cat greeting spot')
  for (const cat of cats) {
    const map = maps[cat.location]
    const solids = solidsFor(map)
    const available = attractions.filter(({ location }) => location === cat.location)
    require(Object.hasOwn(pl.cat.names, cat.id) && Object.hasOwn(pl.kicipedia.profiles, cat.id) &&
      stable(cat.attractions.map(({ object }) => object)) &&
      cat.attractions.every((spot) => available.includes(spot)) &&
      (!cat.requires || (cat.requires.length > 0 && unique(cat.requires) &&
        cat.requires.every((tag) => cat.attractions.some((spot) => spot.tag === tag)))),
    'invalid cat preferences or habitat for ' + cat.id)
    require(!cat.pace || (cat.pace.speed > 0 && cat.pace.speed <= 64 &&
      cat.pace.idleMs >= 1000 && cat.pace.idleMs <= 6000), 'invalid cat pace for ' + cat.id)
    if (cat.roam) {
      const stops = [cat.greet, cat.rest, ...cat.roam, ...cat.attractions.map(({ position }) => position)]
      require(stops.every((from) => stops.every((to) => clearCatRoute(from, to, solids))),
        'blocked roaming leg for ' + cat.id)
    }
    for (const target of [cat.rest, ...cat.attractions.map(({ position }) => position)]) {
      require([cat.greet, target].every(({ x, y }) => x >= 5 && x <= map.width - 5 && y >= 3 && y <= map.height - 3) &&
        clearCatRoute(cat.greet, target, solids), 'blocked cat route for ' + cat.id)
    }
  }
  for (const [id, portrait] of Object.entries(outdoorAnimals)) {
    const quest = quests.find((quest) => quest.id === id)
    require(pictureIds.includes(portrait) && quest && Object.hasOwn(pl.animals, id) &&
      maps[quest.location].furniture.some(({ id: object, art }) => object === quest.interaction && art.startsWith('wood-')),
    'invalid animal riddle ' + id)
  }
  for (const location of Object.keys(outdoorLocations)) {
    const outdoor = originalQuests.filter((quest) => quest.location === location)
    require(outdoor.every(({ introduced }) => introduced === 6) &&
      outdoor.filter(({ challenge }) => challenges[challenge].type === 'TRACE_PATH').length >= 2,
    'expected at least two new tracing activities in ' + location)
  }
  const affectedObjects = quests.flatMap(({ location, effects }) => effects.map(({ object }) => location + '/' + object))
  require(unique(affectedObjects), 'object affected by multiple quest effects')
  for (const quest of quests) {
    require(Object.hasOwn(challenges, quest.challenge) && Number.isSafeInteger(quest.reward.points) &&
      quest.reward.points === 1 && quest.introduced >= locations[quest.location].introduced, 'invalid challenge or reward for ' + quest.id)
    for (const effect of quest.effects) {
      const furniture = maps[quest.location].furniture.find(({ id }) => id === effect.object)
      require(furniture && (effect.type === 'HIDE_OBJECT' ||
        (effect.type === 'ORGANIZE_OBJECT' && organizedArt.some((art) => art === furniture.art)) ||
        (effect.type === 'RESTORE_ATTRACTION' && attractions.some(({ location, object }) =>
          location === quest.location && object === effect.object))), 'invalid world effect for ' + effect.object)
    }
  }

  for (const id of locationIds) {
    const map = maps[id]
    const entry = map.spawns.get(locations[id].entry)
    require(entry && Number.isInteger(entry.x) && Number.isInteger(entry.y), 'invalid entry spawn for ' + id)
    const reachable = walkableFrom(map, entry!)
    const solids = solidsFor(map)
    const localCats = cats.filter((cat) => cat.location === id)
    const homeCats = localCats.map(({ greet }) => greet)
    const catStops = localCats.flatMap(({ greet, rest, roam }) => [greet, rest, ...(roam ?? [])])
    for (const [cat, home] of Object.entries(visitorHomes)) {
      if (home.location !== id) continue
      const stops = [home.greet, home.rest, ...home.roam]
      require(stops.every((point) => reachable(point) && map.anchors.every((anchor) =>
        Math.hypot(anchor.x - point.x, anchor.y - point.y) >= anchor.radius + 8) &&
        stops.every((target) => clearCatRoute(point, target, solids))), 'unsafe indoor home for ' + cat)
      homeCats.push(home.greet)
      catStops.push(...stops)
    }
    const station = skillIds.map((skill) => skills[skill].station).find(({ location }) => location === id)
    if (station) {
      const { anchor, cat, box } = station
      require(reachable(anchor) && reachable(cat) && clearCatRoute(anchor, cat, solids) &&
        [...map.spawns.values()].every((point) => routeTo(point, anchor, map, solids) && routeTo(anchor, point, map, solids)) &&
        map.anchors.every((other) => other.id !== anchor.id && Math.hypot(anchor.x - other.x, anchor.y - other.y) > anchor.radius + other.radius) &&
        map.furniture.every(({ box: prop }) => box.x + box.width <= prop.x || prop.x + prop.width <= box.x ||
          box.y + box.height <= prop.y || prop.y + prop.height <= box.y) &&
        [...catStops, ...attractions.filter(({ location }) => location === id).map(({ position }) => position)].every((point) =>
          Math.hypot(point.x - cat.x, point.y - cat.y) >= 18), 'unsafe training station in ' + id)
      homeCats.push(cat)
    }
    for (const [spawn, point] of map.spawns) {
      require(reachable(point), 'unreachable spawn ' + id + '/' + spawn)
      require(companionSpawn(point, map, solids, homeCats), 'no safe companion arrival ' + id + '/' + spawn)
    }
    for (const anchor of map.anchors) {
      require(reachable(anchor) && nearbyInteraction(anchor, map.anchors) === anchor.id,
        'unreachable or overlapping anchor ' + id + '/' + anchor.id)
    }
    const secrets = secretsIn(id)
    for (const secret of secrets) {
      const { anchor, box, target } = secret
      require(reachable(anchor) && companionSpawn(anchor, map, solids, []) &&
        [...map.spawns.values()].every((spawn) => routeTo(spawn, anchor, map, solids) && routeTo(anchor, spawn, map, solids)) &&
        [...map.anchors, ...secrets.filter((other) => other !== secret).map((other) => other.anchor)].every((other) =>
          Math.hypot(anchor.x - other.x, anchor.y - other.y) > anchor.radius + other.radius) &&
        map.furniture.every(({ box: prop }) => !boxesOverlap(box, prop)) &&
        !solids.some((solid) => boxesOverlap(box, solid)) &&
        target.x >= 16 && target.x <= map.width - 16 && target.y >= 16 && target.y <= map.height - 16 &&
        Math.hypot(target.x - anchor.x, target.y - anchor.y) <= 68,
      'unsafe field anchor or target for ' + secret.id)
      if (secret.skill === 'swim') require(id === 'stream' && map.walls.some((wall) =>
        target.x - 14 >= wall.x && target.x + 14 <= wall.x + wall.width &&
        target.y - 7 >= wall.y && target.y + 8 <= wall.y + wall.height &&
        (secret.variant === 0 ? anchor.x < wall.x : anchor.x > wall.x + wall.width)), 'islet outside water: ' + secret.id)
    }
    for (const cat of cats.filter(({ location }) => location === id)) {
      require(reachable(cat.greet) && reachable(cat.rest) &&
        cat.attractions.every(({ position }) => reachable(position)), 'inaccessible cat encounter for ' + cat.id)
    }
    for (const spot of attractions.filter(({ location }) => location === id)) {
      require(reachable(spot.position), 'inaccessible activity spot ' + spot.object)
    }
    const actions = [...originalQuests, ...transitions, ...dialogues].filter((action) => action.location === id)
    require(actions.length === map.anchors.length && unique(actions.map((action) => action.interaction)),
      'unexpected interactions for ' + id)
    for (const action of actions) {
      require(map.anchors.some((anchor) => anchor.id === action.interaction) &&
        Object.hasOwn(pl.interactions, action.interaction), 'missing anchor or text for ' + action.interaction)
    }
  }

  for (const { location, interaction, speaker, hints, gate, afterGate } of dialogues) {
    require(maps[location].furniture.some(({ id, art }) => id === interaction && art === 'guide') &&
      Object.hasOwn(pl.dialogue, speaker) && Object.hasOwn(pl.dialogue, afterGate) &&
      hints.length > 0 && unique(hints.map((hint) => hint.location)) && hints.every((hint) =>
        quests.some((quest) => quest.location === hint.location) && Object.hasOwn(pl.dialogue, hint.text)) &&
      transitions.some((edge) => edge.location === location && edge.interaction === gate && edge.minimumPoints > 0),
    'invalid dialogue references for ' + interaction)
  }

  for (const { location, target, interaction, minimumPoints, kind } of transitions) {
    require(maps[target.location]?.spawns.has(target.spawn) && Number.isSafeInteger(minimumPoints) &&
      minimumPoints >= 0, 'invalid transition ' + interaction)
    require(maps[location].furniture.some(({ id, art }) => id === interaction && art === (kind ?? 'door')),
      'missing transition art for ' + interaction)
  }

  require(stable(recipes.map(({ kit }) => kit)) && unique(recipes.map(({ source }) => source)) &&
    unique(recipes.map(({ quest }) => quest)) && recipes.length === 6, 'expected six distinct material kits and recipes')
  for (const { kit, picture, source, quest } of recipes) {
    require(Object.hasOwn(pl.kits, kit) && pictureIds.includes(picture) &&
      quests.some(({ id, location }) => id === source && (location === 'basement' || location === 'storage')) &&
      quests.some(({ id, location }) => id === quest && location === 'workshop'),
    'invalid crafting dependency for ' + quest)
  }
  require(quests.filter(({ location }) => location === 'workshop').length === recipes.length, 'missing workshop recipe')

  // Each gate can count only quests and their prerequisites reachable from the starting room.
  const availablePoints = (reachable: ReadonlySet<LocationId>) => obtainableQuests(originalQuests, reachable).size
  const gates = transitions.filter(({ minimumPoints }) => minimumPoints > 0)
  const expectedGates = { landing: 1, hall: 8, garden: 16, basement: 32, orchard: 40, 'forest-trail': 64 } as const
  const budgets: Partial<Record<LocationId, number>> = { basement: 35, orchard: 50, 'forest-trail': 70 }
  require(gates.length === Object.keys(expectedGates).length, 'unexpected progression gates')
  for (const edge of gates) {
    const beforeGate = reachableLocations(availablePoints, transitions.filter((candidate) => candidate !== edge))
    require(edge.minimumPoints === expectedGates[edge.target.location as keyof typeof expectedGates] &&
      beforeGate.has(edge.location) && availablePoints(beforeGate) >= edge.minimumPoints,
    'gate blocked by unavailable rewards: ' + edge.interaction)
    const budget = budgets[edge.target.location]
    if (budget) require(availablePoints(beforeGate) === budget, 'unexpected pre-gate rewards for ' + edge.target.location)
  }
  const reachable = reachableLocations(availablePoints)
  const gardenGate = reachableLocations(expectedGates.garden)
  require(Object.values(visitorHomes).every(({ location }) => gardenGate.has(location)), 'visitor home locked after garden opens')
  require(reachable.size === 18 && locationIds.length === 18 && quests.length === 108 &&
    availablePoints(reachable) === 100 && obtainableQuests(quests, reachable).size === 108 && cats.length === 6,
  'expected 18 rooms, 100 solo rewards, eight secrets and six cats')
  for (let budget = 0; budget <= quests.length; budget++) {
    const reachable = reachableLocations(budget)
    for (const edge of transitions) {
      if (!reachable.has(edge.location) || budget < edge.minimumPoints) continue
      require(transitions.some((back) => back.location === edge.target.location &&
        back.target.location === edge.location && back.minimumPoints <= budget),
      'missing return transition for ' + edge.interaction)
    }
  }
}
