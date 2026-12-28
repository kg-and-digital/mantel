# House Logbook — MVP Specification

## 1. Product Overview
* **Concept:** A digital logbook and chronological history for a home. Homeowners record maintenance, repairs, alterations, and improvements alongside photos, diagrams, manuals, and optional costs.
* **Target User (MVP):** Single homeowner (1 account, 1 house).
* **Platform:** Mobile-first Responsive Web App (PWA). Designed for quick photo/note capture on a phone and easy document uploads/review on a desktop.

---

## 2. Recommended Tech Stack (AI-Optimized)
This stack is reliable for AI code generation and keeps hosting free or low-cost for an MVP:
* **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, Lucide Icons.
* **Backend & Database:** Supabase (PostgreSQL database, Email/Password Auth, and File Storage for photos/PDFs).
* **Deployment:** Vercel.

---

## 3. Core Features (MVP)

### A. Timeline View (Home Screen)
* Reverse-chronological feed of all house entries, grouped by year/month.
* Each entry card displays: **Title**, **Date**, **Category badge**, **Space/System tag**, **Thumbnail** (if photos exist), and **Cost** (if entered).
* **Optional Cost Summary:** A subtle, collapsible header bar showing total spend (e.g., *All Time* or *This Year*) based on entries where a cost was logged. If no costs are logged, this stays hidden.

### B. Spaces & Systems View
* A clean grid view organizing the house into **Rooms** (e.g., Kitchen, Living Room, Bathroom, Garden) and **Systems** (e.g., Heating/Boiler, Plumbing, Electrical, Roof/Exterior).
* Pre-populated with sensible defaults on signup, with the ability to add or rename custom spaces.
* Clicking any space opens a filtered list of all entries and documents for that specific area.

### C. Low-Friction Entry Creation
* Accessible from anywhere via a prominent floating **`+`** button.
* **Required fields:** Title, Date (defaults to today), Category.
* **Optional fields:** Space/System, Notes (supports bullet points/links), Cost (numeric), Contractor/Supplier name (simple text field), and File Attachments.

### D. Media & Document Attachments
* Upload multiple **images** (JPG, PNG, WebP) and **documents** (PDF manuals, diagrams, invoices) per entry.
* Mobile browsers should allow direct camera capture when tapping "Add Photo."
* Images display as a swipeable gallery/lightbox in the entry view; PDFs display as clean downloadable/viewable links.

### E. Search & Filtering
* Top search bar querying **Title**, **Notes**, and **Contractor Name**.
* Quick filter chips for **Category** (`Maintenance`, `Repair`, `Improvement`, `Alteration`, `Other`) and **Space/System**.

---

## 4. Database Schema (Supabase / PostgreSQL)

```sql
-- 1. Houses (1 per user in MVP, structured to allow multi-house later)
CREATE TABLE houses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL DEFAULT 'My House',
  address TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Spaces & Systems (Rooms and core infrastructure)
CREATE TABLE spaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  house_id UUID REFERENCES houses(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  type TEXT CHECK (type IN ('room', 'system')) NOT NULL DEFAULT 'room',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Log Entries (The core timeline records)
CREATE TABLE entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  house_id UUID REFERENCES houses(id) ON DELETE CASCADE NOT NULL,
  space_id UUID REFERENCES spaces(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  category TEXT CHECK (category IN ('maintenance', 'repair', 'improvement', 'alteration', 'other')) NOT NULL,
  notes TEXT,
  cost NUMERIC(10, 2), -- Optional
  contractor_name TEXT, -- Optional
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Attachments (Photos, diagrams, PDF manuals)
CREATE TABLE attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id UUID REFERENCES entries(id) ON DELETE CASCADE NOT NULL,
  file_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT CHECK (file_type IN ('image', 'pdf', 'other')) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

*Security Note: Enable Row Level Security (RLS) on all tables so a user can only read/write rows linked to their own `user_id`.*

---

## 5. UX & Screen Map

| Screen | Purpose & Key Elements |
| :--- | :--- |
| **1. Auth Screen** | Simple Email + Password Sign Up / Log In. On first login, auto-create 1 default house and default spaces (Kitchen, Bathroom, Living Room, Bedroom, Exterior/Roof, Heating, Plumbing, Electrical). |
| **2. Timeline (Tab 1)** | Search bar, horizontal filter chips, subtle cost summary bar, vertical timeline of entry cards, floating `+` button. |
| **3. Spaces (Tab 2)** | Two sections ("Rooms" and "Systems") shown as cards with entry counts. Button to `+ Add Space`. |
| **4. Entry Detail** | Full title, date, category/space tags, cost (if present), contractor (if present), full notes, image gallery with zoom, PDF attachment list, Edit & Delete buttons. |
| **5. Add / Edit Entry** | Clean, single-column form. Title & Date at top, category selector pills, optional fields tucked cleanly underneath, drag-and-drop / camera upload zone at the bottom. |

**Navigation:** Bottom navigation bar on mobile (`Timeline` | `+` | `Spaces`), collapsing to a clean left sidebar on desktop.

---

## 6. Recommended Build Order (For AI Coding)
Feed this specification to your AI coding tool in 4 sequential phases so it builds cleanly without breaking:

1. **Phase 1 — Foundation:** Set up Next.js + Tailwind + Supabase Auth, create the 4 database tables + RLS policies, and auto-seed default spaces on signup.
2. **Phase 2 — Core CRUD & Timeline:** Build the responsive shell (mobile bottom nav / desktop sidebar), the Add/Edit Entry form (text fields only first), the Timeline feed, and the Entry Detail page.
3. **Phase 3 — Media & Storage:** Configure a Supabase Storage bucket (`house-attachments`), wire up multi-file image/PDF uploads on the Entry form, and add the image gallery/PDF viewer to the Entry Detail page.
4. **Phase 4 — Spaces, Search & Polish:** Build the Spaces & Systems grid view, wire up keyword search + category/space filters, and add the optional Total Spend summary bar.

---

## 7. Future Roadmap (Post-MVP)
* **Recurring Reminders:** Schedule alerts for annual boiler services, gutter cleaning, or warranty expirations.
* **Contractor Directory:** Dedicated profiles for tradespeople with contact details and past job history.
* **Home Handover Export:** Generate a clean PDF or read-only shareable link of the house history for future buyers.
* **AI Auto-Fill:** Snap a photo of a receipt, paint tin, or appliance label to automatically extract details into a new entry.