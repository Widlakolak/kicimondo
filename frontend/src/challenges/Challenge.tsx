import type { Challenge as Definition } from '../content/pack'
import { MatchPairs } from './MatchPairs'
import { MathChoice } from './MathChoice'
import { SortOrder } from './SortOrder'
import { worldGuide, type StrokeGuide } from '../core/trace'
import { pl } from '../i18n/pl'
import { TraceChallenge, type PracticeMethod } from './TraceChallenge'

export type ActivityDefinition = Definition | { type: 'HANDWRITING'; guide: StrokeGuide }

export function Challenge({ definition, busy, suspended, onComplete, onExit }: {
  definition: ActivityDefinition
  busy: boolean
  suspended?: boolean
  onExit?: () => void
  onComplete: (method: PracticeMethod, usedHint: boolean) => void
}) {
  const props = { busy, onComplete: () => onComplete('activity', false) }
  const trace = { busy, suspended, onExit, onComplete }
  switch (definition.type) {
    case 'TRACE_PATH': return <TraceChallenge guide={worldGuide(definition)}
      instructions={pl.trace.follow} hintText={pl.challenges[definition.text].hint} targets={definition.targets.length} {...trace} />
    case 'HANDWRITING': return <TraceChallenge guide={definition.guide}
      instructions={definition.guide.strokes.length > 1 ? pl.trace.write : pl.trace.follow}
      hintText={pl.trace.demo} targets={Math.max(5, definition.guide.strokes.length)} {...trace} />
    case 'MATH_CHOICE': return <MathChoice challenge={definition} {...props} />
    case 'SORT_ORDER': return <SortOrder challenge={definition} {...props} />
    case 'MATCH_PAIRS': return <MatchPairs challenge={definition} {...props} />
  }
}
