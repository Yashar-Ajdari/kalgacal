import { useSyncExternalStore } from 'react'
import { supabase } from './supabase'

// Our TV's settings, kept in the `tv_settings` table (supabase/migrations/007_tv_settings.sql):
// one row per setting, a name and its value. For now there's just one, 'slides': which of the
// TV's slides are switched off ({"cosy": false}); anything not listed is on. Only the admin
// (Yashar) can change them, from /admin; both TVs follow along live.
//
// Until the table exists (or while it's loading, or if it can't be reached) every slide is on,
// so the TV always has something to show.

export type TvStatus = 'loading' | 'ready' | 'setup' | 'error' | 'signed-out'

const SLIDES_KEY = 'slides'

let me: string | null = null
let status: Exclude<TvStatus, 'signed-out'> = 'loading'
let slides: Record<string, boolean> = {}
let saveFailedAt = 0
/** saves still on their way: until they're all done, what arrives can't undo them */
let saving = 0
let chain: Promise<void> = Promise.resolve()

let version = 0
const listeners = new Set<() => void>()
function emit() {
  version++
  for (const l of listeners) l()
}

/** Take a 'slides' value from Supabase (only booleans count; anything odd is ignored). */
function takeSlides(value: unknown) {
  const next: Record<string, boolean> = {}
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const [k, v] of Object.entries(value)) if (typeof v === 'boolean') next[k] = v
  }
  slides = next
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
  slides = {}
  status = 'loading'
  if (channel) {
    void supabase.removeChannel(channel)
    channel = null
  }
  if (id) {
    channel = supabase
      .channel('tv_settings')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tv_settings' }, (payload) => {
        const row = payload.new as { key?: string; value?: unknown }
        if (row?.key !== SLIDES_KEY || saving) return
        takeSlides(row.value)
        emit()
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
    const { data, error } = await supabase.from('tv_settings').select('key, value')
    if (error) throw error
    if (who !== me || saving) return
    takeSlides((data ?? []).find((r) => r.key === SLIDES_KEY)?.value)
    status = 'ready'
  } catch (e) {
    if (who !== me) return
    if (notSetUp(e)) status = 'setup'
    else if (status !== 'ready') status = 'error'
  }
  emit()
}

/** Try fetching the settings again. */
export function retryTv() {
  if (status !== 'ready') status = 'loading'
  emit()
  void load()
}

/** Start fetching the settings now (from the room, so the TV is ready when it's opened). */
export const prefetchTv = () => start()

/* ---- changing it (the admin only: Supabase refuses anyone else) ------------------------- */

/** Switch one of the TV's slides on or off. Shows at once; saved in the background. */
export function setSlide(id: string, on: boolean) {
  if (!me) return
  const before = slides[id]
  slides = { ...slides, [id]: on }
  const value = slides
  saving++
  emit()
  const who = me
  chain = chain.then(async () => {
    let ok = false
    try {
      const { error } = await supabase.from('tv_settings').upsert({ key: SLIDES_KEY, value }, { onConflict: 'key' })
      ok = !error
    } catch {
      ok = false
    }
    saving--
    if (who !== me) return
    if (!ok) {
      // didn't save: put it back as it was (unless it's been changed again since)
      if (slides[id] === on) slides = { ...slides, [id]: before ?? true }
      saveFailedAt = Date.now()
    }
    emit()
    if (!ok && !saving) void load()
  })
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

export type TvSettings = {
  status: TvStatus
  /** whether a slide is switched on (they all are, unless the admin has switched one off) */
  slideOn: (id: string) => boolean
  /** when a change last failed to save (0 = never); it's already been put back */
  saveFailedAt: number
}

const slideOn = (id: string) => slides[id] !== false

/** The TV's settings, kept up to date. */
export function useTv(): TvSettings {
  useSyncExternalStore(subscribe, getVersion, getVersion)
  return { status: me ? status : 'signed-out', slideOn, saveFailedAt }
}
