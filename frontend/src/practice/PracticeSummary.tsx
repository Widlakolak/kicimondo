import { useEffect, useRef, useState } from 'react'
import { levels } from '../content/handwriting'
import { practiceSkills } from '../content/practice'
import { suggestedLevel, type PracticeSnapshot } from '../core/practiceHistory'
import { pl } from '../i18n/pl'
import type { PracticeAccess } from './PracticeArea'

export function PracticeSummary({ access, onExit }: { access: PracticeAccess; onExit: () => void }) {
  const { store, generation } = access
  const [snapshot, setSnapshot] = useState<PracticeSnapshot | null>(null)
  const [unavailable, setUnavailable] = useState(false)
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [notice, setNotice] = useState('')
  const [showExport, setShowExport] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const text = pl.practice

  useEffect(() => {
    let mounted = true
    void store.readPractice(generation).then((value) => {
      if (mounted) setSnapshot(value)
    }, () => {
      if (mounted) setUnavailable(true)
    })
    return () => { mounted = false }
  }, [store, generation])

  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => { element.close() }
  }, [])

  const serialized = snapshot ? JSON.stringify(snapshot.report, null, 2) : ''
  const entries = practiceSkills.filter((skill) => snapshot?.report.skills[skill])

  function download() {
    const href = URL.createObjectURL(new Blob([serialized + '\n'], { type: 'application/json' }))
    const anchor = document.createElement('a')
    anchor.href = href
    anchor.download = 'kocie-zeszyty.json'
    dialog.current?.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(href), 1000)
  }

  async function clear() {
    if (!snapshot || busy) return
    setBusy(true)
    try {
      setSnapshot(await store.clearPractice(generation, snapshot.revision))
      setNotice(text.cleared)
      setShowExport(false)
    } catch {
      setUnavailable(true)
      setSnapshot(null)
    } finally {
      setBusy(false)
      setConfirm(false)
    }
  }

  return <dialog className="practice-summary quest-dialog" ref={dialog} aria-labelledby="practice-summary-title"
    onCancel={(event) => {
      event.preventDefault()
      if (busy) return
      if (confirm) setConfirm(false)
      else onExit()
    }}>
    <h2 id="practice-summary-title">{text.summary}</h2>
    <p>{text.summaryNote}</p>
    {unavailable && <p role="status">{text.unavailable}</p>}
    {snapshot && !entries.length && <p>{text.summaryEmpty}</p>}
    {!!entries.length && <table>
      <thead><tr><th scope="col">{text.skill}</th><th scope="col">{text.sessions}</th>
        <th scope="col">{text.recent}</th><th scope="col">{text.suggestion}</th></tr></thead>
      <tbody>{entries.map((skill) => {
        const history = snapshot!.report.skills[skill]!
        const available = skill === 'matching' || skill === 'ordering' ? [levels[0]] : levels
        const proposed = suggestedLevel(history, available)
        return <tr key={skill}>
          <th scope="row">{text.categories[skill]}</th>
          <td>{history.count}</td>
          <td>{history.recent.map(({ level, method, hint }) =>
            [text.levels[level], text.methods[method], hint ? text.withHint : ''].filter(Boolean).join(' · ')).join(', ')}</td>
          <td>{proposed ? text.levels[proposed] : '—'}</td>
        </tr>
      })}</tbody>
    </table>}
    {notice && <p role="status">{notice}</p>}
    {showExport && <textarea aria-label={text.exportText} readOnly value={serialized}
      onFocus={(event) => event.currentTarget.select()} />}
    {confirm ? <div className="practice-clear">
      <strong>{text.confirmClear}</strong>
      <p>{text.clearNote}</p>
      <div className="practice-nav">
        <button className="secondary" type="button" disabled={busy} onClick={() => setConfirm(false)}>{pl.cancel}</button>
        <button className="primary" type="button" disabled={busy} onClick={() => { void clear() }}>{text.clear}</button>
      </div>
    </div> : <div className="practice-nav">
      <button className="secondary" type="button" onClick={onExit}>{text.back}</button>
      {snapshot && <>
        <button className="secondary" type="button" onClick={download}>{text.export}</button>
        <button className="secondary" type="button" aria-pressed={showExport}
          onClick={() => setShowExport(!showExport)}>{text.exportText}</button>
        <button className="secondary" type="button" disabled={!entries.length} onClick={() => setConfirm(true)}>{text.clear}</button>
      </>}
    </div>}
  </dialog>
}
