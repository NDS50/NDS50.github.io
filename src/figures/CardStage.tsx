import { useRef, type ReactNode } from 'react'
import type { Scene } from '../components/Story'
import { useNarrow } from '../lib/hooks'
import { pairLetters, type Pair } from '../lib/letters'
import { ease, lerp, seg } from '../lib/story'
import { normalise, sortTokens, type verify } from '../lib/verify'

type Props = {
  scene: Scene
  keys: string[]
  card: ReactNode
  read: Record<string, string>
  typed: Record<string, string>
  labels: Record<string, string>
  result: ReturnType<typeof verify>
  /** On a phone only half the picture fits, so it shows the half being worked on. */
  look: 'card' | 'scores'
  setLook: (look: 'card' | 'scores') => void
  /** Rubs the card at this point, in the card's own units. */
  rub: (x: number, y: number) => void
}

const PER = 18
const TILE = 20
const TOP = [314, 393, 472]
const MID = [340, 419, 526]

/** Read letters above, typed letters below, paired up the way the score counts them. */
function Tiles({ pairs, y, show, meet }: { pairs: Pair[]; y: number; show: number; meet: number }) {
  return pairs.slice(0, PER * 2).map((p, i) => {
    const seen = seg(show * pairs.length, i, i + 1)
    if (!seen) return null
    const k = ease(seg(meet * 1.5, (i / pairs.length) * 0.5, (i / pairs.length) * 0.5 + 1))
    const met = k > 0.85
    return (
      <g key={i} transform={`translate(${15 + (i % PER) * TILE} ${y + Math.floor(i / PER) * 57})`} className={!met ? 'tile' : p.same ? 'tile same' : 'tile lost'}>
        <rect x="1" width={TILE - 2} height="25" rx="6" opacity={seen} />
        <text x={TILE / 2} y="18">{p.a || (met ? '\u00b7' : '')}</text>
        {k > 0 && (
          <g transform={`translate(0 ${26 + (1 - k) * 30})`} opacity={k}>
            <rect x="1" width={TILE - 2} height="25" rx="6" />
            <text x={TILE / 2} y="18">{p.b || (met ? '\u00b7' : '')}</text>
          </g>
        )}
      </g>
    )
  })
}

/** An identity card on its way through the project: turned upright, read, compared with what was typed, and scored. */
export function CardStage({ scene, keys, card, read, typed, labels, result, look, setLook, rub }: Props) {
  const { hands } = scene
  const upright = scene.t >= 1.05
  // A card that is still sideways can be rubbed too, but nothing has been read from it yet.
  const t = scene.end || (hands && upright) ? 9 : scene.t
  const face = useRef<SVGGElement>(null)
  const wipe = (e: React.PointerEvent) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(face.current!.getScreenCTM()!.inverse())
    if (!hands) scene.grab()
    rub(p.x, p.y)
  }
  const narrow = useNarrow()
  const turn = ease(seg(t, 0.35, 1.05))
  const scan = seg(t, 1.2, 2)
  const meet = seg(t, 2.2, 2.9)
  const count = ease(seg(t, 2.75, 3.1))
  const fall = ease(seg(t, 3.2, 3.6))
  const join = ease(seg(t, 3.65, 3.95))
  const pan = !narrow || !(hands || upright) ? 0 : hands ? (look === 'card' ? 0 : 1) : ease(seg(t, 2.02, 2.25))
  const { fields, average } = result

  const rows = keys.map((k): Pair[] => {
    if (k !== 'dob') {
      const tidy = k === 'address' ? (v: string) => sortTokens(normalise(v)) : normalise
      return pairLetters(tidy(read[k]), tidy(typed[k]))
    }
    // Dates are compared by the day they mean, so all of the letters stand or fall together.
    const same = result.fields.find((f) => f.key === k)!.score === 100
    return Array.from({ length: Math.max(read[k].length, typed[k].length) }, (_, i) => ({ a: read[k][i] ?? '', b: typed[k][i] ?? '', same }))
  })

  return (
    <>
      <svg className="cardstage" viewBox={narrow ? '0 0 440 362' : '0 0 440 654'} role="img"
        aria-label={`The card reads ${keys.map((k) => `${labels[k]}: ${read[k]}`).join('; ')}. Compared with what was typed, the average score is ${Math.round(average)} of 100.`}>
        <g style={{ transform: `translateY(${-pan * 292}px)` }} className={hands ? 'glide' : ''}>
          <g opacity={1 - pan} transform={`translate(220 146) rotate(${-90 * (1 - turn)}) scale(${lerp(0.66, 1, turn)}) translate(-205 -129)`} ref={face} className={pan < 0.5 ? 'rub' : undefined}
            onPointerDown={(e) => {
              if (pan > 0.5) return
              e.currentTarget.setPointerCapture(e.pointerId)
              setLook('card')
              wipe(e)
            }}
            onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) wipe(e) }}>
            {card}
            {scan > 0 && scan < 1 && <rect className="scan" x="112" width="290" height="5" rx="2.5" y={64 + scan * 172} />}
          </g>
          {keys.map((k, i) => {
            const f = fields.find((x) => x.key === k)!
            const seen = seg(scan * 172 + 64, 88 + i * 54, 112 + i * 54)
            if (!seen) return null
            return (
              <g key={k}>
                <text className="tag" x="16" y={TOP[i] - 6} opacity={seen}>{meet > 0.9 && k === 'dob' ? (f.score === 100 ? 'Date, the same day' : f.score === 0 ? 'Date, not the same day' : 'Date, compared by letters') : labels[k]}</text>
                <Tiles pairs={rows[i]} y={TOP[i]} show={seen} meet={meet} />
                {count > 0 && (
                  <g transform={`translate(409 ${MID[i]})`} className={f.match ? 'yes' : 'no'} opacity={count}>
                    <circle r="21" /><text y="7" className="big">{Math.round(f.score * count)}</text>
                  </g>
                )}
              </g>
            )
          })}
          {count > 0 && (
            <g opacity={count}>
              <rect x="15" y="609" width="366" height="12" rx="6" className="bar" />
              {[70, 90].map((n) => <g key={n}><path d={`M${15 + n * 3.66} 604v22`} className="join" /><text x={15 + n * 3.66} y="644" className="tag mid">{n}</text></g>)}
              {fall > 0 && keys.map((k, i) => {
                const x = 15 + fields.find((f) => f.key === k)!.score * 3.66
                return <circle key={k} r={lerp(12, 9, join)} className="ink" cx={lerp(lerp(409, x, fall), 15 + average * 3.66, join)} cy={lerp(MID[i], 615, fall * fall)} />
              })}
              {join === 1 && <circle r="14" className="ink" cx={15 + average * 3.66} cy="615" />}
            </g>
          )}
        </g>
      </svg>
      {narrow && (hands || pan === 1) && (
        <button type="button" className="button quiet flip-card" data-look={hands && look === 'card' ? 'card' : 'scores'} onClick={() => {
            if (!hands) scene.grab()
            setLook(hands && look === 'card' ? 'scores' : 'card')
          }}>{hands && look === 'card' ? 'See the scores' : 'Rub it clean'}</button>
      )}
    </>
  )
}
