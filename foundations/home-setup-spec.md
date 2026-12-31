# Mantel: first-run home setup

Agreed 31-12-2026. Replaces signup's silent "My House" with 8 fixed spaces.

## Flow
New accounts go to `/setup` and can't use the rest of the app until it's finished. Four steps; nothing is
saved until **Finish** (leaving part-way starts again next time; Finish is safe to retry).

1. **Your home:** name (required), type (Detached, Semi-detached, Terraced, End terrace, Bungalow, Flat,
   Maisonette, Other), approximate year built, moved-in date, address, **UPRN** (Unique Property Reference
   Number: the property's permanent 12-digit number in Great Britain, findmyaddress.co.uk).
2. **Rooms:** Bedrooms and Bathrooms as counts ("Bedroom" for one, "Bedroom 1", "Bedroom 2"… for more),
   suggestions in groups (living spaces, bathrooms and WCs, hallways and stairs, outside and storage), plus
   your own. At least one room. No defaults are created.
3. **Systems:** suggestions (Heating, Hot water, Plumbing, Electrical, Roof & exterior, Drainage,
   Ventilation, Solar, Security & alarms, Broadband) plus your own. Optional.
4. **Room details (optional, "Skip details for now"):** length × width × ceiling height in **metres**, shown
   with feet and inches in brackets and the floor area, e.g. `4.20 × 3.60 m (13′9″ × 11′10″) · 15.1 m² (163 ft²)`.
   No floor (removed 31-12-2026 to keep entry short; people can put it in the room's name).

Afterwards: a room's page shows that line; **Edit room** changes its name and size; home details are viewed and
changed in **Settings** (`/settings`; sidebar on desktop, gear icon in the top bar on phones).

## Data
- `houses`: `property_type`, `year_built`, `moved_in`, `uprn`, `setup_complete` (migration 1798560000).
- `spaces`: `length`, `width`, `height` (metres; rooms only, enforced by a server hook). A `floor` field was
  added and then removed (migration 1798570000).
- Server checks: year built up to this year; moved-in 1900 to a year ahead; UPRN digits only (max 12);
  sizes above 0 and up to 100 m.
- Existing data was not migrated: houses from before are marked set up; demo data is rebuilt by the seed.
