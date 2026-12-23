import type { ReactNode } from 'react'

type Props = {
  id: string
  name: string
  lead: string
  tone: string
  repo: string
  how: ReactNode
  limits: ReactNode
  stack: string
  explain?: ReactNode
  children: ReactNode
}

export function Project({ id, name, lead, tone, repo, how, limits, stack, explain, children }: Props) {
  return (
    <section id={id} className={`project ${tone}`} aria-labelledby={`${id}-h`}>
      <div className="wrap">
        <header className="project-head">
          <h2 id={`${id}-h`}>{name}</h2>
          <p className="lead">{lead}</p>
        </header>
        {children}
        {explain}
        <div className="notes">
          <div>
            <h3>How it works</h3>
            {how}
          </div>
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
