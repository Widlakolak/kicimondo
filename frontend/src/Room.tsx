import { outdoorAnimals } from './content/outdoorChallenges'
import { isOutdoor } from './content/outdoorRoutes'
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore, type RefObject } from 'react'
import type { Guidance } from './App'
import type { SaveReceipt } from './storage/saveRepository'
import { PracticeArea, type PracticeAccess } from './practice/PracticeArea'
import { CatPortrait, Kicipedia } from './Kicipedia'
import { TrainingSkills, type AssignTraining } from './TrainingSkills'
import { skills } from './content/trainingCatalog'
import { fieldSecrets, secretById, secretsIn, type FieldSecret } from './content/secretCatalog'
import { playerLevel, nextAttainableLevel } from './core/playerLevel'
import { canUseFieldSkill, skillProgress, type TrainingAssignment, type TrainingCommand } from './core/training'
import { hasRevealed } from './core/secrets'
import { canRest, finishSoloCommand, lowCuriosity, returningCats, returnMotions, type CuriosityCommand, type ReturnMotion } from './core/curiosity'
import { trainingPl } from './i18n/trainingPl'
import { secretsPl } from './i18n/secretsPl'
import { curiosityPl } from './i18n/curiosityPl'
import { isVisitor, type CatId, type VisitorId } from './content/catCatalog'
import { assignedHome, canInvite, catAssignment, type CompanionCommand } from './core/companions'
import { kitStatus, recipeFor } from './content/crafting'
import { Picture } from './challenges/Picture'
import { Challenge } from './challenges/Challenge'
import { cats, challenges, dialogues, quests, transitions, type Challenge as ChallengeDefinition, type Dialogue, type Quest, type Transition } from './content/pack'
import { meetsGate, pointsOf, trainingContext, trustOf, type Save, type SaveCommand } from './core/progress'
import type { Direction, InteractionId, Point } from './core/room'
import { createRoom, type CatCue, type WorldState } from './game/createRoom'
import { RoomInput } from './game/RoomInput'
import { pawPixels } from './game/taskMarkers'
import { pl } from './i18n/pl'
import { GameButton } from './platform/GameButton'
import { suppressCompatibilityClick } from './platform/touchInteraction'
import './gameplay.css'
import { nextQuestExit } from './content/routes'
import { challengeAttempt, type EducationalPack } from './content/remote/pack'

const keyboardDirections = new Map<string, Direction>([
  ['ArrowUp', 'up'], ['KeyW', 'up'], ['ArrowDown', 'down'], ['KeyS', 'down'],
  ['ArrowLeft', 'left'], ['KeyA', 'left'], ['ArrowRight', 'right'], ['KeyD', 'right'],
])
const arrows = { up: '↑', left: '←', down: '↓', right: '→' } as const

function DirectionButton({ direction, input }: { direction: Direction; input: RoomInput }) {
  const release = (pointerId: number) => input.release(`pointer:${pointerId}`)
  const buttonKey = `button:${direction}`
  return (
    <button
      type="button"
      className={`direction ${direction}`}
      aria-label={pl.directions[direction]}
      onPointerDown={(event) => {
        if (event.button !== 0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        input.hold(`pointer:${event.pointerId}`, direction)
      }}
      onPointerUp={(event) => release(event.pointerId)}
      onPointerCancel={(event) => release(event.pointerId)}
      onLostPointerCapture={(event) => release(event.pointerId)}
      onKeyDown={(event) => {
        if (event.key !== ' ' && event.key !== 'Enter') return
        event.preventDefault()
        if (!event.repeat) input.hold(buttonKey, direction)
      }}
      onKeyUp={(event) => {
        if (event.key === ' ' || event.key === 'Enter') input.release(buttonKey)
      }}
      onBlur={() => input.release(buttonKey)}
    >{arrows[direction]}</button>
  )
}

const hudIcons = {
  book: 'M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1c3-2 6-2 9-1V5c-3-1-6-1-9 1v14',
  pause: 'M8 5v14m8-14v14',
  expand: 'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
  collapse: 'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6',
  controls: 'M3 9h6V3h6v6h6v6h-6v6H9v-6H3z',
}

function PawIcon() {
  return <svg className="paw-icon" viewBox="-8 -7 16 14" aria-hidden="true" shapeRendering="crispEdges" fill="currentColor">
    {pawPixels.map(([x, y, width, height]) => <rect key={`${x},${y}`} x={x} y={y} width={width} height={height} />)}
  </svg>
}

function HudIcon({ name }: { name: keyof typeof hudIcons }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={hudIcons[name]} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" /></svg>
}

type Overlay =
  | { type: 'quest'; quest: Quest; definition: ChallengeDefinition; attempt: number; companion: CatId | null }
  | { type: 'locked'; edge: Transition }
  | { type: 'recipe'; quest: Quest; recipe: NonNullable<ReturnType<typeof recipeFor>> }
  | { type: 'dialogue'; dialogue: Dialogue }
  | { type: 'animal'; animal: AnimalId }
  | { type: 'pause' }
  | { type: 'practice'; fromPause: boolean; quest?: string }
  | { type: 'kicipedia'; selected: CatId | null; fromPause: boolean; skills?: boolean; pending?: AssignTraining }
  | { type: 'invite'; cat: VisitorId }
  | { type: 'success'; quest: Quest; durable: boolean; unlocked: string[]; newLevel: number | null; low: boolean }
  | { type: 'training-station'; assignment: TrainingAssignment }
  | { type: 'training-exercise'; assignment: TrainingAssignment; exercise: (typeof skills.jump.exercises)[number]; attempt: number }
  | { type: 'training-result'; assignment: TrainingAssignment; mastered: boolean }
  | { type: 'secrets' }
  | { type: 'secret-clue'; secret: FieldSecret; catNear: boolean }
  | { type: 'field-retrieval' | 'field-ready'; secret: FieldSecret }
  | { type: 'field-gesture'; secret: FieldSecret; cat: CatId; attempt: number }
  | { type: 'return-decision' }
  | { type: 'rest'; cat: CatId; fromPause: boolean; attempt: number; value: number; revision: number }
  | { type: 'quest-save-error'; quest: Quest }

const decisionOverlay: Overlay = { type: 'return-decision' }
const documentHidden = () => document.hidden
function watchVisibility(update: () => void) {
  document.addEventListener('visibilitychange', update)
  return () => document.removeEventListener('visibilitychange', update)
}

type AnimalId = keyof typeof outdoorAnimals
function isAnimal(id: string): id is AnimalId {
  return Object.prototype.hasOwnProperty.call(outdoorAnimals, id)
}

const interactionText = (id: string): { prompt: string; unlocked?: string } => pl.interactions[id as keyof typeof pl.interactions]

function worldState(save: Save, materialGoal: string | null): WorldState {
  const { location, spawn } = save.checkpoint
  const edges = transitions.filter((edge) => edge.location === location)
  const unfinished = quests.filter(({ id, introduced }) => !save.completed.includes(id) &&
    (introduced < 7 || hasRevealed(save.secrets, id)))
  const actionable = unfinished.filter(({ id }) => {
    const recipe = recipeFor(id)
    return !recipe || kitStatus(recipe, save.completed) === 'available'
  })
  const tasks = actionable.filter((quest) => quest.location === location).map(({ interaction }) => interaction)
  const waiting = unfinished.filter((quest) => quest.location === location && !actionable.includes(quest))
    .map(({ interaction }) => interaction)
  const built = quests.filter(({ id, location: room }) => room === location && recipeFor(id) && save.completed.includes(id))
    .map(({ interaction }) => interaction)
  const arrivedFrom = transitions.find(({ target }) => target.location === location && target.spawn === spawn)?.location
  const material = actionable.find(({ id }) => id === materialGoal)
  const goal = material?.location === location ? material.interaction : null
  const exit = (material ? nextQuestExit(location, new Set([material.location]), pointsOf(save), undefined) : null) ??
    (tasks.length ? null : nextQuestExit(location, new Set(actionable.map((quest) => quest.location)), pointsOf(save), arrivedFrom))
  const hidden = save.hidden.filter((effect) => effect.location === location).map(({ object }) => object)
  const secrets = secretsIn(location)
  return {
    hidden,
    secretMarks: secrets.map(({ id }) => save.completed.includes(id) ? 'complete' : hasRevealed(save.secrets, id) ? 'revealed' :
      save.secrets.noted.includes(id) ? 'noted' : 'hidden'),
    discovered: save.discovered,
    companions: save.companions,
    training: save.training.assignments,
    returning: returningCats(save.curiosity),
    returnMotions: returnMotions(save, pointsOf(save)),
    together: Boolean(save.curiosity.together),
    invitable: location === 'garden' ? cats.map(({ id }) => id).filter((id): id is VisitorId =>
      isVisitor(id) && !save.companions.invited.includes(id) && canInvite(id, save)) : [],
    restored: save.restored.filter((effect) => effect.location === location).map(({ object }) => object),
    openDoors: edges.filter((edge) => meetsGate(pointsOf(save), edge.minimumPoints)).map(({ interaction }) => interaction),
    quests: tasks, waiting, goal, exit,
    doors: edges.map(({ interaction }) => interaction),
    active: [
      ...save.training.assignments.filter(({ skill }) => skills[skill].station.location === location)
        .map(({ skill }) => skills[skill].station.anchor.id),
      ...edges.map(({ interaction }) => interaction),
      ...dialogues.filter((dialogue) => dialogue.location === location).map(({ interaction }) => interaction),
      ...tasks, ...waiting, ...built,
      ...secrets.filter(({ id }) => !save.completed.includes(id) && !tasks.includes(id) &&
        (save.companions.active || save.secrets.noted.includes(id))).map(({ id }) => id),
      ...quests.filter((quest) => quest.location === location && isAnimal(quest.id) &&
        save.completed.includes(quest.id)).map(({ interaction }) => interaction),
    ],
  }
}

export default function Room({ save, commit, busy, notice, educationalPack, guidance, setGuidance, controls, setControls, nativeActive, backHandlerRef, musicEnabled, chooseMusic, practiceAccess, onEdit, onMenu }: {
  save: Save
  commit: (command: SaveCommand) => Promise<SaveReceipt | null>
  busy: boolean
  notice: string | null
  educationalPack: EducationalPack | null
  guidance: Guidance
  setGuidance: (guidance: Guidance) => void
  controls: boolean
  setControls: (visible: boolean) => void
  nativeActive: boolean
  practiceAccess: PracticeAccess
  musicEnabled: boolean
  chooseMusic: (enabled: boolean, trusted: boolean) => void
  backHandlerRef: RefObject<(() => void) | null>
  onEdit: () => void
  onMenu: () => void
}) {
  const { profile, checkpoint } = save
  const { location, spawn } = checkpoint
  const text = pl.locations[location]
  const points = pointsOf(save)
  const level = playerLevel(points)
  const nextLevel = nextAttainableLevel(points, quests.length)
  const levelHint = nextLevel === undefined ? trainingPl.maxLevel : trainingPl.nextLevel(nextLevel - points)
  const resident = cats.find((cat) => assignedHome(cat) === location &&
    catAssignment(cat, save.companions, save.training.assignments, returningCats(save.curiosity)) === 'home')
  const catName = resident ? pl.cat.names[resident.id] : null
  const companion = cats.find(({ id }) => save.companions.active === id)
  const root = useRef<HTMLElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const worldPress = useRef<{ id: number; client: Point; world: Point; revision: number } | null>(null)
  const host = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const modalHeading = useRef<HTMLHeadingElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)
  const engine = useRef<ReturnType<typeof createRoom> | null>(null)
  const [input] = useState(() => new RoomInput())
  const [target, setTarget] = useState<{ id: InteractionId | null; cue: CatCue | null }>({ id: null, cue: null })
  const [materialGoal, setMaterialGoal] = useState<string | null>(null)
  const practiceBack = useRef<(() => void) | null>(null)
  const [overlay, setOpen] = useState<Overlay | null>(null)
  const { decision, together } = save.curiosity
  const open = overlay ?? (decision ? decisionOverlay : null)
  const backgrounded = useSyncExternalStore(watchVisibility, documentHidden) || !nativeActive
  const [arrivals, setArrivals] = useState<ReturnMotion[]>([])
  const [returnError, setReturnError] = useState<'save' | 'route' | null>(null)
  const returnWriting = useRef(false)
  const [restNotice, setRestNotice] = useState<string | null>(null)
  const [companionError, setCompanionError] = useState(false)
  const [secretError, setSecretError] = useState(false)
  const trainingAttempt = useRef(0)
  const fieldAttempt = useRef(0)
  const questAttempt = useRef(0)
  const restAttempt = useRef(0)

  const syncVisibility = useEffectEvent(() => {
    const backgrounded = document.hidden || !nativeActive
    input.setBackgrounded(backgrounded)
    engine.current?.setBackgrounded(backgrounded)
  })
  const openPause = (focus: Element | null) => {
    previousFocus.current = focus instanceof HTMLElement ? focus : null
    input.setPaused(true)
    setOpen({ type: 'pause' })
  }
  function openKicipedia(focus?: HTMLElement) {
    const fromPause = open?.type === 'pause'
    if (!fromPause && focus) previousFocus.current = focus
    input.setPaused(true)
    setCompanionError(false)
    setRestNotice(null)
    setOpen({ type: 'kicipedia', selected: null, fromPause })
  }

  function closeOverlay() {
    const overlay = dialog.current
    if (busy || !overlay?.open) return
    if (open?.type === 'return-decision') return
    if (open?.type === 'success' && decision) {
      setOpen(null)
      return
    }
    if (open?.type === 'rest') {
      restAttempt.current++
      setOpen({ type: 'kicipedia', selected: open.cat, fromPause: open.fromPause })
      return
    }
    if (open?.type === 'kicipedia') {
      if (open.pending || open.skills) {
        setCompanionError(false)
        setOpen({ ...open, pending: undefined, skills: Boolean(open.pending) })
        return
      }
      if (open.selected) {
        setCompanionError(false)
        setOpen({ ...open, selected: null })
        return
      }
      if (open.fromPause) {
        setOpen({ type: 'pause' })
        return
      }
    }
    if ((open?.type === 'practice' && open.fromPause) || open?.type === 'secrets') {
      setOpen({ type: 'pause' })
      return
    }
    overlay.close()
    trainingAttempt.current++
    fieldAttempt.current++
    questAttempt.current++
    engine.current?.finishField()
    setOpen(null)
    if (open?.type === 'quest' && guidance === 'task') setGuidance('paw')
    const focus = previousFocus.current
    if (focus && focus !== document.body && focus.isConnected && !focus.matches(':disabled')) focus.focus()
    else heading.current?.focus()
    // The browser dispatches "close" later. Restore input before another keydown can arrive.
    input.setPaused(false)
  }

  function backOverlay() {
    if (open?.type === 'practice' && practiceBack.current) practiceBack.current()
    else closeOverlay()
  }

  const goBack = useEffectEvent(() => {
    if (busy) return
    if (dialog.current?.open) backOverlay()
    else openPause(document.activeElement)
  })

  useEffect(() => {
    backHandlerRef.current = () => goBack()
    return () => { backHandlerRef.current = null }
  }, [backHandlerRef])

  useEffect(() => {
    const changed = () => {
      input.clear()
      const active = document.fullscreenElement === root.current
      setFullscreen(active)
      if (!active) setExpanded(false)
    }
    document.addEventListener('fullscreenchange', changed)
    return () => document.removeEventListener('fullscreenchange', changed)
  }, [input])

  async function toggleFullscreen() {
    input.clear()
    if (expanded) {
      if (fullscreen && document.exitFullscreen) await document.exitFullscreen().catch(() => undefined)
      else setExpanded(false)
      return
    }
    setExpanded(true)
    if (document.fullscreenEnabled && root.current?.requestFullscreen) {
      try {
        await root.current.requestFullscreen()
      } catch { /* The expanded layout still fills the browser viewport. */ }
    }
  }

  function dialogueBody(dialogue: Dialogue) {
    const gate = transitions.find((edge) => edge.location === dialogue.location && edge.interaction === dialogue.gate)!
    const unlocked = meetsGate(points, gate.minimumPoints)
    const hint = dialogue.hints.find((hint) =>
      quests.some((quest) => quest.location === hint.location && !save.completed.includes(quest.id)))
    return {
      hint: hint && pl.dialogue[hint.text],
      progression: unlocked ? pl.dialogue[dialogue.afterGate] : pl.stairs.progress(points, gate.minimumPoints),
    }
  }

  function startQuest(quest: Quest) {
    if (guidance && guidance !== 'explore') setGuidance('task')
    setOpen({ type: 'quest', quest, attempt: ++questAttempt.current, companion: save.companions.active,
      definition: challengeAttempt(quest.challenge, educationalPack) })
  }

  async function rememberClue(secret: FieldSecret, cat: CatId, attempt: number) {
    if (!engine.current?.hasFieldCompanion(secret, cat)) return
    setSecretError(false)
    const receipt = await commit({ type: 'note-secret', location, id: secret.id, cat, skill: secret.skill })
    if (engine.current && fieldAttempt.current === attempt && (!receipt?.durable || !receipt.save?.secrets.noted.includes(secret.id))) {
      setSecretError(true)
    }
  }

  const initialWorld = useEffectEvent(() => worldState(save, materialGoal))
  const onInteraction = useEffectEvent(async (id: InteractionId) => {
    if (decision || together) return
    const secret = secretById(id)
    if (secret) {
      const cat = save.companions.active
      const noted = save.secrets.noted.includes(secret.id)
      const catNear = cat !== null && engine.current?.hasFieldCompanion(secret, cat) === true
      if (!engine.current?.nearSecret(secret) || (!noted && !catNear)) {
        input.setPaused(false)
        return
      }
      previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      setSecretError(false)
      if (hasRevealed(save.secrets, secret.id)) {
        const quest = quests.find((entry) => entry.id === secret.id)
        if (quest && !save.completed.includes(secret.id)) startQuest(quest)
        else input.setPaused(false)
      } else {
        const attempt = ++fieldAttempt.current
        setOpen({ type: 'secret-clue', secret, catNear })
        if (!noted && cat) await rememberClue(secret, cat, attempt)
      }
      return
    }
    const training = save.training.assignments.find(({ skill }) => skills[skill].station.anchor.id === id)
    if (training && engine.current?.canTrainNearby(training)) {
      previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      setCompanionError(false)
      setOpen({ type: 'training-station', assignment: training })
      return
    }
    if (isVisitor(id) && engine.current?.canInviteNearby(id)) {
      previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      setCompanionError(false)
      setOpen({ type: 'invite', cat: id })
      return
    }
    if (cats.some((cat) => cat.id === id)) {
      if (!save.trust.some((event) => event.cat === id && event.id === 'first-pet')) {
        await commit({ type: 'pet', cat: id })
      }
      return
    }
    const quest = quests.find((entry) => entry.location === location && entry.interaction === id &&
      (!save.completed.includes(entry.id) || recipeFor(entry.id)))
    const edge = transitions.find((entry) => entry.location === location && entry.interaction === id)
    const dialogue = dialogues.find((entry) => entry.location === location && entry.interaction === id)
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (quest) {
      const recipe = recipeFor(quest.id)
      if (recipe) setOpen({ type: 'recipe', quest, recipe })
      else startQuest(quest)
    } else if (isAnimal(id) && save.completed.includes(id)) {
      setOpen({ type: 'animal', animal: id })
    } else if (dialogue) {
      setOpen({ type: 'dialogue', dialogue })
    } else if (edge && !meetsGate(points, edge.minimumPoints)) {
      setOpen({ type: 'locked', edge })
    } else {
      if (edge) {
        const receipt = await commit({ type: 'transition', location, interaction: id })
        if (receipt?.applied) {
          setReturnError(null)
          if (guidance === 'explore') setGuidance(null)
        }
      }
      input.setPaused(false)
    }
  })

  const onFirstMove = useEffectEvent(() => {
    if (guidance === 'floor') setGuidance('paw')
  })

  const onObserve = useEffectEvent((id: CatId) => {
    if (!save.discovered.includes(id)) void commit({ type: 'discover', cat: id })
  })

  const onReturn = useEffectEvent((plan: ReturnMotion, arrived: boolean) => {
    if (!arrived) setReturnError('route')
    else setArrivals((current) => current.some(({ reward, step }) => reward === plan.reward && step === plan.step)
      ? current : [...current, plan])
  })

  useEffect(() => {
    const stage = document.createElement('div')
    stage.className = 'stage'
    host.current?.append(stage)
    heading.current?.focus()
    const created = createRoom(stage, profile.avatar, input, { location, spawn }, initialWorld(), (id, cue) => setTarget({ id, cue }),
      (id) => { void onInteraction(id) }, (id) => onObserve(id), () => onFirstMove(), (plan, arrived) => onReturn(plan, arrived))
    engine.current = created

    const clear = () => input.clear()
    const cancelPointerGestures = () => {
      worldPress.current = null
      input.releasePointers()
      created.finishField()
    }
    const visibility = () => syncVisibility()
    const hide = () => {
      input.setBackgrounded(true)
      created.setBackgrounded(true)
    }
    visibility()
    const keydown = (event: KeyboardEvent) => {
      const direction = keyboardDirections.get(event.code)
      if ((!direction && event.code !== 'KeyE') || event.altKey || event.ctrlKey || event.metaKey ||
          dialog.current?.open || event.defaultPrevented) return
      event.preventDefault()
      if (event.repeat) return
      if (direction) input.hold(event.code, direction)
      else input.requestInteraction()
    }
    const keyup = (event: KeyboardEvent) => input.release(event.code)
    window.addEventListener('keydown', keydown)
    window.addEventListener('keyup', keyup)
    window.addEventListener('blur', clear)
    window.addEventListener('resize', cancelPointerGestures)
    window.addEventListener('pagehide', hide)
    window.addEventListener('pageshow', visibility)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('keyup', keyup)
      window.removeEventListener('blur', clear)
      window.removeEventListener('resize', cancelPointerGestures)
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('pageshow', visibility)
      document.removeEventListener('visibilitychange', visibility)
      input.setPaused(false)
      created.destroy()
      engine.current = null
      stage.remove()
    }
  }, [input, location, profile.avatar, spawn])

  useEffect(() => { syncVisibility() }, [nativeActive])

  const manualBlocked = Boolean(decision || together)
  useEffect(() => { input.setAutomatic(manualBlocked) }, [input, manualBlocked])

  useEffect(() => {
    engine.current?.setWorld(worldState(save, materialGoal))
  }, [save, materialGoal])

  useEffect(() => {
    const modal = dialog.current
    if (open) {
      if (!modal?.open) modal?.showModal()
      input.setPaused(true)
      modalHeading.current?.focus()
    } else if (modal?.open) {
      modal.close()
      input.setPaused(false)
    }
  }, [open, input])

  async function saveReturn(command: Exclude<CuriosityCommand, { type: 'complete-rest' }>) {
    if (busy || returnWriting.current) return
    returnWriting.current = true
    try {
      const receipt = await commit(command)
      if (!receipt?.durable || !receipt.save) { setReturnError('save'); return }
      if (!receipt.applied) {
        const { decision, solo, together } = receipt.save.curiosity
        const unchanged = command.type === 'choose-return' ? decision?.reward === command.reward :
          command.type === 'finish-solo-return' ? solo.some(({ reward }) => reward === command.reward) :
            together?.reward === command.reward && together.step === command.step
        if (unchanged) { setReturnError('save'); return }
      }
      setReturnError(null)
      setArrivals((current) => current.filter(({ reward }) => reward !== command.reward))
      if (command.type === 'choose-return') {
        dialog.current?.close()
        setOpen(null)
        input.setPaused(false)
      }
    } finally { returnWriting.current = false }
  }

  const advanceReturn = useEffectEvent(() => {
    const arrived = together && arrivals.find(({ mode, reward, step }) =>
      mode === 'together' && reward === together.reward && step === together.step)
    if (arrived) {
      void saveReturn({ type: 'return-step', location, ...arrived })
      return
    }
    const solo = save.curiosity.solo.find(({ reward, origin }) => origin.location !== location ||
      arrivals.some((plan) => plan.reward === reward && plan.mode === 'solo'))
    if (solo) {
      const command = finishSoloCommand(solo, location, points)
      if (command) void saveReturn(command)
    }
  })

  useEffect(() => {
    if (!open && !busy && !backgrounded && !returnError) advanceReturn()
  }, [open, busy, backgrounded, returnError, save.curiosity, location, arrivals])

  function retryReturn() {
    setReturnError(null)
    if (returnError === 'route') engine.current?.retryReturns()
  }

  async function manageCompanion(command: CompanionCommand) {
    if (busy) return
    if (command.type === 'invite' && !engine.current?.canInviteNearby(command.cat)) {
      setCompanionError(true)
      return
    }
    setCompanionError(false)
    const receipt = await commit(command)
    if (!receipt?.durable || !receipt.applied) setCompanionError(true)
    else if (command.type === 'invite') setOpen({ type: 'kicipedia', selected: command.cat, fromPause: false })
  }

  async function manageTraining(command: TrainingCommand) {
    if (busy) return
    setCompanionError(false)
    if (command.type === 'assign-training' && command.expectedActive === command.cat && !command.confirmDismissal &&
        open?.type === 'kicipedia') {
      setOpen({ ...open, pending: command })
      return
    }
    const receipt = await commit(command)
    if (!receipt?.durable || !receipt.applied) setCompanionError(true)
    else if (open?.type === 'kicipedia') setOpen({ ...open, pending: undefined })
    else if (open?.type === 'training-station') closeOverlay()
  }

  function startTraining(assignment: TrainingAssignment) {
    const exercise = skillProgress(assignment.cat, assignment.skill, save.training.evidence).next
    if (exercise && engine.current?.canTrainNearby(assignment)) {
      setCompanionError(false)
      setOpen({ type: 'training-exercise', assignment, exercise, attempt: ++trainingAttempt.current })
    }
  }

  async function completeTraining(overlay: Extract<Overlay, { type: 'training-exercise' }>) {
    const { assignment, exercise, attempt } = overlay
    if (busy || trainingAttempt.current !== attempt || !engine.current?.canTrainNearby(assignment)) return
    trainingAttempt.current++
    const receipt = await commit({ type: 'complete-training', location, ...assignment, exercise: exercise.id })
    if (!receipt?.durable || !receipt.applied || !receipt.save) {
      setCompanionError(true)
      setOpen({ type: 'training-station', assignment })
      return
    }
    setOpen({ type: 'training-result', assignment,
      mastered: skillProgress(assignment.cat, assignment.skill, receipt.save.training.evidence).mastered })
  }

  function fieldBlock(secret: FieldSecret, cat: CatId | null, catNear: boolean) {
    if (level < skills[secret.skill].level) return secretsPl.grow
    if (!cat || !canUseFieldSkill(cat, secret.skill, trainingContext(save), save.training)) return secretsPl.choose
    return catNear ? null : secretsPl.wait
  }

  function fieldHint(secret: FieldSecret) {
    if (hasRevealed(save.secrets, secret.id)) return secretsPl.ready
    return fieldBlock(secret, save.companions.active, true) ? secretsPl.nearby : secretsPl.use(trainingPl.names[secret.skill])
  }

  function startField(secret: FieldSecret, cat: CatId) {
    if (busy || !save.secrets.noted.includes(secret.id) || fieldBlock(secret, cat, engine.current?.hasFieldCompanion(secret, cat) === true)) return
    setSecretError(false)
    setOpen({ type: 'field-gesture', secret, cat, attempt: ++fieldAttempt.current })
  }

  async function completeField({ secret, cat, attempt }: Extract<Overlay, { type: 'field-gesture' }>) {
    if (busy || fieldAttempt.current !== attempt || fieldBlock(secret, cat, engine.current?.hasFieldCompanion(secret, cat) === true)) return
    const current = ++fieldAttempt.current
    const receipt = await commit({ type: 'reveal-secret', location, id: secret.id, cat, skill: secret.skill })
    if (!engine.current || fieldAttempt.current !== current) return
    if (!receipt?.durable || !receipt.save || !hasRevealed(receipt.save.secrets, secret.id)) {
      setSecretError(true)
      setOpen({ type: 'secret-clue', secret, catNear: engine.current.hasFieldCompanion(secret, cat) })
      return
    }
    const ready = () => {
      if (fieldAttempt.current === current) setOpen({ type: 'field-ready', secret })
    }
    if (receipt.applied && nativeActive && engine.current?.playField(secret, cat, ready)) setOpen({ type: 'field-retrieval', secret })
    else ready()
  }

  function startRest(cat: CatId) {
    if (open?.type !== 'kicipedia' || busy || !canRest(cat, save)) return
    setRestNotice(null)
    setOpen({ type: 'rest', cat, fromPause: open.fromPause, attempt: ++restAttempt.current,
      value: save.curiosity.values[cat], revision: save.curiosity.restRevision })
  }

  async function completeRest({ cat, fromPause, attempt, value, revision }: Extract<Overlay, { type: 'rest' }>) {
    if (busy || restAttempt.current !== attempt) return
    restAttempt.current++
    const receipt = await commit({ type: 'complete-rest', cat, location, expectedValue: value, expectedRevision: revision })
    setRestNotice(receipt?.durable && receipt.applied ? curiosityPl.restored : curiosityPl.saveFailed)
    setOpen({ type: 'kicipedia', selected: cat, fromPause })
  }

  async function complete({ quest, attempt, companion: expectedCompanion }: Extract<Overlay, { type: 'quest' }>) {
    if (busy || questAttempt.current !== attempt) return
    const secret = secretById(quest.id)
    if (secret && !engine.current?.nearSecret(secret)) return
    const current = ++questAttempt.current
    const result = await commit({ type: 'complete', quest: quest.id, expectedCompanion })
    if (!engine.current || questAttempt.current !== current) return
    if (secret && (!result?.durable || !result.save?.completed.includes(quest.id))) {
      setSecretError(true)
      setOpen({ type: 'field-ready', secret })
      return
    }
    if (isOutdoor(quest.location) && (!result?.durable || !result.save?.completed.includes(quest.id))) {
      setOpen({ type: 'quest-save-error', quest })
      return
    }
    if (!result?.save?.completed.includes(quest.id)) return
    if (!result.applied) { closeOverlay(); return }
    if (guidance) setGuidance('explore')
    if (quest.id === materialGoal) setMaterialGoal(null)
    const total = pointsOf(result.save)
    const areas = pl.play.unlocked
    const unlocked = transitions
      .filter(({ minimumPoints }) => minimumPoints > result.previousPoints && minimumPoints <= total)
      .map(({ target }) => areas[target.location as keyof typeof areas])
      .filter((message): message is NonNullable<typeof message> => Boolean(message))
    setOpen({ type: 'success', quest, durable: result.durable, unlocked: [...new Set(unlocked)],
      newLevel: result.durable && playerLevel(total) > playerLevel(result.previousPoints) ? playerLevel(total) : null,
      low: Boolean(result.durable && isOutdoor(location) && expectedCompanion && lowCuriosity(result.save.curiosity.values[expectedCompanion])) })
  }

  const world = worldState(save, materialGoal)
  const active = target.id && world.active.includes(target.id) ? target.id : null
  const interaction = active ? interactionText(active) : null
  const unlocked = active && world.openDoors.includes(active)
  const nearbyCat = target.cue ? cats.find(({ id }) => id === target.id) : null
  const catPrompt = target.cue && nearbyCat ? (target.cue === 'invite' ? pl.companions.invitePrompt(pl.cat.names[nearbyCat.id]) :
    pl.cat[target.cue](pl.cat.names[nearbyCat.id], nearbyCat.female)) : null
  const nearbyTraining = save.training.assignments.find(({ skill }) => skills[skill].station.anchor.id === active)
  const nearbySecret = active && secretById(active)
  const lockedEdge = active && !unlocked
    ? transitions.find((edge) => edge.location === location && edge.interaction === active && edge.kind)
    : null
  const lockText = (edge: Transition) => {
    if (edge.kind === 'orchard-gate') return pl.orchardGate
    if (edge.kind === 'forest-gate') return pl.forestGate
    if (edge.kind === 'basement-stair') return pl.basementStairs
    return edge.kind === 'gate' ? pl.gardenGate : pl.stairs
  }
  const activeRecipe = active && quests.find((quest) => quest.location === location && quest.interaction === active)
  const recipe = activeRecipe && recipeFor(activeRecipe.id)
  const recipeStatus = recipe && kitStatus(recipe, save.completed)
  const materialPrompt = recipeStatus === 'built' ? pl.crafting.ready :
    recipe && recipeStatus === 'waiting' ? pl.crafting.find + ': ' + pl.kits[recipe.kit] : null
  const secretPrompt = nearbySecret && fieldHint(nearbySecret)
  const prompt = (lockedEdge && lockText(lockedEdge).progress(points, lockedEdge.minimumPoints)) ||
    (catPrompt ?? secretPrompt ?? (nearbyTraining && trainingPl.occupied(pl.cat.names[nearbyTraining.cat])) ?? materialPrompt ??
      (unlocked ? interaction?.unlocked : null) ?? interaction?.prompt)
  const shownGuidance = guidance !== 'task' && !prompt && !open && !together ? guidance : null
  const animal = open?.type === 'animal' ? open.animal : open?.type === 'quest' && isAnimal(open.quest.id) ? open.quest.id : null
  const recipeView = open?.type === 'recipe' ? {
    status: kitStatus(open.recipe, save.completed),
    source: quests.find(({ id }) => id === open.recipe.source)!,
  } : null
  const conversation = open?.type === 'dialogue' && dialogueBody(open.dialogue)
  const invitedCat = open?.type === 'invite' ? cats.find(({ id }) => id === open.cat) : null
  const fullscreenLabel = expanded ? (fullscreen ? pl.play.exitFullscreen : pl.play.collapse) :
    document.fullscreenEnabled ? pl.play.fullscreen : pl.play.expand
  const training = open && 'assignment' in open ? open.assignment : null
  const trainingCat = training && cats.find(({ id }) => id === training.cat)
  const trainingProgress = training && skillProgress(training.cat, training.skill, save.training.evidence)
  const trainingActive = training && save.training.assignments.some(({ token }) => token === training.token)
  const tracing = open?.type === 'training-exercise' || open?.type === 'field-gesture' || open?.type === 'rest' ||
    (open?.type === 'quest' && open.definition.type === 'TRACE_PATH')
  const clue = open?.type === 'secret-clue' ? open.secret : null
  const clueNoted = clue && save.secrets.noted.includes(clue.id)
  const clueBlock = open?.type === 'secret-clue' && fieldBlock(open.secret, save.companions.active, open.catNear)
  const secretCount = secretsPl.count(save.completed.filter((id) => secretById(id)).length, fieldSecrets.length)
  const controlsLabel = controls ? pl.play.hideControls : pl.play.showControls
  const taskCount = <p className="task-count">{pl.play.tasks} <b>{world.quests.length}</b>
    {(isOutdoor(location) || save.secrets.noted.length > 0) && <small className="secret-count">{secretCount}</small>}</p>

  return (
    <section ref={root} className={`room${expanded ? ' expanded' : ''}`}
      aria-labelledby="room-title">
      <div className="room-surface">
        <div className="world" ref={host} role="img" aria-label={text.map}
          onPointerDown={(event) => {
            if (input.isManualBlocked() || !event.isPrimary || event.button !== 0 || !(event.target instanceof HTMLCanvasElement)) return
            const client = { x: event.clientX, y: event.clientY }
            // Kamera może się przesuwać, gdy palec pozostaje na tym samym pikselu.
            const worldPoint = engine.current?.toWorldPoint(client)
            if (!worldPoint) return
            worldPress.current = { id: event.pointerId, client, world: worldPoint, revision: input.revision }
            event.currentTarget.setPointerCapture(event.pointerId)
          }}
          onPointerUp={(event) => {
            const press = worldPress.current
            if (press?.id !== event.pointerId) return
            worldPress.current = null
            if (press.revision === input.revision && Math.hypot(press.client.x - event.clientX, press.client.y - event.clientY) <= 12) {
              if (event.pointerType === 'touch') suppressCompatibilityClick(event.nativeEvent)
              engine.current?.tapWorld(press.world)
            }
          }}
          onPointerCancel={(event) => {
            if (worldPress.current?.id === event.pointerId) worldPress.current = null
            input.clear()
          }}
          onLostPointerCapture={() => { worldPress.current = null }}
        />
        <aside className="game-dock">
          <header className="room-header">
            <div className="room-heading">
              <h1 id="room-title" ref={heading} tabIndex={-1}>{text.title}</h1>
              <span className="points" role="group" aria-label={pl.pointsLabel} title={pl.pointsLabel}>
                <span aria-hidden="true">★</span> <strong>{points}</strong>
              </span>
            </div>
            <div className="room-actions">
              <GameButton className="secondary" disabled={busy} aria-label={pl.kicipedia.title} title={pl.kicipedia.title}
                onActivate={openKicipedia}><HudIcon name="book" /></GameButton>
              <GameButton className="secondary" disabled={busy} aria-label={pl.pause.title} title={pl.pause.title}
                onActivate={openPause}><HudIcon name="pause" /></GameButton>
              <GameButton className="secondary" aria-label={fullscreenLabel} title={fullscreenLabel}
                onActivate={() => { void toggleFullscreen() }}><HudIcon name={expanded ? 'collapse' : 'expand'} /></GameButton>
              {expanded && !together && <GameButton className="secondary" aria-pressed={controls}
                aria-label={controlsLabel} title={controlsLabel}
                onActivate={() => { input.clear(); setControls(!controls) }}><HudIcon name="controls" /></GameButton>}
            </div>
            {expanded && taskCount}
            <div className="player-level"><strong>{trainingPl.level(level)}</strong>{' '}<span>{levelHint}</span></div>
            {companion && <div className="companion-status" title={pl.companions.together(pl.cat.names[companion.id])}>
              <CatPortrait cat={companion} known /><div><span>{pl.companions.together(pl.cat.names[companion.id])}</span>
                <small className="curiosity-status" data-curiosity={save.curiosity.values[companion.id]}>
                  {curiosityPl.value(save.curiosity.values[companion.id])}
                </small></div>
            </div>}
          </header>
          <div className="room-status">
            {!together && !decision && returnError && <div className="return-actions">
              <p role="status">{returnError === 'route' ? curiosityPl.routeFailed : curiosityPl.saveFailed}</p>
              <GameButton className="secondary" disabled={busy} onActivate={retryReturn}>{curiosityPl.retry}</GameButton>
            </div>}
            {resident && catName && <p className="cat-trust">{pl.cat.trust(catName, trustOf(save, resident.id))}</p>}
            {!together && (prompt || !guidance) && <p className="interaction-status" role="status">
              <span className={prompt ? 'status-dot active' : 'status-dot'} aria-hidden="true" />
              {prompt ?? (points === quests.length ? pl.play.finished : world.exit ? pl.play.next : pl.explore)}
            </p>}
            {shownGuidance && <div className="onboarding" role="status">
              {shownGuidance === 'paw' ? <PawIcon /> : <span aria-hidden="true">{shownGuidance === 'floor' ? '◇' : '→'}</span>}
              <strong>{pl.play[shownGuidance]}</strong>
              <button className="secondary" aria-label={pl.play.skip} onClick={() => setGuidance(null)}>×</button>
            </div>}
            {!expanded && taskCount}
          </div>
          {together ? <div className="controls return-actions">
            {together && <span>{curiosityPl.leading(pl.cat.names[together.cat])}</span>}
            {returnError && <p role="status">{returnError === 'route' ? curiosityPl.routeFailed : curiosityPl.saveFailed}</p>}
            {returnError && <GameButton className="secondary" disabled={busy} onActivate={retryReturn}>{curiosityPl.retry}</GameButton>}
            {together && returnError !== 'route' && <GameButton className="secondary" disabled={busy} onActivate={() => {
              void saveReturn({ type: 'skip-return', location, cat: together.cat, reward: together.reward, step: together.step })
            }}>{curiosityPl.skip}</GameButton>}
          </div> : (!expanded || controls) && <div className="controls" aria-label={pl.controls} role="group">
            <div className="dpad">
              {(['up', 'left', 'down', 'right'] as const).map((direction) => (
                <DirectionButton key={direction} direction={direction} input={input} />
              ))}
            </div>
            <button type="button" className="primary interact" disabled={manualBlocked || (!active && target.cue !== 'ready' && target.cue !== 'invite') || busy}
              onClick={() => input.requestInteraction()}>{pl.interact}</button>
          </div>}
        </aside>
      </div>
      <dialog
        className={open?.type === 'practice' ? 'trace-dialog practice-dialog' :
          open?.type === 'kicipedia' || open?.type === 'secrets' ? 'quest-dialog collection-dialog' :
          tracing ? 'quest-dialog trace-dialog' : open?.type === 'field-retrieval' ? 'field-dialog' :
            open?.type === 'quest' ? (isOutdoor(location) ? 'quest-dialog outdoor-quest' : 'quest-dialog') : undefined}
        ref={dialog}
        aria-labelledby="interaction-title"
        aria-describedby="interaction-body"
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || open?.type !== 'practice') return
          // Chromium can make repeated native dialog cancel events non-cancelable.
          event.preventDefault()
          if (!event.repeat) backOverlay()
        }}
        onCancel={(event) => {
          event.preventDefault()
          backOverlay()
        }}
      >
        {open?.type === 'practice' && <PracticeArea completed={save.completed} initialQuest={open.quest}
          pack={educationalPack} nativeActive={nativeActive} access={practiceAccess}
          backRef={practiceBack} onExit={closeOverlay} />}
        {open?.type === 'quest' && <>
          <div className={tracing ? 'trace-heading' : undefined}>
            <h2 id="interaction-title">{pl.challenges[challenges[open.quest.challenge].text].title}</h2>
            {guidance === 'task' && <p className="tutorial-task"><PawIcon /> {pl.play.task}</p>}
          </div>
          <Challenge key={open.attempt} definition={open.definition} busy={busy} suspended={!nativeActive}
            speaker={animal ? { portrait: outdoorAnimals[animal], question: pl.animals[animal].greeting } : undefined}
            onExit={tracing ? closeOverlay : undefined} onComplete={() => {
            void complete(open)
          }} />
        </>}
        {open?.type === 'recipe' && recipeView && <>
          <h2 id="interaction-title">{pl.challenges[challenges[open.quest.challenge].text].title}</h2>
          <div id="interaction-body" className="recipe-kit" data-kit-status={recipeView.status}>
            <Picture id={open.recipe.picture} />
            <div>
              <strong>{recipeView.status === 'built' ? pl.crafting.ready : recipeView.status === 'available'
                ? pl.crafting.have : pl.crafting.find}</strong>
              {recipeView.status !== 'built' && <p>{pl.kits[open.recipe.kit]}</p>}
              {recipeView.status === 'waiting' && <>
                <p>{pl.locations[recipeView.source.location].title} · {pl.challenges[challenges[recipeView.source.challenge].text].title}</p>
                <p>{pl.crafting.follow}</p>
              </>}
            </div>
          </div>
        </>}
        {open?.type === 'pause' && <>
          <h2 id="interaction-title" ref={modalHeading} tabIndex={-1}>{pl.pause.title}</h2>
          <p id="interaction-body">{pl.pause.body}</p>
          <button type="button" className="secondary pause-menu" disabled={busy} onClick={onMenu}>{pl.pause.menu}</button>
          <button type="button" className="secondary pause-menu" disabled={busy} onClick={onEdit}>{pl.edit}</button>
          <button type="button" className="secondary pause-menu" disabled={busy}
            onClick={() => openKicipedia()}>{pl.kicipedia.title}</button>
          <button type="button" className="secondary pause-menu" disabled={busy}
            onClick={() => setOpen({ type: 'practice', fromPause: true })}>{pl.practice.enter}</button>
          <GameButton className="secondary pause-menu" disabled={busy}
            onActivate={() => setOpen({ type: 'secrets' })}>{secretsPl.title}</GameButton>
          <div className="pause-audio">
            <GameButton className="secondary" aria-label={pl.music.title} aria-pressed={musicEnabled}
              onActivate={(_, trusted) => chooseMusic(!musicEnabled, trusted)}>
              {pl.music.title} · {musicEnabled ? pl.music.on : pl.music.off}
            </GameButton>
          </div>
        </>}
        {open?.type === 'kicipedia' && <>
          <h2 id="interaction-title" ref={modalHeading} tabIndex={-1}>{pl.kicipedia.title}</h2>
          {open.skills && open.selected && save.discovered.includes(open.selected) ?
            <TrainingSkills save={save} cat={open.selected} pending={open.pending} busy={busy} error={companionError}
              clearPending={closeOverlay} manage={(command) => { void manageTraining(command) }} /> :
            <Kicipedia save={save} selected={open.selected} select={(id) => { setCompanionError(false); setRestNotice(null); setOpen({ ...open, selected: id }) }}
              openSkills={() => { setCompanionError(false); setOpen({ ...open, skills: true }) }}
              rest={startRest} restNotice={restNotice} busy={busy} error={companionError}
              manage={(command) => { void manageCompanion(command) }} />}
        </>}
        {open?.type === 'rest' && <>
          <div className="trace-heading"><h2 id="interaction-title">{curiosityPl.rest} · {pl.cat.names[open.cat]}</h2></div>
          <Challenge key={open.attempt} definition={{ type: 'HANDWRITING', guide: skills.swim.exercises[0].guide }}
            busy={busy} suspended={!nativeActive} learningOnly onExit={closeOverlay} onComplete={() => { void completeRest(open) }} />
        </>}
        {training && trainingCat && trainingProgress && open?.type !== 'training-exercise' && <>
          <h2 id="interaction-title" ref={modalHeading} tabIndex={-1}>
            {open?.type === 'training-result' ? trainingPl.success : trainingPl.heading} · {trainingPl.names[training.skill]}
          </h2>
          <div id="interaction-body" className="cat-profile-heading">
            <CatPortrait cat={trainingCat} known />
            <div><strong>{pl.cat.names[training.cat]}</strong>
              <p>{trainingPl.progress(trainingProgress.completed, trainingProgress.required)}</p>
              {open?.type === 'training-result' && open.mastered && <p>{trainingPl.learned(pl.cat.names[training.cat])}</p>}
              {training.skill === 'swim' && <p>{trainingPl.water}</p>}
              {companionError && <p role="status">{trainingPl.failed}</p>}
            </div>
          </div>
        </>}
        {open?.type === 'training-exercise' && <>
          <div className="trace-heading"><h2 id="interaction-title">
            {pl.cat.names[open.assignment.cat]} · {trainingPl.exercises[open.exercise.id]}
          </h2></div>
          <Challenge key={open.attempt} definition={{ type: 'HANDWRITING', guide: open.exercise.guide }}
            busy={busy} suspended={!nativeActive} onExit={closeOverlay} onComplete={() => { void completeTraining(open) }} />
        </>}
        {open?.type === 'secrets' && <>
          <h2 id="interaction-title" ref={modalHeading} tabIndex={-1}>{secretCount}</h2>
          <div id="interaction-body">
            {save.secrets.noted.length ? <ul className="secret-list">{fieldSecrets.filter(({ id }) => save.secrets.noted.includes(id))
              .map(({ id, location: room }) => <li key={id}><strong>{pl.locations[room].title}</strong>
                <span>{pl.challenges[id].title} · {save.completed.includes(id) ? secretsPl.complete :
                  hasRevealed(save.secrets, id) ? secretsPl.ready : secretsPl.clue}</span></li>)}</ul> : <p>{secretsPl.empty}</p>}
          </div>
        </>}
        {clue && <>
          <h2 id="interaction-title" ref={modalHeading} tabIndex={-1}>{secretsPl.title} · {trainingPl.names[clue.skill]}</h2>
          <div id="interaction-body">
            <p>{secretsPl.clues[clue.id]}</p>
            {clueBlock && <><p>{secretsPl.need(trainingPl.names[clue.skill], skills[clue.skill].level)}</p><p>{clueBlock}</p></>}
            {secretError && <p role="status">{secretsPl.failed}</p>}
          </div>
        </>}
        {open?.type === 'field-gesture' && <>
          <h2 id="interaction-title">{pl.cat.names[open.cat]} · {trainingPl.names[open.secret.skill]}</h2>
          <Challenge key={open.attempt} definition={{ type: 'HANDWRITING', guide: skills[open.secret.skill].exercises[open.secret.variant].guide }}
            busy={busy} suspended={!nativeActive} onExit={closeOverlay} onComplete={() => { void completeField(open) }} />
        </>}
        {(open?.type === 'field-retrieval' || open?.type === 'field-ready') && <>
          <h2 id="interaction-title" ref={modalHeading} tabIndex={-1}>
            {open.type === 'field-retrieval' ? secretsPl.retrieving : secretsPl.found}
          </h2>
          {open.type === 'field-ready' && <p id="interaction-body">{secretError ? secretsPl.failed : pl.challenges[open.secret.id].title}</p>}
        </>}
        {open?.type === 'invite' && invitedCat && <>
          <h2 id="interaction-title" ref={modalHeading} tabIndex={-1}>{pl.companions.invite}</h2>
          <div id="interaction-body" className="cat-profile-heading">
            <CatPortrait cat={invitedCat} known />
            <div><p>{pl.companions.inviteQuestion(pl.cat.names[open.cat])}</p>
              <p>{pl.companions.home(pl.locations[assignedHome(invitedCat)].title)}</p></div>
          </div>
          {companionError && <p role="status">{pl.companions.failed}</p>}
        </>}
        {open?.type === 'dialogue' && conversation && <>
          <h2 id="interaction-title">{pl.dialogue[open.dialogue.speaker].title}</h2>
          <div id="interaction-body">
            <p>{pl.dialogue[open.dialogue.speaker].greeting}</p>
            {conversation.hint && <p>{conversation.hint}</p>}
            <p>{conversation.progression}</p>
          </div>
        </>}
        {open?.type === 'animal' && <>
          <h2 id="interaction-title">{pl.animals[open.animal].name}</h2>
          <p id="interaction-body" className="animal-dialogue">
            <Picture id={outdoorAnimals[open.animal]} /> {pl.animals[open.animal].thanks}
          </p>
        </>}
        {open?.type === 'locked' && <>
          <h2 id="interaction-title">{open.edge.kind ? lockText(open.edge).title : pl.lockedDoor.title}</h2>
          <p id="interaction-body">{pl.play.missing(open.edge.minimumPoints - points)}</p>
        </>}
        {open?.type === 'success' && <>
          <h2 id="interaction-title" ref={modalHeading} tabIndex={-1}>{pl.questComplete}</h2>
          <p id="interaction-body">{pl.challenges[challenges[open.quest.challenge].text].success}</p>
          {open.durable && <p className="quest-reward"><span aria-hidden="true">★</span> +{open.quest.reward.points}</p>}
          {open.durable && open.unlocked.map((message) => <p key={message} className="unlocked">→ {message}</p>)}
          {open.newLevel !== null && <p className="unlocked" role="status">{trainingPl.levelUp(open.newLevel)}</p>}
          {open.low && <p role="status">{curiosityPl.low}</p>}
          {guidance === 'explore' && <p>{pl.play.explain}</p>}
          {notice && <p className="notice" role="status">{notice}</p>}
        </>}
        {open?.type === 'quest-save-error' && <>
          <h2 id="interaction-title" ref={modalHeading} tabIndex={-1}>{pl.challenges[challenges[open.quest.challenge].text].title}</h2>
          <p id="interaction-body" role="status">{curiosityPl.questFailed}</p>
          <GameButton className="primary" disabled={busy} onActivate={() => startQuest(open.quest)}>{curiosityPl.retry}</GameButton>
        </>}
        {open?.type === 'return-decision' && decision && <>
          <h2 id="interaction-title" ref={modalHeading} tabIndex={-1}>{curiosityPl.title}</h2>
          <p id="interaction-body">{curiosityPl.decision(pl.cat.names[decision.cat])}</p>
          <div className="recipe-actions">
            <GameButton className="primary" disabled={busy} onActivate={() => {
              void saveReturn({ type: 'choose-return', location, cat: decision.cat, reward: decision.reward, choice: 'stay' })
            }}>{curiosityPl.stay}</GameButton>
            <GameButton className="primary" disabled={busy} onActivate={() => {
              void saveReturn({ type: 'choose-return', location, cat: decision.cat, reward: decision.reward, choice: 'together' })
            }}>{curiosityPl.together}</GameButton>
            <GameButton className="secondary" disabled={busy} onActivate={onMenu}>{pl.pause.menu}</GameButton>
          </div>
          {returnError && <p role="status">{curiosityPl.saveFailed}</p>}
        </>}
        {!tracing && open?.type !== 'practice' && open?.type !== 'return-decision' && <div className={open?.type === 'recipe' || open?.type === 'invite' || training ? 'dialog-footer recipe-actions' : 'dialog-footer'}>
          {clue && companion && !clueNoted && <GameButton className="secondary" disabled={busy}
            onActivate={() => { void rememberClue(clue, companion.id, fieldAttempt.current) }}>{secretsPl.mark}</GameButton>}
          {clue && companion && clueNoted && !clueBlock && <GameButton className="secondary" disabled={busy}
            onActivate={() => startField(clue, companion.id)}>{secretsPl.use(trainingPl.names[clue.skill])}</GameButton>}
          {training && trainingActive && trainingProgress?.next && <GameButton className="primary" disabled={busy}
            onActivate={() => startTraining(training)}>{open?.type === 'training-result' ? trainingPl.next : trainingPl.start}</GameButton>}
          {training && trainingActive && open?.type === 'training-station' && <GameButton className="secondary" disabled={busy}
            onActivate={() => { void manageTraining({ type: 'cancel-training', location, ...training }) }}>{trainingPl.cancel}</GameButton>}
          {open?.type === 'invite' && <GameButton className="primary" disabled={busy}
            onActivate={() => { void manageCompanion({ type: 'invite', location, cat: open.cat }) }}>
            {pl.companions.invite}
          </GameButton>}
          {open?.type === 'invite' && <GameButton className="secondary" disabled={busy}
            onActivate={() => { engine.current?.petInvitable(open.cat); closeOverlay() }}>{pl.companions.pet}</GameButton>}
          {open?.type === 'recipe' && recipeView?.status === 'available' && <GameButton className="primary" disabled={busy}
            onActivate={() => startQuest(open.quest)}>{pl.crafting.build}</GameButton>}
          {open?.type === 'recipe' && recipeView?.status === 'waiting' && <GameButton className="primary" disabled={busy}
            onActivate={() => { setMaterialGoal(open.recipe.source); closeOverlay() }}>{pl.crafting.find}</GameButton>}
          {((open?.type === 'success' && open.durable && !decision) || (open?.type === 'recipe' && recipeView?.status === 'built')) &&
            <GameButton className="secondary" disabled={busy}
              onActivate={() => setOpen({ type: 'practice', fromPause: false, quest: open.quest.id })}>
              {open.type === 'success' ? pl.practice.againWorld : pl.practice.enter}
            </GameButton>}
          <GameButton className="primary" disabled={busy} onActivate={closeOverlay}>
            {busy ? pl.saving : open?.type === 'field-retrieval' ? secretsPl.skip :
              open?.type === 'quest' || open?.type === 'invite' ? pl.cancel : open?.type === 'pause' ? pl.pause.resume :
              open?.type === 'kicipedia' && open.selected ? pl.kicipedia.back : open?.type === 'success' ? pl.continue : pl.close}
          </GameButton>
        </div>}
      </dialog>
    </section>
  )
}
