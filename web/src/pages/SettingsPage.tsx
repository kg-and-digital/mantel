import { useState, type FormEvent } from 'react'
import { Choice } from '../components/Choice'
import { HomeDetailsFields } from '../components/HomeDetailsFields'
import { homeDetails, homeDraft } from '../lib/home'
import { useHouse, useSaveHouse } from '../lib/house'
import { setTheme, useTheme, type ThemeChoice } from '../lib/theme'
import { useToast } from '../lib/toast'
import type { House } from '../lib/types'

/** /settings: the home's details (name, type, age, moved-in date, address, UPRN); more settings later. */
export function SettingsPage() {
  const house = useHouse()
  if (house.isPending) return <p className="px-5 pt-12 text-sm text-ink-subtle">Opening your logbook...</p>
  if (house.isError) {
    return <p className="px-5 pt-12 text-sm text-ink-muted">We couldn't open your home just now. Try refreshing in a moment.</p>
  }
  return <HomeForm house={house.data} />
}

function HomeForm({ house }: { house: House }) {
  const toast = useToast()
  const save = useSaveHouse()
  const [draft, setDraft] = useState(() => ({ ...homeDraft(house), name: house.name }))
  const [errors, setErrors] = useState<Record<string, string>>({})

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const result = homeDetails(draft)
    if ('errors' in result && result.errors) return setErrors(result.errors)
    setErrors({})
    if (!('details' in result) || !result.details) return
    try {
      await save.mutateAsync({ id: house.id, ...result.details })
      toast('Home details saved')
    } catch {
      setErrors({ form: "We couldn't save these details just now. They're still here, so try again in a moment." })
    }
  }

  return (
    <main className="mx-auto max-w-xl px-5 pt-6 md:pt-12">
      <h1 className="font-display text-3xl leading-tight tracking-tight md:text-4xl">Settings</h1>

      <Appearance />

      <h2 className="mt-10 border-t border-line pt-8 font-display text-2xl tracking-tight">Your home</h2>
      <p className="mt-1 text-sm text-ink-muted">The details you gave when setting up. Change them at any time.</p>
      <form onSubmit={onSubmit} noValidate className="mt-6">
        <HomeDetailsFields value={draft} onChange={setDraft} errors={errors} />
        {errors.form && (
          <p role="alert" className="mt-6 text-sm text-alteration-fg">
            {errors.form}
          </p>
        )}
        <div className="mt-8 flex gap-3">
          <button
            type="submit"
            disabled={save.isPending}
            className="rounded-lg bg-button px-5 py-2.5 text-sm font-semibold text-white hover:bg-button-hover disabled:opacity-70"
          >
            {save.isPending ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </form>
    </main>
  )
}

/** System (follow the device), Light or Dark. Applies at once; remembered on this device. */
function Appearance() {
  const theme = useTheme()
  return (
    <section aria-labelledby="appearance" className="mt-8">
      <h2 id="appearance" className="font-display text-2xl tracking-tight">
        Appearance
      </h2>
      <p className="mt-1 text-sm text-ink-muted">System follows your phone or computer. Remembered on this device.</p>
      <div className="mt-4">
        <Choice
          legend="Theme"
          required
          value={theme}
          onChange={(v) => setTheme(v as ThemeChoice)}
          options={[
            { value: 'system', label: 'System' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
        />
      </div>
    </section>
  )
}
