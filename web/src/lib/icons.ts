import {
  Bandage,
  CalendarCheck2,
  FileText,
  NotebookPen,
  PaintRoller,
  Refrigerator,
  Ruler,
  RulerDimensionLine,
  type LucideIcon,
} from 'lucide-react'
import type { TileId } from './tiles'
import type { ItemKind } from './types'

export const TILE_ICONS: Record<TileId, LucideIcon> = {
  routine: CalendarCheck2,
  repair: Bandage,
  project: Ruler,
  note: NotebookPen,
}

export const THING_ICONS: Record<ItemKind, LucideIcon> = {
  appliance: Refrigerator,
  finish: PaintRoller,
  document: FileText,
  measurement: RulerDimensionLine,
}
