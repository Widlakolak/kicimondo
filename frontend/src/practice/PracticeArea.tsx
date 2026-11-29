import { useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react'
import { Challenge, type ActivityDefinition } from '../challenges/Challenge'
import { levels, type Handwriting, type Level } from '../content/handwriting'
import { completedPractice, practiceSkills, standalonePractice, type PracticeCategory, type PracticeItem } from '../content/practice'
import { challengeAttempt, type EducationalPack } from '../content/remote/pack'
import { suggestedLevel, type PracticeMethod, type PracticeSnapshot } from '../core/practiceHistory'
import { GameButton } from '../platform/GameButton'
import { pl } from '../i18n/pl'
import { RotateDevice } from '../platform/RotateDevice'
import type { PracticeStore } from '../storage/saveRepository'
import './practice.css'

type Session = {
  intent: 'practice'
  token: number
  item: PracticeItem
  definition: ActivityDefinition
  finished: boolean
  ticket: Promise<PracticeSnapshot | null>
}

const pageSize = 6
const categories = [...practiceSkills, 'completed'] as const
const icons: Record<PracticeCategory, string> = {
  patterns: 'M3 17C6 17 6 7 9 7s3 10 6 10 3-10 6-10',
  digits: 'M8 7l3-3v16M7 20h9',
  letters: 'M4 20 12 4l8 16M7 14h10',
  numbers: 'M12 3v8M8 7h8M4 17h7m4-2h5m-5 4h5',
  matching: 'M3 5h7v7H3zM14 13h7v7h-7zM9 14l5-5',
  ordering: 'M4 19h4v-5H4zm6 0h4V9h-4zm6 0h4V4h-4z',
  completed: 'M4 3h16v18H4zM7 12l3 3 7-7',
}

function Icon({ category }: { category: PracticeCategory }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[category]} fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

function Preview({ exercise }: { exercise: Handwriting }) {
  const { width, height } = exercise.guide.bounds
  return <svg viewBox={`0 0 ${width * 100} ${height * 100}`} aria-hidden="true">
    {exercise.guide.strokes.map((path, index) => <polyline key={index}
      points={path.map(({ x, y }) => `${x * 100},${y * 100}`).join(' ')}
      fill="none" stroke="currentColor" strokeWidth={exercise.kind === 'patterns' ? 4.5 : 5.5} strokeLinecap="round" strokeLinejoin="round" />)}
  </svg>
}

function definitionFor(item: PracticeItem, pack: EducationalPack | null): ActivityDefinition {
  if (item.origin === 'quest') return challengeAttempt(item.challenge, pack)
  return item.origin === 'bundled' ? item.definition : { type: 'HANDWRITING', guide: item.exercise.guide }
}

export type PracticeAccess = { store: PracticeStore; generation: number }

export function PracticeArea({ completed, initialQuest, pack, portrait, nativeActive, access, backRef, onExit }: {
  completed: readonly string[]
  initialQuest?: string
  pack: EducationalPack | null
  portrait: boolean
  nativeActive: boolean
  access: PracticeAccess
  backRef: RefObject<(() => void) | null>
  onExit: () => void
}) {
  const replays = completedPractice(completed)
  const first = replays.find(({ id }) => id === initialQuest)
  const [category, setCategory] = useState<PracticeCategory | null>(first ? 'completed' : null)
  const [level, setLevel] = useState<Level>('easy')
  const [page, setPage] = useState(0)
  const [session, setSession] = useState<Session | null>(null)
  const [summary, setSummary] = useState<PracticeSnapshot | null>(null)
  const active = useRef<Session | null>(null)
  const ticket = useRef<Promise<PracticeSnapshot | null>>(Promise.resolve(null))
  const token = useRef(0)
  const heading = useRef<HTMLHeadingElement>(null)
  const { store, generation } = access

  function choose(item: PracticeItem) {
    const session: Session = { intent: 'practice', token: ++token.current, item,
      definition: definitionFor(item, pack), finished: false, ticket: ticket.current }
    active.current = session
    setSession(session)
  }

  const enter = useEffectEvent(() => { if (first) choose(first) })
  useEffect(() => {
    let mounted = true
    const snapshot = store.readPractice(generation).catch(() => null)
    ticket.current = snapshot
    void snapshot.then((value) => { if (mounted) setSummary(value) })
    enter()
    return () => { mounted = false; active.current = null }
  }, [store, generation])

  function back() {
    if (session) {
      active.current = null
      setSession(null)
      if (initialQuest) onExit()
    } else if (category) {
      setCategory(null)
      setPage(0)
    } else onExit()
  }
  const onBack = useEffectEvent(back)
  useEffect(() => {
    backRef.current = () => onBack()
    return () => { backRef.current = null }
  }, [backRef])
  useEffect(() => { heading.current?.focus() }, [category, session?.token, session?.finished])

  function finish(token: number, method: PracticeMethod, hint: boolean) {
    const current = active.current
    if (current?.token !== token || current.finished) return
    const finished = { ...current, finished: true }
    active.current = finished
    setSession(finished)
    void current.ticket.then(async (snapshot) => {
      if (!snapshot) return
      try {
        const next = await store.recordPractice(generation, snapshot.revision,
          { skill: current.item.skill, level: current.item.level, method, hint })
        setSummary(next)
      } catch {
        // A stale report never blocks an exercise or repopulates cleared history.
        const read = store.readPractice(generation).catch(() => null)
        ticket.current = read
        setSummary(await read)
      }
    })
  }

  const categoryItems = category === 'completed' ? replays : standalonePractice.filter(({ skill }) => skill === category)
  const availableLevels = levels.filter((choice) => categoryItems.some((item) => item.level === choice))
  const visibleLevel = availableLevels.includes(level) ? level : availableLevels[0]
  const filtered = category === 'completed' ? categoryItems : categoryItems.filter((item) => item.level === visibleLevel)
  const pages = Math.ceil(filtered.length / pageSize)
  const shownPage = Math.min(page, Math.max(0, pages - 1))
  const visible = filtered.slice(shownPage * pageSize, (shownPage + 1) * pageSize)
  const suggestion = category && category !== 'completed'
    ? suggestedLevel(summary?.report.skills[category], availableLevels) : null
  const next = session && filtered[filtered.findIndex(({ id }) => id === session.item.id) + 1]
  const tracing = session?.definition.type === 'TRACE_PATH' || session?.definition.type === 'HANDWRITING'
  const text = pl.practice
  const title = session ? (session.finished ? pl.questComplete : session.item.label)
    : category ? text.categories[category] : text.title

  return <div className={`practice-area${portrait ? ' practice-portrait' : ''}`}>
    <h2 id="interaction-title" tabIndex={-1} ref={heading}>{title}</h2>
    {portrait && <div className="rotate-dialog" role="status"><RotateDevice />
      <GameButton className="secondary" onActivate={() => back()}>{text.back}</GameButton>
    </div>}
    <div className="practice-landscape">
      {!category && <div className="practice-categories" aria-label={text.title}>
        {categories.map((key) => <GameButton className="practice-card" key={key} onActivate={() => {
          setCategory(key)
          setLevel('easy')
          setPage(0)
        }}><Icon category={key} /><span>{text.categories[key]}</span></GameButton>)}
      </div>}
      {category && !session && <>
        {category !== 'completed' && availableLevels.length > 1 && <div className="practice-levels" role="group" aria-label={text.level}>
          {availableLevels.map((choice) => <GameButton className={choice === visibleLevel ? 'primary' : 'secondary'} key={choice}
            aria-pressed={choice === visibleLevel} onActivate={() => {
              setLevel(choice)
              setPage(0)
            }}>{text.levels[choice]}</GameButton>)}
          {suggestion && suggestion !== visibleLevel && <span>{text.suggest(text.levels[suggestion])}</span>}
        </div>}
        {visible.length ? <div className="practice-items">
          {visible.map((item) => <GameButton className="practice-card" key={item.id} onActivate={() => choose(item)}>
            {item.origin === 'handwriting' ? <Preview exercise={item.exercise} /> : <Icon category={item.skill} />}
            <span>{item.label}</span>
          </GameButton>)}
        </div> : <p>{category === 'completed' ? text.completedEmpty : text.noLevel}</p>}
      </>}
      {session && !session.finished && <Challenge key={session.token} definition={session.definition} busy={false}
        suspended={portrait || !nativeActive} onExit={tracing ? () => back() : undefined}
        onComplete={(method, hinted) => finish(session.token, method, hinted)} />}
      {session?.finished && <div className="practice-success">
        <Icon category={session.item.skill} />
        <p>{session.item.label}</p>
        <div className="practice-nav">
          <GameButton className="primary" onActivate={() => choose(session.item)}>{text.again}</GameButton>
          {next && <GameButton className="secondary" onActivate={() => choose(next)}>{text.next}</GameButton>}
          <GameButton className="secondary" onActivate={() => back()}>{text.back}</GameButton>
        </div>
      </div>}
      {!session?.finished && !(session && tracing) && <div className="practice-nav practice-footer">
        <GameButton className="secondary" onActivate={() => back()}>{text.back}</GameButton>
        {!session && pages > 1 && <>
          <GameButton className="secondary" disabled={shownPage === 0} aria-label={text.previousPage}
            onActivate={() => setPage(shownPage - 1)}>←</GameButton>
          <span aria-live="polite">{text.page(shownPage + 1, pages)}</span>
          <GameButton className="secondary" disabled={shownPage + 1 >= pages} aria-label={text.nextPage}
            onActivate={() => setPage(shownPage + 1)}>→</GameButton>
        </>}
      </div>}
    </div>
  </div>
}
