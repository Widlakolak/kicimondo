import { useRef } from 'react'
import type { Challenge as Definition, PictureId } from '../content/pack'
import { MatchPairs } from './MatchPairs'
import { MathChoice } from './MathChoice'
import { SortOrder } from './SortOrder'
import { worldGuide, type StrokeGuide } from '../core/trace'
import { pl } from '../i18n/pl'
import type { PracticeMethod } from '../core/practiceHistory'
import { TraceChallenge } from './TraceChallenge'

export type ActivityDefinition = Definition | { type: 'HANDWRITING'; guide: StrokeGuide }

export function Challenge({ definition, busy, suspended, speaker, learningOnly, onComplete, onExit }: {
  definition: ActivityDefinition
  busy: boolean
  suspended?: boolean
  learningOnly?: boolean
  speaker?: { portrait: PictureId; question: string }
  onExit?: () => void
  onComplete: (method: PracticeMethod, usedHint: boolean) => void
}) {
  const hinted = useRef(false)
  const props = { busy, onComplete: () => onComplete('activity', hinted.current), onHint: () => { hinted.current = true } }
  const trace = { busy, suspended, learningOnly, onExit, onComplete }
  switch (definition.type) {
    case 'TRACE_PATH': return <TraceChallenge guide={worldGuide(definition)}
      instructions={pl.trace.follow} hintText={pl.challenges[definition.text].hint} targets={definition.targets.length} {...trace} />
    case 'HANDWRITING': return <TraceChallenge guide={definition.guide}
      instructions={definition.guide.strokes.length > 1 ? pl.trace.write : pl.trace.follow}
      hintText={pl.trace.demo} notebook targets={definition.guide.strokes.length > 1 ? definition.guide.strokes.length : 5} {...trace} />
    case 'MATH_CHOICE': return <MathChoice challenge={definition} {...props} />
    case 'SORT_ORDER': return <SortOrder challenge={definition} {...props} />
    case 'MATCH_PAIRS': return <MatchPairs challenge={definition} speaker={speaker} {...props} />
  }
}
