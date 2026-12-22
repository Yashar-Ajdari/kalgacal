import { useSyncExternalStore } from 'react'
import { supabase } from './supabase'

// Our "together" calendar: the days we were together, the extra special ones, and a little
// journal entry for any day. Stored in the `together_days` table
// (supabase/migrations/005_together_days.sql): one row for each day with something on it,
// shared, so we can both see and change all of it.
//
// It's all fetched at once (it's small: one row a day at most), fetched again whenever the app
// comes back to the front, and changes from the other one of us arrive live while it's open.
// Changes show straight away and are saved in the background: marks at once, journal writing
// a moment after typing stops (and whenever you leave the page).

export type Entry = { together: boolean; special: boolean; note: string }
export type Mark = 'together' | 'special'
/** How a day's journal entry is doing: saved, on its way, or not saved yet (trying again). */
export type NoteState = 'saved' | 'saving' | 'stuck'

type Row = Entry & { day: string; updated_by?: string | null }
type Field = keyof Entry

const EMPTY: Entry = { together: false, special: false, note: '' }
const NOTE_PAUSE_MS = 800
const RETRY_MS = 5000

let me: string | null = null
/** setup = the table isn't in Supabase yet */
let status: 'loading' | 'ready' | 'error' | 'setup' = 'loading'
let fetching = false
let saveFailedAt = 0
const days = new Map<string, Entry>()

// Changes made here that Supabase doesn't have yet, so a fetch or a live update can't undo
// them: "2027-03-12|together" → how many saves of it are still on their way.
const pending = new Map<string, number>()
/** journal entries being typed (day → the timer that saves them once typing stops) */
const typing = new Map<string, number>()
/** journal entries that couldn't be saved; tried again every few seconds */
const stuck = new Set<string>()
/** the day whose journal is being written in right now (kept as typed, whatever arrives) */
let editing: string | null = null
// saves go one at a time, in order
let chain: Promise<void> = Promise.resolve()

let version = 0
const listeners = new Set<() => void>()
function emit() {
  version++
  for (const l of listeners) l()
}

const get = (day: string) => days.get(day) ?? EMPTY
const put = (day: string, change: Partial<Entry>) => days.set(day, { ...get(day), ...change })

/** Whether something done here is still waiting to be saved for this day's field. */
function held(day: string, f: Field) {
  if (pending.has(`${day}|${f}`)) return true
  return f === 'note' && (typing.has(day) || stuck.has(day) || editing === day)
}

/** Take what Supabase has for a day, except what's been changed here and isn't saved yet. */
function merge(day: string, row: Entry | null) {
  const cur = get(day)
  const next = row ?? EMPTY
  days.set(day, {
    together: held(day, 'together') ? cur.together : next.together,
    special: held(day, 'special') ? cur.special : next.special,
    note: held(day, 'note') ? cur.note : next.note,
  })
}

/* ---- keeping up with Supabase ----------------------------------------------------------- */

let started = false
let channel: ReturnType<typeof supabase.channel> | null = null

function start() {
  if (started) return
  started = true
  // (Supabase asks for nothing else to be awaited inside this callback, hence the timeout.)
  supabase.auth.onAuthStateChange((_event, session) => {
    const id = session?.user.id ?? null
    window.setTimeout(() => setMe(id), 0)
  })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void load()
    else flushNotes()
  })
  window.addEventListener('pagehide', flushNotes)
}

function setMe(id: string | null) {
  if (id === me) return
  me = id
  days.clear()
  pending.clear()
  for (const t of typing.values()) window.clearTimeout(t)
  typing.clear()
  stuck.clear()
  status = 'loading'
  if (channel) {
    void supabase.removeChannel(channel)
    channel = null
  }
  if (id) {
    listen()
    void load()
  }
  emit()
}

/** Changes the other one of us makes, live. (Our own are already showing here.) */
function listen() {
  channel = supabase
    .channel('together_days')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'together_days' }, (payload) => {
      if (payload.eventType === 'DELETE') {
        const day = (payload.old as Partial<Row>).day
        if (day) merge(day, null)
      } else {
        const r = payload.new as Row
        if (!r.day || (r.updated_by && r.updated_by === me)) return
        merge(r.day, { together: !!r.together, special: !!r.special, note: r.note ?? '' })
      }
      emit()
    })
    .subscribe()
}

/** Every day with something on it (asking again until we have it all: there's a cap per answer). */
async function fetchAll() {
  const rows: Row[] = []
  for (;;) {
    const { data, error } = await supabase
      .from('together_days')
      .select('day, together, special, note')
      .order('day')
      .range(rows.length, rows.length + 999)
    if (error) throw error
    rows.push(...((data ?? []) as Row[]))
    if (!data || data.length < 1000) return rows
  }
}

const notSetUp = (e: unknown) => {
  const err = e as { code?: string; message?: string }
  return err?.code === 'PGRST205' || err?.code === '42P01' || /does not exist|schema cache/i.test(err?.message ?? '')
}

async function load() {
  if (!me || fetching) return
  fetching = true
  const who = me
  try {
    const rows = await fetchAll()
    if (who !== me) return
    const fresh = new Map(rows.map((r) => [r.day, r]))
    for (const day of new Set([...days.keys(), ...fresh.keys()])) merge(day, fresh.get(day) ?? null)
    status = 'ready'
  } catch (e) {
    if (who !== me) return
    // keep showing what we had; only a first load counts as failed
    if (notSetUp(e)) status = 'setup'
    else if (status !== 'ready') status = 'error'
  } finally {
    fetching = false
    emit()
  }
}

/** Try fetching again (the "Try again" button). */
export function retryTogether() {
  if (status !== 'ready') status = 'loading'
  emit()
  void load()
}

/** Save some days' fields, one save at a time; `done` hears whether it worked. */
function save(rows: Partial<Row>[], f: Field, done: (ok: boolean) => void) {
  const keys = rows.map((r) => `${r.day}|${f}`)
  for (const k of keys) pending.set(k, (pending.get(k) ?? 0) + 1)
  const who = me
  chain = chain.then(async () => {
    let ok = false
    try {
      const { error } = await supabase.from('together_days').upsert(rows, { onConflict: 'day' })
      ok = !error
    } catch {
      ok = false
    }
    for (const k of keys) {
      const n = (pending.get(k) ?? 1) - 1
      if (n > 0) pending.set(k, n)
      else pending.delete(k)
    }
    if (who !== me) return
    done(ok)
    emit()
  })
}

/* ---- changing it ------------------------------------------------------------------------ */

/** Mark (or unmark) some days as together, or extra special. Shows at once; saved in the background. */
export function setMark(list: string[], mark: Mark, on: boolean) {
  if (!me || !list.length) return
  const set = (v: boolean): Partial<Entry> => (mark === 'together' ? { together: v } : { special: v })
  const before = new Map(list.map((d) => [d, get(d)[mark]]))
  for (const d of list) put(d, set(on))
  emit()
  save(
    list.map((day) => ({ day, ...set(on) })),
    mark,
    (ok) => {
      if (ok) return
      // didn't save: put back the days nothing newer is on its way for, and check what's there
      for (const d of list) if (!pending.has(`${d}|${mark}`)) put(d, set(before.get(d)!))
      saveFailedAt = Date.now()
      void load()
    },
  )
}

/** Change a day's journal entry. Shows at once; saved once typing stops for a moment. */
export function writeNote(day: string, note: string) {
  if (!me) return
  put(day, { note })
  window.clearTimeout(typing.get(day))
  typing.set(
    day,
    window.setTimeout(() => saveNote(day), NOTE_PAUSE_MS),
  )
  emit()
}

/** Save a day's journal entry now, if it has changes waiting. */
export function saveNote(day: string) {
  const t = typing.get(day)
  if (t === undefined && !stuck.has(day)) return
  window.clearTimeout(t)
  typing.delete(day)
  save([{ day, note: get(day).note }], 'note', (ok) => {
    if (ok) {
      stuck.delete(day)
      return
    }
    stuck.add(day)
    window.setTimeout(() => {
      if (stuck.has(day) && !typing.has(day)) saveNote(day)
    }, RETRY_MS)
  })
}

function flushNotes() {
  for (const day of [...typing.keys()]) saveNote(day)
}

/** Whether a day's journal is being written in right now, so nothing arriving changes it under the cursor. */
export function editingNote(day: string, on: boolean) {
  if (on) editing = day
  else if (editing === day) editing = null
}

/* ---- reading it ------------------------------------------------------------------------- */

const subscribe = (l: () => void) => {
  start()
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}
const getVersion = () => version

function noteState(day: string): NoteState {
  if (stuck.has(day)) return 'stuck'
  return typing.has(day) || pending.has(`${day}|note`) ? 'saving' : 'saved'
}

/** Every day marked as together, oldest first (for the TV in the room). */
function togetherDays() {
  const list: string[] = []
  for (const [day, e] of days) if (e.together) list.push(day)
  return list.sort()
}

export type TogetherView = {
  /** signed-out = nobody's logged in (so nothing to show) */
  status: 'loading' | 'ready' | 'error' | 'setup' | 'signed-out'
  /** when a mark last failed to save (0 = never); it's already been put back */
  saveFailedAt: number
  entry: (day: string) => Entry
  noteState: (day: string) => NoteState
  togetherDays: () => string[]
}

/** Our calendar: every day's marks and journal, kept up to date. */
export function useTogether(): TogetherView {
  useSyncExternalStore(subscribe, getVersion, getVersion)
  return { status: me ? status : 'signed-out', saveFailedAt, entry: get, noteState, togetherDays }
}

/** Start fetching the calendar now (from the room, so the TV has it ready when it's opened). */
export const prefetchTogether = () => start()
