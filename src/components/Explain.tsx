import type { ReactNode } from 'react'

/** A figure that answers one question about how the project works. */
export function Explain({ ask, figure, children, flip }: { ask: string; figure: ReactNode; children: ReactNode; flip?: boolean }) {
  return (
    <div className={`explain${flip ? ' flip' : ''}`}>
      <div className="explain-fig">{figure}</div>
      <div className="panel">
        <h3 className="ask">{ask}</h3>
        {children}
      </div>
    </div>
  )
}

/** The smallest change that would give a different answer. */
export const Change = ({ children }: { children: ReactNode }) => (
  <p className="change"><strong>What would change this?</strong> {children}</p>
)

/** Ready-made cases to load into a demo. */
export function Examples({ items }: { items: { label: string; load: () => void }[] }) {
  return (
    <div className="examples" role="group" aria-label="Examples to load">
      <span aria-hidden="true">Try</span>
      {items.map((i) => <button key={i.label} type="button" className="button quiet" onClick={i.load}>{i.label}</button>)}
    </div>
  )
}
