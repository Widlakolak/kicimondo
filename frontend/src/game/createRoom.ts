import Phaser from 'phaser'
import type { Checkpoint } from '../content/pack'
import { cats, type CatDefinition, type CatId } from '../content/catCatalog'
import { locations, quests } from '../content/pack'
import { maps } from '../content/world'
import { solidsFor } from '../core/tiledMap'
import { canPet } from '../core/cat'
import { CatPopulation, petRadius, type CatEntity } from '../core/catPopulation'
import type { Companions } from '../core/companions'
import type { ReturnMotion } from '../core/curiosity'
import { ReturnWalk } from '../core/returnWalk'
import { companionSpawn, CompanionFollower } from '../core/companionFollower'
import { canObserve } from '../core/discovery'
import { catFrame, paintCat } from './catArt'
import type { Avatar } from '../core/profile'
import { moveInRoom, nearbyInteraction, type Direction, type InteractionId } from '../core/room'
import { paintAvatar, type Paint } from './avatarArt'
import { paintFurniture, paintRoom } from './locationArt'
import type { RoomInput } from './RoomInput'
import { cameraScroll, canvasToWorld, pixelCanvas, type Viewport } from '../core/camera'
import type { Box, Point } from '../core/room'
import { clearSegment, routeTo } from '../core/navigation'
import { paintTaskFrame, paintTaskMarker, taskMarkerPosition, taskMarkerRadius } from './taskMarkers'
import { skillIds, skills } from '../content/trainingCatalog'
import type { TrainingAssignment } from '../core/training'
import { paintTrainingStation } from './trainingArt'
import { secretsIn, type FieldSecret } from '../content/secretCatalog'
import { fieldMotionMs, fieldPose, paintSecret, type SecretMark } from './secretArt'
export type WorldState = {
  hidden: readonly string[]
  openDoors: readonly string[]
  restored: readonly string[]
  active: readonly string[]
  quests: readonly string[]
  waiting: readonly string[]
  goal: string | null
  doors: readonly string[]
  exit: string | null
  discovered: readonly CatId[]
  companions: Companions
  training: readonly TrainingAssignment[]
  invitable: readonly CatId[]
  secretMarks: readonly SecretMark[]
  returning: readonly CatId[]
  returnMotions: readonly ReturnMotion[]
  together: boolean
}

export type CatCue = 'ready' | 'space' | 'petting' | 'invite'
type WalkingReturn = {
  plan: ReturnMotion; cat: CatDefinition; leader: ReturnWalk; follower: ReturnWalk | null;
  facing: 1 | -1; elapsed: number; stopped: boolean
}

function painter(graphics: Phaser.GameObjects.Graphics): Paint {
  return (color, x, y, width, height) => {
    graphics.fillStyle(color).fillRect(x, y, width, height)
  }
}

export function createRoom(
  parent: HTMLElement,
  avatar: Avatar,
  input: RoomInput,
  checkpoint: Checkpoint,
  initialWorld: WorldState,
  onNearby: (id: InteractionId | null, cue: CatCue | null) => void,
  onInteract: (id: InteractionId) => void,
  onObserve: (id: CatId) => void,
  onFirstMove: () => void,
  onReturn: (plan: ReturnMotion, arrived: boolean) => void,
) {
  const map = maps[checkpoint.location]
  const spawn = map.spawns.get(checkpoint.spawn) ?? map.spawns.get(locations[checkpoint.location].entry)
  if (!spawn) throw new Error('No spawn for location')
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const measure = () => pixelCanvas(parent.getBoundingClientRect(), window.devicePixelRatio)
  let view = measure()
  function fitCanvas(canvas: HTMLCanvasElement) {
    canvas.style.width = `${view.width * view.scale}px`
    canvas.style.height = `${view.height * view.scale}px`
    canvas.style.left = `${view.left}px`
    canvas.style.top = `${view.top}px`
  }
  let scene: LocationScene | null = null
  let backgrounded = false
  const ready = (locationScene: LocationScene) => { scene = locationScene }
  const skill = skillIds.find((id) => skills[id].station.location === checkpoint.location)
  const station = skill && skills[skill].station
  const localSecrets = secretsIn(checkpoint.location)
  const anchors = [...map.anchors, ...localSecrets.map(({ anchor }) => anchor)]
  if (station) anchors.push(station.anchor)
  const targets = map.anchors.map((anchor) => {
    const quest = quests.find(({ location, interaction }) => location === checkpoint.location && interaction === anchor.id)
    const prop = map.furniture.find(({ id }) => id === (quest?.effects[0]?.object ?? anchor.id))
    return { id: anchor.id, box: prop?.box ?? { x: anchor.x - 6, y: anchor.y - 6, width: 12, height: 12 } }
  })
  if (station) targets.push({ id: station.anchor.id, box: station.box })
  targets.push(...localSecrets.map(({ id, box }) => ({ id, box })))
  let world = initialWorld
  const population = new CatPopulation(checkpoint.location)
  const observed = new Set(initialWorld.discovered)
  const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((id, i) => id === b[i])

  class LocationScene extends Phaser.Scene {
    private backdrop!: Phaser.GameObjects.Graphics
    private drawnWorld: WorldState | null = null
    private solids = solidsFor(map)
    private anchors = map.anchors
    private player!: Phaser.GameObjects.Graphics
    private readonly catSprites = new Map<CatId, { graphic: Phaser.GameObjects.Graphics; frame: string }>()
    private drawnRoster: readonly CatId[] | null = null
    private companion: { definition: CatDefinition; follower: CompanionFollower } | null = null
    private readonly returns = new Map<CatId, WalkingReturn>()
    private readonly failedReturns = new Set<string>()
    private field: { secret: FieldSecret; approach: readonly Point[]; elapsed: number; effect: Phaser.GameObjects.Graphics; done: () => void } | null = null
    private trainingCat: CatDefinition | undefined
    private lastSpawnAttempt: Point | null = null
    private catCue: CatCue | null = null
    private marker!: Phaser.GameObjects.Graphics
    private position = { ...spawn! }
    private facing: Direction = 'down'
    private nearby: InteractionId | null = null
    private walkTime = 0
    private lastFrame = ''
    private scroll: Point | undefined
    private cameraTarget: Point | undefined
    private quests!: Phaser.GameObjects.Graphics
    private taskAccent!: Phaser.GameObjects.Graphics
    private taskAccentTime = 0
    private taskAccentFrame = -1
    private guidance!: Phaser.GameObjects.Graphics
    private destination!: Phaser.GameObjects.Graphics
    private route: Point[] = []
    private feedbackMs = 0
    private inputRevision = input.revision
    private lastGuidance = ''
    private firstMoved = false

    resize(next: Viewport) {
      this.cameras.main.setSize(next.width, next.height)
      this.updateCamera(0, true)
      this.drawGuidance()
    }

    private updateCamera(delta: number, snap = false) {
      const target = cameraScroll(this.position, map, view, snap ? undefined : this.cameraTarget)
      this.cameraTarget = target
      const factor = snap || reducedMotion.matches || !this.scroll ? 1 : 1 - Math.exp(-Math.min(delta, 40) / 65)
      const dx = target.x - (this.scroll?.x ?? target.x)
      const dy = target.y - (this.scroll?.y ?? target.y)
      this.scroll = {
        x: Math.abs(dx) < 0.4 ? target.x : target.x - dx * (1 - factor),
        y: Math.abs(dy) < 0.4 ? target.y : target.y - dy * (1 - factor),
      }
      const x = Math.round(this.scroll.x)
      const y = Math.round(this.scroll.y)
      const camera = this.cameras.main
      if (x !== camera.scrollX || y !== camera.scrollY || snap) {
        camera.setScroll(x, y)
        parent.dataset.cameraX = String(x)
        parent.dataset.cameraY = String(y)
      }
    }

    create() {
      ready(this)
      this.cameras.main.roundPixels = true
      // A centred camera origin introduces a half-pixel translation at odd canvas sizes.
      this.cameras.main.setOrigin(0, 0)
      fitCanvas(this.game.canvas)
      this.backdrop = this.add.graphics()
      this.quests = this.add.graphics().setDepth(1000)
      this.taskAccent = this.add.graphics().setDepth(1000).setAlpha(0)
      this.guidance = this.add.graphics().setDepth(1002).setScrollFactor(0)
      this.destination = this.add.graphics().setDepth(1001)
      this.drawWorld()
      this.marker = this.add.graphics()
      this.player = this.add.graphics()
      this.renderPlayer(false, 0)
      this.resize(view)
    }

    private drawWorld() {
      if (this.drawnWorld && !same(this.drawnWorld.secretMarks, world.secretMarks) && localSecrets.some(({ id }) => id === this.nearby)) {
        this.marker.clear()
        this.nearby = null
      }
      this.drawnWorld = world
      const paint = painter(this.backdrop.clear())
      paint(0x4d3947, 0, 0, map.width, map.height)
      paintRoom(paint, locations[checkpoint.location].art, map.width, map.height)
      for (const { id, art, box } of map.furniture) {
        if (!world.hidden.includes(id)) paintFurniture(paint, art, box, world.openDoors.includes(id) || world.restored.includes(id))
      }
      localSecrets.forEach((secret, index) => paintSecret(paint, secret, world.secretMarks[index]))
      this.solids = solidsFor(map, world.hidden)
      this.anchors = anchors.filter(({ id }) => world.active.includes(id))
      const assignment = world.training.find((entry) => entry.skill === skill)
      this.trainingCat = cats.find(({ id }) => id === assignment?.cat)
      if (skill && station) paintTrainingStation(paint, skill, station.box, !!assignment)
      population.setWorld(world.restored, world.companions, world.training, world.returning)
      this.prepareReturns()
      if (this.companion?.definition.id !== world.companions.active) {
        this.companion = null
        this.lastSpawnAttempt = null
      }
      this.ensureCompanion()
      this.renderCats()
      this.drawMarkers()
    }

    prepareReturns(retry = false) {
      if (retry) this.failedReturns.clear()
      for (const [cat, { plan }] of this.returns) {
        if (!world.returnMotions.some(({ reward }) => plan.reward === reward)) this.returns.delete(cat)
      }
      for (const plan of world.returnMotions) {
        if (this.returns.has(plan.cat) || this.failedReturns.has(plan.reward)) continue
        const anchor = map.anchors.find(({ id }) => id === plan.interaction)
        const cat = cats.find(({ id }) => id === plan.cat)!
        const oldPosition = this.companion?.definition.id === cat.id ? this.companion.follower.position : null
        const origin = oldPosition ?? companionSpawn(this.position, map, this.solids) ?? this.position
        const together = plan.mode === 'together'
        const walk = anchor && routeTo(together ? this.position : origin, anchor, map, this.solids)
        const approach = together ? routeTo(origin, this.position, map, this.solids) : []
        if (!walk || !approach) {
          this.failedReturns.add(plan.reward)
          onReturn(plan, false)
          continue
        }
        this.returns.set(plan.cat, { plan, cat, leader: new ReturnWalk(origin, [...approach, ...walk]),
          follower: together ? new ReturnWalk(this.position, walk) : null, facing: 1, elapsed: 0, stopped: false })
      }
    }

    private advanceReturns(delta: number) {
      const step = Math.min(delta, 40) * .112
      for (const motion of this.returns.values()) {
        if (motion.stopped) continue
        const { leader, follower, plan } = motion
        const before = leader.position
        const leaderMoved = leader.step(step, this.solids)
        if (leader.position.x !== before.x) motion.facing = leader.position.x < before.x ? -1 : 1
        motion.elapsed += delta
        const allowance = !leader.remaining ? step : Math.min(step, Math.max(0, (follower?.remaining ?? 0) - leader.remaining - 18))
        if (!leaderMoved || (follower && !follower.step(allowance, this.solids))) {
          this.returns.delete(plan.cat)
          this.failedReturns.add(plan.reward)
          onReturn(plan, false)
          continue
        }
        if (follower) {
          const dx = follower.position.x - this.position.x
          const dy = follower.position.y - this.position.y
          if (dx || dy) this.facing = Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 'up' : 'down') : (dx < 0 ? 'left' : 'right')
          this.position = follower.position
          this.renderPlayer(!!(dx || dy), delta)
          this.updateCamera(delta)
        }
        if (!leader.remaining && !follower?.remaining) {
          motion.stopped = true
          onReturn(plan, true)
        }
      }
    }

    private ensureCompanion() {
      const active = world.companions.active
      if (this.companion || !active || this.lastSpawnAttempt === this.position) return
      this.lastSpawnAttempt = this.position
      const occupied = Array.from(population.members, ({ state }) => state.position)
      if (station && this.trainingCat) occupied.push(station.cat)
      const position = companionSpawn(this.position, map, this.solids, occupied)
      if (position) this.companion = { definition: cats.find(({ id }) => id === active)!, follower: new CompanionFollower(position, map) }
    }

    canInviteNearby(id: CatId) {
      if (!world.invitable.includes(id)) return false
      for (const { definition, state } of population.members) {
        if (definition.id === id && canPet(state) &&
            Math.hypot(this.position.x - state.position.x, this.position.y - state.position.y) <= petRadius &&
            clearSegment(this.position, state.position, this.solids)) return true
      }
      return false
    }

    canTrainNearby(assignment: TrainingAssignment) {
      return station && assignment.skill === skill && world.training.some(({ cat, token }) =>
        cat === assignment.cat && token === assignment.token) &&
        Math.hypot(this.position.x - station.anchor.x, this.position.y - station.anchor.y) <= station.anchor.radius &&
        clearSegment(this.position, station.anchor, this.solids)
    }

    nearSecret(secret: FieldSecret) {
      const { anchor } = secret
      return checkpoint.location === secret.location && world.active.includes(secret.id) &&
        Math.hypot(this.position.x - anchor.x, this.position.y - anchor.y) <= anchor.radius &&
        clearSegment(this.position, anchor, this.solids)
    }

    hasFieldCompanion(secret: FieldSecret, cat: CatId) {
      if (!this.nearSecret(secret) || this.companion?.definition.id !== cat || world.companions.active !== cat) return false
      const { position } = this.companion.follower
      return Math.hypot(position.x - secret.anchor.x, position.y - secret.anchor.y) <= 52
    }

    playField(secret: FieldSecret, cat: CatId, done: () => void) {
      if (reducedMotion.matches || document.hidden || !this.companion || !this.hasFieldCompanion(secret, cat)) return false
      const origin = this.companion.follower.position
      const route = routeTo(origin, secret.anchor, map, this.solids)
      if (!route) return false
      this.field = { secret, approach: [origin, ...route], elapsed: 0, effect: this.add.graphics().setDepth(1000), done }
      parent.dataset.fieldSkill = secret.skill
      return true
    }

    finishField() {
      const field = this.field
      if (!field) return
      this.field = null
      field.effect.destroy()
      delete parent.dataset.fieldSkill
      this.renderCats()
      field.done()
    }

    private animateField(delta: number) {
      const field = this.field
      if (!field) return
      field.elapsed += Math.min(delta, 40)
      if (!this.companion || reducedMotion.matches || field.elapsed >= fieldMotionMs) {
        this.finishField()
        return
      }
      const { position, height, wave } = fieldPose(field.secret, field.approach, field.elapsed / fieldMotionMs)
      const { x, y } = position
      const west = field.secret.target.x < field.secret.anchor.x
      const outbound = field.elapsed < fieldMotionMs / 2
      this.drawCat(this.companion.definition, { x: Math.round(x), y: Math.round(y - height) },
        field.secret.skill === 'purr' ? 'resting' : 'walking', west === outbound ? -1 : 1,
        Math.floor(field.elapsed / 110) % 2)
      field.effect.clear()
      if (wave) field.effect.lineStyle(1, field.secret.skill === 'swim' ? 0xb5e0dc : 0xffe6a8, .85)
        .strokeEllipse(x, y, wave * 2, Math.ceil(wave / 2)).strokeEllipse(x, y, wave * 2 + 5, Math.ceil(wave / 2) + 2)
    }

    private meetCat(cat: CatEntity) {
      const { id } = cat.definition
      if (this.canInviteNearby(id)) this.interact(id)
      else if (population.pet(id)) { this.clearRoute(); onInteract(id) }
    }

    private clearRoute() {
      this.inputRevision = input.revision
      this.route = []
      this.feedbackMs = 0
      this.destination.clear()
      delete parent.dataset.destination
    }

    private interact(id: InteractionId) {
      const secret = localSecrets.find((item) => item.id === id)
      if (secret && !this.nearSecret(secret)) return
      input.setPaused(true)
      this.clearRoute()
      onInteract(id)
    }

    tap(point: Point) {
      if (input.isPaused()) return
      input.clear()
      this.clearRoute()
      const inside = (box: Box, pad = 0) => point.x >= box.x - pad && point.x <= box.x + box.width + pad &&
        point.y >= box.y - pad && point.y <= box.y + box.height + pad
      const furniture = targets.find(({ id, box }) => {
        if (!this.anchors.some((anchor) => anchor.id === id)) return false
        if (inside(box)) return true
        if (!world.quests.includes(id) && !world.waiting.includes(id)) return false
        const marker = taskMarkerPosition(box)
        return Math.hypot(point.x - marker.x, point.y - marker.y) <= taskMarkerRadius
      })
      const anchor = furniture ? this.anchors.find(({ id }) => id === furniture.id) : undefined
      if (anchor && Math.hypot(this.position.x - anchor.x, this.position.y - anchor.y) <= anchor.radius) {
        this.interact(anchor.id)
        return
      }
      if (!anchor) {
        for (const cat of population.members) {
          const { state } = cat
          if (!inside({ x: state.position.x - 11, y: state.position.y - 16, width: 22, height: 19 })) continue
          if (Math.hypot(this.position.x - state.position.x, this.position.y - state.position.y) <= petRadius) {
            this.meetCat(cat)
            return
          }
          this.walkTo(state.position)
          return
        }
      }
      this.walkTo(anchor ?? point)
    }

    private walkTo(point: Point) {
      const route = routeTo(this.position, point, map, this.solids)
      this.route = route ?? []
      this.feedbackMs = route ? 0 : 650
      this.destination.lineStyle(2, route ? 0xffefbc : 0x663847)
      if (route) this.destination.strokeCircle(point.x, point.y, 5)
      else this.destination.lineBetween(point.x - 4, point.y - 4, point.x + 4, point.y + 4)
        .lineBetween(point.x - 4, point.y + 4, point.x + 4, point.y - 4)
      parent.dataset.destination = route ? 'walking' : 'blocked'
    }

    private drawMarkers() {
      const graphic = this.quests.clear()
      const paint = painter(graphic)
      const accent = painter(this.taskAccent.clear())
      parent.dataset.quests = world.quests.join(' ')
      parent.dataset.waiting = world.waiting.join(' ')
      if (world.goal) parent.dataset.goal = world.goal
      else delete parent.dataset.goal
      if (world.exit) parent.dataset.exit = world.exit
      else delete parent.dataset.exit
      for (const { id, box } of targets) {
        const quest = world.quests.includes(id)
        const waiting = world.waiting.includes(id)
        if (!quest && !waiting && !world.doors.includes(id)) continue
        const { x, y } = taskMarkerPosition(box)
        if (quest) {
          paintTaskFrame(paint, accent, box)
          paintTaskMarker(paint, x, y)
          if (world.goal === id) {
            graphic.lineStyle(1, 0xffedb8).strokeCircle(x, y, 9)
          }
        } else if (waiting) {
          graphic.fillStyle(0x493144).fillRoundedRect(x - 7, y - 6, 14, 12, 3)
          graphic.fillStyle(0xf0c288).fillRect(x - 4, y - 3, 8, 7)
          graphic.fillStyle(0xffedb8).fillRect(x - 1, y - 3, 2, 4)
        } else {
          graphic.fillStyle(0x493144).fillRoundedRect(x - 7, y - 6, 14, 12, 3)
          if (world.openDoors.includes(id)) {
            if (id === world.exit) {
              graphic.lineStyle(2, 0xffd766).strokeRoundedRect(box.x - 2, box.y - 2, box.width + 4, box.height + 4, 3)
            }
            graphic.fillStyle(0xffe8ad).fillRect(x - 4, y - 1, 5, 2).fillTriangle(x, y - 4, x + 5, y, x, y + 4)
          } else {
            graphic.lineStyle(1, 0xffe8ad).strokeRoundedRect(x - 2, y - 4, 4, 5, 2)
            graphic.fillStyle(0xffe8ad).fillRect(x - 3, y - 1, 6, 5)
          }
        }
      }
    }

    private animateTaskAccent(delta: number) {
      const active = world.quests.length > 0 && !reducedMotion.matches
      if (this.taskAccent.visible !== active) this.taskAccent.setVisible(active)
      if (!active) return
      this.taskAccentTime = (this.taskAccentTime + Math.min(delta, 40)) % 3600
      const frame = Math.floor(this.taskAccentTime / 120)
      if (frame === this.taskAccentFrame) return
      this.taskAccentFrame = frame
      this.taskAccent.setAlpha(0.16 + 0.19 * (1 - Math.cos(frame * Math.PI / 15)))
    }

    private drawGuidance() {
      const { scrollX, scrollY } = this.cameras.main
      const goal = world.goal ?? world.exit
      const isQuest = !!world.goal || !world.exit
      const goals = goal ? [goal] : world.quests
      const inset = isQuest ? 0 : 7
      let nearest: Point | null = null
      let distance = Infinity
      for (const { id, box } of targets) {
        if (!goals.includes(id)) continue
        const { x, y } = taskMarkerPosition(box)
        // A visible paw is already a cue, even if the camera clips its edge.
        if (x >= scrollX + inset && x < scrollX + view.width - inset &&
            y >= scrollY + inset && y < scrollY + view.height - inset) continue
        const next = Math.hypot(x - this.position.x, y - this.position.y)
        if (next < distance) { distance = next; nearest = { x, y } }
      }
      // Leave room for the clipped world badge and the arrow beside the screen cue.
      const margin = isQuest ? 18 : 12
      const x = nearest ? Math.round(Math.max(margin, Math.min(view.width - margin, nearest.x - scrollX))) : 0
      const y = nearest ? Math.round(Math.max(margin, Math.min(view.height - margin, nearest.y - scrollY))) : 0
      const dx = nearest ? Math.sign(nearest.x - scrollX - x) : 0
      const dy = nearest ? Math.sign(nearest.y - scrollY - y) : 0
      const key = nearest ? `${x}:${y}:${dx}:${dy}:${isQuest}` : ''
      if (key === this.lastGuidance) return
      this.lastGuidance = key
      this.guidance.clear()
      if (!nearest) {
        delete parent.dataset.guide
        return
      }
      parent.dataset.guide = isQuest ? 'quest' : 'exit'
      if (isQuest) paintTaskMarker(painter(this.guidance), x, y)
      else this.guidance.fillStyle(0x65444a).fillCircle(x, y, 7)
      this.guidance.fillStyle(0xffe8ad)
        .fillTriangle(x + 9 * dx, y + 9 * dy, x + 4 * dx - 3 * dy, y + 4 * dy + 3 * dx,
          x + 4 * dx + 3 * dy, y + 4 * dy - 3 * dx)
    }

    update(_time: number, delta: number) {
      const worldChanged = this.drawnWorld !== world
      if (worldChanged) {
        this.drawWorld()
        this.drawGuidance()
      }
      if (this.inputRevision !== input.revision) this.clearRoute()
      if (document.hidden) return
      if (this.field) this.animateField(delta)
      if (input.isPaused()) return
      this.advanceReturns(delta)
      if (world.together) {
        this.renderCats()
        return
      }
      this.animateTaskAccent(delta)
      if (this.feedbackMs > 0) {
        this.feedbackMs -= Math.min(delta, 40)
        if (this.feedbackMs <= 0) this.clearRoute()
      }
      let direction = input.direction()
      const waypoint = this.route[0]
      const dx = waypoint ? waypoint.x - this.position.x : 0
      const dy = waypoint ? waypoint.y - this.position.y : 0
      const distance = Math.hypot(dx, dy)
      if (distance) direction = { x: dx / distance, y: dy / distance }
      const seconds = Math.min(delta, 40) / 1000
      const step = waypoint ? Math.min(distance, seconds * 89) : seconds * 89
      const movement = { x: direction.x * step, y: direction.y * step }
      const next = waypoint
        ? (distance <= step ? waypoint : { x: this.position.x + movement.x, y: this.position.y + movement.y })
        : moveInRoom(this.position, movement, this.solids)
      if (waypoint && !clearSegment(this.position, next, this.solids)) {
        this.clearRoute()
        return
      }
      if (waypoint && distance <= step) {
        this.route.shift()
        if (!this.route.length) this.clearRoute()
      }
      const walking = next.x !== this.position.x || next.y !== this.position.y
      this.position = next
      if (walking && !this.firstMoved) {
        this.firstMoved = true
        onFirstMove()
      }
      if (direction.y) this.facing = direction.y < 0 ? 'up' : 'down'
      else if (direction.x) this.facing = direction.x < 0 ? 'left' : 'right'

      this.renderPlayer(walking, delta)
      const cameraMoving = this.cameraTarget?.x !== this.scroll?.x || this.cameraTarget?.y !== this.scroll?.y
      if (walking || cameraMoving) {
        this.updateCamera(delta)
        this.drawGuidance()
      }
      const candidate = nearbyInteraction(next, this.anchors)
      const secret = localSecrets.find(({ id }) => id === candidate)
      const anchor = secret && !this.nearSecret(secret) ? null : candidate
      // Record observations before a simultaneous interaction can change the room.
      this.observeCats(next)
      const requested = input.takeInteraction()
      if (requested && anchor) this.interact(anchor)
      else if (requested) {
        const cat = population.nearest(next)
        if (cat) this.meetCat(cat)
      }
      population.step(delta, this.solids, input.isPaused())
      if (walking) this.ensureCompanion()
      this.companion?.follower.step(next, delta, this.solids, input.isPaused())
      this.renderCats()
      const cat = anchor ? null : population.nearest(next)
      const nearby = anchor ?? cat?.definition.id ?? null
      const cue: CatCue | null = cat
        ? canPet(cat.state) ? (this.canInviteNearby(cat.definition.id) ? 'invite' : 'ready') :
          cat.state.activity === 'petting' ? 'petting' : 'space'
        : null
      if (this.nearby !== nearby || this.catCue !== cue) {
        this.nearby = nearby
        this.catCue = cue
        this.marker.clear()
        const furniture = map.furniture.find((item) => item.id === nearby)
        if (furniture) {
          const { x, y, width } = furniture.box
          const center = Math.round(x + width / 2)
          this.marker.fillStyle(0xffe195).fillTriangle(center - 4, y - 7, center + 4, y - 7, center, y - 2)
        } else if (secret && anchor && !world.quests.includes(secret.id)) {
          const { x, y } = secret.anchor
          this.marker.fillStyle(0x46344a).fillRoundedRect(x - 6, y - 24, 12, 12, 3)
          this.marker.fillStyle(0xffe0a5).fillRect(x - 1, y - 22, 2, 4).fillRect(x - 1, y - 16, 2, 2)
        }
        onNearby(nearby, cue)
      }
    }

    private observeCats(position: { x: number; y: number }) {
      for (const { definition, state } of population.members) {
        const { id } = definition
        if (observed.has(id) || !canObserve(position, state.position, this.solids)) continue
        observed.add(id)
        onObserve(id)
      }
    }

    private renderCats() {
      const roster = population.visitorIds
      const active = this.companion?.definition.id
      for (const [id, sprite] of this.catSprites) {
        if (id === active || id === this.trainingCat?.id || population.has(id) || this.returns.has(id)) continue
        sprite.graphic.destroy()
        this.catSprites.delete(id)
      }
      if (roster !== this.drawnRoster) {
        if (checkpoint.location === 'garden') parent.dataset.visitors = roster.join(' ')
        this.drawnRoster = roster
      }
      let resident = false
      for (const entity of population.members) {
        this.renderCat(entity)
        resident ||= !entity.definition.requires
      }
      if (this.trainingCat && station) {
        this.drawCat(this.trainingCat, station.cat, 'resting', 1, 0)
        this.catData('trainingCat', this.trainingCat.id)
      } else if (parent.dataset.trainingCat) delete parent.dataset.trainingCat
      if (this.companion) {
        const { definition, follower } = this.companion
        const { position: { x, y }, facing, elapsed } = follower
        const activity = follower.activity === 'walking' ? 'walking' : 'idle'
        const frame = !reducedMotion.matches && activity === 'walking' ? Math.floor(elapsed / 125) % 2 : 0
        this.drawCat(definition, { x: Math.round(x), y: Math.round(y) }, activity, facing, frame)
        this.catData('companion', definition.id)
        this.catData('companionX', String(Math.round(x)))
        this.catData('companionY', String(Math.round(y)))
        this.catData('companionActivity', follower.activity)
      } else if (parent.dataset.companion) {
        delete parent.dataset.companion
        delete parent.dataset.companionX
        delete parent.dataset.companionY
        delete parent.dataset.companionActivity
      }
      if (!resident && parent.dataset.resident) {
        for (const key of ['resident', 'catActivity', 'catX', 'catY', 'catSpot', 'catElapsed']) delete parent.dataset[key]
      }
      if (this.returns.size) this.catData('returning', [...this.returns.keys()].join(' '))
      else if (parent.dataset.returning) delete parent.dataset.returning
      for (const motion of this.returns.values()) {
        const { x, y } = motion.leader.position
        const frame = reducedMotion.matches || motion.stopped ? 0 : Math.floor(motion.elapsed / 125) % 2
        this.drawCat(motion.cat, { x: Math.round(x), y: Math.round(y) }, motion.stopped ? 'idle' : 'walking', motion.facing, frame)
      }
    }

    private catData(key: string, value: string) {
      if (parent.dataset[key] !== value) parent.dataset[key] = value
    }

    private drawCat(definition: CatDefinition, { x, y }: Point, activity: CatEntity['state']['activity'], facing: 1 | -1, frame: number) {
      let sprite = this.catSprites.get(definition.id)
      if (!sprite) {
        sprite = { graphic: this.add.graphics(), frame: '' }
        this.catSprites.set(definition.id, sprite)
      }
      if (sprite.graphic.x !== x || sprite.graphic.y !== y) sprite.graphic.setPosition(x, y)
      const frameKey = activity + ':' + facing + ':' + frame
      if (frameKey !== sprite.frame) {
        sprite.frame = frameKey
        paintCat(painter(sprite.graphic.clear()), { activity, facing }, frame, definition.appearance)
      }
      if (sprite.graphic.depth !== y) sprite.graphic.setDepth(y)
    }

    private renderCat({ definition, state }: CatEntity) {
      const x = Math.round(state.position.x)
      const y = Math.round(state.position.y)
      this.drawCat(definition, { x, y }, state.activity, state.facing, catFrame(state))
      if (definition.requires) return
      this.catData('resident', definition.id)
      if (parent.dataset.catActivity !== state.activity) parent.dataset.catActivity = state.activity
      if (parent.dataset.catX !== String(x)) parent.dataset.catX = String(x)
      if (parent.dataset.catY !== String(y)) parent.dataset.catY = String(y)
      if (state.spot) {
        if (parent.dataset.catSpot !== state.spot) parent.dataset.catSpot = state.spot
      } else if (parent.dataset.catSpot) delete parent.dataset.catSpot
      const elapsed = String(Math.floor(state.elapsed))
      if (parent.dataset.catElapsed !== elapsed) parent.dataset.catElapsed = elapsed
    }

    private renderPlayer(walking: boolean, delta: number) {
      this.walkTime = walking ? this.walkTime + delta : 0
      const step = walking ? (Math.floor(this.walkTime / 120) % 2 ? 1 : -1) : 0
      const frame = `${this.facing}:${step}`
      if (this.lastFrame !== frame) {
        this.lastFrame = frame
        this.player.clear()
        this.player.fillStyle(0x604656, 0.32).fillEllipse(8, 22, 16, 5)
        paintAvatar(painter(this.player), avatar, this.facing, step)
      }
      const x = Math.round(this.position.x)
      const y = Math.round(this.position.y)
      this.player.setPosition(x - 8, y - 21)
      if (this.player.depth !== y) this.player.setDepth(y)
      // Expose the rendered feet position for browser checks without reading pixels.
      if (parent.dataset.x !== String(x)) parent.dataset.x = String(x)
      if (parent.dataset.y !== String(y)) parent.dataset.y = String(y)
    }
  }

  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    width: view.width,
    height: view.height,
    backgroundColor: 0x4d3947,
    parent,
    pixelArt: true,
    audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    scale: { mode: Phaser.Scale.NONE },
    scene: LocationScene,
  })
  const resize = () => {
    if (!game.canvas || !parent.clientWidth || !parent.clientHeight) return
    const next = measure()
    const differentView = next.width !== view.width || next.height !== view.height
    // A queued route is already in world coordinates. Keep it through camera resizes.
    view = next
    if (differentView) {
      game.scale.resize(view.width, view.height)
      scene?.resize(view)
    }
    fitCanvas(game.canvas)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(parent)
  return {
    toWorldPoint(client: Point) {
      if (!scene) return
      const rect = game.canvas.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const camera = scene.cameras.main
      return canvasToWorld(client, rect, { x: camera.scrollX, y: camera.scrollY, width: view.width, height: view.height })
    },
    tapWorld(point: Point) { if (!input.isManualBlocked()) scene?.tap(point) },
    retryReturns() { scene?.prepareReturns(true) },
    canInviteNearby(id: CatId) { return scene?.canInviteNearby(id) ?? false },
    canTrainNearby(assignment: TrainingAssignment) { return scene?.canTrainNearby(assignment) ?? false },
    nearSecret(secret: FieldSecret) { return scene?.nearSecret(secret) ?? false },
    hasFieldCompanion(secret: FieldSecret, cat: CatId) { return scene?.hasFieldCompanion(secret, cat) ?? false },
    playField(secret: FieldSecret, cat: CatId, done: () => void) { return !backgrounded && (scene?.playField(secret, cat, done) ?? false) },
    finishField() { scene?.finishField() },
    petInvitable(id: CatId) { return scene?.canInviteNearby(id) && population.pet(id) },
    setWorld(next: WorldState) {
      for (const id of next.discovered) observed.add(id)
      if (!same(world.hidden, next.hidden) || !same(world.restored, next.restored) ||
          !same(world.openDoors, next.openDoors) || !same(world.active, next.active) ||
          !same(world.quests, next.quests) || !same(world.waiting, next.waiting) ||
          world.exit !== next.exit || world.goal !== next.goal || !same(world.invitable, next.invitable) || !same(world.secretMarks, next.secretMarks) ||
          world.companions.active !== next.companions.active || !same(world.companions.invited, next.companions.invited) ||
          !same(world.returning, next.returning) || world.together !== next.together ||
          world.returnMotions.length !== next.returnMotions.length || world.returnMotions.some(({ reward, step }, index) =>
            reward !== next.returnMotions[index].reward || step !== next.returnMotions[index].step) ||
          world.training.length !== next.training.length || world.training.some(({ token, cat, skill }, index) =>
            token !== next.training[index].token || cat !== next.training[index].cat || skill !== next.training[index].skill)) world = next
    },
    setBackgrounded(next: boolean) {
      backgrounded = next
      if (backgrounded) {
        scene?.finishField()
        game.pause()
      }
      else game.resume()
    },
    destroy() { observer.disconnect(); scene = null; game.destroy(true) },
  }
}
