import { useState } from 'react'
import { Explain } from '../components/Explain'
import { pairLetters } from '../lib/letters'
import { normalise, sortTokens, type verify } from '../lib/verify'

const STEPS = [
  { name: 'Turn', text: 'A photo can be sideways. The reader tries it upright, then turned each way, and stops as soon as it is sure enough of the words.' },
  { name: 'Read', text: 'EasyOCR finds each line of text and says what it thinks it says. Smudges turn into wrong letters here, and nothing later can see the photo again.' },
  { name: 'Find', text: 'Rules look for a label such as Name, then take the value beside it or on the next line.' },
  { name: 'Compare', text: 'Each letter that both sides share, in order, earns points. Letters with no partner cost points.' },
  { name: 'Decide', text: 'The scores are averaged. 90 or more is a match, 70 or more needs a person to check, and below that is no match.' },
]
const TINT = '#fbfdfb'

type Props = {
  card: Record<string, string>
  read: Record<string, string>
  typed: Record<string, string>
  labels: Record<string, string>
  result: ReturnType<typeof verify>
}

function Letters({ a, b }: { a: string; b: string }) {
  const pairs = pairLetters(a, b)
  const per = 17
  const rows = Math.ceil(pairs.length / per) || 1
  const size = rows > 2 ? 0.78 : 1
  return (
    <g transform={`translate(${240 - (Math.min(per, pairs.length) * 25 * size) / 2} ${132 - (rows * 68 * size) / 2}) scale(${size})`}>
      {pairs.map((p, i) => (
        <g key={i} transform={`translate(${(i % per) * 25} ${Math.floor(i / per) * 68})`} className={p.same ? 'pair-same' : 'pair-lost'}>
          <rect x="1" width="23" height="58" rx="7" />
          <text x="12.5" y="21">{p.a || '\u00b7'}</text>
          <text x="12.5" y="47">{p.b || '\u00b7'}</text>
        </g>
      ))}
    </g>
  )
}

export function IdSteps({ card, read, typed, labels, result }: Props) {
  const [step, setStep] = useState(3)
  const [key, setKey] = useState('name')
  const keys = Object.keys(card)
  const field = result.fields.find((f) => f.key === key)!
  const tidy = (v: string) => (key === 'address' ? sortTokens(normalise(v)) : normalise(v))
  const dates = key === 'dob'

  return (
    <Explain
      flip ask="Where does a score come from?"
      figure={
        <svg className="idsteps" viewBox="0 0 480 270" role="img" aria-label={`Step ${step + 1}, ${STEPS[step].name}. ${STEPS[step].text}`}>
          {step === 0 && [[-90, 82], [0, 240], [90, 398]].map(([turned, x]) => (
            <g key={x} transform={`translate(${x} 122) rotate(${turned})`} opacity={turned ? 0.45 : 1}>
              <rect x="-62" y="-40" width="124" height="80" rx="8" fill={TINT} />
              <circle cx="-38" cy="-4" r="14" className="face1" />
              {[-18, -2, 14].map((y) => <rect key={y} x="-14" y={y} width={y === 14 ? 62 : 46} height="7" rx="3.5" className="ink" />)}
            </g>
          ))}
          {step === 0 && <text x="240" y="216" className="say">Kept: the way up it can read best</text>}
          {step === 1 && keys.map((k, i) => (
            <g key={k} transform={`translate(34 ${28 + i * 76})`}>
              <text className="tag" y="14">{card[k]}</text>
              <path d="M8 22v8" className="join" />
              <rect y="32" width="412" height="30" rx="8" fill={TINT} />
              <text className="mono" x="12" y="53">{read[k]}</text>
            </g>
          ))}
          {step === 2 && keys.map((k, i) => (
            <g key={k} transform={`translate(30 ${40 + i * 70})`}>
              <rect width="128" height="38" rx="19" className="ink" />
              <text x="64" y="25" className="on">{labels[k]}</text>
              <path d="M130 19h30" className="join" /><circle cx="162" cy="19" r="4.5" className="ink" />
              <text x="178" y="25" className="mono">{read[k]}</text>
            </g>
          ))}
          {step === 3 && (dates ? (
            <g>
              <text x="240" y="64" className="say">Dates are compared by the day they mean</text>
              <rect x="70" y="92" width="340" height="38" rx="10" fill={TINT} /><text x="240" y="117" className="mono mid">{read.dob || 'nothing'}</text>
              <rect x="70" y="140" width="340" height="38" rx="10" fill={TINT} /><text x="240" y="165" className="mono mid">{typed.dob || 'nothing'}</text>
              <text x="240" y="216" className="say">{field.score === 100 ? 'The same day, so 100 of 100' : field.score === 0 ? 'Different days, so 0 of 100' : `One isn’t a date, so by letters: ${Math.round(field.score)} of 100`}</text>
            </g>
          ) : (
            <g><Letters a={tidy(read[key]).slice(0, 34)} b={tidy(typed[key]).slice(0, 34)} />
              <text x="240" y="252" className="say">Top: read. Bottom: typed. {Math.round(field.score)} of 100</text></g>
          ))}
          {step === 4 && (
            <g>
              {result.fields.map((f, i) => (
                <g key={f.key} transform={`translate(${100 + i * 140} 74)`}>
                  <circle r="36" className={f.match ? 'yes' : 'no'} /><text y="9" className="big">{Math.round(f.score)}</text>
                  <text y="62" className="tag mid">{labels[f.key]}</text>
                </g>
              ))}
              <rect x="40" y="186" width="400" height="14" rx="7" className="bar" />
              {[70, 90].map((n) => <g key={n}><path d={`M${40 + n * 4} 180v26`} className="join" /><text x={40 + n * 4} y="228" className="tag mid">{n}</text></g>)}
              <circle cx={40 + result.average * 4} cy="193" r="13" className="ink" />
            </g>
          )}
        </svg>
      }
    >
      <fieldset className="choices">
        <legend>Follow the card</legend>
        {STEPS.map((s, i) => (
          <label key={s.name}>
            <input type="radio" name="id-step" checked={step === i} onChange={() => setStep(i)} /><span>{s.name}</span>
          </label>
        ))}
      </fieldset>
      <p className="steptext">{step === 3 && dates ? 'Two dates match if they are the same day, however they are written. If one can’t be read as a date, the letters are compared.' : STEPS[step].text}{step === 3 && key === 'address' && ' The words are sorted first, so their order doesn’t matter.'}</p>
      {step === 3 && (
        <fieldset className="choices">
          <legend>Field</legend>
          {keys.map((k) => (
            <label key={k}>
              <input type="radio" name="id-field" checked={key === k} onChange={() => setKey(k)} /><span>{labels[k]}</span>
            </label>
          ))}
        </fieldset>
      )}
      <button type="button" className="button" onClick={() => setStep((step + 1) % STEPS.length)}>
        {step === STEPS.length - 1 ? 'Start again' : `Next: ${STEPS[step + 1].name.toLowerCase()}`}
      </button>
    </Explain>
  )
}
