import { useMemo, useState } from 'react'
import { Plate } from '../components/Plate'
import { useSolved } from '../lib/goals'
import { useSeen } from '../lib/hooks'
import { ITEMS } from '../lib/pictograms'
import { drawWords } from '../lib/words'

const NEXT = [
  { title: 'Close FitPoseAI’s gap between training and unseen clips', state: 'In progress' },
  { title: 'Align more than two DNA sequences at once', state: 'Idea' },
  { title: 'Give PlantSense a real soil sensor', state: 'Idea' },
]
const HELLO = [
  ['#1f5a4b', '#2a6b59', '#184a3e', '#33796a'],
  ['#e9efb4', '#d9e37f', '#f3c85a'],
]

const FIRST = 'SAY HELLO'
/** On a narrow plate the words stack, and one long word is cut in two. */
const stack = (s: string) => {
  const words = s.split(' ').filter(Boolean)
  if (words.length === 1 && s.length > 6) return [s.slice(0, Math.ceil(s.length / 2)), s.slice(Math.ceil(s.length / 2))]
  return words.length > 2 ? [words[0], words.slice(1).join(' ')] : words
}

export function About() {
  return (
    <section className="about" id="about" aria-labelledby="about-h" tabIndex={-1}>
      <div className="wrap">
        <h2 id="about-h">About me</h2>
        <div className="about-text">
          <p className="lead">
            I’m Naushad Siddiqui, studying for a B.Tech in computer science. I like problems where the input
            is messy and someone still needs a straight answer.
          </p>
          <p>
            Most of my work is in Python: MediaPipe and OpenCV for vision, PyTorch and scikit-learn for
            models, FastAPI to serve them. I build the front end too, usually in React and TypeScript.
          </p>
          <p>
            The demos on this page follow the original code, rule for rule. Automated tests compare them with
            the answers the originals give.
          </p>
        </div>
        <div className="next">
          <h3>What I’m working on next</h3>
          <ul>
            {NEXT.map((n) => <li key={n.title}><span>{n.title}</span> <em>{n.state}</em></li>)}
          </ul>
          <p><a className="link" href="https://github.com/NDS50/NDS50/issues?q=label%3Aroadmap">Vote on what comes first</a></p>
        </div>
      </div>
    </section>
  )
}

export function Contact() {
  const [ref, seen] = useSeen<HTMLElement>(0.5)
  const [text, setText] = useState(FIRST)
  const solved = useSolved()
  const next = ITEMS.find((i) => !solved.includes(i.id))
  const draw = useMemo(() => {
    const word = text.trim().toUpperCase() || FIRST
    return drawWords([word], stack(word))
  }, [text])
  return (
    <footer className="contact" id="contact" ref={ref} tabIndex={-1}>
      <Plate className="hello" draw={draw} palette={HELLO} noise={seen ? 0.06 : 1} lens seed={77}
        dot={(w) => (w < 720 ? [1.3, 3.6] : [2.2, 8])} />
      <div className="wrap">
        <h2>Say hello</h2>
        <div className="contact-text">
          <p className="lead">Hiring, collaborating, or curious how something works? Message me.</p>
          <p className="actions">
            <a className="button" href="https://www.linkedin.com/in/naushad-siddiqui-nds50">Message me on LinkedIn</a>
            <a className="link" href="https://github.com/NDS50">See my GitHub</a>
          </p>
        </div>
        <div className="contact-play">
          <label className="field">Write something in the dots
            <input value={text} maxLength={12} onChange={(e) => setText(e.target.value)} spellCheck={false} autoComplete="off" />
          </label>
          <p className="score" role="status">
            <span className="beads" aria-hidden="true">{ITEMS.map((i) => <i key={i.id} data-on={solved.includes(i.id)} />)}</span>
            {next ? <span>You solved {solved.length} of 6. <a className="link" href={`#${next.id}-try`}>Try {next.name}</a></span> : <span>You solved all six. Thank you for playing.</span>}
          </p>
        </div>
      </div>
    </footer>
  )
}
