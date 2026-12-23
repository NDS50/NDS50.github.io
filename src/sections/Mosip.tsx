import { useMemo, useState } from 'react'
import { Change, Examples } from '../components/Explain'
import { LiveCode } from '../components/LiveCode'
import { Project } from '../components/Project'
import { Range } from '../components/Range'
import { Story } from '../components/Story'
import { CardStage } from '../figures/CardStage'
import { CARD, FIELDS, readCard, shows, SPECKS, TEXT, under, type Field, type Wiped } from '../lib/card'
import { verify } from '../lib/verify'
import { verifyChange } from '../lib/why'

const LABEL: Record<Field, string> = { name: 'Name', dob: 'Date of birth', address: 'Address' }

const RIGHT: Record<Field, string> = { name: 'Meera Kulkarni', dob: '2001-09-27', address: 'Pune 411004, 14 Lake Road' }
/** A different person holding the same card. */
const OTHER: Record<Field, string> = { name: 'Rohan Deshmukh', dob: '1998-03-12', address: '14 Lake Road, Pune 411004' }

const OUTCOME = { PASS: 'Match', WARN: 'Needs a check', FAIL: 'No match' }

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

function Card({ smudge, wiped }: { smudge: number; wiped: Wiped }) {
  return (
    <g className="idcard">
      <rect width="410" height="258" rx="16" className="card-bg" />
      <text x="24" y="42" className="card-title">Sample identity card</text>
      {FACE.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r="3" className={`face${d.c}`} />)}
      {FIELDS.map((f, i) => (
        <g key={f}>
          <text x={TEXT.x} y={TEXT.y(i) - 21} className="card-label">{LABEL[f]}</text>
          <text x={TEXT.x} y={TEXT.y(i)} textLength={CARD[f].length * TEXT.advance} className="card-value">{CARD[f]}</text>
        </g>
      ))}
      {SPECKS.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} className="speck" style={{ transform: `scale(${shows(i, smudge, wiped) ? 1 : 0})` }} />
      ))}
    </g>
  )
}

const CLEAN: Wiped = new Set()

export function Mosip() {
  const [smudge, setSmudge] = useState(20)
  const [wiped, setWiped] = useState(CLEAN)
  const [typed, setTyped] = useState(RIGHT)
  const [look, setLook] = useState<'card' | 'scores'>('scores')
  const read = useMemo(() => readCard(smudge, wiped), [smudge, wiped])
  const result = verify(read, typed)
  const { fields, average, verdict } = result
  const load = (s: number, t: Record<Field, string>) => () => {
    setSmudge(s)
    setWiped(CLEAN)
    setTyped(t)
    setLook('scores')
  }
  const rub = (x: number, y: number) => {
    const hit = under(x, y).filter((i) => !wiped.has(i))
    if (hit.length) setWiped((old) => new Set([...old, ...hit]))
  }
  const sum = fields.map((f) => Math.round(f.score)).join(' + ')

  return (
    <Project
      id="mosip" name="MOSIP Decode" tone="t-mist" repo="mosip-ocr-system"
      stack="Python, FastAPI, EasyOCR, OpenCV, RapidFuzz. The OCR runs on a CPU and reads English and Hindi."
      limits={
        <p>
          The text reader is too large to run on this page, so the demo imitates its mistakes: a letter
          under a smudge turns into a look-alike. The matching is the project’s own. Field rules were written for a few
          layouts, so an unfamiliar card can lose a field. The person shown is made up.
        </p>
      }
      story={
        <Story
          id="mosip" name="MOSIP Decode" layout="side flip"
          lead="Reads an identity document and checks it against what someone typed. The document never leaves the machine."
          stage={(scene) => (
            <CardStage scene={scene} keys={FIELDS} card={<Card smudge={smudge} wiped={wiped} />} read={read} typed={typed} labels={LABEL} result={result} look={look} setLook={setLook} rub={rub} />
          )}
          reset={load(20, RIGHT)}
          goal={{ ask: 'One smudged digit spoiled the date. Rub the card clean until it is a match.', done: verdict === 'PASS', learned: 'A match. One date at zero had cost the average a third of its points.' }}
          steps={[
            { title: 'Turn it upright', text: <p>A photo can be sideways. The reader tries it upright, then turned each way, and keeps the one it is most sure of.</p> },
            { title: 'Read the text', text: <p>EasyOCR finds each line and says what it thinks is there. A smudged letter comes out as one that looks like it, and nothing later can look at the photo again.</p> },
            { title: 'Line it up with what was typed', text: <p>Letters shared in the same order earn points. An address has its words sorted first. A date counts by the day it means, so 27-09-2001 and 2001-09-27 can agree.</p> },
            { title: 'Average and decide', text: <p>From 90 it is a match. From 70 a person should check. Below that it is no match.</p> },
          ]}
        >
          <Range label="Smudge on the card" value={smudge} onChange={(n) => { setSmudge(n); setWiped(CLEAN); setLook('card') }} />
          <div className="match">
            {FIELDS.map((f, i) => (
              <div className="match-row" key={f} data-good={fields[i].match}>
                <label htmlFor={`m-${f}`}>{LABEL[f]}, as typed</label>
                <input id={`m-${f}`} value={typed[f]} maxLength={36} autoComplete="off" spellCheck={false}
                  onChange={(e) => { setTyped({ ...typed, [f]: e.target.value }); setLook('scores') }} />
                <b aria-label={`${LABEL[f]} score`}>{Math.round(fields[i].score)}</b>
                <p>Read from card: <samp>{read[f]}</samp></p>
              </div>
            ))}
          </div>
          <p className="verdict" role="status" data-verdict={verdict}>
            {OUTCOME[verdict]}, {Math.round(average)} of 100
          </p>
          <Change>{verifyChange(result)}</Change>
          <Examples items={[
            { label: 'Clean card', load: load(0, RIGHT) },
            { label: 'Heavy smudge', load: load(75, RIGHT) },
            { label: 'Someone else', load: load(0, OTHER) },
          ]} />
          <LiveCode repo="mosip-ocr-system" file="app/modules/verification/engine.py" lines={[
            { code: 'match = score >= 85', live: `${fields.filter((f) => f.match).length} of 3 fields` },
            { code: 'avg = total_score / count if count > 0 else 0', live: `(${sum}) / 3 = ${Math.round(average)}` },
            { code: 'overall = "PASS" if avg >= 90 else "WARN" if avg >= 70 else "FAIL"', live: verdict, ran: true },
          ]} />
        </Story>
      }
    />
  )
}
