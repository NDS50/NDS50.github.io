import type { ReactNode } from 'react'

type Props = {
  id: string
  name: string
  tone: string
  repo: string
  limits: ReactNode
  stack: string
  /** The scroll story, with the demo at its end. */
  story: ReactNode
  children?: ReactNode
}

export function Project({ id, name, tone, repo, limits, stack, story, children }: Props) {
  return (
    <section id={id} className={`project ${tone}`} aria-labelledby={`${id}-h`} tabIndex={-1}>
      {story}
      <div className="wrap">
        {children}
        <div className="notes">
          <div>
            <h3>Where it falls short</h3>
            {limits}
          </div>
          <div>
            <h3>Built with</h3>
            <p>{stack}</p>
            <p>
              <a className="link" href={`https://github.com/NDS50/${repo}`}>
                Read the code<span className="sr"> for {name}</span>
              </a>
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
