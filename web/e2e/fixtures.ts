// Demo data for local development and end-to-end tests. Seed with `npm run seed`.
// Everything here is synthetic: placeholder people, fictional companies and addresses.
// Dates are relative to the day the seed runs, so "this year" figures stay meaningful.

import type { Category, DoneBy, EntryDetails, ItemKind, PropertyType, SpaceType } from '../src/lib/types.ts'

export interface FixtureFile {
  name: string
  kind: 'photo' | 'pdf'
  /** Photo: two colours for a generated gradient. PDF: lines of text. */
  colours?: [string, string]
  lines?: string[]
}

export interface FixtureEntry {
  title: string
  /** Months before the seed date, and day of month (1–28). */
  monthsAgo: number
  day: number
  category: Category
  space?: string // space name; omitted = whole house
  cost?: number
  contractor?: string // a contact's business name; the seed creates one contact per name
  routine?: boolean
  doneBy?: DoneBy
  details?: EntryDetails
  notes?: string
  files?: FixtureFile[]
}

/** A thing the house has (items collection). */
export interface FixtureItem {
  name: string
  kind: ItemKind
  space?: string // space name; omitted = whole house
  details?: Record<string, string | number>
  notes?: string
  files?: FixtureFile[]
}

/** A room or system; rooms may carry a size in metres. */
export interface FixtureSpace {
  name: string
  type: SpaceType
  length?: number
  width?: number
  height?: number
}

/**
 * The spaces signup used to create, kept for test households (the e2e and access-rule tests refer to them).
 * Real households pick their own in the setup screens.
 */
export const STANDARD_SPACES: FixtureSpace[] = [
  { name: 'Kitchen', type: 'room' },
  { name: 'Bathroom', type: 'room' },
  { name: 'Living Room', type: 'room' },
  { name: 'Bedroom', type: 'room' },
  { name: 'Exterior/Roof', type: 'system' },
  { name: 'Heating', type: 'system' },
  { name: 'Plumbing', type: 'system' },
  { name: 'Electrical', type: 'system' },
]

export interface FixtureUser {
  email: string
  password: string
  house: {
    name: string
    address: string
    property_type?: PropertyType
    year_built?: number
    moved_in?: string // YYYY-MM-DD
  }
  spaces: FixtureSpace[]
  entries: FixtureEntry[]
  items: FixtureItem[]
}

/** Extra details for some demo contacts (synthetic: .example addresses, Ofcom drama numbers). */
export const CONTACT_DETAILS: Record<string, { contact_name?: string; phone?: string; email?: string; website?: string; address?: string }> = {
  'Warmhome Heating Ltd': {
    contact_name: 'Service desk',
    phone: '01632 960001',
    email: 'office@warmhome.example',
    website: 'https://warmhome.example',
    address: 'Unit 4, Example Trading Estate\nTestville',
  },
  'Brightwire Electrical': { phone: '01632 960002', website: 'https://brightwire.example' },
}

/** Local-only password for the demo accounts. */
export const DEMO_PASSWORD = 'test1234'

const handWritten: FixtureEntry[] = [
  {
    title: 'Annual boiler service',
    routine: true,
    doneBy: 'someone',
    monthsAgo: 2,
    day: 14,
    category: 'maintenance',
    space: 'Heating',
    cost: 95,
    contractor: 'Warmhome Heating Ltd',
    notes:
      'Gas safety check passed. Flue and seals inspected.\n\n- Pressure reset to 1.3 bar\n- Next service due in 12 months\n\nManufacturer guide: https://example.com/boiler-guide',
    files: [
      { name: 'boiler-data-plate.png', kind: 'photo', colours: ['#B8B2A7', '#57534E'] },
      {
        name: 'boiler-service-invoice.pdf',
        kind: 'pdf',
        lines: ['Warmhome Heating Ltd', 'Invoice 0001', 'Annual boiler service: GBP 95.00'],
      },
    ],
  },
  {
    title: 'Kitchen repainted',
    monthsAgo: 3,
    day: 2,
    category: 'project',
    space: 'Kitchen',
    cost: 340,
    contractor: 'Brush & Roller Decorators',
    notes: 'Colour: Setting Plaster, eggshell finish.\n- Two coats on walls\n- Ceiling left brilliant white',
    files: [
      { name: 'kitchen-wall.png', kind: 'photo', colours: ['#E8C4B0', '#C25E3A'] },
      { name: 'kitchen-paint-tin.png', kind: 'photo', colours: ['#F5E6DA', '#9A4324'] },
    ],
  },
  {
    title: 'Kitchen tap washer replaced',
    doneBy: 'me',
    monthsAgo: 5,
    day: 19,
    category: 'maintenance',
    space: 'Kitchen',
    notes: 'Dripping cold tap. Replaced the washer myself, no cost.',
  },
  {
    title: 'Bathroom extractor fan replaced',
    monthsAgo: 6,
    day: 3,
    category: 'maintenance',
    space: 'Bathroom',
    cost: 145.5,
    contractor: 'Brightwire Electrical',
    notes: 'Old fan seized. New unit has a humidity sensor and overrun timer.',
  },
  {
    title: 'Gutters cleared',
    routine: true,
    doneBy: 'someone',
    monthsAgo: 8,
    day: 11,
    category: 'maintenance',
    space: 'Exterior/Roof',
    cost: 80,
    contractor: 'Clearflow Gutters',
    files: [{ name: 'gutter-before.png', kind: 'photo', colours: ['#A3B5A6', '#355044'] }],
  },
  {
    title: 'Fitted wardrobe in main bedroom',
    monthsAgo: 9,
    day: 22,
    category: 'project',
    space: 'Bedroom',
    cost: 1250,
    contractor: 'Oak & Pine Joinery',
    notes: 'Alcove-to-alcove, painted to match skirting.',
    files: [
      {
        name: 'wardrobe-quote.pdf',
        kind: 'pdf',
        lines: ['Oak & Pine Joinery', 'Quote Q-0042', 'Fitted wardrobe: GBP 1,250.00'],
      },
    ],
  },
  {
    title: 'Hallway paint touch-up',
    doneBy: 'me',
    monthsAgo: 10,
    day: 5,
    category: 'maintenance',
    notes: 'Used leftover tin from the 2019 redecoration. Scuffs by the stairs covered.',
  },
  {
    title: 'Consumer unit upgraded',
    doneBy: 'someone',
    details: { guarantee_until: '2031-11-30' },
    monthsAgo: 13,
    day: 8,
    category: 'project',
    space: 'Electrical',
    cost: 650,
    contractor: 'Brightwire Electrical',
    notes: 'Old fuse box replaced with an RCD-protected consumer unit.',
    files: [
      {
        name: 'electrical-certificate.pdf',
        kind: 'pdf',
        lines: ['Brightwire Electrical', 'Electrical installation certificate', 'Consumer unit replacement'],
      },
    ],
  },
  {
    title: 'Boiler pressure fault',
    monthsAgo: 12,
    day: 28,
    category: 'maintenance',
    space: 'Heating',
    cost: 120,
    contractor: 'Warmhome Heating Ltd',
    notes: 'Pressure kept dropping to 0.5 bar overnight. Expansion vessel recharged.',
  },
  {
    title: 'Annual boiler service',
    routine: true,
    doneBy: 'someone',
    monthsAgo: 14,
    day: 10,
    category: 'maintenance',
    space: 'Heating',
    cost: 90,
    contractor: 'Warmhome Heating Ltd',
  },
  {
    title: 'Fence panels replaced',
    doneBy: 'someone',
    details: { guarantee_until: '2030-06-30' },
    monthsAgo: 19,
    day: 15,
    category: 'maintenance',
    space: 'Garden',
    cost: 410,
    contractor: 'Greenline Landscapes',
    notes: 'Three panels blown down in a storm. Concrete posts kept.',
    files: [
      { name: 'fence-before.png', kind: 'photo', colours: ['#C9D6C0', '#4A6B5D'] },
      { name: 'fence-after.png', kind: 'photo', colours: ['#DDE7D5', '#355044'] },
    ],
  },
  {
    title: 'Living room knock-through',
    monthsAgo: 22,
    day: 20,
    category: 'project',
    space: 'Living Room',
    cost: 4800,
    contractor: 'Hartwell Building Services',
    notes:
      'Wall between living and dining rooms removed; steel beam installed.\n- Building control sign-off received\n- Structural calculations attached',
    files: [
      { name: 'knock-through-plan.png', kind: 'photo', colours: ['#EFF6FA', '#1E5673'] },
      {
        name: 'structural-calculations.pdf',
        kind: 'pdf',
        lines: ['Hartwell Building Services', 'Structural calculations', 'Steel beam specification'],
      },
    ],
  },
  {
    title: 'Dishwasher installed',
    monthsAgo: 28,
    day: 4,
    category: 'project',
    space: 'Kitchen',
    cost: 520,
    contractor: 'Northfield Appliances',
    files: [
      {
        name: 'dishwasher-manual.pdf',
        kind: 'pdf',
        lines: ['Dishwasher user manual', 'Model DW-100', 'Clean the filter monthly'],
      },
    ],
  },
  {
    title: 'Roof tile replaced after storm',
    monthsAgo: 34,
    day: 18,
    category: 'maintenance',
    space: 'Exterior/Roof',
    cost: 260,
    contractor: 'Ridgeline Roofing',
  },
  {
    title: 'Garden shed built',
    doneBy: 'me',
    monthsAgo: 30,
    day: 26,
    category: 'project',
    space: 'Garden',
    notes: 'Self-build from a kit over two weekends.',
    files: [{ name: 'garden-shed.png', kind: 'photo', colours: ['#E7D9C4', '#92530E'] }],
  },
  {
    title: 'Water softener manual filed',
    monthsAgo: 33,
    day: 9,
    category: 'note',
    space: 'Plumbing',
    notes: 'Salt top-up every 4–6 weeks. Regeneration set to 2am.',
    files: [
      {
        name: 'water-softener-manual.pdf',
        kind: 'pdf',
        lines: ['Water softener manual', 'Salt and regeneration settings'],
      },
    ],
  },
  {
    title: 'Smoke alarms replaced',
    doneBy: 'me',
    monthsAgo: 27,
    day: 12,
    category: 'maintenance',
    cost: 64,
    notes: 'Ten-year sealed battery alarms on both landings and in the hall.',
  },
  {
    title: 'Pre-purchase house survey',
    monthsAgo: 35,
    day: 1,
    category: 'note',
    cost: 600,
    contractor: 'Northgate Surveyors',
    notes: 'Level 2 survey. Noted damp in the loft hatch area and an ageing boiler.',
    files: [
      { name: 'house-survey.pdf', kind: 'pdf', lines: ['Northgate Surveyors', 'Level 2 home survey', 'Summary of findings'] },
    ],
  },
]

// Routine monthly readings: pushes the total past one timeline page (50).
const meterReadings: FixtureEntry[] = Array.from({ length: 35 }, (_, i) => ({
  title: 'Water meter reading',
  monthsAgo: i + 1,
  day: 1,
  category: 'note' as const,
  space: 'Plumbing',
  notes: `Reading: ${(1200 + (35 - i) * 9).toString()} m³`,
}))

const demoItems: FixtureItem[] = [
  {
    name: 'Combi boiler',
    kind: 'appliance',
    space: 'Heating',
    details: {
      make: 'Example Heat',
      model: 'EH-30C',
      serial: 'DEMO-0001-BOILER',
      acquired_on: '2024-03-03',
      bought_from: 'Warmhome Heating Ltd',
      price: 2400,
      warranty_until: '2031-03-03',
    },
    notes: 'Pressure should sit between 1 and 1.5 bar when cold.',
    files: [{ name: 'boiler-manual.pdf', kind: 'pdf', lines: ['Example Heat EH-30C', 'Installation and user manual'] }],
  },
  {
    name: 'Smart thermostat',
    kind: 'appliance',
    space: 'Heating',
    details: { make: 'Example Controls', model: 'T-2', acquired_on: '2024-03-03', warranty_until: '2027-03-03' },
  },
  {
    name: 'Gas safety record',
    kind: 'document',
    space: 'Heating',
    details: {
      doc_kind: 'certificate',
      issued_by: 'Warmhome Heating Ltd',
      reference: 'GS-DEMO-0001',
      issued_on: '2026-10-14',
      expires_on: '2027-10-14',
    },
    files: [{ name: 'gas-safety-record.pdf', kind: 'pdf', lines: ['Gas safety record', 'Reference GS-DEMO-0001'] }],
  },
  {
    name: 'Dishwasher',
    kind: 'appliance',
    space: 'Kitchen',
    details: { make: 'Northfield', model: 'DW-100', bought_from: 'Northfield Appliances', price: 520 },
  },
  {
    name: 'Kitchen walls',
    kind: 'finish',
    space: 'Kitchen',
    details: {
      material: 'paint',
      brand: 'Demo Paints',
      colour: 'Setting Plaster',
      code: 'No. 231',
      finish_type: 'eggshell',
      where_used: 'Walls',
    },
    notes: 'Half a tin left in the garage.',
    files: [{ name: 'paint-tin.png', kind: 'photo', colours: ['#E8C4B0', '#C25E3A'] }],
  },
  {
    name: 'Wall tiles',
    kind: 'finish',
    space: 'Bathroom',
    details: {
      material: 'tile',
      brand: 'Demo Tiles',
      colour: 'Chalk white metro',
      code: 'Batch 2291',
      size: '7.5 × 15 cm',
      where_used: 'Shower and splashback',
    },
  },
  {
    name: 'House survey',
    kind: 'document',
    details: { doc_kind: 'survey', issued_by: 'Northgate Surveyors', issued_on: '2024-01-15' },
    files: [{ name: 'house-survey.pdf', kind: 'pdf', lines: ['Northgate Surveyors', 'Level 2 home survey'] }],
  },
  // Measurements: their own tab per space.
  {
    name: 'Fridge alcove',
    kind: 'measurement',
    space: 'Kitchen',
    details: { width: 60, height: 184, depth: 62, unit: 'cm' },
    notes: 'Skirting takes 1.5 cm off the bottom width.',
  },
  { name: 'Kitchen window', kind: 'measurement', space: 'Kitchen', details: { width: 120, height: 105, unit: 'cm' } },
  { name: 'Oven housing', kind: 'measurement', space: 'Kitchen', details: { width: 560, height: 585, depth: 550, unit: 'mm' } },
  { name: 'Worktop run', kind: 'measurement', space: 'Kitchen', details: { length: 3.2, unit: 'm' } },
  { name: 'Back door', kind: 'measurement', space: 'Kitchen', details: { width: 32, height: 78, unit: 'in' } },
  { name: 'Bay window', kind: 'measurement', space: 'Living Room', details: { width: 240, height: 150, depth: 45, unit: 'cm' } },
  {
    name: 'Alcove left of chimney',
    kind: 'measurement',
    space: 'Living Room',
    details: { width: 92, height: 240, depth: 38, unit: 'cm' },
  },
  { name: 'Wardrobe alcove', kind: 'measurement', space: 'Bedroom', details: { width: 110, height: 230, depth: 60, unit: 'cm' } },
  { name: 'Bath', kind: 'measurement', space: 'Bathroom', details: { width: 70, length: 170, unit: 'cm' } },
]

export const DEMO_USERS: FixtureUser[] = [
  {
    email: 'keith@mantel.com',
    password: DEMO_PASSWORD,
    house: {
      name: 'Willow Cottage',
      address: '1 Example Lane, Testville',
      property_type: 'semi_detached',
      year_built: 1934,
      moved_in: '2023-06-16',
    },
    spaces: [
      { name: 'Kitchen', type: 'room', length: 4.2, width: 3.6, height: 2.4 },
      { name: 'Bathroom', type: 'room', length: 2.5, width: 2.1 },
      { name: 'Living Room', type: 'room', length: 5.1, width: 3.9, height: 2.4 },
      { name: 'Bedroom', type: 'room', length: 3.8, width: 3.3 },
      { name: 'Garden', type: 'room' },
      { name: 'Loft', type: 'room' }, // intentionally left empty
      ...STANDARD_SPACES.filter((s) => s.type === 'system'),
    ],
    entries: [...handWritten, ...meterReadings],
    items: demoItems,
  },
  {
    // Second household: its records must never appear for participant_001.
    email: 'sarah@mantel.com',
    password: DEMO_PASSWORD,
    house: { name: 'Flat 2B', address: '2 Example Court, Testville', property_type: 'flat' },
    spaces: STANDARD_SPACES,
    entries: [
      {
        title: 'Isolation marker: neighbour boiler service',
        monthsAgo: 1,
        day: 7,
        category: 'maintenance',
        space: 'Heating',
        cost: 99,
        contractor: 'Warmhome Heating Ltd',
      },
      { title: 'Bathroom sealant redone', monthsAgo: 4, day: 16, category: 'maintenance', space: 'Bathroom', cost: 45 },
      { title: 'Hall light fitting changed', monthsAgo: 11, day: 3, category: 'project', space: 'Electrical' },
    ],
    items: [{ name: 'Isolation marker: neighbour fridge', kind: 'appliance', space: 'Kitchen' }],
  },
]

/** "YYYY-MM-DD" for a fixture date, relative to `today`. */
export function fixtureDate(entry: Pick<FixtureEntry, 'monthsAgo' | 'day'>, today = new Date()) {
  const d = new Date(today.getFullYear(), today.getMonth() - entry.monthsAgo, entry.day)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
