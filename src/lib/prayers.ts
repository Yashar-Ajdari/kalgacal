import { useEffect, useSyncExternalStore } from 'react'
import { START_DATE } from '../config'
import { supabase } from './supabase'

// Our prayers: who has ticked off which of the five prayers, on which day, and the quotes
// (verses, hadith, du'as) we leave for each other on a day.
// Stored in the `prayers` table (see supabase/migrations/003_prayers.sql): one row per prayer
// ticked, deleted again when it's unticked. We can both see both of ours, and each tick our own.
// Quotes are in `prayer_quotes` (004_prayer_quotes.sql), the same way.
//
// Months are fetched as they're needed (and fetched again whenever the app comes back to
// the front). A tick shows straight away and is saved in the background; if saving fails it
// quietly goes back the way it was. The other person's ticks arrive live while the app is open.

export const PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const
export const ALL_FIVE = 0b11111

export type Who = 'green' | 'pink'
export type Person = { id: string; name: string; color: Who }
/** A day's ticks for each of us, one bit per prayer (Fajr = 1, Dhuhr = 2, Asr = 4...). */
export type DayMarks = Record<Who, number>
/** A quote one of us left on a day. */
export type Quote = { id: string; user_id: string; day: string; body: string; source: string | null; created_at: string }

/* ---- dates (always the phone's own calendar, never UTC) ------------------------------- */

/** The first day the tracker shows (src/config.ts). */
export const START = START_DATE
const pad = (n: number) => String(n).padStart(2, '0')
/** "2027-03-12" */
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parseDay = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const addDays = (s: string, n: number) => {
  const d = parseDay(s)
  d.setDate(d.getDate() + n)
  return dayKey(d)
}
/** "2027-03" */
export const monthOf = (day: string) => day.slice(0, 7)
export const daysInMonth = (month: string) => {
  const [y, m] = month.split('-').map(Number)
  return new Date(y, m, 0).getDate()
}
export const addMonths = (month: string, n: number) => {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + n, 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}
/** How many prayers a day's bits add up to (0 to 5). */
export const countOf = (bits: number) => {
  let n = 0
  for (let b = bits & ALL_FIVE; b; b &= b - 1) n++
  return n
}

/* ---- the store ------------------------------------------------------------------------ */

type Row = { user_id: string; day: string; prayer: number }
type MonthState = 'loading' | 'ready' | 'stale' | 'refreshing' | 'error'

let me: string | null = null
let people: Person[] | null = null // null until fetched
let peopleLoading = false
/** setup = the table isn't in Supabase yet; offline = couldn't reach it */
type Problem = 'setup' | 'offline' | null
let problem: Problem = null as Problem
let saveFailedAt = 0
const marks = new Map<string, Map<string, number>>() // day → person's id → bits
const months = new Map<string, MonthState>()
// My ticks that are still being saved ("2027-03-12|2" → ticked or not), and what Supabase
// has for them as far as we know.
const wanted = new Map<string, boolean>()
const saved = new Map<string, boolean>()
const queues = new Map<string, Promise<void>>()
const quotes = new Map<string, Quote[]>() // day → its quotes, oldest first
/** the quotes table isn't in Supabase yet */
let quotesMissing = false

let version = 0
const listeners = new Set<() => void>()
function emit() {
  version++
  for (const l of listeners) l()
}

function bitsOf(day: string, id: string) {
  return marks.get(day)?.get(id) ?? 0
}
function setBit(day: string, id: string, prayer: number, on: boolean) {
  let m = marks.get(day)
  if (!m) marks.set(day, (m = new Map()))
  const b = m.get(id) ?? 0
  m.set(id, on ? b | (1 << prayer) : b & ~(1 << prayer))
}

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
    if (document.visibilityState === 'visible') refresh()
  })
}

function setMe(id: string | null) {
  if (id === me) return
  me = id
  marks.clear()
  months.clear()
  wanted.clear()
  saved.clear()
  quotes.clear()
  people = null
  problem = null
  quotesMissing = false
  if (channel) {
    void supabase.removeChannel(channel)
    channel = null
  }
  if (id) {
    void loadPeople()
    listen()
  }
  emit()
}

async function loadPeople() {
  if (peopleLoading) return
  peopleLoading = true
  const { data, error } = await supabase.from('profiles').select('id, display_name, color')
  peopleLoading = false
  if (error) {
    people ??= []
  } else {
    people = (data ?? []).map((p) => ({ id: p.id as string, name: p.display_name as string, color: p.color as Who }))
  }
  emit()
}

function putQuote(q: Quote) {
  const list = quotes.get(q.day) ?? []
  if (list.some((x) => x.id === q.id)) return
  quotes.set(q.day, [...list, q].sort((a, b) => a.created_at.localeCompare(b.created_at)))
}
function dropQuote(id: string) {
  for (const [day, list] of quotes) {
    if (list.some((q) => q.id === id)) quotes.set(day, list.filter((q) => q.id !== id))
  }
}

/** The other person's ticks and quotes, live. (My own ticks come from this phone or laptop.) */
function listen() {
  channel = supabase
    .channel('prayers')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'prayers' }, (payload) => {
      const row = (payload.eventType === 'DELETE' ? payload.old : payload.new) as Partial<Row>
      if (!row.user_id || row.user_id === me || !row.day || row.prayer == null) return
      if (!months.has(monthOf(row.day))) return // it'll come with its month
      setBit(row.day, row.user_id, row.prayer, payload.eventType !== 'DELETE')
      emit()
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'prayer_quotes' }, (payload) => {
      if (payload.eventType === 'DELETE') {
        const id = (payload.old as Partial<Quote>).id
        if (id) dropQuote(id)
      } else if (payload.eventType === 'INSERT') {
        const q = payload.new as Quote
        if (!q?.id || !months.has(monthOf(q.day))) return
        putQuote(q)
      }
      emit()
    })
    .subscribe()
}

/** Every row between two days (asking again until we have it all: there's a cap per answer). */
async function fetchRange<T>(table: string, columns: string, from: string, to: string, order: string[]) {
  const rows: T[] = []
  let total = Infinity
  while (rows.length < total) {
    let query = supabase
      .from(table)
      .select(columns, { count: rows.length ? undefined : 'exact' })
      .gte('day', from)
      .lte('day', to)
    for (const o of order) query = query.order(o)
    const { data, error, count } = await query.range(rows.length, rows.length + 999)
    if (error) throw error
    if (count != null) total = count
    if (!data?.length) break
    rows.push(...(data as T[]))
  }
  return rows
}

const notSetUp = (e: unknown) => {
  const err = e as { code?: string; message?: string }
  return err?.code === 'PGRST205' || err?.code === '42P01' || /does not exist|schema cache/i.test(err?.message ?? '')
}

function ensure(keys: string[]) {
  if (!me) return
  if (people === null || (!people.length && !peopleLoading)) void loadPeople()
  const need = keys.filter((k) => {
    const s = months.get(k)
    return s === undefined || s === 'stale'
  })
  if (!need.length) return
  need.sort()
  // fetch runs of months that follow on from each other together
  let run: string[] = []
  for (const k of need) {
    if (run.length && addMonths(run[run.length - 1], 1) !== k) {
      void load(run)
      run = []
    }
    run.push(k)
  }
  void load(run)
}

async function load(keys: string[]) {
  const who = me
  for (const k of keys) months.set(k, months.get(k) === 'stale' ? 'refreshing' : 'loading')
  const last = keys[keys.length - 1]
  const from = `${keys[0]}-01`
  const to = `${last}-${pad(daysInMonth(last))}`
  // the quotes come along with the ticks (and don't stop the ticks showing if they can't)
  const quoting = fetchRange<Quote>('prayer_quotes', 'id, user_id, day, body, source, created_at', from, to, ['created_at']).then(
    (rows) => {
      if (who !== me) return
      quotesMissing = false
      for (const day of [...quotes.keys()]) if (keys.includes(monthOf(day))) quotes.delete(day)
      for (const q of rows) putQuote(q)
    },
    (e) => {
      if (who === me && notSetUp(e)) quotesMissing = true
    },
  )
  try {
    const [rows] = await Promise.all([fetchRange<Row>('prayers', 'user_id, day, prayer', from, to, ['day', 'user_id', 'prayer']), quoting])
    if (who !== me) return
    problem = null
    for (const day of [...marks.keys()]) if (keys.includes(monthOf(day))) marks.delete(day)
    for (const r of rows) setBit(r.day, r.user_id, r.prayer, true)
    // ticks still being saved win over what we just fetched
    for (const [key, on] of wanted) {
      const [day, p] = key.split('|')
      if (me && keys.includes(monthOf(day))) setBit(day, me, Number(p), on)
    }
    for (const key of [...saved.keys()]) if (!wanted.has(key)) saved.delete(key)
    for (const k of keys) months.set(k, 'ready')
  } catch (e) {
    if (who !== me) return
    problem = notSetUp(e) ? 'setup' : 'offline'
    // keep showing what we had; only a first load counts as failed
    for (const k of keys) months.set(k, months.get(k) === 'refreshing' ? 'ready' : 'error')
  }
  emit()
}

/** Fetch everything showing again (when the app comes back to the front, or "Try again"). */
function refresh() {
  if (!me) return
  for (const [k, s] of months) {
    if (s === 'ready') months.set(k, 'stale')
    else if (s === 'error') months.delete(k)
  }
  problem = null
  emit()
}
export const retryPrayers = refresh

/** Tick or untick one of my prayers. Shows at once; saved in the background. */
export function togglePrayer(day: string, prayer: number) {
  if (!me || day < START || day > dayKey(new Date())) return
  const key = `${day}|${prayer}`
  const was = (bitsOf(day, me) & (1 << prayer)) !== 0
  if (!saved.has(key)) saved.set(key, was)
  wanted.set(key, !was)
  setBit(day, me, prayer, !was)
  emit()
  // one save at a time for each prayer, so quick taps land in the right order
  const next = (queues.get(key) ?? Promise.resolve()).then(() => save(key))
  queues.set(key, next)
  void next.finally(() => {
    if (queues.get(key) === next) {
      queues.delete(key)
      wanted.delete(key)
    }
  })
}

async function save(key: string) {
  const want = wanted.get(key)
  const has = saved.get(key) ?? false
  const who = me
  if (want === undefined || want === has || !who) return
  const [day, p] = key.split('|')
  const prayer = Number(p)
  const { error } = want
    ? await supabase.from('prayers').insert({ user_id: who, day, prayer })
    : await supabase.from('prayers').delete().eq('user_id', who).eq('day', day).eq('prayer', prayer)
  if (who !== me) return
  if (error && !(want && error.code === '23505')) {
    // didn't save: put it back the way it was
    wanted.set(key, has)
    setBit(day, who, prayer, has)
    saveFailedAt = Date.now()
    emit()
    return
  }
  saved.set(key, want)
}

/** Leave a quote on a day. Gives back a friendly message if it couldn't be saved. */
export async function leaveQuote(day: string, body: string, source: string): Promise<string | null> {
  const who = me
  const text = body.trim()
  if (!who || !text) return null
  const { data, error } = await supabase
    .from('prayer_quotes')
    .insert({ user_id: who, day, body: text, source: source.trim() || null })
    .select('id, user_id, day, body, source, created_at')
    .single()
  if (error || !data) {
    if (notSetUp(error)) {
      quotesMissing = true
      emit()
      return "The quotes aren't set up in Supabase yet."
    }
    return "Couldn't save that just now. Check the connection and try again."
  }
  if (who !== me) return null
  putQuote(data as Quote)
  emit()
  return null
}

/** Take one of my quotes down. Gives back a friendly message if it couldn't be. */
export async function takeDownQuote(q: Quote): Promise<string | null> {
  dropQuote(q.id)
  emit()
  const { error } = await supabase.from('prayer_quotes').delete().eq('id', q.id)
  if (error) {
    putQuote(q)
    emit()
    return "Couldn't take that down just now. Try again in a moment."
  }
  return null
}

/* ---- reading it ----------------------------------------------------------------------- */

const subscribe = (l: () => void) => {
  start()
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}
const getVersion = () => version

function marksFor(day: string): DayMarks {
  const out: DayMarks = { green: 0, pink: 0 }
  const m = marks.get(day)
  if (!m || !people) return out
  for (const p of people) out[p.color] = m.get(p.id) ?? 0
  return out
}

const NO_QUOTES: Quote[] = []
const quotesFor = (day: string) => quotes.get(day) ?? NO_QUOTES

export type PrayersView = {
  /** signed-out = nobody's logged in (so nothing to show) */
  status: 'loading' | 'ready' | 'error' | 'signed-out'
  problem: Problem
  /** when a tick last failed to save (0 = never) */
  saveFailedAt: number
  /** my colour, or null if my profile can't be found */
  mine: Who | null
  names: Record<Who, string>
  marks: (day: string) => DayMarks
  /** the quotes left on a day, oldest first */
  quotes: (day: string) => Quote[]
  /** the quotes table isn't set up in Supabase yet */
  quotesMissing: boolean
  /** the colour of whoever left something */
  colorOf: (userId: string) => Who | null
  /** my own id (to know which quotes I can take down) */
  myId: string | null
}

/** Our ticks for the given months ("2027-03"...), fetching any we don't have yet. */
export function usePrayers(monthKeys: string[]): PrayersView {
  const v = useSyncExternalStore(subscribe, getVersion, getVersion)
  const sig = monthKeys.join(',')
  useEffect(() => {
    ensure(sig ? sig.split(',') : [])
  }, [sig, v])

  const states = monthKeys.map((k) => months.get(k))
  const status: PrayersView['status'] = !me
    ? 'signed-out'
    : states.some((s) => s === undefined || s === 'loading') || people === null
      ? 'loading'
      : states.some((s) => s === 'error')
        ? 'error'
        : 'ready'
  return {
    status,
    problem,
    saveFailedAt,
    mine: people?.find((p) => p.id === me)?.color ?? null,
    names: {
      green: people?.find((p) => p.color === 'green')?.name ?? 'Yashar',
      pink: people?.find((p) => p.color === 'pink')?.name ?? 'Mariam',
    },
    marks: marksFor,
    quotes: quotesFor,
    quotesMissing,
    colorOf: (id) => people?.find((p) => p.id === id)?.color ?? null,
    myId: me,
  }
}
