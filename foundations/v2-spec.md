# House Logbook (Mantel) — v2 Specification

## 1. Overview & Goals
Building on the MVP foundation, **v2** transforms Mantel from a passive historical record into an **active home management and reference tool**. It focuses on reducing manual data entry, preventing missed maintenance, managing trusted tradespeople, keeping everyday room specs & measurements close at hand, and making the home's history shareable.

---

## 2. Core v2 Features

### A. Recurring Maintenance Reminders
* **What it does:** Allows homeowners to set recurring or one-off reminders (e.g., *Annual Boiler Service*, *Clean Gutters every October*, *Dishwasher Warranty Expires*).
* **Entry Integration:** Users can optionally attach a "Next Due Date" or recurring schedule directly while creating a log entry, or create standalone reminders.
* **Notifications:** Email digest (e.g., weekly or 7 days before due) via a scheduled edge function / cron job.
* **Quick Complete:** Clicking "Mark Complete" on a reminder pre-fills a new Log Entry for today and automatically schedules the next due date.

### B. Contractor & Supplier Directory
* **What it does:** Replaces the MVP's plain-text `contractor_name` field with a structured, reusable directory of tradespeople and suppliers (e.g., Electrician, Plumber, Roofer, Paint Supplier).
* **Stored Details:** Name, Company, Trade/Category, Phone, Email, Website, Notes, and a simple "Would use again?" toggle/rating.
* **Cross-Linking:** Viewing a contractor's profile shows every past Log Entry and total amount spent with them.
* **Built 01-01-2027 as "Contacts"** (`contacts` collection, `pocketbase/pb_migrations/1798580000_contacts.js`):
  business name (required), contact name, address, phone, email, website. Trade, notes and "would use again" are not
  built yet. Records link to one contact (`entries.contact`) through a search with "Add … as a new contact"; existing
  `contractor_name` text became contacts and the text field was removed. Desktop: a Contacts item in the side menu;
  phones: an icon beside Settings in the top bar (the bottom bar stays Timeline | + | Spaces). Removing a contact keeps its records.

### C. Room Specs & Measurements *(Integrated from Yardstick)*
* **What it does:** Brings lightweight, permanent room reference details and exact item/alcove measurements directly inside each Space—giving homeowners everyday reasons to open Mantel between major repairs (ordering blinds, checking if a fridge fits an alcove, buying a rug, or grabbing a paint code).
* **Architectural Framing:** Treated as quiet, archival reference records (using `JetBrains Mono` for exact figures) tucked inside each Space rather than a heavy tape-measure utility or top-level nav tab.
* **What Can Be Stored:**
  * **Measurements:** Item/opening label (e.g., *"Fridge alcove"*, *"Living room bay window"*), primary/secondary/tertiary values (width × height × depth), unit (`cm`, `mm`, `m`, `in`, `ft`), optional photo/sketch, and contextual notes (e.g., *"Skirting board reduces bottom width by 1.5 cm"*).
  * **Optional Work Link:** Measurements can optionally link to a related `entry_id` (e.g., a glazing invoice or bespoke carpentry job) or live independently on the room card.
* **Handover Value:** Measurements can be optionally included in the Home Handover Export for future buyers.

### D. Home Handover Export (PDF & Read-Only Link)
* **What it does:** Generates a clean, curated "House History Pack" for selling the home, insurance claims, or sharing with a new tenant.
* **Privacy Controls:** Users can choose what to include/exclude before exporting (e.g., *Exclude Costs*, *Exclude Private Notes*, *Include Manuals & Warranties*, *Include Room Measurements*).
* **Formats:**
  1. **Downloadable PDF:** Formatted timeline grouped by Room/System with key dates, photos, and optional room specs.
  2. **Shareable Read-Only Link:** A tokenized public URL (`/share/[token]`) that can be revoked at any time.

### E. AI Auto-Fill (Smart Capture)
* **What it does:** Eliminates typing friction by letting users snap a photo of a receipt, invoice, paint tin, or appliance serial plate.
* **Workflow:** Image is sent to a vision-capable LLM API (e.g., Gemini or OpenAI) which extracts structured JSON: `title`, `entry_date`, `cost`, `contractor_name`, `category`, and suggested `notes`.
* **User Review:** The extracted fields pre-populate the standard Add Entry form so the user can verify and save in one tap.

### F. Household Sharing (Multi-User Access)
* **What it does:** Allows a homeowner to invite a partner or family member to view and edit the same house logbook via email invite.
* **Roles:** `Owner` (full control, can manage members and exports) and `Editor` (can add/edit entries, spaces, measurements, and reminders).

---

## 3. Database Schema Additions (Supabase / PostgreSQL)

These tables and alterations extend the MVP schema without breaking existing data:

```sql
-- 1. Household Members (Enables sharing a house with a partner)
CREATE TABLE house_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  house_id UUID REFERENCES houses(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role TEXT CHECK (role IN ('owner', 'editor')) NOT NULL DEFAULT 'editor',
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(house_id, user_id)
);

-- 2. Contractors / Suppliers Directory
CREATE TABLE contractors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  house_id UUID REFERENCES houses(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  company TEXT,
  trade TEXT, -- e.g., 'Plumber', 'Electrician', 'Roofer'
  phone TEXT,
  email TEXT,
  website TEXT,
  notes TEXT,
  recommended BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Link entries to structured contractors (keeping MVP contractor_name for backward compatibility)
ALTER TABLE entries
ADD COLUMN contractor_id UUID REFERENCES contractors(id) ON DELETE SET NULL;

-- 3. Room Specs & Measurements (Integrated from Yardstick)
CREATE TABLE measurements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  house_id UUID REFERENCES houses(id) ON DELETE CASCADE NOT NULL,
  space_id UUID REFERENCES spaces(id) ON DELETE CASCADE NOT NULL,
  entry_id UUID REFERENCES entries(id) ON DELETE SET NULL, -- optional link to related work done
  label TEXT NOT NULL,           -- e.g., 'Fridge alcove', 'Living room bay window'
  value_primary NUMERIC(10, 2),  -- Width / Length
  value_secondary NUMERIC(10, 2),-- Height / Drop
  value_tertiary NUMERIC(10, 2), -- Depth
  unit TEXT CHECK (unit IN ('cm', 'mm', 'm', 'in', 'ft')) NOT NULL DEFAULT 'cm',
  photo_url TEXT,                -- Optional sketch or photo with dimensions
  notes TEXT,                    -- e.g., 'Skirting reduces bottom width by 1.5 cm'
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Maintenance Reminders
CREATE TABLE reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  house_id UUID REFERENCES houses(id) ON DELETE CASCADE NOT NULL,
  space_id UUID REFERENCES spaces(id) ON DELETE SET NULL,
  linked_entry_id UUID REFERENCES entries(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  due_date DATE NOT NULL,
  recurrence TEXT CHECK (recurrence IN ('none', 'monthly', 'quarterly', 'biannual', 'yearly')) NOT NULL DEFAULT 'none',
  notes TEXT,
  status TEXT CHECK (status IN ('pending', 'completed', 'dismissed')) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Shareable Handover Links
CREATE TABLE share_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  house_id UUID REFERENCES houses(id) ON DELETE CASCADE NOT NULL,
  token TEXT UNIQUE NOT NULL,
  include_costs BOOLEAN NOT NULL DEFAULT false,
  include_notes BOOLEAN NOT NULL DEFAULT true,
  include_measurements BOOLEAN NOT NULL DEFAULT true,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

*Security Note: Update Row Level Security (RLS) policies on `houses`, `spaces`, `entries`, `attachments`, and all new tables to check membership via `house_members` rather than only `houses.user_id`.*

---

## 4. UX & Screen Additions

| New / Updated Screen | Purpose & Key Elements |
| :--- | :--- |
| **1. Space Detail (Updated)** | Inside any Space (e.g., *Kitchen*), add a clean segmented tab switcher: **`History` \| `Specs & Measurements`**. Displays measurement cards in `JetBrains Mono` (`tabular-nums`, e.g., `184 × 92 cm`), optional photo thumbnail, notes, and a quiet `+ Add measurement` button. |
| **2. Reminders (New Tab / Section)** | Clean list split into **Overdue**, **Upcoming (Next 30 Days)**, and **Later**. One-tap "Complete & Log" button. |
| **3. Contractors Directory** | Searchable list grouped by trade with quick-call/email buttons. Tapping a contractor opens their profile and linked job history. |
| **4. Add Entry (Updated)** | Adds a **"Scan Receipt / Label (AI)"** button at the top, a searchable Contractor dropdown (with inline "+ Create New"), and an optional "Set next reminder" toggle. |
| **5. House Settings & Sharing** | Manage household members (send email invites), configure email reminder preferences, set default measurement unit (`cm` / `mm` / `in`), and manage active Handover Export links. |
| **6. Public Handover View** | Clean, read-only web view (`/share/[token]`) with a "Print / Save as PDF" button and no login required. |

**Navigation Update:** Keep `Specs & Measurements` nested inside `Spaces` to avoid clutter. Expand mobile bottom nav to `Timeline` | `Spaces` | `+` | `Reminders` | `More` (Contractors, Export, Settings).

---

## 5. Additional Tech Stack Requirements
* **AI Extraction:** Serverless API route (Next.js Route Handler) calling Gemini Flash or OpenAI Vision with structured JSON output.
* **Scheduled Email Reminders:** Supabase Edge Functions + `pg_cron` (running daily at 8:00 AM) paired with Resend for transactional emails.
* **PDF Export:** `@react-pdf/renderer` or browser-native print stylesheet (`@media print`) on the read-only handover view.

---

## 6. Recommended Build Order (For AI Coding)
Continue sequentially after completing MVP Phases 1–4:

1. **Phase 5 — Room Specs & Measurements:** Add the `measurements` table, add the `History | Specs & Measurements` tab switcher inside the Space Detail screen, and build the add/edit measurement drawer.
2. **Phase 6 — Contractors Directory:** Add the `contractors` table, build the directory UI, and upgrade the Add/Edit Entry form to select or create a contractor.
3. **Phase 7 — Maintenance Reminders:** Add the `reminders` table, build the Reminders tab, wire up the "Complete & Log" workflow, and set up the daily email notification cron job.
4. **Phase 8 — AI Smart Capture:** Build the Next.js API route for image-to-JSON extraction and add the "Scan Receipt / Label" button to the Add Entry form.
5. **Phase 9 — Sharing & Handover Export:** Migrate RLS to `house_members` for multi-user support, add the invite flow, and build the `/share/[token]` read-only view with PDF export.