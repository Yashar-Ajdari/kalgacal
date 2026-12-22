import { useSyncExternalStore } from 'react'
import { supabase } from './supabase'

// Our little sayings, hanging from the fairy lights in the room: kept in the `light_sayings`
// table (supabase/migrations/008_light_sayings.sql). We can both hang a new one up (••• menu →
// "Add a saying") and take one down. Both our rooms follow along live.
//
// Every saying is kept exactly as we wrote it: never "corrected". ("georgeous" and "butt ahh"
// are inside jokes, spelled that way on purpose.)
//
// Until the table exists (or while it's loading, or if it can't be reached) the lights show
// the last sayings this phone saw, or else the ones we started with, so they're never bare.

export type Saying = {
  id: string
  text: string
  position: number
  /** hangs right beside this other saying, as a pair */
  pairOf: string | null
}

/** The sayings we started with (the same as the database's first ones). */
const STARTERS: [string, string?][] = [
  ['georgeous'],
  ['butt ahh'],
  ['mazza'],
  ['dem oness'],
  ['slay'],
  ['green aura'],
  ['brick'],
  ['shushh'],
  ['🤟'],
  ['to be fair though', 'to be fair thought what'],
  ['kiss'],
  ['ily'],
  ['buzz buzz'],
  ['nerd'],
  ['whatthehelly'],
  ['freebleed'],
  ['voetjevrijen'],
  ['JOE'],
  ['la dih'],
]
const starters = (): Saying[] =>
  STARTERS.flatMap(([a, b], i) => {
    const first = { id: `starter-${i}`, text: a, position: i * 2, pairOf: null }
    return b ? [first, { id: `starter-${i}b`, text: b, position: i * 2 + 1, pairOf: first.id }] : [first]
  })

/** The longest a saying can be (they're little notes). */
export const SAYING_MAX = 40

export type SayingsStatus = 'loading' | 'ready' | 'setup' | 'error' | 'signed-out'

const CACHE = 'kalgacal:sayings'

let me: string | null = null
let status: Exclude<SayingsStatus, 'signed-out'> = 'loading'
let sayings: Saying[] = fromCache() ?? starters()
/** changes still on their way: until they're done, a reload could undo them on screen */
let saving = 0

let version = 0
const listeners = new Set<() => void>()
function emit() {
  version++
  for (const l of listeners) l()
}

function fromCache(): Saying[] | null {
  try {
    const list = JSON.parse(localStorage.getItem(CACHE) ?? 'null')
    return Array.isArray(list) && list.every((s) => typeof s?.id === 'string' && typeof s?.text === 'string') ? list : null
  } catch {
    return null
  }
}
function keep(list: Saying[]) {
  sayings = [...list].sort((a, b) => a.position - b.position)
  try {
    localStorage.setItem(CACHE, JSON.stringify(sayings))
  } catch {
    // (private browsing: fine, it just won't be remembered)
  }
}

const notSetUp = (e: unknown) => {
  const err = e as { code?: string; message?: string }
  return err?.code === 'PGRST205' || err?.code === '42P01' || /does not exist|schema cache/i.test(err?.message ?? '')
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
  })
}

function setMe(id: string | null) {
  if (id === me) return
  me = id
  status = 'loading'
  if (channel) {
    void supabase.removeChannel(channel)
    channel = null
  }
  if (id) {
    // (any change, by either of us: just fetch them all again, there are only a few)
    channel = supabase
      .channel('light_sayings')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'light_sayings' }, () => {
        if (!saving) void load()
      })
      .subscribe()
    void load()
  }
  emit()
}

async function load() {
  if (!me) return
  const who = me
  try {
    const { data, error } = await supabase.from('light_sayings').select('id, text, position, pair_of').order('position').limit(500)
    if (error) throw error
    if (who !== me || saving) return
    keep((data ?? []).map((r) => ({ id: r.id, text: r.text, position: r.position, pairOf: r.pair_of })))
    status = 'ready'
  } catch (e) {
    if (who !== me) return
    if (notSetUp(e)) status = 'setup'
    else if (status !== 'ready') status = 'error'
  }
  emit()
}

/** Try fetching them again. */
export function retrySayings() {
  if (status !== 'ready') status = 'loading'
  emit()
  void load()
}

/* ---- hanging one up, taking one down ---------------------------------------------------- */

/**
 * Hang up a new saying at the end of the string (beside the last one, as a pair, if asked).
 * Shows at once; resolves to whether it saved.
 */
export async function addSaying(raw: string, besideLast: boolean): Promise<boolean> {
  const text = raw.replace(/\s+/g, ' ').trim()
  if (!me || status !== 'ready' || !text || [...text].length > SAYING_MAX) return false
  const last = sayings[sayings.length - 1]
  const row = { text, position: (last?.position ?? 0) + 1, pair_of: besideLast && last ? last.id : null }
  const temp: Saying = { id: `new-${Date.now()}`, text, position: row.position, pairOf: row.pair_of }
  keep([...sayings, temp])
  saving++
  emit()
  let ok = false
  try {
    const { error } = await supabase.from('light_sayings').insert(row)
    ok = !error
  } catch {
    ok = false
  }
  saving--
  if (!ok) keep(sayings.filter((s) => s.id !== temp.id))
  emit()
  void load()
  return ok
}

/** Take a saying down. Gone at once; resolves to whether it worked (if not, it's back). */
export async function removeSaying(id: string): Promise<boolean> {
  if (!me || status !== 'ready') return false
  const before = sayings
  // its partner, if it had one, now hangs on its own
  keep(sayings.filter((s) => s.id !== id).map((s) => (s.pairOf === id ? { ...s, pairOf: null } : s)))
  saving++
  emit()
  let ok = false
  try {
    const { error } = await supabase.from('light_sayings').delete().eq('id', id)
    ok = !error
  } catch {
    ok = false
  }
  saving--
  if (!ok) keep(before)
  emit()
  void load()
  return ok
}

/* ---- reading them ----------------------------------------------------------------------- */

const subscribe = (l: () => void) => {
  start()
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}
const getVersion = () => version

/**
 * The sayings in the order they hang, gathered into groups: a saying on its own, or one with
 * the saying(s) that hang beside it as a pair.
 */
function grouped(list: Saying[]) {
  const ids = new Set(list.map((s) => s.id))
  const groups: Saying[][] = []
  const groupOf = new Map<string, Saying[]>()
  for (const s of list) {
    const partner = s.pairOf && ids.has(s.pairOf) ? groupOf.get(s.pairOf) : undefined
    if (partner) {
      partner.push(s)
      groupOf.set(s.id, partner)
    } else {
      const g = [s]
      groups.push(g)
      groupOf.set(s.id, g)
    }
  }
  return groups
}

let groupsFor: Saying[] | null = null
let groupsCache: Saying[][] = []

export type SayingsView = {
  status: SayingsStatus
  sayings: Saying[]
  groups: Saying[][]
}

/** Our sayings, kept up to date. */
export function useSayings(): SayingsView {
  useSyncExternalStore(subscribe, getVersion, getVersion)
  if (groupsFor !== sayings) {
    groupsFor = sayings
    groupsCache = grouped(sayings)
  }
  return { status: me ? status : 'signed-out', sayings, groups: groupsCache }
}
