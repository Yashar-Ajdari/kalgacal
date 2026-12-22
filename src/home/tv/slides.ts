import { FIRST_SPOKE, MET, OFFICIAL } from '../../config'

// The TV's slides, in the order you flick through them. Each can be switched off from the admin
// page (/admin); what each one shows is in TvScreen.tsx. The ids are what's saved in Supabase
// (tv_settings, 'slides'), so never rename one: give a new slide a new id instead.

const long = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

export const SLIDES = [
  { id: 'together', name: 'Days together', about: 'How many days we’ve spent together in person: the blue days in our calendar' },
  { id: 'spoke', name: 'Since we found each other', about: `The days since we first spoke online, ${long(FIRST_SPOKE)}` },
  { id: 'met', name: 'Since I finally got to hold you', about: `The days since we first met in person, ${long(MET)}` },
  { id: 'official', name: 'Since we became official', about: `The days since ${long(OFFICIAL)}` },
  { id: 'scenes', name: 'Tiny love scenes', about: 'The two of us as little stick figures, doing cosy things together (each plays to its end)' },
  { id: 'postcard', name: 'A memory', about: 'A together day from our calendar, picked at random, with its journal note' },
  { id: 'cosy', name: 'Cosy channel', about: 'A fireplace, rain on a window, snow on a little town at night' },
] as const

export type SlideId = (typeof SLIDES)[number]['id']
