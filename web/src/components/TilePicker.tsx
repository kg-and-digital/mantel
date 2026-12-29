import { ArrowLeft, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { categoryInfo } from '../lib/categories'
import { THING_ICONS, TILE_ICONS } from '../lib/icons'
import { THING_KINDS } from '../lib/things'
import { TILES, type TileId } from '../lib/tiles'
import type { ItemKind } from '../lib/types'

interface Props {
  backTo: string
  backLabel: string
  /** Show "Something that happened" tiles. */
  events?: { current?: TileId; onPick: (id: TileId) => void }
  /** Show "Something the house has" tiles. */
  things?: { current?: ItemKind; onPick: (kind: ItemKind) => void }
}

/** "What are you logging?": tiles are starting points; see foundations/add-flow-spec.md. */
export function TilePicker({ backTo, backLabel, events, things }: Props) {
  return (
    <main className="mx-auto max-w-xl px-5 pt-6 md:pt-12">
      <Link to={backTo} className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft size={16} strokeWidth={1.5} aria-hidden />
        {backLabel}
      </Link>
      <h1 className="mt-4 font-display text-3xl leading-tight tracking-tight">What are you logging?</h1>

      {events && (
        <Group id="happened" title="Something that happened">
          {TILES.map((t) => (
            <Tile
              key={t.id}
              icon={TILE_ICONS[t.id]}
              label={t.label}
              hint={t.hint}
              tint={categoryInfo(t.category).className}
              selected={events.current === t.id}
              onPick={() => events.onPick(t.id)}
            />
          ))}
        </Group>
      )}

      {things && (
        <Group id="has" title="Something the house has">
          {THING_KINDS.map((k) => (
            <Tile
              key={k.kind}
              icon={THING_ICONS[k.kind]}
              label={k.label}
              hint={k.hint}
              tint="bg-surface-muted text-ink-muted"
              selected={things.current === k.kind}
              onPick={() => things.onPick(k.kind)}
            />
          ))}
        </Group>
      )}
    </main>
  )
}

function Group({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="mt-8" aria-labelledby={id}>
      <h2 id={id} className="text-lg font-semibold">
        {title}
      </h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">{children}</ul>
    </section>
  )
}

function Tile(props: { icon: LucideIcon; label: string; hint: string; tint: string; selected: boolean; onPick: () => void }) {
  const Icon = props.icon
  return (
    <li>
      <button
        type="button"
        onClick={props.onPick}
        aria-pressed={props.selected || undefined}
        className={`flex w-full items-center gap-4 rounded-xl border bg-surface p-4 text-left hover:border-stone-300 ${
          props.selected ? 'border-ink' : 'border-line'
        }`}
      >
        <span className={`flex size-11 shrink-0 items-center justify-center rounded-lg ${props.tint}`}>
          <Icon size={22} strokeWidth={1.5} aria-hidden />
        </span>
        <span>
          <span className="block font-semibold">{props.label}</span>
          <span className="block text-sm text-ink-muted">{props.hint}</span>
        </span>
      </button>
    </li>
  )
}
