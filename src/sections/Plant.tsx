import { useEffect, useRef, useState } from 'react'
import { Change, Examples } from '../components/Explain'
import { LiveCode } from '../components/LiveCode'
import { Project } from '../components/Project'
import { Range } from '../components/Range'
import { Story, type Scene as Now } from '../components/Story'
import { RuleMap } from '../figures/RuleMap'
import { classifyFrom, DotField, type Classify } from '../lib/dotfield'
import { useReducedMotion } from '../lib/hooks'
import { decide, SPECIES, type Action, type SpeciesKey } from '../lib/plant'
import { grain, lerp, seg } from '../lib/story'
import { DAYS, moment, WEEK } from '../lib/week'
import { plantChange } from '../lib/why'

const PALETTE = [
  ['#c6d896', '#d5e2ac', '#b9cd83', '#cddc9f'], // day
  ['#1f6a43', '#2f7d4b', '#17543a'], // leaf
  ['#a8482a', '#b95a33', '#963d27'], // pot
  ['#4a3426', '#5c4231', '#3b291e'], // wet soil
  ['#24608a', '#2f6f9a', '#3f86b3'], // rain
  ['#4f6f63', '#5d7f70', '#466459'], // night
  ['#8a6a1f', '#9b7a2c', '#775a1a'], // dry leaf
]

/** Stem, leaves, pot and soil on a 100 by 100 square. `droop` runs from 0 to 1. */
function drawPlant(c: CanvasRenderingContext2D, size: number, droop: number, moisture: number) {
  c.scale(size / 100, size / 100)
  c.lineCap = 'round'
  c.strokeStyle = c.fillStyle = '#f00'
  for (const [side, base, len] of [[-1, 56, 30], [1, 50, 32], [-1, 40, 27], [1, 32, 24], [-1, 24, 19]] as const) {
    const a = side * (0.95 + droop * 1.15)
    const tip = [50 + Math.sin(a) * len, base - Math.cos(a) * len * 0.85]
    c.lineWidth = 2.6
    c.beginPath()
    c.moveTo(50, base + 8)
    c.quadraticCurveTo(50 + side * len * 0.35, base - 6 + droop * 4, tip[0], tip[1])
    c.stroke()
    c.beginPath()
    c.ellipse(tip[0], tip[1], len * 0.42, len * 0.23, side * (droop * 1.2 - 0.35) , 0, 7)
    c.fill()
  }
  c.lineWidth = 3.4
  c.beginPath()
  c.moveTo(50, 72)
  c.lineTo(50, 22)
  c.stroke()
  c.fillStyle = '#0f0'
  c.beginPath()
  c.moveTo(31, 68)
  c.lineTo(69, 68)
  c.lineTo(64, 97)
  c.lineTo(36, 97)
  c.fill()
  c.fillStyle = '#00f'
  const level = 94 - (moisture / 100) * 22
  c.fillRect(38.5, level, 23, 94 - level)
}

const THEN: Record<Action, string> = { WATER: 'water it', SKIP: 'skip watering', HOLD: 'hold off' }
const WORDS: Record<Action, string> = { WATER: 'Water it', SKIP: 'Skip watering', HOLD: 'Hold off' }

type Scene = { soil: number; droop: number; night: number; shower: number; fall: number }

/** The plant in a field of dots that darkens at night and streaks blue when it rains. */
function PlantField({ scene }: { scene: Scene }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const pot = useRef<HTMLDivElement>(null)
  const field = useRef<DotField | null>(null)
  const still = useReducedMotion()

  const classify = (): Classify => {
    const { soil, droop, night, shower, fall } = scene
    const w = canvas.current!.getBoundingClientRect()
    const b = pot.current!.getBoundingClientRect()
    const is = classifyFrom(220, 220, (c) => drawPlant(c, 220, droop, soil))
    const k = 220 / b.width
    const lane = b.width / 34
    return (x, y) => {
      const c = is((x - b.left + w.left) * k, (y - b.top + w.top) * k)
      if (c === 1) return grain(x, y) < droop * 1.6 ? 6 : 1
      if (c) return c
      const col = Math.floor((x + y * 0.16) / lane)
      if (grain(col, 3) < shower * 0.62 && (y / (b.width * 0.42) - fall + grain(col, 9) * 5 + 40) % 1 < 0.42) return 4
      return grain(x, y) < night * 0.86 ? 5 : 0
    }
  }
  const latest = useRef(classify)
  latest.current = classify

  useEffect(() => {
    const f = new DotField(canvas.current!, PALETTE, still)
    field.current = f
    let size = ''
    const ro = new ResizeObserver(() => {
      const w = canvas.current!.getBoundingClientRect()
      const b = pot.current!.getBoundingClientRect()
      const now = `${Math.round(w.width)},${Math.round(b.width)}`
      if (!w.width || now === size) return
      size = now
      f.layout(w.width, w.height, Math.max(1.5, b.width / 210), Math.max(3.3, b.width / 80), 9, latest.current())
    })
    ro.observe(canvas.current!)
    return () => {
      ro.disconnect()
      f.destroy()
    }
  }, [still])
  const key = JSON.stringify(scene)
  useEffect(() => {
    if (canvas.current!.clientWidth) field.current?.setClassify(latest.current())
  }, [key])

  return (
    <>
      <canvas ref={canvas} className="plant-field" aria-hidden="true" />
      <div ref={pot} className="plant-pot" />
    </>
  )
}

/** Which moment of the week each step of the story shows. */
const at = (t: number) => (t < 1 ? lerp(0.12, 1.5, seg(t, 0.2, 1)) : t < 2 ? lerp(1.5, 2.5, t - 1) : t < 3 ? lerp(2.5, 5.62, t - 2) : lerp(5.62, 6.5, seg(t, 3, 3.6)))
const END = moment(6.5)

export function Plant() {
  const [species, setSpecies] = useState<SpeciesKey>('monstera')
  const [moisture, setMoisture] = useState(END.soil)
  const [rain, setRain] = useState(END.rain)
  const { threshold } = SPECIES[species]
  const { act, why } = decide(moisture, rain, threshold)
  const change = plantChange(moisture, rain, threshold)
  const set = (m: number, r: number) => {
    setMoisture(m)
    setRain(r)
  }

  const reset = () => {
    setSpecies('monstera')
    set(END.soil, END.rain)
  }

  const stage = ({ t, hands, grab }: Now) => {
    const time = at(t)
    const m = moment(time)
    const limit = hands ? threshold : SPECIES.monstera.threshold
    const soil = hands ? moisture : m.soil
    const droop = Math.max(0, Math.min(1, ((limit - soil) / limit) * (hands ? 1 : 3)))
    const scene = hands
      ? { soil, droop, night: 0, shower: Math.round(seg(rain, 55, 100) * 10) / 10, fall: 0 }
      : { soil, droop, night: Math.round(m.night * 20) / 20, shower: m.shower, fall: Math.round(time * 90) / 10 }
    return (
      <>
        <PlantField scene={scene} />
        <div className="plant-side">
          <div className="today" role="img" aria-label={hands ? `Soil ${soil}%, chance of rain ${rain}%: ${WORDS[act]}` : `${DAYS[m.day]}: soil ${soil}%, ${WEEK[m.day].rain}% chance of rain. ${WORDS[m.act]}.`}>
            <p>{hands ? 'Your weather' : DAYS[m.day]}</p>
            <strong>{WORDS[hands ? act : m.act]}</strong>
          </div>
          <RuleMap moisture={soil} rain={hands ? rain : m.rain} threshold={limit} set={(m, r) => {
              if (!hands) grab()
              set(m, r)
            }}
            trail={hands ? [] : WEEK.slice(0, m.day + 1).map((d) => [d.morning, d.rain])} />
        </div>
      </>
    )
  }

  return (
    <Project
      id="plant" name="PlantSense" tone="t-moss" repo="PlantSense"
      stack="React 19, Recharts, Vite. Designed around an ESP32 board with LoRa radio. The full dashboard also tracks temperature, humidity and a health score."
      limits={
        <p>
          The sensor readings are simulated, in the dashboard as well as here, and the week above is made
          up. Connecting a real soil sensor is on my list. The limits per species are starting points and
          have not been tested on live plants.
        </p>
      }
      story={
        <Story
          id="plant" name="PlantSense" layout="bleed"
          lead="Decides whether a plant needs water now, or whether the rain will do it. Scroll through one week with a Monstera."
          stage={stage} reset={reset}
          goal={{
            ask: 'Find a plant that is too dry, and should still not be watered.', done: moisture < threshold && act === 'SKIP',
            learned: 'Rain above 55% is checked before the soil, so a dry plant waits for it.',
          }}
          steps={[
            { title: 'The soil dries, day by day', text: <p>Every morning the rule looks at two numbers: how wet the soil is, and the chance of rain. On the map, the point drifts left as the soil dries. Nothing to do yet.</p> },
            { title: 'Wednesday, it crosses the line', text: <p>A Monstera counts as dry below {SPECIES.monstera.threshold}%. The sky is clear, so waiting won’t help, and the answer is to water.</p> },
            { title: 'Saturday, dry again, but a storm is due', text: <p>Same dry soil, other answer. With an {WEEK[5].rain}% chance of rain, the rule leaves it to the sky.</p> },
          ]}
        >
          <Range label="Soil moisture" value={moisture} onChange={setMoisture} />
          <Range label="Chance of rain" value={rain} onChange={setRain} />
          <label className="field">Species
            <select value={species} onChange={(e) => setSpecies(e.target.value as SpeciesKey)}>
              {Object.entries(SPECIES).map(([k, s]) => <option key={k} value={k}>{s.name}, dry below {s.threshold}%</option>)}
            </select>
          </label>
          <div role="status">
            <p className="verdict">{WORDS[act]}</p>
            <p className="why">{why}</p>
          </div>
          <Change>
            {change
              ? `If ${change.axis === 'soil' ? 'the soil' : 'the chance of rain'} were ${change.up ? 'up' : 'down'} at ${change.to}%, the answer would be to ${THEN[change.act]}.`
              : 'Nothing on its own. The soil is wet and rain is likely, so both would have to change.'}
          </Change>
          <Examples items={[{ label: 'Dry, clear sky', load: () => set(18, 10) }, { label: 'Soaked', load: () => set(84, 20) }]} />
          <LiveCode repo="PlantSense" file="src/App.jsx" lines={[
            { code: 'if (m < thr && rain < 35) return {act:"WATER", …}', live: `${moisture} < ${threshold}, ${rain} < 35`, ran: moisture < threshold && rain < 35 },
            { code: 'if (rain > 55) return {act:"SKIP", …}', live: `${rain} > 55`, ran: !(moisture < threshold && rain < 35) && rain > 55 },
            { code: 'if (m < thr) return {act:"WATER", …}', live: `${moisture} < ${threshold}`, ran: moisture < threshold && rain >= 35 && rain <= 55 },
            { code: 'if (m > 70) return {act:"SKIP", …}', live: `${moisture} > 70`, ran: moisture >= threshold && rain <= 55 && moisture > 70 },
            { code: 'return {act:"HOLD", …}', ran: act === 'HOLD' },
          ]} />
        </Story>
      }
    />
  )
}
