import { useMemo, useState } from 'react'
import { Change, Examples } from '../components/Explain'
import { Project } from '../components/Project'
import { Range } from '../components/Range'
import { IdSteps } from '../figures/IdSteps'
import { rng } from '../lib/quantum'
import { verify } from '../lib/verify'
import { verifyChange } from '../lib/why'

const CARD = { name: 'Meera Kulkarni', dob: '27-09-2001', address: '14 Lake Road, Pune 411004' }
type Field = keyof typeof CARD
const FIELDS: Field[] = ['name', 'dob', 'address']
const LABEL: Record<Field, string> = { name: 'Name', dob: 'Date of birth', address: 'Address' }

/** Characters that optical readers commonly confuse. */
const CONFUSED: Record<string, string> = {
  a: 'o', e: 'c', i: 'l', l: '1', o: '0', r: 'n', u: 'v', n: 'h', k: 'h', M: 'N', K: 'X', R: 'B', L: 'I', P: 'F',
  d: 'cl', 0: 'O', 1: 'l', 2: 'Z', 4: 'A', 7: '1', 9: 'g',
}
function misread(text: string, smudge: number, seed: number) {
  const next = rng(seed)
  return [...text].map((ch) => (next() < smudge * 0.75 && CONFUSED[ch] ? CONFUSED[ch] : ch)).join('')
}

const RIGHT: Record<Field, string> = { name: 'Meera Kulkarni', dob: '2001-09-27', address: 'Pune 411004, 14 Lake Road' }
/** A different person holding the same card. */
const OTHER: Record<Field, string> = { name: 'Rohan Deshmukh', dob: '1998-03-12', address: '14 Lake Road, Pune 411004' }

const OUTCOME = { PASS: 'Match', WARN: 'Needs a check', FAIL: 'No match' }

/** Smudges and the portrait are drawn once from a fixed seed. */
const speck = rng(40)
const SPECKS = Array.from({ length: 150 }, () => ({
  x: 118 + speck() * 272, y: 62 + speck() * 170, r: 1.5 + speck() * 6, at: speck(),
}))
const FACE = (() => {
  const dots: { x: number; y: number; c: number }[] = []
  for (let y = 0; y < 14; y++)
    for (let x = 0; x < 11; x++) {
      const px = x + (y % 2) / 2
      const head = ((px - 5.2) / 2.7) ** 2 + ((y - 4.8) / 3.4) ** 2 < 0.92
      const body = ((px - 5.2) / 5) ** 2 + ((y - 14) / 5) ** 2 < 1
      dots.push({ x: 26 + px * 7, y: 74 + y * 6.6, c: head ? 1 : body ? 2 : 0 })
    }
  return dots
})()

export function Mosip() {
  const [smudge, setSmudge] = useState(20)
  const [typed, setTyped] = useState(RIGHT)
  const read = useMemo(
    () => Object.fromEntries(FIELDS.map((f, i) => [f, misread(CARD[f], smudge / 100, 31 + i)])) as Record<Field, string>,
    [smudge],
  )
  const result = verify(read, typed)
  const { fields, average, verdict } = result
  const load = (s: number, t: Record<Field, string>) => () => {
    setSmudge(s)
    setTyped(t)
  }

  return (
    <Project
      id="mosip" name="MOSIP Decode" tone="t-mist" repo="mosip-ocr-system"
      lead="Reads an identity document and checks it against what someone typed. The document never leaves the machine. Smudge the card, or type the wrong details."
      stack="Python, FastAPI, EasyOCR, OpenCV, RapidFuzz. The OCR runs on a CPU and reads English and Hindi."
      how={
        <p>
          The text reader tries the page at three rotations and keeps the one it is most sure of. Rules then
          find each field by its label. Names are compared letter by letter, dates by the day they mean,
          and addresses with the words in any order. An average of 90 passes, and 70 asks for a check.
        </p>
      }
      explain={<IdSteps card={CARD} read={read} typed={typed} labels={LABEL} result={result} />}
      limits={
        <p>
          The text reader is too large to run on this page, so the demo imitates its mistakes by swapping
          look-alike characters. The matching is the project’s own. Field rules were written for a few
          layouts, so an unfamiliar card can lose a field. The person shown is made up.
        </p>
      }
    >
      <div className="demo mosip">
        <div>
          <svg className="idcard" viewBox="0 0 410 258" role="img" aria-label={`Sample identity card for ${CARD.name}, born ${CARD.dob}, ${CARD.address}`}>
            <rect width="410" height="258" rx="16" className="card-bg" />
            <text x="24" y="42" className="card-title">Sample identity card</text>
            {FACE.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r="3" className={`face${d.c}`} />)}
            {FIELDS.map((f, i) => (
              <g key={f} transform={`translate(128 ${86 + i * 54})`}>
                <text className="card-label">{LABEL[f]}</text>
                <text y="22" className="card-value">{CARD[f]}</text>
              </g>
            ))}
            {SPECKS.map((s, i) => (
              <circle key={i} cx={s.x} cy={s.y} r={s.r} className="speck" style={{ transform: `scale(${s.at < (smudge / 100) * 0.85 ? 1 : 0})` }} />
            ))}
          </svg>
          <Range label="Smudge on the card" value={smudge} onChange={setSmudge} />
        </div>
        <div className="match">
          {FIELDS.map((f, i) => (
            <div className="match-row" key={f} data-good={fields[i].match}>
              <label htmlFor={`m-${f}`}>{LABEL[f]}</label>
              <input id={`m-${f}`} value={typed[f]} maxLength={48} autoComplete="off" spellCheck={false}
                onChange={(e) => setTyped({ ...typed, [f]: e.target.value })} />
              <p>Read from card: <samp>{read[f]}</samp></p>
              <b aria-label={`${LABEL[f]} score`}>{Math.round(fields[i].score)}</b>
            </div>
          ))}
          <p className="verdict" role="status" data-verdict={verdict}>
            {OUTCOME[verdict]}, {Math.round(average)} of 100
          </p>
          <Change>{verifyChange(result)}</Change>
          <Examples items={[
            { label: 'Clean card', load: load(0, RIGHT) },
            { label: 'Heavy smudge', load: load(75, RIGHT) },
            { label: 'Someone else', load: load(0, OTHER) },
          ]} />
        </div>
      </div>
    </Project>
  )
}
