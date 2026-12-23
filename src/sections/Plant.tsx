import { useEffect, useRef, useState } from 'react'
import { Change, Examples } from '../components/Explain'
import { Project } from '../components/Project'
import { Range } from '../components/Range'
import { DecisionMap } from '../figures/DecisionMap'
import { classifyFrom, DotField } from '../lib/dotfield'
import { useReducedMotion } from '../lib/hooks'
import { decide, SPECIES, type SpeciesKey } from '../lib/plant'
import { plantChange } from '../lib/why'

const PALETTE = [
  ['#c6d896', '#d5e2ac', '#b9cd83', '#cddc9f'],
  ['#1f6a43', '#2f7d4b', '#17543a'],
  ['#a8482a', '#b95a33', '#963d27'],
  ['#4a3426', '#5c4231', '#3b291e'],
]
/** The same plant when dry: the leaves turn straw-coloured. */
const DRY = [PALETTE[0], ['#8a6a1f', '#9b7a2c', '#775a1a'], PALETTE[2], PALETTE[3]]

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

const THEN = { WATER: 'water it', SKIP: 'skip watering', HOLD: 'hold off' }
const WORDS = { WATER: 'Water it', SKIP: 'Skip watering', HOLD: 'Hold off' }

export function Plant() {
  const [species, setSpecies] = useState<SpeciesKey>('monstera')
  const [moisture, setMoisture] = useState(34)
  const [rain, setRain] = useState(20)
  const { threshold } = SPECIES[species]
  const { act, why } = decide(moisture, rain, threshold)
  const droop = Math.max(0, Math.min(1, (threshold - moisture) / threshold))
  const dry = moisture < threshold
  const change = plantChange(moisture, rain, threshold)
  const set = (m: number, r: number) => {
    setMoisture(m)
    setRain(r)
  }

  const canvas = useRef<HTMLCanvasElement>(null)
  const field = useRef<DotField | null>(null)
  const still = useReducedMotion()
  const classify = (w: number) => classifyFrom(w, w, (c) => drawPlant(c, w, droop, moisture))
  const latest = useRef(classify)
  latest.current = classify

  useEffect(() => {
    const el = canvas.current!
    const f = new DotField(el, dry ? DRY : PALETTE, still)
    field.current = f
    let width = 0
    const ro = new ResizeObserver(() => {
      if (!el.clientWidth || el.clientWidth === width) return
      width = el.clientWidth
      f.layout(width, width, width / 230, width / 92, 9, latest.current(width))
    })
    ro.observe(el)
    return () => {
      ro.disconnect()
      f.destroy()
    }
  }, [still, dry])

  useEffect(() => {
    if (canvas.current) field.current?.setClassify(latest.current(canvas.current.clientWidth))
  }, [droop, moisture])

  return (
    <Project
      id="plant" name="PlantSense" tone="t-moss" repo="PlantSense"
      lead="Decides whether a plant needs water now, or whether the rain will do it. Every answer comes with its reason."
      stack="React 19, Recharts, Vite. Designed around an ESP32 board with LoRa radio."
      how={
        <p>
          Each species has its own dryness limit. The decision weighs soil moisture against the chance of
          rain, and logs why it chose. The full dashboard also tracks temperature, humidity and a health
          score for up to four plants.
        </p>
      }
      explain={<DecisionMap moisture={moisture} rain={rain} threshold={threshold} set={set} />}
      limits={
        <p>
          The sensor readings are simulated, in the dashboard as well as here. Connecting a real soil sensor
          is on my list. The limits per species are starting points and have not been tested on live plants.
        </p>
      }
    >
      <div className="demo plant">
        <canvas ref={canvas} aria-hidden="true" />
        <div className="panel">
          <label className="field">Species
            <select value={species} onChange={(e) => setSpecies(e.target.value as SpeciesKey)}>
              {Object.entries(SPECIES).map(([k, s]) => <option key={k} value={k}>{s.name}, dry below {s.threshold}%</option>)}
            </select>
          </label>
          <Range label="Soil moisture" value={moisture} onChange={setMoisture} />
          <Range label="Chance of rain" value={rain} onChange={setRain} />
          <div role="status">
            <p className="verdict">{WORDS[act]}</p>
            <p className="why">{why}</p>
          </div>
          <Change>
            {change
              ? `If ${change.axis === 'soil' ? 'the soil' : 'the chance of rain'} were ${change.up ? 'up' : 'down'} at ${change.to}%, the answer would be to ${THEN[change.act]}.`
              : 'Nothing on its own. The soil is wet and rain is likely, so both would have to change.'}
          </Change>
          <Examples items={[{ label: 'Dry, clear sky', load: () => set(18, 10) }, { label: 'Dry, storm coming', load: () => set(18, 85) }, { label: 'Soaked', load: () => set(84, 20) }]} />
        </div>
      </div>
    </Project>
  )
}
