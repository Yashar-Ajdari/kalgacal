import type { ComponentType } from 'react'
import type { Layout } from './stage'
import { Book } from './art/Book'
import { Bouquet } from './art/Bouquet'
import { Calendar } from './art/Calendar'
import { CAP_HOOK_X, CAP_RATIO, Cap } from './art/Cap'
import { Fridge } from './art/Fridge'
import { Garland } from './art/Garland'
import { Mugs } from './art/Mugs'
import { Plant } from './art/Plant'
import { MATS_RATIO, PrayerMats } from './art/PrayerMats'
import { Shelf } from './art/Shelf'
import { GreenCushion, PinkCushion, Sofa } from './art/Soft'
import { Tv } from './art/Tv'
import { Window } from './art/Window'
import { FridgeView } from './FridgeView'
import { LightsCloseUp } from './LightsCloseUp'
import type { OpenProps } from './Overlay'

// Everything in Our Little Home.
//
// TO ADD SOMETHING NEW (an arcade machine, a letter under the door...):
//   1. Draw it in src/home/art/ (copy a small one like Plant.tsx to start). It fills its box,
//      drawn in its own units, so it can be any size.
//   2. Add an entry below: what it's called, where it sits in each layout, and what a tap
//      does: open a page (`to`), open up right here in the room (`opens`, like the fridge),
//      or `tappable: true` to let it react to taps in place.
// The room is 400 × 740 units on a phone held upright and 1200 × 720 on a laptop; the wall
// meets the floor at y = 470 in both. Leave a layout out and it won't appear there.

export type ArtProps = {
  /** how many times it has been tapped (things that react in place use this) */
  taps: number
  /** something's opened up big in the room, so it holds still behind it */
  paused?: boolean
  /** its box, in room units */
  w: number
  h: number
  layout: Layout
}

/** Where it sits: its top-left corner and width in room units (height follows its drawing). */
export type Place = { x: number; y: number; w: number; h?: number; z?: number }

export type HomeObject = {
  id: string
  /** its name, read out by screen readers and shown on its little name tag */
  label: string
  /** the page it opens when tapped */
  to?: string
  /** opens up big right here in the room when tapped (the fridge, the fairy lights) */
  opens?: ComponentType<OpenProps>
  /** reacts to taps right here in the room instead (the plant, the mugs, the TV...) */
  tappable?: boolean
  /** only its drawing's own tap area counts, not its whole box (the fairy lights' string) */
  tapDrawingOnly?: boolean
  /** show a little name tag under it (when you arrive, and on hover) */
  tag?: boolean
  /** its drawing's height ÷ width */
  ratio: number
  place: Partial<Record<Layout, Place>>
  Art: ComponentType<ArtProps>
}

export const HOME_OBJECTS: HomeObject[] = [
  {
    // opens our "together" calendar
    id: 'calendar',
    label: 'Our calendar',
    to: '/calendar',
    tag: true,
    ratio: 176 / 130,
    place: { portrait: { x: 238, y: 62, w: 130 }, landscape: { x: 150, y: 62, w: 130 } },
    Art: Calendar,
  },
  {
    id: 'book',
    label: 'Our Book',
    to: '/book',
    tag: true,
    ratio: 120 / 80,
    place: { portrait: { x: 122, y: 313, w: 80 }, landscape: { x: 958, y: 231, w: 80 } },
    Art: Book,
  },
  {
    // our little channel, playing right here in the room: a tap anywhere on it (screen or
    // cabinet, so it's easy to hit on a phone) flicks it over to the next channel
    // (src/home/tv/TvScreen.tsx). The only thing in the room that changes when tapped
    // instead of opening up.
    id: 'tv',
    label: 'TV',
    tappable: true,
    tag: true,
    ratio: 234 / 172,
    place: { portrait: { x: 214, y: 286, w: 172 }, landscape: { x: 128, y: 306, w: 172 } },
    Art: Tv,
  },
  {
    id: 'fridge',
    label: 'Our photos',
    opens: FridgeView,
    tag: true,
    ratio: 180 / 100,
    place: { portrait: { x: 12, y: 364, w: 100 }, landscape: { x: 800, y: 322, w: 104 } },
    Art: Fridge,
  },
  {
    id: 'window',
    label: 'Window',
    ratio: 190 / 192,
    place: { portrait: { x: 14, y: 56, w: 192 }, landscape: { x: 485, y: 50, w: 230 } },
    Art: Window,
  },
  {
    // on the windowsill, so drawn in front of the window
    id: 'bouquet',
    label: 'Flowers',
    tappable: true,
    ratio: 100 / 70,
    place: { portrait: { x: 45, y: 134, w: 62, z: 247 }, landscape: { x: 522, y: 144, w: 74, z: 280 } },
    Art: Bouquet,
  },
  {
    id: 'shelf',
    label: 'Shelf',
    ratio: 76 / 198,
    place: { portrait: { x: 16, y: 250, w: 198 }, landscape: { x: 880, y: 168, w: 198 } },
    Art: Shelf,
  },
  {
    id: 'plant',
    label: 'Plant',
    tappable: true,
    ratio: 182 / 92,
    place: { portrait: { x: 308, y: 580, w: 72 }, landscape: { x: 1072, y: 356, w: 100 } },
    Art: Plant,
  },
  {
    id: 'sofa',
    label: 'Sofa',
    tappable: true,
    ratio: 172 / 340,
    place: { landscape: { x: 430, y: 330, w: 340 } },
    Art: Sofa,
  },
  {
    // our prayer mats, on the floor in the middle of the room (nothing ever sits on them)
    id: 'mats',
    label: 'Prayers',
    to: '/prayers',
    tag: true,
    ratio: MATS_RATIO,
    place: { portrait: { x: 92, y: 574, w: 210 }, landscape: { x: 462, y: 530, w: 276 } },
    Art: PrayerMats,
  },
  {
    // on the phone, a little table on the floor between the fridge and the TV, just below
    // the book (with room for the book's name tag above the steam)
    id: 'mugs',
    label: 'Our mugs',
    tappable: true,
    ratio: 92 / 128,
    place: { portrait: { x: 116, y: 478, w: 96 }, landscape: { x: 300, y: 560, w: 128 } },
    Art: Mugs,
  },
  {
    // the two floor cushions, stacked in the corner (pink on top)
    id: 'cushion-pink',
    label: 'Cushion',
    tappable: true,
    ratio: 50 / 70,
    place: { portrait: { x: 15, y: 646, w: 66, z: 740 } },
    Art: PinkCushion,
  },
  {
    id: 'cushion-green',
    label: 'Cushion',
    tappable: true,
    ratio: 50 / 70,
    place: { portrait: { x: 10, y: 668, w: 74 } },
    Art: GreenCushion,
  },
  {
    // Mariam's cap, hanging by its strap from a hook under the shelf (its top is the shelf's
    // underside). On the phone it hangs over the fridge, so the fridge stands a little lower
    // to leave room for it.
    id: 'cap',
    label: 'Mariam’s cap',
    tappable: true,
    ratio: CAP_RATIO,
    place: {
      portrait: { x: 84 - CAP_HOOK_X * 48, y: 314, w: 48 },
      landscape: { x: 889 - CAP_HOOK_X * 58, y: 232, w: 58 },
    },
    Art: Cap,
  },
  {
    id: 'garland',
    label: 'Fairy lights',
    opens: LightsCloseUp,
    tapDrawingOnly: true,
    ratio: 0,
    place: { portrait: { x: 10, y: 8, w: 380, h: 54, z: 1000 }, landscape: { x: 20, y: 8, w: 1160, h: 58, z: 1000 } },
    Art: Garland,
  },
]

/** An object's box in room units for a layout, or null if it isn't in that layout. */
export function boxOf(o: HomeObject, layout: Layout) {
  const p = o.place[layout]
  if (!p) return null
  return { x: p.x, y: p.y, w: p.w, h: p.h ?? p.w * o.ratio, z: p.z ?? p.y + (p.h ?? p.w * o.ratio) }
}
