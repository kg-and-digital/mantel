# Mantel — Add Flow & Things Specification

Replaces the MVP's single generic "Log work" form. Agreed 29-12-2026; supersedes the
category rules in `mvp-spec.md` §3C/§3E where they conflict.

## 1. Model: events, things, routine

- **Events: "what happened".** Dated records shown on the global **Timeline**, the story of the house.
- **Things: "what the house has".** Long-lived items (appliances, finishes, documents), each with its
  own page of facts and history. They live **inside Spaces**; no new navigation tab.
- **Routine events.** Repeating maintenance attached to the thing it concerns (e.g. boiler services).
  On the global timeline they fold into one quiet line per month and unfold when filtered.

Mockup: [Mantel: timeline, spaces and items](https://claude.ai/artifact/6iVBHDaoZedeCF1qa4ZrWi) (private).

## 2. Categories and tiles

**Data:** three categories, **Maintenance**, **Project** and **Note**, plus a **routine** flag on
maintenance. Repairs are non-routine maintenance; improvements and alterations are projects.

**Step 1:** tapping `+` asks "What are you logging?". Tiles are friendly starting points that preset
the category and routine flag; the tile **is not** stored. Starting from a space or a thing pre-fills it.

| Group | Tile | Saves as | Hint |
| :--- | :--- | :--- | :--- |
| Something that happened | **Routine maintenance** | Maintenance, routine | Services and regular upkeep |
| | **Repair or fix** | Maintenance, not routine | Something broken, put right |
| | **Project** | Project | Improvements, alterations, extensions |
| | **Note** | Note | Something noticed, or to remember |
| Something the house has *(step B)* | **Appliance or equipment** | Thing | Boiler, dishwasher, thermostat, alarms |
| | **Finish or material** | Thing | Paint, wallpaper, tiles, flooring, bulbs, filters |
| | **Document** | Thing | Certificates, guarantees, manuals, surveys |

## 3. Step 2: fields follow the category

**Required:** a **title**, and a **date** for events. Everything else is optional; search covers
whatever is filled in. Key fields (bold) are shown first.

Every form: title, space, notes, photos/files. Events also: date.

| Category / thing | Extra fields |
| :--- | :--- |
| Maintenance | **Routine** (preset by the tile), **which thing** *(step C)*, who did it (me / someone else; "me" hides contractor), contractor, cost, guarantee until |
| Project | Who did it, contractor, cost, guarantee until; uploads shown early for drawings and approvals. After saving: *"Add the new appliance?"* *(step C)* |
| Note | Nothing extra |
| Appliance or equipment | **Make, model**, serial number, installed/bought on, bought from, price, **warranty until**, manual |
| Finish or material | **Kind** (paint / wallpaper / tile / flooring / other), **brand, colour or product name, code or batch**, where used. Paint adds finish (matt / eggshell / gloss…); tile adds size |
| Document | **Kind** (certificate / guarantee / manual / survey / other), issued by, reference, issued on, **expires on**, which thing it's for |

## 4. Data model (proposed)

- **`entries` (events):** `category` is `maintenance` / `project` / `note` (migrated: other → note,
  repair → maintenance (not routine), improvement and alteration → project); `routine` (bool), `done_by`
  (me / someone) and `details` (JSON: guarantee date) are built. Building control and planning
  reference fields were tried and removed (29-12-2026): keep project forms light.
  `item` (optional relation to a thing) arrives in step C.
- **`items` (things):** `house`, `space`, `kind` (appliance / finish / document / measurement), `name`, `details` (JSON),
  timestamps. Same owner-scoped access rules as entries.
- **`attachments`:** belong to exactly one entry **or** one item (built in step B).
- **Per-kind field definitions live in app config**, so a new kind or field needs no database migration.
- Search covers titles, notes, contractor and the searchable `details` fields (e.g. model, serial,
  colour code, reference). Verify PocketBase JSON filtering before relying on it.

## 5. Build order

1. **A · Event tiles (built).** Tile picker with the four event tiles; fields per category; `routine`,
   `done_by` and `details` fields; migration to the three categories.
2. **B · Things (built).** `items` collection; Appliance, Finish and Document forms (fields defined in
   `web/src/lib/things.ts`; a document needs its file); a space's *What's here* / *History* tabs; a thing's
   page with facts, notes and files. Things with no space live under **Whole house** (`/spaces/whole-house`),
   which also shows records with no space. A thing's own history arrives with step C.
3. **B2 · Measurements (built, 30-12-2026).** A fourth kind of thing, `measurement`, with its own
   **Measurements** tab on each room (with a search over names and notes), because it will be the longest
   list. Sizes are width, height and a third size that switches between **Depth** and **Length**, in one
   unit: **cm** (default), mm, m or in. Stored in `items.details` as `{ width?, height?, depth? | length?,
   unit }` in the unit entered (never converted); at least one size is needed. **Rooms only:** no systems,
   no whole house, enforced in the form and by a server hook (`pb_hooks/measurement_rooms.pb.js`).
   Shown as `W 60 × H 184 × D 62 cm`.
4. **C · Connections.** Maintenance and Repair link to a thing; routine records fold on the timeline;
   search results grouped as things → records → documents; "Add the new appliance?" after an Improvement.

## 6. Deferred (see `BACKLOG.md`)

Issue status (open / resolved), house know-how, meter readings, auto-creating finishes from jobs,
reminders from warranty and expiry dates (v2).
