import { useEffect, useRef, useState, type PointerEvent } from 'react'
import type { PracticeMethod } from '../core/practiceHistory'
import type { Point } from '../core/room'
import { advanceSequence, drawingPoint, TraceAttempt, type StrokeGuide, type TraceMode } from '../core/trace'
import { GameButton } from '../platform/GameButton'
import { pl } from '../i18n/pl'
import './tracing.css'

const polyline = (points: readonly Point[]) =>
  points.map(({ x, y }) => `${x * 100},${y * 100}`).join(' ')

const toolPaths = {
  hint: 'M9.1 8.4a3 3 0 0 1 5.8 1c0 2-3 2.2-3 4.1m.1 3.5h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  retry: 'M4 5v5h5m-5 0a8 8 0 1 1 1.4 7.2',
  sequence: 'M4 9l3-3v11m-3 0h6m3-8a3.5 3.5 0 1 1 6.1 2.4L13 17h8',
  pencil: 'm4 16-1 5 5-1L20 8l-4-4L4 16Zm9-9 4 4M4 16l4 4',
}

function TraceIcon({ tool }: { tool: keyof typeof toolPaths }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={toolPaths[tool]} /></svg>
}

export function TraceChallenge({ guide, instructions, hintText, targets, busy, notebook = false, suspended = false, learningOnly, onComplete, onExit }: {
  guide: StrokeGuide
  instructions: string
  hintText: string
  targets: number
  notebook?: boolean
  busy: boolean
  suspended?: boolean
  learningOnly?: boolean
  onComplete: (method: PracticeMethod, usedHint: boolean) => void
  onExit?: () => void
}) {
  const [mode, setMode] = useState<TraceMode>('learn')
  const [alternative, setAlternative] = useState(false)
  const [revision, setRevision] = useState(0)
  const [attempt, setAttempt] = useState(() => new TraceAttempt(guide))
  const [view, setView] = useState(() => attempt.view())
  const [sequence, setSequence] = useState(0)
  const [orderError, setOrderError] = useState(false)
  const [hint, setHint] = useState(false)
  const [demo, setDemo] = useState(0)
  const usedHint = useRef(false)
  const awarded = useRef(false)
  const captured = useRef<number | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const guideRef = useRef<SVGPolylineElement>(null)
  const demoDot = useRef<SVGCircleElement>(null)
  const inkPaths = useRef<SVGPathElement[]>([])
  const ink = useRef<string[][]>([])
  const lastInk = useRef<Point | null>(null)
  const labels = pl.trace
  const stroke = view.stroke
  const start = attempt.samples[0]
  const end = attempt.samples[attempt.samples.length - 1]
  const arrowAt = Math.min(attempt.samples.length - 1, 15)
  const arrow = attempt.samples[arrowAt]
  const from = attempt.samples[arrowAt - 1]
  const angle = Math.atan2(arrow.y - from.y, arrow.x - from.x) * 180 / Math.PI
  const closedStroke = Math.hypot(start.x - end.x, start.y - end.y) < .075
  const checkpoint = attempt.samples[view.index]
  const box = guide.bounds
  const feedback = alternative
    ? (orderError ? labels.orderError : sequence > 0 && sequence < targets && labels.nextTarget(sequence + 1))
    : view.feedback && labels[view.feedback]
  const caption = hint ? (alternative ? labels.sequenceHint : hintText) :
    feedback || (alternative ? labels.sequence : instructions)
  const inputLabel = alternative ? labels.tracing : labels.alternative

  function award(method: PracticeMethod) {
    if (awarded.current) return
    awarded.current = true
    onComplete(method, usedHint.current)
  }

  function release() {
    const id = captured.current
    captured.current = null
    if (id !== null && svgRef.current?.hasPointerCapture(id)) svgRef.current.releasePointerCapture(id)
  }

  useEffect(() => {
    const cancel = () => {
      if (captured.current === null) return
      attempt.cancel()
      release()
      setView(attempt.view())
    }
    const visibility = () => { if (document.hidden) cancel() }
    if (suspended) cancel()
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', cancel)
    window.addEventListener('blur', cancel)
    window.addEventListener('resize', cancel)
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', cancel)
      window.removeEventListener('blur', cancel)
      window.removeEventListener('resize', cancel)
    }
  }, [attempt, suspended])

  useEffect(() => {
    const line = guideRef.current
    const dot = demoDot.current
    if (!demo || !line || !dot || suspended) return
    const length = line.getTotalLength()
    const duration = Math.max(1800, length * 22)
    let initial: number | undefined
    let id: number
    const draw = (time: number) => {
      initial ??= time
      const fraction = Math.min(1, (time - initial) / duration)
      const { x, y } = line.getPointAtLength(length * fraction)
      dot.setAttribute('cx', String(x))
      dot.setAttribute('cy', String(y))
      dot.style.visibility = 'visible'
      if (fraction < 1 && !document.hidden) id = requestAnimationFrame(draw)
    }
    id = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(id)
      dot.style.visibility = 'hidden'
    }
  }, [demo, stroke, suspended])

  function point(event: { clientX: number; clientY: number }, svg: SVGSVGElement) {
    const matrix = svg.getScreenCTM()
    if (!matrix) return drawingPoint({ x: event.clientX, y: event.clientY }, svg.getBoundingClientRect(), box)
    const client = svg.createSVGPoint()
    client.x = event.clientX
    client.y = event.clientY
    const mapped = client.matrixTransform(matrix.inverse())
    return { x: mapped.x / 100, y: mapped.y / 100 }
  }

  function draw(sample: Point, segmentStart: boolean) {
    const last = lastInk.current
    if (!segmentStart && last && Math.hypot(sample.x - last.x, sample.y - last.y) < .012) return
    const commands = ink.current[stroke] ?? (ink.current[stroke] = [])
    commands.push(`${segmentStart ? 'M' : 'L'}${Math.round(sample.x * 1000) / 10} ${Math.round(sample.y * 1000) / 10}`)
    if (commands.length > 900) {
      commands.splice(0, 100)
      commands[0] = 'M' + commands[0].slice(1)
    }
    lastInk.current = sample
  }

  function clearInk() {
    ink.current = []
    lastInk.current = null
    for (const path of inkPaths.current) path?.removeAttribute('d')
  }

  function reset(next = mode) {
    if (awarded.current) return
    release()
    clearInk()
    const fresh = new TraceAttempt(guide, next)
    setMode(next)
    setAttempt(fresh)
    setView(fresh.view())
    setSequence(0)
    setOrderError(false)
    setHint(false)
    setDemo(0)
    setRevision(revision + 1)
  }

  function update(event: PointerEvent<SVGSVGElement>, finishing = false) {
    const id = event.pointerId
    const svg = event.currentTarget
    if (suspended || !attempt.owns(id) || !svg.hasPointerCapture(id)) return
    const native = event.nativeEvent
    const coalesced = finishing ? [] : native.getCoalescedEvents?.() ?? []
    let complete = false
    for (const sample of coalesced.length ? coalesced : [native]) {
      const position = point(sample, svg)
      complete = finishing ? attempt.finish(id, position, draw) : attempt.move(id, position, draw)
      if (!attempt.owns(id)) break
    }
    const next = attempt.view()
    if (next.feedback === 'retryPrompt') clearInk()
    else if (ink.current[stroke]) inkPaths.current[stroke]?.setAttribute('d', ink.current[stroke].join(' '))
    if (!attempt.owns(id)) release()
    if (next.stroke !== stroke) setDemo(0)
    if (next.index !== view.index || next.stroke !== stroke || next.feedback !== view.feedback || next.complete) setView(next)
    if (complete) award('drawing')
  }

  const changeMode = (next: TraceMode) => { if (next !== mode) reset(next) }

  return (
    <div className={alternative ? 'trace-sheet trace-sequence' : 'trace-sheet'}>
      <div className="trace-caption">
        <p id="interaction-body" role="status" className={feedback || hint ? 'trace-feedback' : undefined}>{caption}</p>
        {!alternative && guide.strokes.length > 1 && <span className="trace-stroke-count">{labels.stroke(stroke + 1, guide.strokes.length)}</span>}
      </div>
      {alternative ? (
        <div className={notebook ? 'sequence notebook-sequence' : 'sequence'} role="group" aria-label={labels.targets}>
          {Array.from({ length: targets }, (_, index) => (
            <GameButton key={index} className={index < sequence ? 'primary' : 'secondary'}
              aria-label={labels.target(index + 1)} disabled={busy || suspended || index < sequence}
              onActivate={() => {
                if (suspended || document.hidden) return
                setHint(false)
                const next = advanceSequence(sequence, index)
                setOrderError(next === sequence)
                setSequence(next)
                if (next === targets) award('sequence')
              }}>
              {notebook && <svg aria-hidden="true" viewBox={`${box.x * 100} ${box.y * 100} ${box.width * 100} ${box.height * 100}`}>
                <polyline points={polyline(guide.strokes.length > 1 ? guide.strokes[index] : attempt.samples.slice(
                  Math.floor(index * (attempt.samples.length - 1) / targets),
                  Math.floor((index + 1) * (attempt.samples.length - 1) / targets) + 1))}
                  fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>}
              {index + 1}
            </GameButton>
          ))}
        </div>
      ) : (
        <div className="trace-board">
          <svg key={revision} ref={svgRef} viewBox={`${box.x * 100} ${box.y * 100} ${box.width * 100} ${box.height * 100}`}
            role="img" aria-label={labels.board} data-progress={view.index} data-stroke={stroke + 1}
            onPointerDown={(event) => {
              if (busy || suspended || event.button !== 0 || !event.isPrimary) return
              setHint(false)
              setDemo(0)
              const sample = point(event, event.currentTarget)
              if (attempt.begin(event.pointerId, sample)) {
                event.currentTarget.setPointerCapture(event.pointerId)
                captured.current = event.pointerId
                draw(sample, true)
              }
              setView(attempt.view())
            }}
            onPointerMove={update}
            onPointerUp={(event) => update(event, true)}
            onPointerCancel={(event) => {
              if (!attempt.owns(event.pointerId)) return
              attempt.cancel(event.pointerId)
              release()
              setView(attempt.view())
            }}
            onLostPointerCapture={(event) => {
              if (!attempt.owns(event.pointerId)) return
              attempt.cancel(event.pointerId)
              captured.current = null
              setView(attempt.view())
            }}>
            {guide.strokes.map((path, index) => (
              <g key={index}>
                {index === stroke && <polyline className="trace-corridor" points={polyline(path)} strokeWidth={attempt.tolerance * 200} />}
                <polyline ref={index === stroke ? guideRef : null}
                  className={index === stroke ? 'trace-guide' : index < stroke ? 'trace-done' : 'trace-upcoming'} points={polyline(path)} />
                <path ref={(element) => { if (element) inkPaths.current[index] = element }} className="trace-ink" />
              </g>
            ))}
            {view.index > 0 && <polyline className="trace-progress" points={polyline(attempt.samples.slice(0, view.index + 1))} />}
            {!closedStroke && <circle className="trace-end" cx={end.x * 100} cy={end.y * 100} r="2.7" />}
            <path className="trace-arrow" d="M-2.4,-1.9 2,0 -2.4,1.9z"
              transform={`translate(${arrow.x * 100} ${arrow.y * 100}) rotate(${angle})`} />
            <circle className="trace-start" cx={start.x * 100} cy={start.y * 100} r="3.2" />
            {guide.strokes.length === 1 ? <>
              <text x={start.x * 100} y={start.y * 100 + 8}>{labels.startLabel}</text>
              {!closedStroke && <text x={end.x * 100} y={end.y * 100 + 8}>{labels.endLabel}</text>}
            </> : <text className="trace-stroke-number" x={start.x * 100} y={start.y * 100 + 1.5}>{stroke + 1}</text>}
            {view.index > 0 && <circle className="trace-checkpoint" cx={checkpoint.x * 100} cy={checkpoint.y * 100} r="2" />}
            <circle className="trace-demo" ref={demoDot} r="2.5" />
          </svg>
        </div>
      )}
      <div className="trace-tools">
        {!alternative && !learningOnly && <>
          <GameButton className={mode === 'learn' ? 'primary' : 'secondary'} aria-pressed={mode === 'learn'} disabled={busy}
            onActivate={() => changeMode('learn')}>{labels.learn}</GameButton>
          <GameButton className={mode === 'strict' ? 'primary' : 'secondary'} aria-pressed={mode === 'strict'} disabled={busy}
            onActivate={() => changeMode('strict')}>{labels.strict}</GameButton>
        </>}
        <GameButton className="secondary trace-icon" aria-label={labels.hint} title={labels.hint}
          aria-pressed={hint} disabled={busy} onActivate={() => {
          setHint(!hint)
          usedHint.current = true
          if (!alternative) setDemo(hint ? 0 : demo + 1)
        }}><TraceIcon tool="hint" /></GameButton>
        <GameButton className="secondary trace-icon" aria-label={labels.retry} title={labels.retry} disabled={busy}
          onActivate={() => reset()}><TraceIcon tool="retry" /></GameButton>
        <GameButton className="secondary trace-icon" aria-label={inputLabel} title={inputLabel} disabled={busy} onActivate={() => {
          reset()
          setAlternative(!alternative)
        }}><TraceIcon tool={alternative ? 'pencil' : 'sequence'} /></GameButton>
        {onExit && <GameButton className="secondary trace-exit" disabled={busy} onActivate={onExit}>{pl.cancel}</GameButton>}
      </div>
    </div>
  )
}
