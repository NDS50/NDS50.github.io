import { useState } from 'react'
import { Change, Examples } from '../components/Explain'
import { Project } from '../components/Project'
import { LOW, statusOf } from '../lib/stock'
import { stockChange } from '../lib/why'

const ITEMS = ['Notebooks', 'Markers', 'Staplers', 'Folders', 'Desk lamps']
const MAX = 12
const FULL = [12, 11, 9, 12, 8]
const BUSY = [7, 3, 6, 1, 0]

export function Stock() {
  const [stock, setStock] = useState(BUSY)
  const [last, setLast] = useState(1)
  const alerts = stock.filter((n) => n <= LOW).length
  const change = (i: number, by: number) => {
    setLast(i)
    setStock(stock.map((n, k) => (k === i ? Math.max(0, Math.min(MAX, n + by)) : n)))
  }
  const load = (s: number[]) => () => setStock(s)

  return (
    <Project
      id="stock" name="Inventory Manager" tone="t-lilac" repo="smart-inventory-management"
      lead="Tracks what is on the shelf and says what to reorder, before it runs out. Built with a teammate. Sell a few things and watch the alerts."
      stack="FastAPI, SQLAlchemy and Pydantic behind Next.js, TypeScript and Tailwind. I built the item API and joined the two halves."
      how={
        <p>
          The API checks each new item, stores it in a database and lists it back. The interface gives every
          product a status: none left is out of stock, {LOW} or fewer is low, and anything more is fine.
          Those are the limits this demo uses.
        </p>
      }
      limits={
        <p>
          The API can add and list items, but not change or delete them yet. The alerts and dashboard pages
          still run on sample data in the browser. The limit of {LOW} is the same for every product, however
          fast it sells. The products here are invented.
        </p>
      }
    >
      <div className="demo stock">
        <ul className="shelf">
          {ITEMS.map((name, i) => {
            const n = stock[i]
            const status = statusOf(n)
            return (
              <li key={name} data-status={status}>
                <svg viewBox="0 0 80 190" role="img" aria-label={`${name}: ${n}`}>
                  {Array.from({ length: MAX }, (_, k) => (
                    <circle key={k} cx={k % 2 ? 56 : 24} cy={174 - Math.floor(k / 2) * 30} r="12.5" className={k < n ? 'held' : 'gone'} />
                  ))}
                </svg>
                <strong>{name}</strong>
                <em>{status}</em>
                <div>
                  <button type="button" onClick={() => change(i, -1)} disabled={n === 0} aria-label={`Sell one of ${name}`}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10" /></svg></button>
                  <output aria-label={`${name} left`}>{n}</output>
                  <button type="button" onClick={() => change(i, 1)} disabled={n === MAX} aria-label={`Add one to ${name}`}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10" /></svg></button>
                </div>
              </li>
            )
          })}
        </ul>
        <div className="panel">
          <p className="verdict" role="status" data-good={alerts === 0}>
            {alerts === 0 ? 'Nothing to reorder' : `${alerts} to reorder`}
          </p>
          {alerts > 0 && (
            <ul className="alerts">
              {ITEMS.map((name, i) => stock[i] <= LOW && <li key={name}><span>{name}</span> <b>{stock[i] ? `${stock[i]} left` : 'None left'}</b></li>)}
            </ul>
          )}
          <Change>{ITEMS[last]}: {stockChange(stock[last])}</Change>
          <Examples items={[{ label: 'Full shelf', load: load(FULL) }, { label: 'Busy day', load: load(BUSY) }, { label: 'Sold out', load: load([0, 0, 0, 0, 0]) }]} />
        </div>
      </div>
    </Project>
  )
}
