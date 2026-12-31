# Mantel — Brand & Design Guidelines

> **For AI Agents:** Read this file before creating or modifying any UI component, layout, stylesheet, or user-facing copy. Use the exact color roles, typography pairings, spacing rules, and voice examples below. Do not fall back to generic blue/slate Tailwind defaults or robotic SaaS copy.

---

## 1. Brand Essence

* **Working Name:** Mantel
* **Concept:** A calm, digital logbook and chronological record of a home — every repair, alteration, paint shade, receipt, and manual kept safe in one place.
* **Emotional Goal:** *Reassured* — every repair and receipt is safe, organized, and easy to find.
* **Visual Metaphor:** *A hallway shelf* — cloth-bound notebooks, printed photos, stamped receipts, and warm architectural materials.
* **Voice Persona:** *An architect who sees the building and its history at once* — calm, observant, concise, and warm without being cutesy or jargon-heavy.

---

## 2. Color System & Usage Roles

The UI stays **calm and neutral** so user-uploaded house photos (paint tins, garden shots, boiler pipes, scanned receipts) remain the visual focal point.

| Token | Name | Hex | Tailwind Equivalent | Strict Usage Role |
| :--- | :--- | :--- | :--- | :--- |
| `--color-canvas` | Warm Alabaster | `#F8F5F0` | Custom | Global page background, outer app shell. |
| `--color-surface` | Paper White | `#FFFFFF` | `white` | Entry cards, modals, drawers, input fields. |
| `--color-surface-muted` | Soft Linen | `#F3EEE7` | Custom | Subtle hover states, inactive pills, PDF attachment rows. |
| `--color-border` | Hairline Stone | `#E6DFD5` | Custom | `1px` crisp borders on cards, dividers, and inputs. |
| `--color-text-primary` | Deep Charcoal | `#1C1917` | `stone-900` | Primary body copy, titles, strong labels. |
| `--color-text-muted` | Warm Slate | `#57534E` | `stone-600` | Secondary descriptions, notes previews, form help text. |
| `--color-text-subtle` | Muted Sand | `#706660` | Custom | Metadata labels, empty-state captions, icon strokes. |
| `--color-accent-primary` | Terracotta Brick | `#C25E3A` | Custom | **Use sparingly:** Primary CTA buttons (`+`), focus rings, the newest timeline dot. (The active nav marker moved to Brass, 31-12-2026.) |
| `--color-accent-primary-hover` | Kiln Terracotta | `#A84E2E` | Custom | Hover/pressed state for primary buttons. |
| `--color-accent-secondary` | Sage Green | `#4A6B5D` | Custom | Maintenance tags, saved/calm confirmation states, positive cues. |
| `--color-brass` | Brass | `#94682E` | Custom | **Material accent, sparing:** icons on room and system cards, the active nav marker. Text only as `brass-fg` `#6F4C1C` on `brass-bg` `#F6EFE3` (Routine tags). |

### Category Badge Tints
Use soft, low-saturation tints with high-contrast text — never solid neon pills:

* **Maintenance:** Background `#ECF3EF` · Text `#355044` (Soft Sage)
* **Repair:** Background `#FEF6E7` · Text `#92530E` (Soft Amber)
* **Improvement:** Background `#EFF6FA` · Text `#1E5673` (Soft Slate Blue)
* **Alteration:** Background `#FBF1EC` · Text `#9A4324` (Soft Terracotta)
* **Other:** Background `#F5F5F4` · Text `#57534E` (Soft Linen)

### Contrast & Restraint Rules
* Keep all body copy in **Deep Charcoal (`#1C1917`)** or **Warm Slate (`#57534E`)** — never use Terracotta for paragraphs.
* Terracotta should occupy **less than 10%** of any screen. If everything is accented, nothing feels anchored.
* **Buttons with white text use Kiln Terracotta (`#A84E2E`)**, hover `#8F4125`. White on `#C25E3A` is only 4.2:1, below the 4.5:1 WCAG AA minimum for text. Terracotta `#C25E3A` stays for graphics, which need 3:1: the icon-only `+` button, focus rings and the newest timeline dot.

### Supporting tokens (added in the build)
* **Line strong** `#D3C8BA`: hover borders, dashed drop zones.
* **On ink** `#FFFFFF`: text and icons on an ink background (selected chips and tiles).
* **Danger** `#9A4324`: destructive buttons such as *Remove*, with white text (6.6:1). The same colour is the calm error text.

### Warmth (31-12-2026)
The first build read as monochrome, especially in dark mode. To honour *warm architectural materials* without
breaking the calm: surfaces shifted from stone grey to linen and, in dark mode, walnut and umber; **three warm
notes** each have one job (Terracotta for action, Sage for calm, Brass for material); Newsreader carries more of
the headings; timeline dots take their category's colour.

### Dark mode
Agreed 31-12-2026. Follows the device's setting; Settings → Appearance can choose System, Light or Dark (remembered per device).
The aim is **warm paper at night**, not a "dark cyber theme": warm near-blacks, never cold grey, blue-black or neon.
Photos are shown unchanged. Every text pair below passes WCAG AA (4.5:1) with room to spare.

| Token | Light | Dark | Dark contrast |
| :--- | :--- | :--- | :--- |
| Canvas | `#F8F5F0` | `#1A1512` (walnut) | |
| Surface | `#FFFFFF` | `#262019` (umber) | |
| Surface muted | `#F3EEE7` | `#30281F` | |
| Line (hairline) | `#E6DFD5` | `#41362B` | |
| Line strong | `#D3C8BA` | `#5C4C3C` | |
| Text primary (ink) | `#1C1917` | `#F3ECE3` | 13.8:1 on surface |
| Text muted | `#57534E` | `#CDBFB0` | 9.0:1 |
| Text subtle | `#706660` | `#A89886` | 5.8:1 |
| On ink | `#FFFFFF` | `#1A1512` | 15.5:1 |
| Accent (graphics, focus, `+`) | `#C25E3A` | `#DC7A53` | 5.5:1 on surface |
| Buttons with white text | `#A84E2E` | `#A84E2E` (unchanged) | 5.5:1 |
| Sage | `#4A6B5D` | `#8FB5A2` | |
| Maintenance tag | `#355044` on `#ECF3EF` | `#A8CDB8` on `#1F2D26` | 8.3:1 |
| Project tag | `#1E5673` on `#EFF6FA` | `#A9CBE0` on `#1C2A33` | 8.6:1 |
| Alteration tint / error text | `#9A4324` on `#FBF1EC` | `#F0A888` on `#34211A` | 7.7:1 |
| Note tag | `#57534E` on `#F3EEE7` | `#CDBFB0` on `#30281F` | 8.1:1 |
| Brass (icons, nav marker) | `#94682E` | `#C9A46E` | 6.9:1 on surface |
| Brass tag | `#6F4C1C` on `#F6EFE3` | `#E0C294` on `#33291B` | 8.4:1 |

Rules: selected chips and tiles invert (light chip, dark text) through the *on ink* token, never white on light;
Terracotta stays under 10% of a screen in both modes.

---

## 3. Typography Hierarchy

Load these three Google Fonts via `next/font/google` and map them to semantic CSS variables.

| Role | Font Family | Weights | Usage | Guardrails |
| :--- | :--- | :--- | :--- | :--- |
| **Display / Archival** | `Newsreader` | 400, 500, Italic | Page titles, house name, empty-state headlines, handover print header. | **Do not** use on small buttons, form labels, nav tabs, or dense tables. |
| **UI & Body** | `Plus Jakarta Sans` | 400, 500, 600 | Navigation, card titles, form labels, body copy, notes, buttons. | Default font across the entire app. |
| **Metadata / Stamps** | `JetBrains Mono` | 400, 500 | Dates (`14 OCT 2026`), costs (`£450.00`), entry counts, measurements, file sizes. | Use `tabular-nums` so columns and costs align cleanly. |

### Scale
* **Page Title (`h1`):** `Newsreader`, `1.75rem–2.25rem` (`28px–36px`), `leading-tight`, `tracking-tight`
* **Section Heading (`h2`):** `Newsreader`, `1.5rem` (`24px`), `tracking-tight`: timeline months, Spaces sections, Settings. Form and card sections inside a page may stay `Plus Jakarta Sans` `18px` semibold.
* **Space names on cards:** `Newsreader`, `1.25rem` (`20px`)
* **Card Title (`h3`):** `Plus Jakarta Sans`, `1rem` (`16px`), `font-semibold`
* **Body / Notes:** `Plus Jakarta Sans`, `0.9375rem` (`15px`), `leading-relaxed`
* **Metadata / Dates / Costs:** `JetBrains Mono`, `0.75rem` (`12px`), `uppercase`, `tracking-wider`

---

## 4. UI & Layout Style ("Digital Archival Notebook")

* **Elevation:** Flat and tactile. Use `1px solid #E7E5E4` hairline borders instead of heavy drop shadows (`shadow-none` or at most `shadow-xs` on floating elements like the mobile `+` button or modals).
* **Corner Radius:** Calm and architectural:
  * Cards & drawers: `rounded-xl` (`12px`)
  * Inputs & buttons: `rounded-lg` (`8px`)
  * Category pills & filter chips: `rounded-full`
  * Photo thumbnails: `rounded-md` (`6px`)
* **Timeline Rail:** Connect entries along a left-aligned `1px` vertical line (`line`) with small circular dot markers (`8px` diameter) in their category's colour (sage, slate blue, linen), turning `#C25E3A` on the newest/hovered entry.
* **Spacing & Breathing Room:** Generous card padding (`p-4` on mobile, `p-5` on desktop). Let whitespace separate sections instead of stacking thick divider boxes.
* **Icons:** `lucide-react`, stroke width `1.5` (clean and refined rather than chunky).
* **Mobile-First Ergonomics:** Keep primary navigation and the `+` button anchored within thumb reach at the bottom on mobile (`Timeline` | `+` | `Spaces`), shifting to a quiet left sidebar on desktop.

---

## 5. Do / Don't Guardrails

### Do
* Keep forms low-friction: only **Title**, **Date**, and **Category** are required; tuck optional fields cleanly below.
* Treat dates, costs, and file metadata like neat archival stamps using `JetBrains Mono`.
* Frame user-uploaded photos cleanly with consistent aspect ratios and subtle `1px` borders.
* Write calm, reassuring microcopy that respects the user's home.

### Don't
* **Don't** use default Tailwind `blue-600`, `indigo-500`, `purple-600`, or cool `slate` palettes.
* **Don't** add glossy gradients, glassmorphism, neon glows, or dark cyber themes.
* **Don't** use heavy shadows (`shadow-lg`, `shadow-xl`) on cards or list items.
* **Don't** clutter the UI with construction jargon, hard-hat/wrench clipart, or gamified streaks/badges.
* **Don't** use loud exclamation marks or robotic SaaS error messages.

---

## 6. Tone of Voice & Microcopy Examples

Mantel speaks calmly, clearly, and respectfully — like an architect keeping a thoughtful dossier of your house.

| Moment | Say This | Don't Say This |
| :--- | :--- | :--- |
| **Empty timeline** | *"Your house record starts here. Log a repair, paint shade, or manual whenever you're ready."* | *"No entries yet! Click + to get started!"* |
| **Entry saved toast** | *"Filed to Kitchen · 14 Oct 2026"* | *"Success! Entry created."* |
| **Empty search result** | *"Nothing matched 'boiler' in your logbook. Try another room or keyword."* | *"Oops! 0 results found."* |
| **Delete confirmation** | *"Remove this record and its attached receipts?"* | *"Are you sure? This action cannot be undone!!"* |
| **Upload prompt** | *"Add photos, receipts, or PDF manuals"* | *"Drop files here to upload!"* |
| **Optional cost field** | *"Cost (optional)"* | *"Enter total project expenditure"* |
| **Add button label** | *"Log work"* | *"New Task +"* |
| **Spaces subtitle** | *"Records grouped by room and system."* | *"Manage your home's categories here."* |
| **Loading state** | *"Opening your logbook..."* | *"Loading data..."* |
| **Form validation** | *"Give this record a short title so it's easy to find later."* | *"ERROR: Title field is required."* |