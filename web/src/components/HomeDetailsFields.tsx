import { Choice } from './Choice'
import type { HomeDraft } from '../lib/home'
import { latestRecordDate, LIMITS } from '../lib/limits'
import { PROPERTY_TYPES } from '../lib/rooms'

const inputClass =
  'mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-[0.9375rem] focus:border-accent focus:outline-none'
const labelClass = 'block text-sm font-medium'

/** Name, type, age, moved-in date, address and UPRN. Only the name is required. */
export function HomeDetailsFields(props: {
  value: HomeDraft
  onChange: (value: HomeDraft) => void
  errors: Record<string, string>
}) {
  const { value, errors } = props
  const set = (patch: Partial<HomeDraft>) => props.onChange({ ...value, ...patch })
  const described = (key: string, help?: string) =>
    [errors[key] ? `${key}-error` : '', help ?? ''].filter(Boolean).join(' ') || undefined

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="home-name" className={labelClass}>
          Name
        </label>
        <input
          id="home-name"
          value={value.name}
          onChange={(e) => set({ name: e.target.value })}
          placeholder="e.g. Willow Cottage or 12 Elm Road"
          maxLength={120}
          aria-invalid={!!errors.name}
          aria-describedby={described('name')}
          className={inputClass}
        />
        <FieldError id="name-error" message={errors.name} />
      </div>

      <div className="space-y-6 border-t border-line pt-6">
        <p className="text-sm text-ink-subtle">Optional details</p>
        <Choice
          legend="Type of home"
          value={value.property_type}
          onChange={(v) => set({ property_type: v as HomeDraft['property_type'] })}
          options={PROPERTY_TYPES}
        />

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <label htmlFor="home-year" className={labelClass}>
              Year built
            </label>
            <input
              id="home-year"
              inputMode="numeric"
              placeholder="e.g. 1930"
              maxLength={4}
              value={value.year_built}
              onChange={(e) => set({ year_built: e.target.value })}
              aria-invalid={!!errors.year_built}
              aria-describedby={described('year_built', 'home-year-help')}
              className={`${inputClass} font-mono text-sm tabular-nums`}
            />
            <p id="home-year-help" className="mt-1.5 text-sm text-ink-muted">
              A rough guess is fine.
            </p>
            <FieldError id="year_built-error" message={errors.year_built} />
          </div>
          <div>
            <label htmlFor="home-moved-in" className={labelClass}>
              Moved in
            </label>
            <input
              id="home-moved-in"
              type="date"
              min={LIMITS.earliestDate}
              max={latestRecordDate()}
              value={value.moved_in}
              onChange={(e) => set({ moved_in: e.target.value })}
              aria-invalid={!!errors.moved_in}
              aria-describedby={described('moved_in')}
              className={`${inputClass} font-mono text-sm tabular-nums`}
            />
            <FieldError id="moved_in-error" message={errors.moved_in} />
          </div>
        </div>

        <div>
          <label htmlFor="home-address" className={labelClass}>
            Address
          </label>
          <textarea
            id="home-address"
            rows={3}
            maxLength={500}
            value={value.address}
            onChange={(e) => set({ address: e.target.value })}
            className={`${inputClass} leading-relaxed`}
          />
        </div>

        <div>
          <label htmlFor="home-uprn" className={labelClass}>
            UPRN
          </label>
          <input
            id="home-uprn"
            inputMode="numeric"
            placeholder="12 digits, e.g. 123456789012"
            maxLength={14}
            value={value.uprn}
            onChange={(e) => set({ uprn: e.target.value })}
            aria-invalid={!!errors.uprn}
            aria-describedby={described('uprn', 'home-uprn-help')}
            className={`${inputClass} font-mono text-sm tabular-nums sm:max-w-60`}
          />
          <p id="home-uprn-help" className="mt-1.5 text-sm text-ink-muted">
            Your home's Unique Property Reference Number: it stays the same through new owners and renumbering. Find
            yours at{' '}
            <a
              href="https://www.findmyaddress.co.uk/search"
              target="_blank"
              rel="noreferrer noopener"
              className="underline underline-offset-4"
            >
              findmyaddress.co.uk
            </a>
            .
          </p>
          <FieldError id="uprn-error" message={errors.uprn} />
        </div>
      </div>
    </div>
  )
}

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} className="mt-1.5 text-sm text-alteration-fg">
      {message}
    </p>
  )
}
