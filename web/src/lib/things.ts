// "Something the house has": appliances, finishes, documents and measurements.
// Spec: foundations/add-flow-spec.md. A new kind or field is a change here only;
// values live in items.details, so no database migration is needed.

import { formatCost, formatStamp } from './format'
import { LIMITS, detailDateProblem } from './limits'
import { dimensionFacts, formatDimensions } from './measurements'
import type { Item, ItemKind } from './types'

export interface ThingField {
  key: string
  label: string
  type: 'text' | 'date' | 'money' | 'choice'
  options?: { value: string; label: string }[]
  mono?: boolean
  /** Only shown (and saved) when this returns true for the current values. */
  showIf?: (values: Record<string, string>) => boolean
}

export interface ThingKind {
  kind: ItemKind
  label: string
  plural: string
  hint: string
  placeholder: string
  uploadHint: string
  fields: ThingField[]
}

const MATERIALS = [
  { value: 'paint', label: 'Paint' },
  { value: 'wallpaper', label: 'Wallpaper' },
  { value: 'tile', label: 'Tile' },
  { value: 'flooring', label: 'Flooring' },
  { value: 'other', label: 'Other' },
]

const DOCUMENT_KINDS = [
  { value: 'certificate', label: 'Certificate' },
  { value: 'guarantee', label: 'Guarantee' },
  { value: 'manual', label: 'Manual' },
  { value: 'survey', label: 'Survey' },
  { value: 'other', label: 'Other' },
]

export const THING_KINDS: ThingKind[] = [
  {
    kind: 'appliance',
    label: 'Appliance or equipment',
    plural: 'Appliances & equipment',
    hint: 'Boiler, dishwasher, thermostat, alarms',
    placeholder: 'e.g. Combi boiler',
    uploadHint: 'Manuals, receipts and photos of the data plate',
    fields: [
      { key: 'make', label: 'Make', type: 'text' },
      { key: 'model', label: 'Model', type: 'text', mono: true },
      { key: 'serial', label: 'Serial number', type: 'text', mono: true },
      { key: 'acquired_on', label: 'Installed or bought on', type: 'date' },
      { key: 'bought_from', label: 'Bought from', type: 'text' },
      { key: 'price', label: 'Price', type: 'money' },
      { key: 'warranty_until', label: 'Warranty until', type: 'date' },
    ],
  },
  {
    kind: 'finish',
    label: 'Finish or material',
    plural: 'Finishes & materials',
    hint: 'Paint, wallpaper, tiles, flooring',
    placeholder: 'e.g. Kitchen walls',
    uploadHint: 'Photos of the tin, label or swatch',
    fields: [
      { key: 'material', label: 'Kind', type: 'choice', options: MATERIALS },
      { key: 'brand', label: 'Brand', type: 'text' },
      { key: 'colour', label: 'Colour or product name', type: 'text' },
      { key: 'code', label: 'Code or batch', type: 'text', mono: true },
      {
        key: 'finish_type',
        label: 'Finish',
        type: 'choice',
        options: [
          { value: 'matt', label: 'Matt' },
          { value: 'eggshell', label: 'Eggshell' },
          { value: 'satin', label: 'Satin' },
          { value: 'gloss', label: 'Gloss' },
        ],
        showIf: (v) => v.material === 'paint',
      },
      { key: 'size', label: 'Tile size', type: 'text', showIf: (v) => v.material === 'tile' },
      { key: 'where_used', label: 'Where it’s used', type: 'text' },
    ],
  },
  {
    kind: 'document',
    label: 'Document',
    plural: 'Documents',
    hint: 'Certificates, guarantees, manuals, surveys',
    placeholder: 'e.g. Gas safety record',
    uploadHint: 'The certificate, guarantee or manual itself',
    fields: [
      { key: 'doc_kind', label: 'Kind', type: 'choice', options: DOCUMENT_KINDS },
      { key: 'issued_by', label: 'Issued by', type: 'text' },
      { key: 'reference', label: 'Reference', type: 'text', mono: true },
      { key: 'issued_on', label: 'Issued on', type: 'date' },
      { key: 'expires_on', label: 'Expires on', type: 'date' },
    ],
  },
  {
    // Sizes have their own input (components/DimensionsInput) and helpers (lib/measurements.ts).
    kind: 'measurement',
    label: 'Measurement',
    plural: 'Measurements',
    hint: 'Alcoves, windows, walls, furniture',
    placeholder: 'e.g. Fridge alcove',
    uploadHint: 'A photo of the tape measure, or a quick sketch',
    fields: [],
  },
]

/** Kinds listed under a space's What's here; measurements have their own tab. */
export const HERE_KINDS = THING_KINDS.filter((k) => k.kind !== 'measurement')

export function thingKind(kind: string | null | undefined): ThingKind | undefined {
  return THING_KINDS.find((k) => k.kind === kind)
}

/** The fields to show for these values (choices can reveal extra fields). */
export function visibleFields(kind: ThingKind, values: Record<string, string>) {
  return kind.fields.filter((f) => !f.showIf || f.showIf(values))
}

/**
 * The details to save: only visible fields with a value, trimmed; money as a number.
 * Returns an error message instead when a money field isn't an amount.
 */
export function itemDetails(kind: ThingKind, values: Record<string, string>) {
  const details: Record<string, string | number> = {}
  for (const f of visibleFields(kind, values)) {
    const v = (values[f.key] ?? '').trim()
    if (!v) continue
    if (f.type === 'money') {
      const n = Number(v.replace(/[£,\s]/g, ''))
      if (!/^\d+(\.\d{1,2})?$/.test(v.replace(/[£,\s]/g, '')) || Number.isNaN(n)) {
        return { error: `Enter the ${f.label.toLowerCase()} as a number, like 450 or 450.00.`, field: f.key }
      }
      if (n > LIMITS.maxCost) return { error: 'Prices go up to £10,000,000. Check the amount.', field: f.key }
      details[f.key] = n
    } else if (f.type === 'date' && detailDateProblem(v)) {
      return { error: detailDateProblem(v), field: f.key }
    } else {
      details[f.key] = v
    }
  }
  return { details: Object.keys(details).length > 0 ? details : null }
}

/** Form values (all strings) from stored details. */
export function formValues(details: Item['details']): Record<string, string> {
  const values: Record<string, string> = {}
  for (const [k, v] of Object.entries(details ?? {})) values[k] = typeof v === 'number' ? v.toFixed(2) : v
  return values
}

/** A stored value as people read it: dates as stamps, money in pounds, choices by label. */
export function displayValue(field: ThingField, value: string | number) {
  if (field.type === 'date') return formatStamp(String(value))
  if (field.type === 'money') return formatCost(Number(value))
  if (field.type === 'choice') return field.options?.find((o) => o.value === value)?.label ?? String(value)
  return String(value)
}

/** The facts shown on a thing's page, in field order. */
export function itemFacts(item: Pick<Item, 'kind' | 'details'>) {
  if (item.kind === 'measurement') return dimensionFacts(item.details)
  const kind = thingKind(item.kind)
  if (!kind) return []
  const values = formValues(item.details)
  return visibleFields(kind, values)
    .filter((f) => item.details?.[f.key] !== undefined && item.details?.[f.key] !== '')
    .map((f) => ({ label: f.label, value: displayValue(f, item.details![f.key]), mono: f.mono || f.type === 'date' || f.type === 'money' }))
}

/** One line under a thing's name in lists, e.g. "Setting Plaster · Eggshell". */
export function itemSummary(item: Pick<Item, 'kind' | 'details'>): string {
  if (item.kind === 'measurement') return formatDimensions(item.details)
  const d = item.details ?? {}
  const kind = thingKind(item.kind)
  const label = (key: string) => {
    const f = kind?.fields.find((x) => x.key === key)
    return f && d[key] !== undefined ? displayValue(f, d[key]) : ''
  }
  const parts =
    item.kind === 'appliance'
      ? [[d.make, d.model].filter(Boolean).join(' '), d.warranty_until ? `Warranty to ${label('warranty_until')}` : '']
      : item.kind === 'finish'
        ? [String(d.colour ?? ''), label('finish_type'), String(d.brand ?? '')]
        : [label('doc_kind'), d.expires_on ? `Expires ${label('expires_on')}` : '']
  return parts.filter(Boolean).join(' · ')
}
