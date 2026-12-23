import { useState } from 'react'
import { Change, Examples } from '../components/Explain'
import { LiveCode } from '../components/LiveCode'
import { Project } from '../components/Project'
import { Story, type Scene } from '../components/Story'
import { BUSY, FULL, ITEMS, SALES, shelfAfter, type Sale } from '../lib/day'
import { LOW, statusOf } from '../lib/stock'
import { seg } from '../lib/story'
import { stockChange } from '../lib/why'

const MAX = 12

type Line = Sale & { added?: boolean }

const Minus = () => <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10" /></svg>
const Plus = () => <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10" /></svg>

/** The till roll: the latest sales, with a note wherever one of them raised an alert. */
function Receipt({ lines }: { lines: Line[] }) {
  return (
    <div className="receipt" aria-hidden="true"><ol>
      {lines.map((l, i) => {
        const status = statusOf(l.left)
        const news = !l.added && status !== 'In stock' && status !== statusOf(l.left + 1)
        return (
          <li key={i} data-news={news}>
            <span>{l.time}</span> <span>{ITEMS[l.item]}</span> <b>{l.added ? '+1' : '\u22121'}</b>
            {news && <em>{status}, {l.left} left</em>}
          </li>
        )
      })}
      {lines.length === 0 && <li><span>9:00</span> <span>Open</span></li>}
    </ol></div>
  )
}

export function Stock() {
  const [stock, setStock] = useState(BUSY)
  const [last, setLast] = useState(1)
  const [log, setLog] = useState<Line[]>(SALES)
  const alerts = stock.filter((n) => n <= LOW).length
  const change = (i: number, by: 1 | -1, from = stock, lines = log) => {
    const left = from[i] + by
    if (left < 0 || left > MAX) return
    setLast(i)
    setStock(from.map((n, k) => (k === i ? left : n)))
    setLog([...lines, { item: i, left, time: 'Now', added: by > 0 }])
  }
  const load = (s: number[], l: Line[]) => () => {
    setStock(s)
    setLog(l)
  }
  const n = stock[last]

  const reset = () => {
    load(BUSY, SALES)()
    setLast(1)
  }

  const stage = ({ t, hands, end, grab }: Scene) => {
    const sold = Math.round(seg(t, 0.35, 2.6) * SALES.length)
    const shelf = hands ? stock : shelfAfter(sold)
    const roll = hands ? log : SALES.slice(0, sold)
    const flags = shelf.filter((x) => x <= LOW).length
    const move = (i: number, by: 1 | -1) => {
      if (!hands) grab()
      change(i, by, shelf, roll)
    }
    const clock = end ? '17:30' : SALES[sold - 1]?.time ?? '9:00'
    return (
      <div className="shop">
        <p className="clock" aria-hidden="true">{clock} <span>{end ? 'Closing time' : sold ? 'Open' : 'Opening'}</span></p>
        <ul className="shelf">
          {ITEMS.map((name, i) => {
            const have = shelf[i]
            const status = statusOf(have)
            return (
              <li key={name} data-status={status}>
                <svg viewBox="0 0 80 190" role="img" aria-label={`${name}: ${have}`} onClick={() => move(i, -1)}>
                  {Array.from({ length: MAX }, (_, k) => {
                    const at = { cx: k % 2 ? 56 : 24, cy: 174 - Math.floor(k / 2) * 30, r: 12.5 }
                    return <g key={k}><circle {...at} className="gone" /><circle {...at} className={k < have ? 'held' : 'held sold'} /></g>
                  })}
                </svg>
                <strong>{name}</strong>
                <em>{status}</em>
                <div>
                  <button type="button" onClick={() => move(i, -1)} disabled={have === 0} aria-label={`Sell one of ${name}`}><Minus /></button>
                  <output aria-label={`${name} left`}>{have}</output>
                  <button type="button" onClick={() => move(i, 1)} disabled={have === MAX} aria-label={`Add one to ${name}`}><Plus /></button>
                </div>
              </li>
            )
          })}
        </ul>
        <div className="till">
          <Receipt lines={roll} />
          <p className="flags" data-good={flags === 0}><strong>{flags}</strong> to reorder</p>
        </div>
      </div>
    )
  }

  return (
    <Project
      id="stock" name="Inventory Manager" tone="t-lilac" repo="smart-inventory-management"
      stack="FastAPI, SQLAlchemy and Pydantic behind Next.js, TypeScript and Tailwind. I built the item API and joined the two halves."
      limits={
        <p>
          The API can add and list items, but not change or delete them yet. The alerts and dashboard pages
          still run on sample data in the browser. The limit of {LOW} is the same for every product, however
          fast it sells. The products and the sales here are invented.
        </p>
      }
      story={
        <Story
          id="stock" name="Inventory Manager" layout="side"
          lead="Tracks what is on the shelf and says what to reorder, before it runs out. Built with a teammate."
          stage={stage} reset={reset}
          goal={{ ask: 'Closing time. Restock until nothing needs reordering.', done: alerts === 0, learned: `Every product has more than ${LOW} left. That is all the rule asks for.` }}
          steps={[
            { title: 'A day at the counter', text: <p>Scrolling runs the clock. Each sale takes one off the shelf and prints a line. The API checks every item, stores it in a database and lists it back.</p> },
            { title: 'The alerts come by themselves', text: <p>At {LOW} left a product turns low, and at none it is out of stock. Nobody has to count, because the status comes from the number.</p> },
          ]}
        >
          <p className="verdict" role="status" data-good={alerts === 0}>
            {alerts === 0 ? 'Nothing to reorder' : `${alerts} to reorder`}
          </p>
          {alerts > 0 && (
            <ul className="alerts">
              {ITEMS.map((name, i) => stock[i] <= LOW && <li key={name}><span>{name}</span> <b>{stock[i] ? `${stock[i]} left` : 'None left'}</b></li>)}
            </ul>
          )}
          <Change>{ITEMS[last]}: {stockChange(n)}</Change>
          <Examples items={[{ label: 'Full shelf', load: load(FULL, []) }, { label: 'Busy day', load: load(BUSY, SALES) }, { label: 'Sold out', load: load([0, 0, 0, 0, 0], SALES) }]} />
          <LiveCode repo="smart-inventory-management" file="Frontend/src/lib/utils.ts" lines={[
            { code: 'if (quantity <= 0) return "Out of Stock";', live: `${ITEMS[last]}, ${n}`, ran: n <= 0 },
            { code: 'if (quantity <= 5) return "Low Stock";', live: `${n} <= 5`, ran: n > 0 && n <= LOW },
            { code: 'return "In Stock";', ran: n > LOW },
          ]} />
        </Story>
      }
    />
  )
}
