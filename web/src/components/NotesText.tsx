import { linkify, parseNotes } from '../lib/notes'

function Linked({ text }: { text: string }) {
  return linkify(text).map((span, i) =>
    span.href ? (
      <a key={i} href={span.href} target="_blank" rel="noreferrer noopener" className="break-all underline underline-offset-4">
        {span.text}
      </a>
    ) : (
      <span key={i}>{span.text}</span>
    ),
  )
}

export function NotesText({ text }: { text: string }) {
  return (
    <div className="space-y-3 text-[0.9375rem] leading-relaxed">
      {parseNotes(text).map((block, i) =>
        block.type === 'ul' ? (
          <ul key={i} className="list-disc space-y-1 pl-5">
            {block.items.map((item, j) => (
              <li key={j}>
                <Linked text={item} />
              </li>
            ))}
          </ul>
        ) : (
          <p key={i}>
            {block.lines.map((line, j) => (
              <span key={j}>
                {j > 0 && <br />}
                <Linked text={line} />
              </span>
            ))}
          </p>
        ),
      )}
    </div>
  )
}
