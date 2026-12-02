import { cats, type CatId } from '../content/catCatalog'
import type { LocationId } from '../content/pack'
import { fieldSecrets, secretById, type FieldSecret } from '../content/secretCatalog'
import type { SkillId } from '../content/trainingCatalog'
import { canSelect } from './companions'
import { canUseFieldSkill, type Training, type TrainingContext } from './training'

type Reveal = { id: FieldSecret['id']; cat: CatId }
export type Secrets = { noted: readonly FieldSecret['id'][]; revealed: readonly Reveal[] }
export type SecretCommand = {
  type: 'note-secret' | 'reveal-secret'
  id: FieldSecret['id']
  location: LocationId
  cat: CatId
  skill: SkillId
}

export const emptySecrets = (): Secrets => ({ noted: [], revealed: [] })
export const isSecretCommand = (command: { type: string }): command is SecretCommand =>
  command.type === 'note-secret' || command.type === 'reveal-secret'
export const hasRevealed = (secrets: Secrets, id: string) => secrets.revealed.some((proof) => proof.id === id)

export function applySecret(secrets: Secrets, context: TrainingContext, training: Training, command: SecretCommand): Secrets {
  const secret = secretById(command.id)
  if (!secret || secret.location !== context.location || secret.location !== command.location || secret.skill !== command.skill ||
      !cats.some(({ id }) => id === command.cat) || command.cat !== context.companions.active ||
      !canSelect(command.cat, context.companions, context) || training.assignments.some(({ cat }) => cat === command.cat)) return secrets
  const noted = secrets.noted.includes(secret.id)
  if (command.type === 'note-secret') return noted ? secrets : { ...secrets, noted: [...secrets.noted, secret.id] }
  if (!noted || hasRevealed(secrets, secret.id) || !canUseFieldSkill(command.cat, secret.skill, context, training)) return secrets
  return { ...secrets, revealed: [...secrets.revealed, { id: secret.id, cat: command.cat }] }
}

function record(value: unknown, fields: number): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === fields
    ? value as Record<string, unknown> : null
}

export function decodeSecrets(raw: unknown): Secrets | null {
  const data = record(raw, 2)
  if (!data || !Array.isArray(data.noted) || !Array.isArray(data.revealed) ||
      data.noted.length > fieldSecrets.length || data.revealed.length > data.noted.length) return null
  const noted: FieldSecret['id'][] = []
  const revealed: Reveal[] = []
  for (const id of data.noted as unknown[]) {
    const secret = typeof id === 'string' && secretById(id)
    if (!secret || noted.includes(secret.id)) return null
    noted.push(secret.id)
  }
  for (const rawProof of data.revealed as unknown[]) {
    const proof = record(rawProof, 2)
    const id = noted.find((entry) => entry === proof?.id)
    const cat = cats.find((entry) => entry.id === proof?.cat)
    if (!id || !cat || revealed.some((entry) => entry.id === id)) return null
    revealed.push({ id, cat: cat.id })
  }
  return { noted, revealed }
}
