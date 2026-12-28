# Trade Night Catalog App

A lightweight, mobile-first, photo-driven trading card catalog built for annual Trade Night events (~300 attendees, ~50–100 cards/images per user). Attendees can pre-load cards they have available for trade prior to the event so browsing and planning trades on the floor is fast and efficient.

## Goals & Non-Goals (v1)

**In Scope (v1):**
- Passwordless / low-friction user accounts tied to card ownership
- Event-scoped catalogs so previous years can be cleanly archived while users keep their accounts
- Fast photo uploads with optional card names and optional tags for search/filtering
- Mobile-first browse grid and "My Binder" management (edit, delete, toggle availability)
- Super lightweight, near-zero idle maintenance for a once-a-year event

**Out of Scope (v1 — saved for future phases):**
- In-app trade requests or messaging
- AI-assisted image recognition / auto-tagging
- Batch uploading multiple cards at once

---

## Architecture & Tech Stack

| Layer | Choice | Notes |
| :--- | :--- | :--- |
| **Frontend** | React + Vite + Tailwind CSS | Static SPA, mobile-first UI, zero server upkeep |
| **Hosting** | Cloudflare Pages / Netlify / Vercel | Free tier, automatic HTTPS & global CDN |
| **Database & Auth** | Supabase (Postgres + Auth) | Managed Postgres, Google/Apple + Email Magic Link auth, Row-Level Security (RLS) |
| **Image Storage** | Cloudflare R2 | ~10 GB free storage, zero egress fees (covers ~15k–30k compressed images) |
| **Upload Helper** | Supabase Edge Function (or Cloudflare Worker) | Issues short-lived presigned URLs for direct browser-to-R2 uploads |

*Operational note:* Supabase free-tier projects typically pause after 7 days of inactivity. Unpause ahead of trade night (or upgrade to Pro for the active event month).

---

## Data Model (Postgres)

- **`profiles`** (1:1 with `auth.users`)
  - `id` (UUID, PK)
  - `display_name` (text, required on onboarding)
  - `contact_note` (text, optional — e.g., table #, Discord/IG handle)
  - `created_at` (timestamptz)
- **`events`**
  - `id` (UUID, PK)
  - `slug` (text, unique — e.g., `2027-trade-night`)
  - `name` (text — e.g., `2027 Trade Night`)
  - `status` (`upcoming` | `active` | `archived`)
  - `event_date` (date)
- **`cards`**
  - `id` (UUID, PK)
  - `event_id` (UUID, FK → `events.id`)
  - `owner_id` (UUID, FK → `profiles.id`)
  - `image_url` (text — R2 CDN URL, ~1200px compressed)
  - `thumb_url` (text — smaller thumbnail URL, ~400px, for fast grid scrolling)
  - `title` (text, nullable — optional card name)
  - `tags` (text[] — optional lowercase tags, GIN-indexed)
  - `is_available` (boolean, default `true`)
  - `created_at` (timestamptz)

---

## Photo Upload Flow

At ~300 users × 50–100 cards, raw phone photos (3–5 MB each) would quickly hit storage limits and bog down convention Wi-Fi. Client-side compression keeps the entire event under ~3–9 GB.

1. User snaps or selects a photo on mobile.
2. Browser compresses & resizes the image (~1200px max width, ~200–300 KB WebP/JPEG) plus an optional ~400px thumbnail.
3. App requests a short-lived presigned upload URL from the edge function.
4. Browser uploads the compressed image(s) directly to Cloudflare R2.
5. App inserts the `cards` record in Supabase with `event_id`, `owner_id`, `image_url`, optional `title`, and optional `tags`.

---

## Implementation Milestones

### Milestone 1: Foundation & Setup
- [ ] Initialize React + Vite + Tailwind CSS repository
- [ ] Provision Supabase project & configure Auth providers (Google, Apple, Email Magic Link)
- [ ] Provision Cloudflare R2 bucket, public CDN domain, and CORS rules
- [ ] Create Supabase SQL migration (`profiles`, `events`, `cards`, GIN index on `tags`, RLS policies)
- [ ] Seed initial active event row (e.g., `2027-trade-night`)

### Milestone 2: Auth & Upload Pipeline
- [ ] Build low-friction Sign-In flow (Social + Magic Link)
- [ ] Build minimal Onboarding modal/screen (`display_name` + optional `contact_note`)
- [ ] Build presigned R2 upload Edge Function / Worker
- [ ] Implement client-side image compression + thumbnail generation
- [ ] Build "Add Card" flow (photo upload + optional title + optional tags)

### Milestone 3: Browse, Search & Binder Management
- [ ] Build mobile-first Event Catalog grid (using thumbnails for fast loading)
- [ ] Add card detail modal (full image, owner display name/contact note, tags)
- [ ] Add search & tag filtering across active event cards
- [ ] Build "My Binder" view (edit title/tags, toggle `is_available`, delete card)

### Milestone 4: Pre-Event Prep & Launch
- [ ] Load test mobile UI & image scrolling on cellular/throttled connections
- [ ] Add basic empty states & error handling for spotty venue Wi-Fi
- [ ] Deploy frontend to Cloudflare Pages / Netlify / Vercel
- [ ] Soft-launch ahead of trade night so attendees can pre-load binders

---

## Future Phases (Post-v1)

- **Phase 2 (Quality of Life):** Batch photo uploads, "Archived Events" switcher to browse past years, and card bookmarking/watchlists (`card_favorites`).
- **Phase 3 (Interactive Trading):** In-app trade requests, meetup spot/time proposals, and optional notifications.
- **Phase 4 (Smart Tagging):** Optional AI-assisted title and tag suggestions on upload.