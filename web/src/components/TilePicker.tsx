import { ArrowLeft, type LucideIcon } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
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
  // Both groups share one grid, so every tile is as tall as the tallest one: a heading row,
  // then equal 1fr rows of tiles per group (one column on phones, two from sm).
  const counts = [events ? TILES.length : 0, things ? THING_KINDS.length : 0].filter((n) => n > 0)
  const template = (cols: number) => counts.map((n) => `auto repeat(${Math.ceil(n / cols)}, 1fr)`).join(' ')
  const rows = { '--rows': template(1), '--rows-sm': template(2) } as CSSProperties

  return (
    <main className="mx-auto max-w-xl px-5 pt-6 md:pt-12">
      <Link to={backTo} className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft size={16} strokeWidth={1.5} aria-hidden />
        {backLabel}
      </Link>
      <h1 className="mt-4 font-display text-3xl leading-tight tracking-tight">What are you logging?</h1>

      <div style={rows} className="mt-8 grid grid-rows-(--rows) gap-3 sm:grid-cols-2 sm:grid-rows-(--rows-sm)">

      {events && (
        <Group id="happened" title="Something that happened" count={TILES.length}>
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
        <Group id="has" title="Something the house has" count={THING_KINDS.length} later={!!events}>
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
      </div>
    </main>
  )
}

/** A heading and its tiles, laid into the picker's shared grid (the list is a subgrid). */
function Group(props: { id: string; title: string; count: number; later?: boolean; children: ReactNode }) {
  const span = { '--span': props.count, '--span-sm': Math.ceil(props.count / 2) } as CSSProperties
  return (
    <>
      <h2 id={props.id} className={`col-span-full text-lg font-semibold ${props.later ? 'mt-5' : ''}`}>
        {props.title}
      </h2>
      <ul
        aria-labelledby={props.id}
        style={span}
        className="col-span-full row-span-(--span) grid grid-cols-subgrid grid-rows-subgrid gap-3 sm:row-span-(--span-sm)"
      >
        {props.children}
      </ul>
    </>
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
        className={`flex h-full w-full items-center gap-4 rounded-xl border bg-surface p-4 text-left hover:border-line-strong ${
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
