import type { ReactNode } from 'react'

const labelClass = 'block text-sm font-medium'

/** Single choice as chips. Optional by default: tapping the selected chip clears it, unless required. */
export function Choice(props: {
  legend: string
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
  required?: boolean
}): ReactNode {
  return (
    <fieldset>
      <legend className={labelClass}>{props.legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2" role="radiogroup">
        {props.options.map((o) => {
          const selected = props.value === o.value
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={selected}
              // Tapping the selected option again clears it, unless a choice is required.
              onClick={() => props.onChange(selected && !props.required ? '' : o.value)}
              className={`rounded-full border px-3.5 py-1.5 text-sm ${
                selected ? 'border-ink bg-ink font-semibold text-on-ink' : 'border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink'
              }`}
            >
              {o.label}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
