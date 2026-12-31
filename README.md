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

## Architecture & Tech Stack

| Layer | Choice | Notes |
| :--- | :--- | :--- |
| **Frontend** | React + Vite + Tailwind CSS | Static SPA, mobile-first UI, zero server upkeep |
| **Hosting** | Cloudflare Pages / Netlify / Vercel | Free tier, automatic HTTPS & global CDN |
| **Database & Auth** | Supabase (Postgres + Auth) | Managed Postgres, Google/Apple + Email Magic Link auth, Row-Level Security (RLS) |
| **Image Storage** | Cloudflare R2 | ~10 GB free storage, zero egress fees (covers ~15k–30k compressed images) |
| **Upload Helper** | Supabase Edge Function (or Cloudflare Worker) | Issues short-lived presigned URLs for direct browser-to-R2 uploads |

*Operational note:* Supabase free-tier projects typically pause after 7 days of inactivity. Unpause ahead of trade night (or upgrade to Pro for the active event month).

## Data Model (Postgres)

- **`profiles`** (1:1 with `auth.users`): `id`, `display_name`, `contact_note`, `created_at`, `updated_at`
- **`events`**: `id`, `slug`, `name`, `status` (`upcoming` | `active` | `archived`), `event_date`, `created_at`
- **`cards`**: `id`, `event_id`, `owner_id`, `image_url`, `thumb_url`, `title`, `tags` (GIN-indexed `text[]`), `is_available`, `created_at`, `updated_at`

## Local Setup

1. Install dependencies:
   ```bash
   npm install