import { useEffect, useRef, useState } from 'react'
import { Change, Examples } from '../components/Explain'
import { LiveCode } from '../components/LiveCode'
import { Project } from '../components/Project'
import { Story, type Scene } from '../components/Story'
import { PoseTurn } from '../figures/PoseTurn'
import { BONES, H, moveJoint, W } from '../lib/body'
import { DotField, type Classify } from '../lib/dotfield'
import { useReducedMotion } from '../lib/hooks'
import { bodyAngles, checkForm, FORM_RULES, type AngleName, type Body, type Joint } from '../lib/pose'
import { LOW, PINNED, pushup, sag } from '../lib/rep'
import { lerp, seg } from '../lib/story'
import { poseChange } from '../lib/why'

type Exercise = keyof typeof FORM_RULES

/** Each starts with one mistake, so there is something to fix. */
const EXERCISES: Record<Exercise, { label: string; pinned: Joint[]; body: Body }> = {
  pushup: {
    label: 'Push-up', pinned: PINNED,
    body: { head: [92, 138], shoulder: [130, 165], elbow: [182, 197], wrist: [134, 250], hip: [242, 236], knee: [318, 236], ankle: [392, 250] },
  },
  pullup: {
    label: 'Pull-up', pinned: ['wrist'],
    body: { head: [232, 104], shoulder: [240, 142], elbow: [266, 88], wrist: [250, 30], hip: [244, 218], knee: [262, 262], ankle: [234, 300] },
  },
  handstand: {
    label: 'Handstand push-up', pinned: ['wrist'],
    body: { head: [214, 262], shoulder: [236, 226], elbow: [292, 238], wrist: [270, 296], hip: [262, 150], knee: [222, 92], ankle: [226, 30] },
  },
}

/** The same exercises held inside every range. */
const GOOD: Record<Exercise, Body> = {
  pushup: LOW,
  pullup: { head: [236, 71], shoulder: [232, 110], elbow: [284, 80], wrist: [250, 30], hip: [242, 185], knee: [247, 232], ankle: [240, 279] },
  handstand: { head: [211, 266], shoulder: [237, 232], elbow: [294, 239], wrist: [270, 296], hip: [240, 152], knee: [217, 85], ankle: [227, 24] },
}

const PALETTE = [
  ['#f6cf74', '#fadf9c', '#eebf55', '#f9d786'],
  ['#1c4a3d', '#2a6350', '#153a31'],
  ['#c5371f', '#b52d3c', '#d04524'],
]
const DRAGGABLE: Joint[] = ['shoulder', 'elbow', 'hip', 'knee']
const CENTRE: Record<AngleName, Joint> = { Elbow: 'elbow', Shoulder: 'shoulder', Trunk: 'hip', Knee: 'knee' }
const THICK = [0, 10, 9, 17, 13, 10]

const ENDS: Record<AngleName, [Joint, Joint]> = { Elbow: ['shoulder', 'wrist'], Shoulder: ['elbow', 'hip'], Trunk: ['shoulder', 'knee'], Knee: ['hip', 'ankle'] }

function classifyBody(body: Body, wrong: Joint[], { x: left, y: top, k }: { x: number; y: number; k: number }): Classify {
  const bones = BONES.map(([p, q], i) => ({ a: body[p], b: body[q], r: THICK[i] })).slice(1)
  const bad = wrong.map((j) => body[j])
  return (px, py) => {
    const x = (px - left) / k
    const y = (py - top) / k
    for (const [bx, by] of bad) if ((x - bx) ** 2 + (y - by) ** 2 < 23 ** 2) return 2
    if ((x - body.head[0]) ** 2 + (y - body.head[1]) ** 2 < 21 ** 2) return 1
    for (const { a, b, r } of bones) {
      const dx = b[0] - a[0]
      const dy = b[1] - a[1]
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)))
      if ((x - a[0] - t * dx) ** 2 + (y - a[1] - t * dy) ** 2 < r * r) return 1
    }
    return 0
  }
}

/** The arc and the number at one joint. `k` runs from 0, not drawn, to 1. */
function Angle({ body, name, k, good }: { body: Body; name: AngleName; k: number; good?: boolean }) {
  const [cx, cy] = body[CENTRE[name]]
  const [p, q] = ENDS[name].map((j) => Math.atan2(body[j][1] - cy, body[j][0] - cx))
  let sweep = q - p
  if (sweep > Math.PI) sweep -= Math.PI * 2
  if (sweep < -Math.PI) sweep += Math.PI * 2
  const end = p + sweep * k
  const mid = p + sweep / 2
  const R = 27
  return (
    <g className="angle" data-good={good} opacity={Math.min(1, k * 3)}>
      <path d={`M${cx + R * Math.cos(p)} ${cy + R * Math.sin(p)}A${R} ${R} 0 0 ${sweep > 0 ? 1 : 0} ${cx + R * Math.cos(end)} ${cy + R * Math.sin(end)}`} />
      <text x={cx + 48 * Math.cos(mid)} y={cy + 44 * Math.sin(mid)}>{Math.round(bodyAngles(body)[name])}°</text>
    </g>
  )
}

/** The figure in dots, across the whole stage, with what the project measures drawn over it. */
function PoseStage({ scene: { t, hands, grab }, body: mine, rules, seed, drag }: {
  scene: Scene; body: Body; seed: (body: Body) => void; rules: ReturnType<typeof checkForm>['checks']
  drag: (joint: Joint, take: () => void, place: (e: React.PointerEvent) => [number, number]) => object
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const field = useRef<DotField | null>(null)
  const still = useReducedMotion()

  const down = seg(t, 1.2, 2)
  const drop = seg(t, 2.35, 2.95)
  const body = hands ? mine : drop ? sag(EXERCISES.pushup.body, drop) : pushup(down)
  const checks = hands ? rules : checkForm(bodyAngles(body), FORM_RULES.pushup).checks
  const judging = hands || t > 2.25
  const wrong = judging ? checks.filter((c) => !c.ok).map((c) => CENTRE[c.name]) : []
  const noise = lerp(0.62, 0, seg(t, 0.15, 0.9))

  const show = useRef<(w: DOMRect, b: DOMRect) => Classify>(null!)
  show.current = (w, b) => classifyBody(body, wrong, { x: b.left - w.left, y: b.top - w.top, k: b.width / W })
  const latest = useRef(noise)
  latest.current = noise
  const boxes = () => [canvas.current!.getBoundingClientRect(), frame.current!.getBoundingClientRect()] as const

  useEffect(() => {
    const el = canvas.current!
    const f = new DotField(el, PALETTE, still)
    field.current = f
    let size = ''
    const ro = new ResizeObserver(() => {
      const [w, b] = boxes()
      const now = `${Math.round(w.width)},${Math.round(b.width)}`
      if (!w.width || now === size) return
      size = now
      const k = Math.min(1.75, b.width / W)
      f.setNoise(latest.current)
      f.layout(w.width, w.height, Math.max(1.6, 2.1 * k), Math.max(3.4, 4.6 * k), 5, show.current(w, b))
    })
    ro.observe(el)
    return () => {
      ro.disconnect()
      f.destroy()
    }
  }, [still])

  const pose = JSON.stringify([body, wrong])
  useEffect(() => {
    if (canvas.current!.clientWidth) field.current?.show(show.current(...boxes()), noise)
  }, [pose, noise])

  const place = (e: React.PointerEvent): [number, number] => {
    const b = frame.current!.getBoundingClientRect()
    return [((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * H]
  }
  /** Carries on from wherever scrolling had put the body. */
  const take = () => {
    if (hands) return
    seed(body)
    grab()
  }
  const found = hands ? 1 : seg(t, 0.55, 1.05)
  const joints = Object.keys(body) as Joint[]

  return (
    <>
      <canvas ref={canvas} className="pose-field" aria-hidden="true" />
      <div className="pose-box" ref={frame}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A person exercising. ${checks.map((c) => `${c.name} ${Math.round(c.value)} degrees`).join(', ')}.`}>
          {BONES.slice(1).map(([p, q], i) => {
            const k = seg(found * 8, i + 1, i + 3)
            return k > 0 && <path key={p + q} className="bone" d={`M${body[p]}L${lerp(body[p][0], body[q][0], k)} ${lerp(body[p][1], body[q][1], k)}`} />
          })}
          {checks.map((c, i) => {
            const k = hands ? 1 : seg(t, 1.05 + i * 0.12, 1.4 + i * 0.12)
            return k > 0 && <Angle key={c.name} body={body} name={c.name} k={k} good={judging ? c.ok : undefined} />
          })}
          {joints.map((j, i) => <circle key={j} className="point" cx={body[j][0]} cy={body[j][1]} r={5.2 * seg(found * 8, i, i + 1)} />)}
        </svg>
        {found > 0.75 && DRAGGABLE.map((j) => (
          <button
            key={j} type="button" className="joint"
            style={{ left: `${(body[j][0] / W) * 100}%`, top: `${(body[j][1] / H) * 100}%` }}
            aria-label={`Move the ${j}. Use the arrow keys.`}
            {...drag(j, take, place)}
          />
        ))}
      </div>
    </>
  )
}

/** 100 dots, filled to a rounded percentage. */
function Hundred({ value, label }: { value: number; label: string }) {
  return (
    <figure className="hundred">
      <svg viewBox="0 0 200 50" aria-hidden="true">
        {Array.from({ length: 100 }, (_, i) => (
          <circle key={i} cx={(i % 20) * 10 + 5} cy={Math.floor(i / 20) * 10 + 5} r="3.7" className={i < Math.round(value) ? 'on' : ''} />
        ))}
      </svg>
      <figcaption><strong>{value}%</strong> {label}</figcaption>
    </figure>
  )
}

export function FitPose() {
  const [exercise, setExercise] = useState<Exercise>('pushup')
  const [body, setBody] = useState(EXERCISES.pushup.body)
  const { pinned } = EXERCISES[exercise]
  const { checks, passed, correct } = checkForm(bodyAngles(body), FORM_RULES[exercise])
  const worst = checks.find((c) => !c.ok)

  const choose = (e: Exercise) => {
    setExercise(e)
    setBody(EXERCISES[e].body)
  }
  const drag = (joint: Joint, take: () => void, place: (e: React.PointerEvent) => [number, number]) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId)
      take()
    },
    onPointerMove: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        const to = place(e)
        setBody((prev) => moveJoint(prev, joint, to, pinned))
      }
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      const step = ({ ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] } as Record<string, number[]>)[e.key]
      if (!step) return
      e.preventDefault()
      take()
      setBody((prev) => moveJoint(prev, joint, [prev[joint][0] + step[0], prev[joint][1] + step[1]], pinned))
    },
  })
  const round = (n: number) => Math.round(n)

  return (
    <Project
      id="fitpose" name="FitPoseAI" tone="t-mustard" repo="FitPoseAI"
      stack="Python, MediaPipe, OpenCV, scikit-learn, PyTorch, Streamlit. Made for the AesCode Nexus 2026 hackathon as team Synthexis."
      limits={
        <>
          <div className="pair">
            <Hundred value={81.3} label="right on data it had not seen" />
            <Hundred value={97.3} label="right on its training data" />
          </div>
          <p>
            That 16-point gap in the Random Forest is what I’m working on. Its labels also come from angle
            rules, not from a trainer, so the score measures agreement with those rules.
          </p>
        </>
      }
      story={
        <Story
          id="fitpose" name="FitPoseAI" layout="bleed"
          lead="Watches someone exercise and says whether their form is right."
          stage={(scene) => <PoseStage scene={scene} body={body} rules={checks} drag={drag} seed={(b) => { setExercise('pushup'); setBody(b) }} />}
          reset={() => choose('pushup')}
          goal={{ ask: 'The hips are too low. Drag a white joint until every rule passes.', done: correct, learned: 'Every angle is in range, so this frame would be labelled correct.' }}
          steps={[
            { title: 'Find the body', text: <p>To a computer, a video frame is only coloured dots. MediaPipe looks through them and finds 33 points on the body.</p> },
            { title: 'Measure the joints', text: <p>Three points make an angle. As the body goes down, watch the elbow close. The project works out 12 joint angles this way, among 161 features for each frame.</p> },
            { title: 'Check the rules', text: <p>Now the hips drop. The trunk leaves its allowed range, and one broken rule is enough to fail the frame. A classifier learns from frames labelled like this.</p> },
          ]}
        >
          <fieldset className="choices">
            <legend>Exercise</legend>
            {(Object.keys(EXERCISES) as Exercise[]).map((e) => (
              <label key={e}>
                <input type="radio" name="exercise" checked={exercise === e} onChange={() => choose(e)} />
                <span>{EXERCISES[e].label}</span>
              </label>
            ))}
          </fieldset>
          <p className="verdict" role="status" data-good={correct}>
            {worst ? `Check the ${worst.name.toLowerCase()}` : 'Good form'}
          </p>
          <ul className="angles">
            {checks.map((c) => (
              <li key={c.name} data-good={c.ok}>
                <span>{c.name}</span>
                <b>{round(c.value)}°</b>
                <span className="track" aria-hidden="true">
                  <i className="zone" style={{ left: `${c.min / 1.8}%`, right: `${100 - c.max / 1.8}%` }} />
                  <i className="mark" style={{ left: `${c.value / 1.8}%` }} />
                </span>
                <small>{c.ok ? 'In range' : 'Out of range'}, {c.min}° to {c.max}°</small>
              </li>
            ))}
          </ul>
          <Change>{poseChange(checks)}</Change>
          <Examples items={[{ label: 'A mistake to fix', load: () => choose(exercise) }, { label: 'Good form', load: () => setBody(GOOD[exercise]) }]} />
          <LiveCode repo="FitPoseAI" file="src/form_labeller.py" lines={[
            { code: 'for angle_name, (lo, hi) in rules.items():', live: `${passed} of ${checks.length} pass` },
            { code: '    val = angles.get(angle_name)', live: worst && `${worst.name} ${round(worst.value)}` },
            { code: '    if val is not None and not (lo <= val <= hi):', live: worst && `not ${worst.min} to ${worst.max}` },
            { code: '        return LABEL_INCORRECT', ran: !correct },
            { code: 'return LABEL_CORRECT', ran: correct },
          ]} />
        </Story>
      }
    >
      <PoseTurn />
    </Project>
  )
}
