import { originalQuests } from '../src/content/pack'
import { skills, type SkillId } from '../src/content/trainingCatalog'
import { applyCommand, newSave, type Save } from '../src/core/progress'
import { skillProgress } from '../src/core/training'
import { earn, travel } from './gardenFixtures'

export function expeditionSave(stars = 100) {
  const save = earn(newSave({ avatar: 'girl', nickname: 'Listek' }), (quest) => originalQuests.indexOf(quest) < stars)
  const greeted = applyCommand(travel(save, 'bedroom'), { type: 'pet', cat: 'amber' })!
  return applyCommand(greeted, { type: 'select-companion', cat: 'amber', expected: null, location: 'bedroom' })!
}

export function trainAmber(initial: Save, skill: SkillId) {
  const { location } = skills[skill].station
  let save = travel(initial, location)
  save = applyCommand(save, { type: 'assign-training', location, skill, cat: 'amber', expectedActive: save.companions.active,
    expectedRevision: save.training.revision, confirmDismissal: true })!
  const assignment = save.training.assignments.find(({ cat }) => cat === 'amber')!
  for (let next = skillProgress('amber', skill, save.training.evidence).next; next;
    next = skillProgress('amber', skill, save.training.evidence).next) {
    const trained = applyCommand(save, { type: 'complete-training', location, exercise: next.id, ...assignment })!
    if (trained === save) throw new Error('Zadanie treningowe odrzucone: ' + next.id)
    save = trained
  }
  return applyCommand(save, { type: 'select-companion', location, cat: 'amber', expected: null })!
}

export function selectPuszek(save: Save) {
  save = travel(save, 'garden')
  save = applyCommand(save, { type: 'pet', cat: 'puszek' })!
  save = applyCommand(save, { type: 'invite', cat: 'puszek', location: 'garden' })!
  return applyCommand(save, { type: 'select-companion', cat: 'puszek', location: 'garden', expected: save.companions.active })!
}
