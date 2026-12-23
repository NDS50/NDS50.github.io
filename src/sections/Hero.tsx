import { useState } from 'react'
import { Plate } from '../components/Plate'
import { Range } from '../components/Range'
import { PLATE } from '../lib/palette'
import { drawWords } from '../lib/words'

const drawName = drawWords(['NAUSHAD'], ['NAU', 'SHAD'])
const dotSize = (w: number): [number, number] => (w < 720 ? [1.9, 5.2] : [2.6, Math.min(11, w / 130)])

export function Hero() {
  const [noise, setNoise] = useState(10)
  return (
    <div className="hero">
      <Plate className="hero-plate" draw={drawName} palette={PLATE} noise={noise / 100} from={1} dot={dotSize} lens deep seed={11} />
      <div className="wrap hero-text">
        <h1><span>I’m Naushad. </span>I turn noisy input into decisions you can rely on.</h1>
        <div className="hero-side">
          <Range label="Noise in the picture above" value={noise} onChange={setNoise} />
          <p>
            I’m a computer science student building machine-learning and computer-vision systems, and the
            FastAPI and React around them. Every project below runs on this page. Change the input and
            watch the decision change.
          </p>
          <p className="actions">
            <a className="button" href="#projects">Try the projects</a>
            <a className="link" href="https://github.com/NDS50">GitHub</a>
            <a className="link" href="https://www.linkedin.com/in/naushad-siddiqui-nds50">LinkedIn</a>
            <a className="link" href="https://nds50.github.io/marble-run/">See it in 3D</a>
          </p>
        </div>
      </div>
    </div>
  )
}
