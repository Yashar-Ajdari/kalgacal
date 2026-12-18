import { useEffect, useSyncExternalStore } from 'react'
import { supabase } from './supabase'

// Our photobooth strips, kept in a private Supabase Storage bucket that only the two of us
// can open (see supabase/migrations/002_photobooth.sql).
//
// Each scan is stored twice when it's uploaded: a big copy for looking at properly, and a
// small one for the fridge door, so the room never has to load huge pictures. Pictures are
// shown through short-lived private links (signed URLs) that stop working after an hour.
//
//   photobooth/full/<id>.jpg    the big copy (at most 1600 × 4000 pixels)
//   photobooth/thumb/<id>.jpg   the small copy (at most 420 pixels wide)

const BUCKET = 'photobooth'
const LINK_SECONDS = 60 * 60
const STALE_MS = 45 * 60 * 1000 // fetch fresh links well before they run out

export type Photo = {
  /** the file's name, e.g. "lq3x9a-k2j4.jpg" */
  name: string
  created: string
  /** private link to the small copy */
  thumb: string | null
}

export type PhotosState = {
  /** missing = the bucket hasn't been set up in Supabase yet */
  status: 'idle' | 'loading' | 'ready' | 'missing' | 'error'
  photos: Photo[]
  at: number
}

let state: PhotosState = { status: 'idle', photos: [], at: 0 }
const listeners = new Set<() => void>()
const set = (next: PhotosState) => {
  state = next
  listeners.forEach((l) => l())
}

let watchingAuth = false
let inflight: Promise<void> | null = null

/** Fetch the list of photos (and fresh links to them). */
export function refreshPhotos(): Promise<void> {
  if (!watchingAuth) {
    watchingAuth = true
    // forget everything on log out
    supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') set({ status: 'idle', photos: [], at: 0 })
    })
  }
  if (inflight) return inflight
  if (state.status === 'idle') set({ ...state, status: 'loading' })
  inflight = (async () => {
    const files = await supabase.storage
      .from(BUCKET)
      .list('full', { limit: 500, sortBy: { column: 'created_at', order: 'desc' } })
    if (files.error) {
      const missing = /not found/i.test(files.error.message)
      set({ status: missing ? 'missing' : 'error', photos: state.photos, at: Date.now() })
      return
    }
    const items = files.data.filter((f) => f.id && f.name.endsWith('.jpg'))
    let links = new Map<string, string>()
    if (items.length) {
      const signed = await supabase.storage.from(BUCKET).createSignedUrls(
        items.map((f) => `thumb/${f.name}`),
        LINK_SECONDS,
      )
      if (signed.data) {
        links = new Map(signed.data.flatMap((s) => (s.path && s.signedUrl ? [[s.path, s.signedUrl] as const] : [])))
      }
    }
    set({
      status: 'ready',
      photos: items.map((f) => ({ name: f.name, created: f.created_at ?? '', thumb: links.get(`thumb/${f.name}`) ?? null })),
      at: Date.now(),
    })
  })()
    .catch(() => set({ status: 'error', photos: state.photos, at: Date.now() }))
    .finally(() => {
      inflight = null
    })
  return inflight
}

/** The photos, newest first. Fetches them the first time, and again when the links get old. */
export function usePhotos(): PhotosState {
  const s = useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )
  useEffect(() => {
    if (state.status === 'idle' || Date.now() - state.at > STALE_MS) void refreshPhotos()
  }, [])
  return s
}

/** A private link to the big copy of a photo. */
export async function fullPhotoUrl(name: string): Promise<string | null> {
  const { data } = await supabase.storage.from(BUCKET).createSignedUrl(`full/${name}`, LINK_SECONDS)
  return data?.signedUrl ?? null
}

/** Shrink a scan, then put both copies in the bucket. Throws a friendly message if it can't. */
export async function uploadPhoto(file: File): Promise<void> {
  const img = await readImage(file)
  const [full, thumb] = await Promise.all([toJpeg(img, 1600, 4000, 0.88), toJpeg(img, 420, 1400, 0.82)])
  const name = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.jpg`
  const store = supabase.storage.from(BUCKET)
  const options = { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false }
  const a = await store.upload(`full/${name}`, full, options)
  if (a.error) throw new Error(explain(a.error.message))
  const b = await store.upload(`thumb/${name}`, thumb, options)
  if (b.error) {
    await store.remove([`full/${name}`])
    throw new Error(explain(b.error.message))
  }
}

/** Take a photo off the fridge (both copies). */
export async function removePhoto(name: string): Promise<void> {
  const { error } = await supabase.storage.from(BUCKET).remove([`full/${name}`, `thumb/${name}`])
  if (error) throw new Error(explain(error.message))
}

function explain(message: string) {
  if (/not found/i.test(message)) return "The fridge isn't set up in Supabase yet."
  if (/row-level security|unauthorized|permission/i.test(message)) return "Supabase didn't let us save that. Is the fridge setup done?"
  if (/size|too large/i.test(message)) return 'That picture is too big.'
  return "Something went wrong saving that. Please try again."
}

async function readImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file)
  const img = new Image()
  img.src = url
  try {
    await img.decode()
    return img
  } catch {
    throw new Error("Couldn't open that picture. A JPG or PNG works best.")
  } finally {
    // the decoded picture stays usable for drawing
    setTimeout(() => URL.revokeObjectURL(url), 30_000)
  }
}

/** Draw the picture no bigger than maxW × maxH and save it as a JPEG. */
function toJpeg(img: HTMLImageElement, maxW: number, maxH: number, quality: number): Promise<Blob> {
  const s = Math.min(1, maxW / img.naturalWidth, maxH / img.naturalHeight)
  const w = Math.max(1, Math.round(img.naturalWidth * s))
  const h = Math.max(1, Math.round(img.naturalHeight * s))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff' // see-through bits (in PNGs) become white, like paper
  ctx.fillRect(0, 0, w, h)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, w, h)
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't prepare that picture."))), 'image/jpeg', quality),
  )
}
