import { useEffect, useLayoutEffect, useRef, type ChangeEvent, type KeyboardEvent } from 'react'
import { Heart } from '../../components/Heart'
import { editingNote, saveNote, setMark, writeNote, type Mark, type TogetherView } from '../../lib/together'
import { dateLong } from '../prayers/parts'

// Under the calendar, once some days are chosen: Together and Special to mark them (or unmark
// them, if they all already are), and, with just one day chosen, its little journal entry.

type Props = {
  /** the chosen days, in order */
  chosen: string[]
  v: TogetherView
  thisYear: string
  onDone: () => void
}

export function DayPanel({ chosen, v, thisYear, onDone }: Props) {
  const one = chosen.length === 1 ? chosen[0] : null
  const all = (m: Mark) => chosen.every((d) => v.entry(d)[m])
  const flip = (m: Mark) => setMark(chosen, m, !all(m))

  return (
    <section className="mt-4 animate-fade-in rounded-[28px] bg-card px-4 pt-3 pb-4 shadow-soft" aria-label="The chosen days">
      <div className="flex items-center justify-between gap-2">
        <h2 className="min-w-0 truncate pl-1 text-[19px] font-medium">
          {one ? dateLong(one, one.slice(0, 4) !== thisYear) : `${chosen.length} days chosen`}
        </h2>
        <button
          type="button"
          onClick={onDone}
          className="h-10 shrink-0 rounded-full bg-page px-4 text-[14px] text-ink-soft transition duration-300 ease-gentle hover:text-ink active:scale-[0.97]"
        >
          Done
        </button>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <MarkButton mark="together" on={all('together')} onClick={() => flip('together')} />
        <MarkButton mark="special" on={all('special')} onClick={() => flip('special')} />
      </div>
      {one ? (
        <Journal key={one} day={one} v={v} />
      ) : (
        <p className="mt-3 text-center text-[13.5px] text-ink-soft">Choose just one day to write about it.</p>
      )}
    </section>
  )
}

/** Together (blue) or Special (a red heart): filled in when every chosen day has it. */
function MarkButton({ mark, on, onClick }: { mark: Mark; on: boolean; onClick: () => void }) {
  const together = mark === 'together'
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`flex h-12 items-center justify-center gap-2 rounded-2xl text-[15px] transition duration-300 ease-gentle active:scale-[0.97] ${
        on ? (together ? 'bg-together-soft text-ink' : 'bg-special-soft text-ink') : 'bg-page text-ink-soft hover:text-ink'
      }`}
      style={on ? { boxShadow: `inset 0 0 0 1.5px var(--color-${together ? 'together' : 'special'})` } : undefined}
    >
      {together ? <span className="h-3 w-3 rounded-full bg-together" aria-hidden="true" /> : <Heart className="text-special" size={14} />}
      {together ? 'Together' : 'Special'}
      {on && (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6.5 12.5l3.6 3.6 7.4-8.2" />
        </svg>
      )}
    </button>
  )
}

/**
 * A day's journal entry: free text, or a list. "- " at the start of a line becomes a bullet
 * point, Enter carries the list on, and Enter on an empty bullet ends it. Saved by itself.
 */
function Journal({ day, v }: { day: string; v: TogetherView }) {
  const text = v.entry(day).note
  const state = v.noteState(day)
  const box = useRef<HTMLTextAreaElement>(null)

  // grows with what's written
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + 2}px`
  }, [text])

  // saved straight away when moving off this day (or leaving the page)
  useEffect(
    () => () => {
      editingNote(day, false)
      saveNote(day)
    },
    [day],
  )

  const changed = (el: HTMLTextAreaElement) => writeNote(day, el.value)

  const onChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget
    const at = el.selectionStart
    // "- " or "* " at the start of a line becomes a bullet point
    if (at === el.selectionEnd && at >= 2 && /(^|\n)[-*] $/.test(el.value.slice(Math.max(0, at - 3), at))) {
      el.setRangeText('• ', at - 2, at, 'end')
    }
    changed(el)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
    const el = e.currentTarget
    const at = el.selectionStart
    if (at !== el.selectionEnd) return
    const start = el.value.lastIndexOf('\n', at - 1) + 1
    const line = el.value.slice(start, at)
    if (!line.startsWith('• ')) return
    e.preventDefault()
    if (line === '• ') el.setRangeText('', start, at, 'end') // an empty bullet ends the list
    else el.setRangeText('\n• ', at, at, 'end')
    changed(el)
  }

  const addBullet = () => {
    const el = box.current
    if (!el) return
    if (document.activeElement !== el) {
      el.focus()
      el.setSelectionRange(el.value.length, el.value.length)
    }
    const at = el.selectionStart
    const lineStart = at === 0 || el.value[at - 1] === '\n'
    el.setRangeText(lineStart ? '• ' : '\n• ', at, el.selectionEnd, 'end')
    changed(el)
  }

  return (
    <div className="mt-4">
      <label htmlFor={`journal-${day}`} className="mb-1.5 block pl-1 text-[14px] text-ink-soft">
        What we did
      </label>
      <textarea
        ref={box}
        id={`journal-${day}`}
        value={text}
        rows={3}
        onChange={onChange}
        onKeyDown={onKeyDown}
        onFocus={() => editingNote(day, true)}
        onBlur={() => {
          editingNote(day, false)
          saveNote(day)
        }}
        placeholder="Write freely, or start a line with - for a list"
        className="block w-full resize-none rounded-2xl border border-line bg-page px-4 py-3 text-[16px] leading-[1.55] text-ink transition-colors duration-200 outline-none placeholder:text-ink-soft/70 focus:border-together"
      />
      <div className="mt-2 flex items-center justify-between gap-3">
        <button
          type="button"
          // keeps the writing where it is (and the keyboard up) while adding the bullet
          onPointerDown={(e) => e.preventDefault()}
          onClick={addBullet}
          className="h-10 rounded-full bg-page px-3.5 text-[14px] text-ink-soft transition duration-300 ease-gentle hover:text-ink active:scale-[0.97]"
        >
          • Add a bullet point
        </button>
        <span className="pr-1 text-[13px] text-ink-soft" role="status">
          {state === 'stuck' ? 'Not saved yet, trying again…' : state === 'saving' ? 'Saving…' : text.trim() ? 'Saved' : ''}
        </span>
      </div>
    </div>
  )
}
