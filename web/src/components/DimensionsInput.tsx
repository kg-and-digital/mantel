import type { ReactNode } from 'react'
import { THIRDS, UNITS, type Dimensions } from '../lib/measurements'

const inputClass =
  'w-full rounded-lg border border-line bg-surface py-2.5 pl-3 pr-9 font-mono text-sm tabular-nums focus:border-accent focus:outline-none'

/** Width × height × depth-or-length, with one unit for all three. */
export function DimensionsInput(props: {
  value: Dimensions
  onChange: (value: Dimensions) => void
  errors: Record<string, string | undefined>
}) {
  const { value, onChange, errors } = props
  const set = (patch: Partial<Dimensions>) => onChange({ ...value, ...patch })
  const error = errors.width ?? errors.height ?? errors.third

  const size = (key: 'width' | 'height' | 'third', label: string, header?: ReactNode) => (
    <div className="min-w-0">
      {header ?? (
        <label htmlFor={`size-${key}`} className="block h-7.5 text-sm font-medium leading-7.5">
          {label}
        </label>
      )}
      <div className="relative mt-1.5">
        <input
          id={`size-${key}`}
          inputMode="decimal"
          aria-label={header ? label : undefined}
          value={value[key]}
          onChange={(e) => set({ [key]: e.target.value })}
          maxLength={12}
          aria-invalid={!!errors[key]}
          aria-describedby={error ? 'size-error' : undefined}
          className={inputClass}
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-ink-subtle">
          {value.unit}
        </span>
      </div>
    </div>
  )

  return (
    <fieldset>
      <legend className="block text-sm font-medium">Size</legend>
      <Segmented
        label="Unit"
        options={UNITS}
        value={value.unit}
        onChange={(unit) => set({ unit })}
        className="mt-2"
      />
      <div className="mt-4 grid grid-cols-3 gap-3">
        {size('width', 'Width')}
        {size('height', 'Height')}
        {size(
          'third',
          THIRDS.find((t) => t.value === value.thirdKind)!.label,
          // The third size's label doubles as a Depth / Length switch.
          <Segmented
            label="Third size"
            options={THIRDS}
            value={value.thirdKind}
            onChange={(thirdKind) => set({ thirdKind })}
            small
          />,
        )}
      </div>
      {error && (
        <p id="size-error" className="mt-1.5 text-sm text-alteration-fg">
          {error}
        </p>
      )}
    </fieldset>
  )
}

/** A compact required choice: one option is always selected. */
function Segmented<T extends string>(props: {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  className?: string
  small?: boolean
}) {
  return (
    <div
      role="radiogroup"
      aria-label={props.label}
      className={`inline-flex rounded-lg border border-line bg-surface-muted p-0.5 ${props.className ?? ''}`}
    >
      {props.options.map((o) => {
        const selected = props.value === o.value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => props.onChange(o.value)}
            className={`rounded-md ${props.small ? 'h-6 px-2 text-xs' : 'h-8 px-3 font-mono text-sm'} ${
              selected ? 'bg-surface font-semibold text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
