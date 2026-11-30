import { skillIds, skills, trainingTraits } from './content/trainingCatalog'
import type { CatId } from './content/catCatalog'
import { canSelect, isHomeRegion } from './core/companions'
import { trainingBlock, skillProgress, type TrainingCommand } from './core/training'
import { trainingContext, type Save } from './core/progress'
import { pl } from './i18n/pl'
import { trainingPl as text } from './i18n/trainingPl'
import { GameButton } from './platform/GameButton'

export type AssignTraining = Extract<TrainingCommand, { type: 'assign-training' }>

export function TrainingSkills({ save, cat, busy, error, pending, manage, clearPending }: {
  save: Save
  cat: CatId
  busy: boolean
  error: boolean
  pending?: AssignTraining
  manage: (command: TrainingCommand) => void
  clearPending: () => void
}) {
  const context = trainingContext(save)
  const { location } = context
  const { training } = save
  const home = isHomeRegion(location)
  const eligible = canSelect(cat, save.companions, save)
  const { talent, affinity } = trainingTraits[cat]
  if (pending) return <div id="interaction-body" className="training-confirm" tabIndex={0}>
    <h3>{text.names[pending.skill]}</h3>
    <p>{text.confirm(pl.cat.names[cat])}</p>
    <div className="training-actions">
      <GameButton className="primary" disabled={busy}
        onActivate={() => manage({ ...pending, confirmDismissal: true })}>{text.send}</GameButton>
      <GameButton className="secondary" disabled={busy} onActivate={clearPending}>{text.keep}</GameButton>
    </div>
    {error && <p role="status">{text.failed}</p>}
  </div>
  return <div id="interaction-body" tabIndex={0}>
    <h3 className="skills-heading">{pl.cat.names[cat]} · {text.skills}</h3>
    {!home && <p>{pl.companions.away}</p>}
    {home && !eligible && <p>{text.notReady}</p>}
    {error && <p role="status">{text.failed}</p>}
    <ul className="skill-grid">
      {skillIds.map((skill) => {
        const { icon, level, station } = skills[skill]
        const progress = skillProgress(cat, skill, training.evidence)
        const block = trainingBlock(cat, skill, context, training)
        const occupying = training.assignments.find((entry) => entry.skill === skill)
        const destination = text.destination(pl.locations[station.location].title, text.station[skill])
        return <li key={skill} data-skill={skill}>
          <h4><span aria-hidden="true">{icon}</span> {text.names[skill]}</h4>
          <p>{destination}</p>
          <p><strong>{text.requiredLevel(level)}</strong></p>
          <p>{[talent === skill && text.talent, affinity === skill && text.affinity,
            progress.mastered ? text.mastered : text.progress(progress.completed, progress.required)].filter(Boolean).join(' · ')}</p>
          {occupying && <p>{text.occupied(pl.cat.names[occupying.cat])}</p>}
          {block === 'station' && <p>{text.restore}</p>}
          {home && occupying?.cat === cat && <GameButton className="secondary" disabled={busy}
            onActivate={() => manage({ type: 'cancel-training', location, ...occupying })}>{text.cancel}</GameButton>}
          {!block && <GameButton className="primary" disabled={busy} onActivate={() =>
            manage({ type: 'assign-training', location, cat, skill, expectedActive: save.companions.active,
              expectedRevision: training.revision, confirmDismissal: false })}>{text.send}</GameButton>}
        </li>
      })}
    </ul>
  </div>
}
