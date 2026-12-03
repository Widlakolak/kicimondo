import { useEffect, useRef } from 'react'
import { cats, isVisitor, type CatDefinition, type CatId } from './content/catCatalog'
import { assignedHome, canSelect, isBefriended, isHomeRegion, type CompanionCommand } from './core/companions'
import { trustOf, type Save } from './core/progress'
import { canRest, isReturning } from './core/curiosity'
import { paintCat } from './game/catArt'
import { pl } from './i18n/pl'
import { GameButton } from './platform/GameButton'
import { skills } from './content/trainingCatalog'
import { trainingPl } from './i18n/trainingPl'
import { curiosityPl } from './i18n/curiosityPl'

const collection = pl.kicipedia
const companions = pl.companions

export function CatPortrait({ cat, known }: { cat: CatDefinition; known: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (!context) return
    context.clearRect(0, 0, 36, 26)
    paintCat((colour, x, y, width, height) => {
      context.fillStyle = known ? '#' + colour.toString(16).padStart(6, '0') : '#827782'
      context.fillRect(x + 18, y + 22, width, height)
    }, { activity: 'idle', facing: 1 }, 0, cat.appearance)
  }, [cat, known])
  return <canvas className="cat-portrait" width={36} height={26} aria-hidden="true" ref={canvas} />
}

function placesFor(cat: CatDefinition) {
  const profile = collection.profiles[cat.id]
  return 'favourite' in profile ? profile.favourite : cat.attractions.map(({ tag }) => pl.attractions[tag]).join(' i ')
}

function habitatHint(cat: CatDefinition) {
  const profile = collection.profiles[cat.id]
  return 'habitat' in profile ? profile.habitat : placesFor(cat)
}

function availability(cat: CatDefinition, save: Save) {
  if (!isBefriended(cat.id, save)) return companions.trust
  if (!canSelect(cat.id, save.companions, save)) return companions.invite
  if (isReturning(save.curiosity, cat.id)) return curiosityPl.returning
  const training = save.training.assignments.find((entry) => entry.cat === cat.id)
  if (training) return trainingPl.assigned(pl.locations[skills[training.skill].station.location].title)
  if (save.companions.active === cat.id) return companions.active
  if (save.curiosity.values[cat.id] === 0) return curiosityPl.tired
  return cat.female ? companions.readyFemale : companions.ready
}

export function Kicipedia({ save, selected, select, manage, openSkills, rest, restNotice, busy, error }: {
  save: Save
  selected: CatId | null
  select: (id: CatId) => void
  manage: (command: CompanionCommand) => void
  openSkills: () => void
  rest: (cat: CatId) => void
  restNotice: string | null
  busy: boolean
  error: boolean
}) {
  const { active, invited } = save.companions
  const { location } = save.checkpoint
  const home = isHomeRegion(location) && !save.curiosity.together
  const detail = selected && save.discovered.includes(selected) ? cats.find(({ id }) => id === selected) : null
  if (detail) {
    const profile = collection.profiles[detail.id]
    const activities = [...new Set(detail.attractions.map(({ activity }) => collection.activities[activity]))]
    const available = canSelect(detail.id, save.companions, save)
    const training = save.training.assignments.some(({ cat }) => cat === detail.id)
    const returning = isReturning(save.curiosity, detail.id)
    const value = save.curiosity.values[detail.id]
    const showHome = !isVisitor(detail.id) || invited.includes(detail.id)
    return <div id="interaction-body" className="cat-details" tabIndex={0}>
      <div>
        <div className="cat-profile-heading"><CatPortrait cat={detail} known /><h3>{pl.cat.names[detail.id]}</h3></div>
        <p><strong>{profile.personality}</strong> · {profile.description}</p>
        <p>{collection.favourite(placesFor(detail))}</p>
        <p>{collection.favouriteActivities(activities.join(', '))}</p>
        <GameButton className="secondary" disabled={busy} onActivate={openSkills}>{trainingPl.skills}</GameButton>
      </div>
      <section className="companion-panel" aria-label={companions.title}>
        <strong>{availability(detail, save)}</strong>
        <p>{collection.trust(trustOf(save, detail.id))}</p>
        <p data-curiosity={value}>{curiosityPl.value(value)}</p>
        {showHome && <p>{companions.home(pl.locations[assignedHome(detail)].title)}</p>}
        {!home ? <p>{companions.away}</p> : available && !training && !returning ? (
          active === detail.id ? <GameButton className="secondary" disabled={busy}
            onActivate={() => manage({ type: 'dismiss-companion', location, expected: active })}>{companions.dismiss}</GameButton>
            : value > 0 && <GameButton className="primary" disabled={busy}
              onActivate={() => manage({ type: 'select-companion', location, cat: detail.id, expected: active })}>
              {active ? companions.change : companions.take}
            </GameButton>
        ) : !returning && !training && isBefriended(detail.id, save) && <p>{companions.visitGarden}</p>}
        {canRest(detail.id, save) && <GameButton className="secondary" disabled={busy}
          onActivate={() => rest(detail.id)}>{curiosityPl.rest}</GameButton>}
        {restNotice && <p role="status">{restNotice}</p>}
        {error && <p role="status">{companions.failed}</p>}
      </section>
    </div>
  }
  return <div id="interaction-body" tabIndex={0}>
    <div className="companion-heading"><h3>{companions.title}</h3>
      <p>{active ? companions.together(pl.cat.names[active]) : companions.solo}</p>
    </div>
    {!save.discovered.length && <p className="companion-region">{collection.intro}</p>}
    {!home && <p className="companion-region">{companions.away}</p>}
    <ul className="cat-collection">
      {cats.map((cat) => {
        const known = save.discovered.includes(cat.id)
        return <li key={cat.id} className={known ? undefined : 'unknown-cat'} data-selected={active === cat.id || undefined}>
          <CatPortrait cat={cat} known={known} />
          {known ? <div>
            <GameButton className="secondary" onActivate={() => select(cat.id)}>{pl.cat.names[cat.id]}</GameButton>
            <p>{availability(cat, save)}</p>
          </div> : <>
            <strong>{collection.unknown}</strong>
            <p>{habitatHint(cat)}</p>
          </>}
        </li>
      })}
    </ul>
  </div>
}
