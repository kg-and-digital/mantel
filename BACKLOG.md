# Mantel — Backlog

Ideas and deferred work that came up while building the MVP. Larger planned features (reminders, contractor directory, measurements, handover export, AI capture, household sharing) live in [`foundations/v2-spec.md`](foundations/v2-spec.md).

## UX ideas (from MVP review)

- ~~House and rooms setup wizard.~~ Built 31-12-2026: see `foundations/home-setup-spec.md`.
- **More visual rooms and systems.** The Spaces grid is plain text cards (name and record count). Make it more visual, for example a cover photo per space from its latest attached image, a quiet icon per room or system, or recent-activity hints. Stay within the brand guidelines: calm, user photos as the focal point, no clipart.

## Infrastructure

- **Host on Railway, behind Cloudflare.** Decided 29-12-2026 (replaces "Fly.io or Railway"). Build with the Phase 5 Dockerfile.
  - **Railway:** one service, **one replica only** (SQLite), a persistent **volume mounted for `pb_data`**, at least 512 MB memory (thumbnail generation). Secrets as Railway variables (e.g. `PB_ENCRYPTION` for `--encryptionEnv`).
  - **Cloudflare in front:** the domain's DNS on Cloudflare, a proxied (orange-cloud) CNAME to Railway's custom-domain target, SSL/TLS mode **Full (strict)** to avoid redirect loops. Gives DDoS protection and the firewall; optionally add rate-limiting rules for `/api/collections/users/auth-with-password`.
  - **Never cache private files:** add a Cloudflare cache rule to **bypass cache for `/api/*`** (and `/_/*`). By default Cloudflare can cache image extensions, which would put token-protected house photos in its edge cache. App files (`/assets/*`) can be cached.
  - **Real visitor IPs:** in PocketBase, Settings → Application → trusted proxy headers, add `CF-Connecting-IP`, so logs and rate limits see visitors rather than Cloudflare.
- **Move file storage to Cloudflare R2.** Uploads currently sit on PocketBase's local disk (`pb_data/storage`). R2 was preferred over S3 (no download fees, EU location option). Use one private bucket per environment, not per user: PocketBase uses a single bucket and enforces access itself. Configure through PocketBase's storage settings; no app code changes. Optionally send backups to R2 too.
- **Smaller app download.** The main JavaScript bundle passed 500 KB before compression (about 130 KB compressed) in step B. Load the photo viewer only when it's opened, and split pages if it keeps growing.
- **Large logbooks.** Counts and spend come from SQL views since 30-12-2026. Measured with `npm run seed:stress`
  (10,000 records over 20 years) and `npm run measure` (local, median of 7 runs):

  | Request | Before | Now |
  |---|---|---|
  | Space counts | 370 ms, 286 KB | 16 ms, 3 KB |
  | Spend bar | 129 ms, 222 KB | 24 ms, 35 KB (7 ms filtered) |
  | Timeline page of 50 | 48 ms, 35 KB | unchanged |
  | Search "boiler", first 50 | 15 ms | unchanged |

  Still to consider, only when measurements say so:
  - **Load older records automatically** near the bottom of the timeline, keeping the button; add **jump to year**.
  - **List virtualization** (TanStack Virtual). Trigger: a timeline with several hundred cards loaded feels slow on a
    mid-range phone. Hard parts: cards of varying height, month headings, keeping the scroll position when coming back.
  - **Full-text search** (SQLite FTS5) if notes grow long and `~` searches slow down.
- **Server-side image optimisation.** Photos are resized in the browser to JPEG (2400px, 85%). If storage ever matters, re-encode stored originals to AVIF on the server and keep JPEG thumbnails. Browser-side WebP/AVIF was ruled out because iPhone Safari can't encode them.

## Before going live (security)

From the validation review on 30-12-2026. Already in place: access rules, server-side checks on every field and
`details`, 10 MB per file, 2 GB per house, 1900 to a year ahead for record dates, and rate limits (on outside `--dev`).
- **Sign-up:** decide between invite-only, closed sign-up, or open sign-up with the 2 GB limit per house. Open
  sign-up lets anyone create many accounts, each with 2 GB.
- **Show file space used**, e.g. "1.2 GB of 2 GB" near uploads, and warn at about 80 %.
- ~~Security headers.~~ Done 31-12-2026 (`pocketbase/pb_hooks/security_headers.pb.js`).
- **Admin dashboard (`/_/`):** put it behind Cloudflare Access, or allow only known IPs, and turn on MFA for superusers.
- **Rate limits behind Cloudflare:** trust `CF-Connecting-IP` (see Infrastructure), or every visitor shares
  Cloudflare's IPs and they rate-limit each other.
- **Email verification and password reset** (needs SMTP).
- **Independent security check** before real households' data goes in.

## Accounts

- **Google sign-in.** Needs the deployed https address.
  - **Google Cloud Console** (personal account): a project; OAuth consent screen (External, "Mantel", scopes `openid`, `email`, `profile`, left in Testing with test users to avoid verification); a *Web application* OAuth client with redirect URIs `http://127.0.0.1:8090/api/oauth2-redirect` and `https://<domain>/api/oauth2-redirect`.
  - **PocketBase:** Collections → users → OAuth2 → enable Google with the client ID and secret.
  - **App:** a "Continue with Google" button (Google's own button styling) calling `pb.collection('users').authWithOAuth2({ provider: 'google' })`.
  - **Check before relying on it:** the signup hook still creates the house and default spaces for Google sign-ups; an existing email/password account with the same address is linked, not duplicated; popups work in the installed iPhone app (else use the redirect flow).
  - **Privacy:** Google shares name, email and avatar; add a short privacy notice if anyone besides you uses Mantel.

## Paid plans (ideas, 01-01-2027)

Principle: never take away what the app does today. Charge for what costs money to run, or what a clear group values most.

| Rank | Feature | Paid part | Effort |
|---|---|---|---|
| 1 | **Reminders** | "Due soon" in the app free; email and phone notifications paid. Suggest next dates from routine records and guarantee dates | Medium (needs an email provider; iPhone push only once installed) |
| 2 | **AI autofill** (photo of a receipt or label) | Paid, limited scans a month; the call is made by the server | Medium (privacy notice, since receipts hold personal data) |
| 3 | **Several properties** | Paid; pairs with certificate reminders as a **landlord plan** | Low to medium |
| 4 | **Several logins** | Partner sharing free (it's how people hear about the app); more people or roles (tenant read-only, letting agent) paid | Medium to high (invites need email) |

Other ideas:
- A "Selling your home" pack (handover PDF and buyer link) as a **one-off purchase**.
- Storage beyond the free 2 GB.
- An insurance claim pack.
- Search inside PDFs.
- Automatic copies to the user's own cloud storage.

Payments (for example Stripe, plus a plan on each account that the server checks) only once there's something to sell. Before charging, take terms and VAT on digital services to an accountant or legal adviser.

## Deferred from the MVP

- **Password reset and email verification.** Both need an SMTP provider.
- **Offline data.** The installable app caches only the app shell; records and photos need a connection.
- **Rich-text notes.** Notes are plain text with `-` bullets and clickable links.
- **"No cost" vs £0.** PocketBase stores an empty cost as 0, so a £0 record looks the same as one with no cost.
