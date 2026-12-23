import { useEffect, useState, type ReactNode } from 'react'
import { useGoal } from '../lib/goals'
import { useStory } from '../lib/hooks'

/** `t` is the step being read. `hands` is true while the visitor has the figure: at the end, or after `grab`. */
export type Scene = { t: number; hands: boolean; end: boolean; grab: () => void }
type Step = { title: string; text: ReactNode }
type Props = {
  id: string
  name: string
  lead: string
  /** `side` puts the figure beside the words, `bleed` behind them, `top` above them. */
  layout: 'side' | 'side flip' | 'bleed' | 'top'
  stage: (scene: Scene) => ReactNode
  /** Puts the figure back to how the last step starts, after the visitor held it part way through. */
  reset: () => void
  steps: Step[]
  /** Something to try with the figure at the end, whether it has been done, and what that showed. */
  goal: { ask: string; done: boolean; learned: string }
  children: ReactNode
}

export const Tick = () => (
  <svg className="tick" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M7 12.5l3.4 3.4L17 9" pathLength="1" /></svg>
)

/** A figure that stays put while the words go by. Scrolling plays it, then hands it over. It can also be taken hold of on the way. */
export function Story({ id, name, lead, layout, stage, reset, steps, goal, children }: Props) {
  const [ref, t] = useStory()
  const last = steps.length + 1
  const end = t > last - 0.35
  const [from, setFrom] = useState<number | null>(null)
  const held = !end && from !== null && Math.abs(t - from) < 0.08
  const hands = end || held
  const solved = useGoal(id, goal.done && end)
  // Scrolling on takes the figure back.
  useEffect(() => {
    if (from === null || held) return
    setFrom(null)
    reset()
  })
  const now = Math.min(last, Math.round(t))
  return (
    <div className={`story ${layout}`} ref={ref}>
      <header data-part>
        <h2 id={`${id}-h`}>{name}</h2>
        <p className="lead">{lead}</p>
        <p><a className="link" href={`#${id}-try`}>Skip to the controls<span className="sr"> for {name}</span></a></p>
      </header>
      <div className="stage">
        {stage({ t, hands, end, grab: () => { if (!end) setFrom(t) } })}
        <p className="driver" data-hands={hands} aria-hidden="true">
          <span className="beads">{Array.from({ length: last + 1 }, (_, i) => <i key={i} data-on={i <= now} />)}</span>
          {held ? 'You have it. Scroll to go on' : !end ? 'Scroll plays it, or take hold' : solved ? 'You did it' : 'Your turn'}
        </p>
      </div>
      <div className="steps">
        {steps.map((s, i) => (
          <div className="step" key={s.title} data-part data-now={now === i + 1}>
            <h3>{s.title}</h3>
            {s.text}
          </div>
        ))}
        <div className="step hands" data-part id={`${id}-try`} tabIndex={-1}>
          <div className="panel">
            <div>
              <h3>Your turn</h3>
              <p className="goal" role="status" data-done={solved}>
                <Tick /> <span>{solved ? goal.learned : goal.ask}</span>
              </p>
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}
