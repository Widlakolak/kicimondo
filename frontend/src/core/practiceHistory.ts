import { levels, type Level } from '../content/handwriting'
import { practiceSkills, type PracticeSkill } from '../content/practice'

export const practiceMethods = ['activity', 'drawing', 'sequence'] as const
export type PracticeMethod = (typeof practiceMethods)[number]
export type PracticeResult = { level: Level; method: PracticeMethod; hint: boolean }
export type PracticeOutcome = PracticeResult & { skill: PracticeSkill }
export type SkillHistory = { count: number; recent: PracticeResult[] }
export type PracticeReport = { version: 1; skills: Partial<Record<PracticeSkill, SkillHistory>> }
export type PracticeSnapshot = { revision: number; report: PracticeReport }
const maxCount = 9999
const recentLimit = 5

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? value as Record<string, unknown> : {}
}

function result(value: unknown): PracticeResult | null {
  const { level, method, hint } = object(value)
  if (!levels.includes(level as Level) || !practiceMethods.includes(method as PracticeMethod) || typeof hint !== 'boolean') return null
  return { level: level as Level, method: method as PracticeMethod, hint }
}

export function practiceSnapshot(value: unknown): PracticeSnapshot {
  const record = object(value)
  const report: PracticeReport = { version: 1, skills: {} }
  const revision = typeof record.revision === 'number' && Number.isSafeInteger(record.revision) && record.revision >= 0
    ? record.revision : 0
  const raw = object(record.report)
  if (raw.version !== 1) return { revision, report }
  const skills = object(raw.skills)
  for (const skill of practiceSkills) {
    const { count, recent } = object(skills[skill])
    if (typeof count !== 'number' || !Number.isSafeInteger(count) || count < 1) continue
    report.skills[skill] = {
      count: Math.min(count, maxCount),
      recent: Array.isArray(recent) ? recent.slice(0, recentLimit).map(result).filter((item) => item !== null) : [],
    }
  }
  return { revision, report }
}

export function addPractice(snapshot: PracticeSnapshot, outcome: PracticeOutcome): PracticeSnapshot {
  const { skill } = outcome
  const entry = result(outcome)
  if (!entry || !practiceSkills.includes(skill)) throw new Error('Invalid practice outcome')
  const previous = snapshot.report.skills[skill]
  return { revision: snapshot.revision, report: { version: 1, skills: { ...snapshot.report.skills,
    [skill]: { count: Math.min(maxCount, (previous?.count ?? 0) + 1), recent: [entry, ...(previous?.recent ?? [])].slice(0, recentLimit) },
  } } }
}

export function suggestedLevel(history: SkillHistory | undefined, available: readonly Level[]): Level | null {
  const recent = history?.recent.slice(0, 3)
  if (!recent?.length || !available.length) return null
  const latest = recent[0].level
  const index = available.indexOf(latest)
  if (index < 0) return null
  if (recent.length === 3 && recent.every(({ level, hint, method }) => level === latest && !hint && method !== 'sequence')) {
    return available[index + 1] ?? latest
  }
  if (recent.length > 1 && recent.slice(0, 2).every(({ hint, level }) => hint && level === latest)) {
    return available[index - 1] ?? latest
  }
  return latest
}
