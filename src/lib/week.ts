import { decide, type Action } from './plant'
import { ease, lerp, seg } from './story'

/** A made-up week for one Monstera, run through the project's own rule every morning. */
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const RAIN = [10, 20, 12, 25, 40, 85, 15]
const DRY = 12
const LIMIT = 40

type Day = { morning: number; rain: number; act: Action; why: string; gain: number }
export const WEEK: Day[] = []
{
  let soil = 62
  for (const rain of RAIN) {
    const { act, why } = decide(soil, rain, LIMIT)
    const gain = act === 'WATER' ? 34 : rain > 55 ? 40 : 0
    WEEK.push({ morning: soil, rain, act, why, gain })
    soil += gain - DRY
  }
}

/** Any moment of the week. `at` counts days, so 2.5 is Wednesday noon. */
export function moment(at: number) {
  const day = Math.max(0, Math.min(6, Math.floor(at)))
  const hour = Math.max(0, Math.min(1, at - day))
  const d = WEEK[day]
  const next = WEEK[Math.min(6, day + 1)]
  const storm = d.rain > 55
  const pour = storm ? ease(seg(hour, 0.35, 0.8)) : ease(seg(hour, 0.12, 0.32))
  return {
    day,
    soil: Math.round(d.morning - DRY * hour + d.gain * pour),
    rain: Math.round(lerp(d.rain, next.rain, ease(seg(hour, 0.82, 1)))),
    /** Light, from 0 at midnight to 1 by day. */
    night: 1 - Math.min(seg(hour, 0, 0.12), 1 - seg(hour, 0.8, 0.98)),
    shower: storm ? Math.min(seg(hour, 0.28, 0.36), 1 - seg(hour, 0.76, 0.84)) : 0,
    ...{ act: d.act, why: d.why },
  }
}
