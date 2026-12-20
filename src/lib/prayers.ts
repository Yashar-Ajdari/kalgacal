import { useEffect, useSyncExternalStore } from 'react'
import { PRAYER_START_DATES } from '../config'
import { supabase } from './supabase'

// Our prayers: who has ticked off which of the five prayers, on which day.
// Stored in the `prayers` table (see supabase/migrations/003_prayers.sql): one row per prayer
// ticked, deleted again when it's unticked. Each of us ticks our own.
//
// Each of us only sees our own prayers, unless the other has chosen to share theirs ("Share
// with wife" / "Share with husband", saved in the `prayer_sharing` table, see
// 006_prayer_sharing.sql). Until they have, nothing of theirs shows anywhere at all.
//
// Months are fetched as they're needed (and fetched again whenever the app comes back to
// the front). A tick shows straight away and is saved in the background; if saving fails it
// quietly goes back the way it was. Shared ticks, and sharing being turned on or off, arrive
// live while the app is open.

export const PRAYERS = ['Fajr', 'Zuhr', 'Asr', 'Maghrib', 'Isha'] as const
export const ALL_FIVE = 0b11111

export type Who = 'green' | 'pink'
export type Person = { id: string; name: string; color: Who }
/** A day's ticks for each of us, one bit per prayer (Fajr = 1, Zuhr = 2, Asr = 4...). */
export type DayMarks = Record<Who, number>

/* ---- dates ------------------------------------------------------------------------------ */

// Days are plain "2027-03-12" strings. "Today" is always the date in the UK, so the day turns
// over at midnight UK time, wherever either of us happens to be.

/** The first day each of us tracks (src/config.ts). Yashar is green, Mariam is pink. */
export const STARTS: Record<Who, string> = { green: PRAYER_START_DATES.yashar, pink: PRAYER_START_DATES.mariam }
/** The tracker's first day: whichever of us starts first. Nothing before it is shown. */
export const START = STARTS.green < STARTS.pink ? STARTS.green : STARTS.pink
/** Whether a day counts for one of us: on or after their own start date. */
export const countsFor = (who: Who, day: string) => day >= STARTS[who]
const pad = (n: number) => String(n).padStart(2, '0')
/** "2027-03-12" for a Date, read on this device's own calendar (only used for date maths). */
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
/** Every day of a month, "2027-03-01" to "2027-03-31". */
export const daysOf = (month: string) => Array.from({ length: daysInMonth(month) }, (_, i) => `${month}-${pad(i + 1)}`)
/** How many prayers a day's bits add up to (0 to 5). */
export const countOf = (bits: number) => {
  let n = 0
  for (let b = bits & ALL_FIVE; b; b &= b - 1) n++
  return n
}

const ukClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})
function ukNow() {
  const p: Record<string, string> = {}
  for (const { type, value } of ukClock.formatToParts(new Date())) p[type] = value
  return p
}
/** Today's date in the UK. */
export function ukToday() {
  const p = ukNow()
  return `${p.year}-${p.month}-${p.day}`
}

// One shared "today" for everything on screen, so it all turns over at the same moment.
let today = ''
let todayTimer = 0
const todayListeners = new Set<() => void>()
function checkToday() {
  const p = ukNow()
  const t = `${p.year}-${p.month}-${p.day}`
  const left = (86400 - (Number(p.hour) * 3600 + Number(p.minute) * 60 + Number(p.second))) * 1000
  window.clearTimeout(todayTimer)
  // look again just after midnight, and at least every half hour (phones sleep, clocks change)
  todayTimer = window.setTimeout(checkToday, Math.min(left + 500, 30 * 60_000))
  if (t !== today) {
    today = t
    for (const l of todayListeners) l()
  }
}
function subscribeToday(l: () => void) {
  if (!todayListeners.size) {
    checkToday()
    document.addEventListener('visibilitychange', checkToday)
    window.addEventListener('focus', checkToday)
  }
  todayListeners.add(l)
  return () => {
    todayListeners.delete(l)
    if (!todayListeners.size) {
      window.clearTimeout(todayTimer)
      document.removeEventListener('visibilitychange', checkToday)
      window.removeEventListener('focus', checkToday)
    }
  }
}
const getToday = () => today || (today = ukToday())
/** Today's date in the UK ("2027-03-12"), moving on by itself at midnight. */
export const useToday = () => useSyncExternalStore(subscribeToday, getToday, getToday)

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

// Who shares their prayers with the other: person's id → on. Nobody, until it's fetched.
const sharing = new Map<string, boolean>()
/** loading, ready, setup = the table isn't in Supabase yet, error = couldn't reach it */
let shareStatus: 'loading' | 'ready' | 'setup' | 'error' = 'loading'
/** my own choice while it's being saved (so nothing arriving meanwhile undoes it) */
let shareWanted: boolean | null = null
let shareSaving: Promise<void> = Promise.resolve()
let shareFailedAt = 0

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
let shareChannel: ReturnType<typeof supabase.channel> | null = null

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
  people = null
  problem = null
  sharing.clear()
  shareStatus = 'loading'
  shareWanted = null
  for (const c of [channel, shareChannel]) if (c) void supabase.removeChannel(c)
  channel = shareChannel = null
  if (id) {
    void loadPeople()
    void loadSharing()
    listen()
    listenSharing()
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

/** The other person's ticks, live (only shown if they share). My own come from this phone or laptop. */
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
    .subscribe()
}

/* ---- sharing ---------------------------------------------------------------------------- */

/** Who's sharing, from Supabase. */
async function loadSharing() {
  const who = me
  const { data, error } = await supabase.from('prayer_sharing').select('user_id, shared')
  if (who !== me) return
  if (error) {
    // keep what we had (if anything): nobody's prayers show that hadn't been shared
    shareStatus = notSetUp(error) ? 'setup' : shareStatus === 'ready' ? 'ready' : 'error'
  } else {
    sharing.clear()
    for (const r of data ?? []) sharing.set(r.user_id as string, r.shared === true)
    if (me && shareWanted !== null) sharing.set(me, shareWanted)
    shareStatus = 'ready'
  }
  emit()
}

/** Sharing turned on or off, live (the other's, and my own from another phone or laptop). */
function listenSharing() {
  shareChannel = supabase
    .channel('prayer_sharing')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'prayer_sharing' }, (payload) => {
      const row = (payload.eventType === 'DELETE' ? payload.old : payload.new) as { user_id?: string; shared?: boolean }
      if (!row.user_id || (row.user_id === me && shareWanted !== null)) return
      sharing.set(row.user_id, payload.eventType !== 'DELETE' && row.shared === true)
      emit()
    })
    .subscribe()
}

/** Share my prayers with the other one of us, or stop. Shows at once; saved in the background. */
export function setSharing(on: boolean) {
  const who = me
  if (!who || shareStatus !== 'ready') return
  const before = sharing.get(who) === true
  shareWanted = on
  sharing.set(who, on)
  emit()
  shareSaving = shareSaving.then(async () => {
    const { error } = await supabase.from('prayer_sharing').upsert({ user_id: who, shared: on }, { onConflict: 'user_id' })
    if (who !== me) return
    if (shareWanted === on) shareWanted = null // nothing newer on its way
    if (error) {
      // didn't save: put it back, unless it's been changed again since
      if (shareWanted === null) sharing.set(who, before)
      if (notSetUp(error)) shareStatus = 'setup'
      shareFailedAt = Date.now()
      emit()
    }
  })
}

/* ---- prayers -------------------------------------------------------------------------- */

/** Every tick between two days (asking again until we have it all: there's a cap per answer). */
async function fetchRange(from: string, to: string) {
  const rows: Row[] = []
  let total = Infinity
  while (rows.length < total) {
    const { data, error, count } = await supabase
      .from('prayers')
      .select('user_id, day, prayer', { count: rows.length ? undefined : 'exact' })
      .gte('day', from)
      .lte('day', to)
      .order('day')
      .order('user_id')
      .order('prayer')
      .range(rows.length, rows.length + 999)
    if (error) throw error
    if (count != null) total = count
    if (!data?.length) break
    rows.push(...(data as Row[]))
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
  try {
    const rows = await fetchRange(`${keys[0]}-01`, `${last}-${pad(daysInMonth(last))}`)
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
  void loadSharing()
  emit()
}
export const retryPrayers = refresh

/** Fetch these months ahead of time, so moving to them is instant. */
export const prefetchPrayers = (monthKeys: string[]) => ensure(monthKeys)

/** Tick or untick one of my prayers. Shows at once; saved in the background. */
export function togglePrayer(day: string, prayer: number) {
  const mine = people?.find((p) => p.id === me)?.color
  if (!me || !mine || !countsFor(mine, day) || day > ukToday()) return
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

/* ---- reading it ----------------------------------------------------------------------- */

const subscribe = (l: () => void) => {
  start()
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}
const getVersion = () => version

/** Whether I can see this person's prayers: my own always, the other's only if they share. */
const visible = (id: string) => id === me || sharing.get(id) === true

function marksFor(day: string): DayMarks {
  const out: DayMarks = { green: 0, pink: 0 }
  const m = marks.get(day)
  if (!m || !people) return out
  // ticks from before someone's start date stay saved, but don't show or count
  for (const p of people) if (visible(p.id)) out[p.color] = countsFor(p.color, day) ? (m.get(p.id) ?? 0) : 0
  return out
}

export type PrayersView = {
  /** signed-out = nobody's logged in (so nothing to show) */
  status: 'loading' | 'ready' | 'error' | 'signed-out'
  problem: Problem
  /** when a tick last failed to save (0 = never) */
  saveFailedAt: number
  /** my colour, or null if my profile can't be found */
  mine: Who | null
  /** the other one of us's colour, if they share their prayers with me (otherwise null) */
  theirs: Who | null
  names: Record<Who, string>
  /** what I can see: my own ticks, and the other's only if they share */
  marks: (day: string) => DayMarks
  /** my own sharing: whether it's on, and whether it can be changed yet */
  share: { on: boolean; status: 'loading' | 'ready' | 'setup' | 'error'; failedAt: number }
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
  const mine = people?.find((p) => p.id === me)?.color ?? null
  const other = mine ? people?.find((p) => p.id !== me && p.color !== mine) : undefined
  return {
    status,
    problem,
    saveFailedAt,
    mine,
    theirs: other && visible(other.id) ? other.color : null,
    share: { on: !!me && sharing.get(me) === true, status: shareStatus, failedAt: shareFailedAt },
    names: {
      green: people?.find((p) => p.color === 'green')?.name ?? 'Yashar',
      pink: people?.find((p) => p.color === 'pink')?.name ?? 'Mariam',
    },
    marks: marksFor,
  }
}
