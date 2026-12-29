// Demo data for local development and end-to-end tests. Seed with `npm run seed`.
// Everything here is synthetic: placeholder people, fictional companies and addresses.
// Dates are relative to the day the seed runs, so "this year" figures stay meaningful.

import type { Category, DoneBy, EntryDetails, SpaceType } from '../src/lib/types.ts'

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
  contractor?: string
  routine?: boolean
  doneBy?: DoneBy
  details?: EntryDetails
  notes?: string
  files?: FixtureFile[]
}

export interface FixtureUser {
  email: string
  password: string
  house: { name: string; address: string }
  extraSpaces: { name: string; type: SpaceType }[]
  entries: FixtureEntry[]
}

/** Local-only password for the demo accounts. */
export const DEMO_PASSWORD = 'mantel-demo-123'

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

export const DEMO_USERS: FixtureUser[] = [
  {
    email: 'participant_001@example.test',
    password: DEMO_PASSWORD,
    house: { name: 'Willow Cottage', address: '1 Example Lane, Testville' },
    extraSpaces: [
      { name: 'Garden', type: 'room' },
      { name: 'Loft', type: 'room' }, // intentionally left empty
    ],
    entries: [...handWritten, ...meterReadings],
  },
  {
    // Second household: its records must never appear for participant_001.
    email: 'participant_002@example.test',
    password: DEMO_PASSWORD,
    house: { name: 'Flat 2B', address: '2 Example Court, Testville' },
    extraSpaces: [],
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
  },
]

/** "YYYY-MM-DD" for a fixture date, relative to `today`. */
export function fixtureDate(entry: Pick<FixtureEntry, 'monthsAgo' | 'day'>, today = new Date()) {
  const d = new Date(today.getFullYear(), today.getMonth() - entry.monthsAgo, entry.day)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
