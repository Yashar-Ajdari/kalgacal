// Geometry for the "Welcome home ml" heart, in the heart's own little coordinate space
// (units, not pixels; the overlay scales it to fit the screen).
//
// The heart is two round lobes (circles of radius R, centres A either side of the middle)
// with soft sides that run down to the bottom point. "Welcome" sits on the top of the left
// lobe, "home ml" on the top of the right one. Two outline strokes start at the outer ends of
// the words and meet at the point, and a soft fill sits inside, just under the words.
// Everything here is worked out once; nothing is recomputed while the animation plays.

export type Pt = { x: number; y: number }

const R = 100
const A = 70
const deg = Math.PI / 180
const CL: Pt = { x: -A, y: 0 }
const CR: Pt = { x: A, y: 0 }
const BOTTOM: Pt = { x: 0, y: 215 }

/** The middle of the heart, and the box it needs (with room for the letters). */
export const HEART_CENTER: Pt = { x: 0, y: 48 }
export const HEART_BOX = { w: 352, h: 345 }

// For hanging the heart on the door: how wide its outline is, roughly where the tops of the
// letters reach, and the dip between the two lobes (where the ribbon ties on).
export const HEART_WIDTH = 2 * (A + R)
export const HEART_TOP = -R - 34
export const HEART_DIP: Pt = { x: 0, y: -Math.sqrt(R * R - A * A) }

// Words
const INSET = 0.2 // em: lowers the baseline so the middle of the letters sits on the outline
const WORD_END = -53 * deg // "Welcome" ends here on the left lobe, just short of the dip
const WORD_SPAN = 93 * deg // ...and starts this far back round the lobe
const GAP = 0.22 // em: space between the words' outer ends and the outline
const FILL_GAP = 1 // units between the words' baseline and the top of the fill

// Sides: where they leave the lobes (on the outside, a little below the widest point)
const SIDE_LEFT = 155 * deg
const SIDE_RIGHT = 25 * deg
const SIDE_PULL = 72 // how far the sides keep the lobe's curve before bending to the point
const POINT_PULL = 52
const POINT_ANGLE = 48 * deg // how sharp the bottom point is

const at = (c: Pt, r: number, a: number): Pt => ({ x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) })
const n = (v: number) => Math.round(v * 100) / 100
const p = (pt: Pt) => `${n(pt.x)} ${n(pt.y)}`

/** A letter's place on the heart: where the middle of its baseline goes, and its tilt (degrees). */
export type Placement = { x: number; y: number; rotate: number }

const place = (c: Pt, r: number, a: number): Placement => {
  const pt = at(c, r, a)
  let rotate = (a + Math.PI / 2) / deg
  rotate = ((((rotate + 180) % 360) + 360) % 360) - 180 // keep it in -180..180 so nothing spins
  return { x: pt.x, y: pt.y, rotate }
}

/**
 * @param leftEm  width of "Welcome" at font-size 1
 * @param rightEm width of "home ml" at font-size 1
 */
export function layoutHeart(leftEm: number, rightEm: number) {
  // Pick the font size so "Welcome" exactly fills its stretch of the left lobe.
  const fontSize = (R * WORD_SPAN) / (leftEm + INSET * WORD_SPAN)
  const rt = R - INSET * fontSize // radius the baselines follow
  const lenL = leftEm * fontSize
  const lenR = rightEm * fontSize
  // "Welcome" is a little longer than "home ml", so slide both words along a touch (the same
  // way) to leave equal room at the outer ends. Then the two strokes mirror each other exactly:
  // same length, same speed.
  const shift = (lenL - lenR) / (2 * rt)

  // Two outline strokes that meet at the point: one from just before the "W" round the left
  // lobe and down, one from just after the "l" round the right lobe and down.
  const gap = (GAP * fontSize) / rt
  const from = WORD_END + shift - lenL / rt - gap // just before the "W"
  const to = Math.PI - from // just after the "l" (the mirror image)
  const side = (r: number, bottomY: number) => {
    const k = r / R
    const lj = SIDE_LEFT - 2 * Math.PI
    const rj = SIDE_RIGHT + 2 * Math.PI
    const l = at(CL, r, lj)
    const rr = at(CR, r, rj)
    const pull = SIDE_PULL * k
    const tip = POINT_PULL * k
    return {
      l,
      r: rr,
      lj,
      rj,
      bottom: { x: BOTTOM.x, y: bottomY },
      pullL: { x: l.x + pull * Math.cos(lj - 90 * deg), y: l.y + pull * Math.sin(lj - 90 * deg) },
      pullR: { x: rr.x + pull * Math.cos(rj + 90 * deg), y: rr.y + pull * Math.sin(rj + 90 * deg) },
      tipL: { x: BOTTOM.x - tip * Math.cos(POINT_ANGLE), y: bottomY - tip * Math.sin(POINT_ANGLE) },
      tipR: { x: BOTTOM.x + tip * Math.cos(POINT_ANGLE), y: bottomY - tip * Math.sin(POINT_ANGLE) },
    }
  }
  const o = side(R, BOTTOM.y)
  const leftLine = `M${p(at(CL, R, from))}A${R} ${R} 0 0 0 ${p(o.l)}C${p(o.pullL)} ${p(o.tipL)} ${p(o.bottom)}`
  const rightLine = `M${p(at(CR, R, to))}A${R} ${R} 0 0 1 ${p(o.r)}C${p(o.pullR)} ${p(o.tipR)} ${p(o.bottom)}`

  // The fill: a whole heart a little inside the outline, its top just under the words' baseline
  // so the letters sit on it rather than in it.
  const inset = INSET * fontSize + FILL_GAP
  const rf = R - inset
  const f = side(rf, BOTTOM.y - inset / Math.sin(90 * deg - POINT_ANGLE))
  const dipL = at(CL, rf, -Math.acos(A / rf))
  const fill =
    `M${p(dipL)}A${n(rf)} ${n(rf)} 0 0 0 ${p(f.l)}C${p(f.pullL)} ${p(f.tipL)} ${p(f.bottom)}` +
    `C${p(f.tipR)} ${p(f.pullR)} ${p(f.r)}A${n(rf)} ${n(rf)} 0 0 0 ${p(dipL)}Z`

  return {
    fontSize,
    leftLine,
    rightLine,
    fill,
    /** A letter of "Welcome", by the distance from its middle to the end of the word (font-size 1). */
    left: (fromEndEm: number) => place(CL, rt, WORD_END + shift - (fromEndEm * fontSize) / rt),
    /** A letter of "home ml", by the distance from the start of "h" to its middle (font-size 1). */
    right: (fromStartEm: number) => place(CR, rt, Math.PI - WORD_END + shift + (fromStartEm * fontSize) / rt),
  }
}
