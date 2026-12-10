# SL Schools Rugby — Live Scores, Standings & Match Centre

A full-stack **Sri Lanka Schools Rugby** platform built with **React 18**, **Tailwind CSS**, **Framer Motion**, and **Supabase** (PostgreSQL, Realtime, Auth, Row Level Security, and Storage). Designed for real-time match scoring, multi-age-group tournaments, school profiles, player leaderboards, and live external data syncing.

---

## Key Features

### Public Experience
- **Broadcast Match Centre (`/matches/:id`)**: Dual school-colour hero scoreboard, minute-by-minute match timeline (Tries, Conversions, Penalties, Drop Goals, Yellow/Red cards), scoring breakdown bars, match reports, and **1200×675 HD PNG Scorecard download** + WhatsApp summary sharing.
- **Visual Starting XV Pitch (`/schools/:id`)**: Interactive rugby pitch plotting each school’s starting 15 (`1–8` Forwards, `9–15` Backs) in the school’s colours with tap-to-inspect player stat modals and replacements bench.
- **Tournaments & Knockout Brackets (`/tournaments`, `/tournaments/:id`)**: Multi-age-group (`U14`, `U16`, `U18`, `U20`) League, Knockout Cup, and Sevens competitions with visual knockout brackets and division/pool standings tables (`P`, `W`, `D`, `L`, `PF`, `PA`, `PD`, `BP`, `Pts`).
- **Player Profiles & Leaderboards (`/players`, `/leaderboards`)**: School-grouped player cards and ranked leaderboards for Top Points, Top Try Scorers, Goal Kickers, and Discipline.
- **Global Search (`Ctrl+K`), Dark/Light Mode & Favourite Schools**: Instant search across schools, players, tournaments, and matches, persistent theme switching, pinned favourite schools on the Home page, broadcast live score ticker, and responsive mobile navigation.

### Admin Dashboard (`/admin`)
- **Role-Based Security**: Hidden from public navigation; protected by **Supabase Auth** and PostgreSQL **Row Level Security (RLS)** requiring server-controlled `app_metadata.role = 'admin'` on all tables and Storage writes.
- **Live Match Scoring & Timeline Logger**: Log tries, conversions, penalties, drop goals, and cards with automatic score updates pushed to all connected visitors via **Supabase Realtime**.
- **ThePapare.com Live Sync**: Fetches real-time fixtures, results, knockout rounds, and points tables dynamically via Vite/Vercel proxy (zero hardcoded external data).
- **CSV / Excel Bulk Import & JSON Backup**: Upload/export fixtures and school squads in Excel-compatible CSV (RFC-4180 + UTF-8 BOM) and perform full league JSON backups and restores.
- **Media Uploads**: Automatic client-side image resizing and upload to Supabase Storage (`media` bucket) for school crests and player portraits.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, React Router v6, Vite 5, Tailwind CSS 3, Framer Motion |
| Backend & DB | Supabase PostgreSQL (7 relational tables, FK indexes, Realtime) |
| Auth & Security | Supabase Auth + Row Level Security (`app_metadata.role = 'admin'`) |
| Media Storage | Supabase Storage (`media` public bucket with MIME & size limits) |
| Deployment | Vercel (`vercel.json` SPA rewrites + `/api/thepapare` serverless proxy) |
| Testing | Node.js built-in test runner (`node --test`) |

---

## Architecture Highlights

- **Optimistic Sync Layer (`src/lib/store.js`)**: Keeps UI interactions instant while batching foreign-key-ordered upserts and deletes to PostgreSQL and listening to `postgres_changes` Realtime channels.
- **Code Splitting (`src/App.jsx` & `vite.config.js`)**: Admin and secondary routes are lazy-loaded via `React.lazy`, with vendor chunking for React, Framer Motion, and Supabase.
- **Accessibility**: Skip-to-main-content link, `focus-visible` keyboard indicators, `role="dialog"` / `aria-modal` modals with `Escape` handling, `aria-live="polite"` live scoreboards, and `prefers-reduced-motion` support.

---

## Local Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env` and add your Supabase credentials:
```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
```

### 3. Run locally
```bash
npm run dev
```

### 4. Run tests & production build
```bash
npm test
npm run build
```

---

## Deploying to Vercel

1. Import this GitHub repository in [vercel.com](https://vercel.com).
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` under **Project Settings → Environment Variables**.
3. Deploy — `vercel.json` automatically handles SPA routing and the `/api/thepapare` serverless proxy function.
