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

/** Words in a space's name that suggest an icon, checked in order ("Main bedroom" → bed, "Bathroom 2" → bath). */
const SPACE_KEYWORDS: [RegExp, LucideIcon][] = [
  [/bed|nursery/, BedDouble],
  [/bath|en-?suite|shower|wc|toilet|cloak/, Bath],
  [/kitchen/, CookingPot],
  [/living|lounge|sitting|snug|family room/, Sofa],
  [/dining/, Utensils],
  [/utility|laundry/, WashingMachine],
  [/study|office/, LampDesk],
  [/conservatory|sun ?room|orangery/, Sun],
  [/hall|porch|entrance/, DoorOpen],
  [/landing/, DoorClosed],
  [/stair/, Footprints],
  [/garden|yard|patio/, Trees],
  [/garage|drive/, Car],
  [/loft|attic|storage|cellar|basement/, Package],
  [/shed|workshop|outbuilding/, Warehouse],
  [/heat|gas|boiler/, Flame],
  [/plumb|water|drain/, Droplets],
  [/electric/, Zap],
  [/roof|exterior|wall/, House],
  [/vent|air/, Wind],
  [/security|alarm/, ShieldCheck],
  [/tech|broadband|network/, Cpu],
]

/** An icon for any room or system: by its words where they suggest one, else a door or a wrench. */
export function spaceIcon(space: { name: string; type: 'room' | 'system' }): LucideIcon {
  const name = space.name.toLowerCase()
  for (const [pattern, icon] of SPACE_KEYWORDS) if (pattern.test(name)) return icon
  return space.type === 'room' ? DoorOpen : SYSTEM_FALLBACK_ICON
}
