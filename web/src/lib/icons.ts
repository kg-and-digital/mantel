import {
  Bandage,
  Cpu,
  Droplets,
  Flame,
  House,
  ShieldCheck,
  Wind,
  Wrench,
  Zap,
  Bath,
  BedDouble,
  Car,
  CookingPot,
  DoorClosed,
  DoorOpen,
  Fence,
  Footprints,
  LampDesk,
  Package,
  ShowerHead,
  Sofa,
  Sun,
  Toilet,
  Trees,
  Utensils,
  Warehouse,
  WashingMachine,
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

/** Icons for the room suggestions in setup (lib/rooms.ts). */
export const ROOM_ICONS: Record<string, LucideIcon> = {
  Bedrooms: BedDouble,
  Bathrooms: Bath,
  Kitchen: CookingPot,
  'Living room': Sofa,
  'Dining room': Utensils,
  'Utility room': WashingMachine,
  Study: LampDesk,
  Conservatory: Sun,
  'En-suite': ShowerHead,
  WC: Toilet,
  Hallway: DoorOpen,
  Landing: DoorClosed,
  Stairs: Footprints,
  Garden: Trees,
  Garage: Car,
  Loft: Package,
  Shed: Warehouse,
  Driveway: Fence,
}

/** Icons for the system suggestions in setup; your own systems use SYSTEM_FALLBACK_ICON. */
export const SYSTEM_ICONS: Record<string, LucideIcon> = {
  'Heating & Gas': Flame,
  'Plumbing & Water': Droplets,
  Electrical: Zap,
  'Roof & exterior': House,
  'Ventilation & Air': Wind,
  'Security & alarms': ShieldCheck,
  Technical: Cpu,
}
export const SYSTEM_FALLBACK_ICON: LucideIcon = Wrench
