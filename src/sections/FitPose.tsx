import { useEffect, useRef, useState } from 'react'
import { Change, Examples } from '../components/Explain'
import { Project } from '../components/Project'
import { PoseTurn } from '../figures/PoseTurn'
import { BONES, H, moveJoint, W } from '../lib/body'
import { DotField, type Classify } from '../lib/dotfield'
import { useReducedMotion } from '../lib/hooks'
import { bodyAngles, checkForm, FORM_RULES, type AngleName, type Body, type Joint } from '../lib/pose'
import { poseChange } from '../lib/why'

type Exercise = keyof typeof FORM_RULES

/** Each starts with one mistake, so there is something to fix. */
const EXERCISES: Record<Exercise, { label: string; pinned: Joint[]; body: Body }> = {
  pushup: {
    label: 'Push-up', pinned: ['wrist', 'ankle'],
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
  pushup: { head: [89, 135], shoulder: [124, 166], elbow: [178, 194], wrist: [134, 250], hip: [243, 225], knee: [318, 238], ankle: [392, 250] },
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

function classifyBody(body: Body, wrong: Set<Joint>, scale: number): Classify {
  const bones = BONES.map(([p, q], i) => ({ a: body[p], b: body[q], r: THICK[i] })).slice(1)
  const bad = [...wrong].map((j) => body[j])
  return (px, py) => {
    const x = px / scale
    const y = py / scale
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
  const canvas = useRef<HTMLCanvasElement>(null)
  const field = useRef<DotField | null>(null)
  const still = useReducedMotion()
  const { pinned } = EXERCISES[exercise]
  const { checks, passed, correct } = checkForm(bodyAngles(body), FORM_RULES[exercise])
  const wrong = checks.filter((c) => !c.ok)
  const worst = wrong[0]

  const classify = (w: number) => classifyBody(body, new Set(wrong.map((c) => CENTRE[c.name])), w / W)
  const latest = useRef(classify)
  latest.current = classify

  useEffect(() => {
    const el = canvas.current!
    const f = new DotField(el, PALETTE, still)
    field.current = f
    let width = 0
    const ro = new ResizeObserver(() => {
      if (!el.clientWidth || el.clientWidth === width) return
      width = el.clientWidth
      const k = width / W
      f.layout(width, el.clientHeight, Math.max(1.6, 2.1 * k), Math.max(3.4, 4.6 * k), 5, latest.current(width))
    })
    ro.observe(el)
    return () => {
      ro.disconnect()
      f.destroy()
    }
  }, [still])

  useEffect(() => {
    if (canvas.current) field.current?.setClassify(latest.current(canvas.current.clientWidth))
  }, [body, exercise])

  const choose = (e: Exercise) => {
    setExercise(e)
    setBody(EXERCISES[e].body)
  }
  const drag = (joint: Joint) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => e.currentTarget.setPointerCapture(e.pointerId),
    onPointerMove: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
      const b = canvas.current!.getBoundingClientRect()
      const k = W / b.width
      const x = (e.clientX - b.left) * k
      const y = (e.clientY - b.top) * k
      setBody((prev) => moveJoint(prev, joint, [x, y], pinned))
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      const step = ({ ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] } as Record<string, number[]>)[e.key]
      if (!step) return
      e.preventDefault()
      setBody((prev) => moveJoint(prev, joint, [prev[joint][0] + step[0], prev[joint][1] + step[1]], pinned))
    },
  })

  return (
    <Project
      id="fitpose" name="FitPoseAI" tone="t-mustard" repo="FitPoseAI"
      lead="Watches someone exercise and says whether their form is right. This one has a mistake in it. Drag a joint to fix it."
      stack="Python, MediaPipe, OpenCV, scikit-learn, PyTorch, Streamlit. Made for the AesCode Nexus 2026 hackathon as team Synthexis."
      how={
        <p>
          MediaPipe finds 33 points on the body in each video frame. From those I compute 161 features,
          including 12 joint angles, and a classifier decides if the form holds. The demo uses the angle
          formula and the allowed ranges from the repository, in two dimensions.
        </p>
      }
      explain={<PoseTurn />}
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
    >
      <div className="demo pose">
        <div className="pose-stage">
          <canvas ref={canvas} aria-hidden="true" />
          {DRAGGABLE.map((j) => (
            <button
              key={j} type="button" className="joint"
              style={{ left: `${(body[j][0] / W) * 100}%`, top: `${(body[j][1] / H) * 100}%` }}
              aria-label={`Move the ${j}. Use the arrow keys.`}
              {...drag(j)}
            />
          ))}
        </div>
        <div className="panel">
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
            {correct ? 'Good form' : `Check the ${worst.name.toLowerCase()}`}
          </p>
          <ul className="angles">
            {checks.map((c) => (
              <li key={c.name} data-good={c.ok}>
                <span>{c.name}</span>
                <b>{Math.round(c.value)}°</b>
                <span className="track" aria-hidden="true">
                  <i className="zone" style={{ left: `${c.min / 1.8}%`, right: `${100 - c.max / 1.8}%` }} />
                  <i className="mark" style={{ left: `${c.value / 1.8}%` }} />
                </span>
                <small>{c.ok ? 'In range' : 'Out of range'}, {c.min}° to {c.max}°</small>
              </li>
            ))}
          </ul>
          <p className="fine">{passed} of {checks.length} rules pass.</p>
          <Change>{poseChange(checks)}</Change>
          <Examples items={[{ label: 'A mistake to fix', load: () => choose(exercise) }, { label: 'Good form', load: () => setBody(GOOD[exercise]) }]} />
        </div>
      </div>
    </Project>
  )
}
