# Mantel — Backlog

Ideas and deferred work that came up while building the MVP. Larger planned features (reminders, contractor directory, measurements, handover export, AI capture, household sharing) live in [`foundations/v2-spec.md`](foundations/v2-spec.md).

## UX ideas (from MVP review)

- **Item-specific Log work form.** The form is generic today (title, date, category, then optional details). Tailor the fields and prompts to the kind of item being logged.
- **House and rooms setup wizard.** Signup quietly creates "My House" and 8 default spaces. Replace or follow this with guided onboarding to name the house and choose its rooms and systems.
- **More visual rooms and systems.** The Spaces grid is plain text cards (name and record count). Make it more visual, for example a cover photo per space from its latest attached image, a quiet icon per room or system, or recent-activity hints. Stay within the brand guidelines: calm, user photos as the focal point, no clipart.

## Infrastructure

- **Move file storage to Cloudflare R2.** Uploads currently sit on PocketBase's local disk (`pb_data/storage`). R2 was preferred over S3 (no download fees, EU location option). Use one private bucket per environment, not per user: PocketBase uses a single bucket and enforces access itself. Configure through PocketBase's storage settings; no app code changes. Optionally send backups to R2 too.
- **Smaller app download.** The main JavaScript bundle passed 500 KB before compression (about 130 KB compressed) in step B. Load the photo viewer only when it's opened, and split pages if it keeps growing.
- **Server-side image optimisation.** Photos are resized in the browser to JPEG (2400px, 85%). If storage ever matters, re-encode stored originals to AVIF on the server and keep JPEG thumbnails. Browser-side WebP/AVIF was ruled out because iPhone Safari can't encode them.

## Deferred from the MVP

- **Password reset and email verification.** Both need an SMTP provider.
- **Offline data.** The installable app caches only the app shell; records and photos need a connection.
- **Rich-text notes.** Notes are plain text with `-` bullets and clickable links.
- **"No cost" vs £0.** PocketBase stores an empty cost as 0, so a £0 record looks the same as one with no cost.
