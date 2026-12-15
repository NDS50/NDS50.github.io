import { Plate } from '../components/Plate'
import { useSeen } from '../lib/hooks'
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

const drawHello = drawWords(['SAY HELLO'], ['SAY', 'HELLO'])

export function About() {
  return (
    <section className="about" id="about" aria-labelledby="about-h">
      <div className="wrap">
        <h2 id="about-h">About me</h2>
        <div className="about-text">
          <p className="lead">
            I’m Naushad Siddiqui, studying for a B.Tech in computer science. I like problems where the input
            is messy and someone still needs a straight answer.
          </p>
          <p>
            Most of my work is in Python: MediaPipe and OpenCV for vision, PyTorch and scikit-learn for
            models, FastAPI to serve them. I build the front end too, usually in React and TypeScript. With a
            teammate I also made an{' '}
            <a className="link" href="https://github.com/NDS50/smart-inventory-management">inventory manager</a> in
            FastAPI and Next.js.
          </p>
          <p>
            The demos on this page are ports of the original code. Automated tests compare them with the
            answers the originals give.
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
  return (
    <footer className="contact" id="contact" ref={ref}>
      <Plate className="hello" draw={drawHello} palette={HELLO} noise={seen ? 0.06 : 1} lens seed={77}
        dot={(w) => (w < 720 ? [1.3, 3.6] : [2.2, 8])} />
      <div className="wrap">
        <h2>Say hello</h2>
        <p className="lead">Hiring, collaborating, or curious how something works? Message me.</p>
        <p className="actions">
          <a className="button" href="https://www.linkedin.com/in/naushad-siddiqui-nds50">Message me on LinkedIn</a>
          <a className="link" href="https://github.com/NDS50">See my GitHub</a>
        </p>
      </div>
    </footer>
  )
}
