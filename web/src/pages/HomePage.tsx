import { ArrowLeft } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { HomeDetailsFields } from '../components/HomeDetailsFields'
import { homeDetails, homeDraft } from '../lib/home'
import { useHouse, useSaveHouse } from '../lib/house'
import { useToast } from '../lib/toast'
import type { House } from '../lib/types'

/** /home: edit the home's details (name, type, age, moved-in date, address, UPRN). */
export function HomePage() {
  const house = useHouse()
  if (house.isPending) return <p className="px-5 pt-12 text-sm text-ink-subtle">Opening your logbook...</p>
  if (house.isError) {
    return <p className="px-5 pt-12 text-sm text-ink-muted">We couldn't open your home just now. Try refreshing in a moment.</p>
  }
  return <HomeForm house={house.data} />
}

function HomeForm({ house }: { house: House }) {
  const navigate = useNavigate()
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
      navigate('/spaces')
    } catch {
      setErrors({ form: "We couldn't save these details just now. They're still here, so try again in a moment." })
    }
  }

  return (
    <main className="mx-auto max-w-xl px-5 pt-6 md:pt-12">
      <Link to="/spaces" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft size={16} strokeWidth={1.5} aria-hidden />
        Spaces
      </Link>
      <h1 className="mt-4 font-display text-3xl leading-tight tracking-tight">Home details</h1>
      <form onSubmit={onSubmit} noValidate className="mt-8">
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
          <Link to="/spaces" className="rounded-lg px-4 py-2.5 text-sm text-ink-muted hover:bg-surface-muted">
            Cancel
          </Link>
        </div>
      </form>
    </main>
  )
}
