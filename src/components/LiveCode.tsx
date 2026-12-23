type Line = { code: string; live?: string; ran?: boolean }

/** Lines from the project's own source, with the values of this moment beside them and the line that ran marked. */
export function LiveCode({ repo, file, lines }: { repo: string; file: string; lines: Line[] }) {
  return (
    <figure className="code">
      <figcaption>
        The rule in the project, <a className="link" href={`https://github.com/NDS50/${repo}/blob/main/${file}`}>{file.split('/').pop()}</a>
      </figcaption>
      <pre>
        {lines.map((l, i) => (
          <code key={i} data-ran={l.ran}>
            <span style={{ paddingLeft: `${l.code.search(/\S/) + 2}ch` }}>{l.code.trim()}</span>
            {l.live && <b>{l.live}</b>}
          </code>
        ))}
      </pre>
    </figure>
  )
}
