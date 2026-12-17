# Kalgacal

A private little website for two people: **Yashar** (me) and **Mariam**. Only the two of us ever log in.
It's romantic, but above all it should feel **calm**: soft, light, gentle, never loud or blinding.

## Stack

- **Vite + React + TypeScript + Tailwind CSS**
- **Supabase** for login (email + password) and the Postgres database
- **Vercel** for hosting (auto-deploys every push to `main` on GitHub)
- Dev server must run on **port 8080** (`npm run dev` → http://localhost:8080). Set `server.port = 8080` in `vite.config.ts`.
- Client-side routing with React Router. Add a `vercel.json` SPA rewrite so refreshing `/book` etc. doesn't 404:
  `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }`

### Environment variables

Only these two, read via `import.meta.env`:

```
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

- Real values live in `.env.local` (git-ignored) and in Vercel → Project → Settings → Environment Variables.
- Keep a `.env.example` with empty values committed.
- **Never** use or ask for the Supabase secret / service_role key or the database password. Nothing in this app needs them.

## Look & feel

- Background: warm off-white, not pure white. e.g. `#FBF7F3` page, `#FFFDFB` cards. Text: soft charcoal `#4A4340`, never pure black.
- **Mariam = pink** (e.g. `#E9A6B8`, deeper `#D7849B` where contrast is needed).
- **Yashar = green** (e.g. sage `#9DC3A0`, deeper `#6FA076`).
- Little hearts scattered tastefully (faint, small, some gently floating). Never cluttered.
- Rounded corners, soft shadows, slow easing (200–400ms). Respect `prefers-reduced-motion`.
- Fonts: a soft serif for headings (e.g. Fraunces or Cormorant Garamond) + a rounded sans for body (e.g. Nunito). Feel free to be creative, but keep it easy to use.
- **Mobile-first.** We'll mostly use it on our phones. Check layouts at 390px wide. Tap targets ≥ 44px.
- Nice-to-have: web app manifest + icon so it can be "Add to Home Screen"-ed and feel like an app.

## App structure

- **Login page** (email + password, no sign-up form; sign-ups are disabled in Supabase).
- After login, a tab bar (bottom on mobile, top on desktop):
  1. **Prayers** (default tab)
  2. **Our Book**
  3. **Play** (mini-games hub)
- A small header with "Kalgacal" and a log-out option tucked away.

## Tab 1: Prayer tracker

- Five daily prayers, in order: **Fajr, Zuhr, Asr, Maghrib, Isha**.
- **Start date is a single constant**: `START_DATE = '2027-01-01'` in `src/config.ts` (a New Year's surprise). Changing it to `'2026-12-13'` must be a one-line change. Nothing before START_DATE is ever shown or navigable.
- **Day view (main screen):** today's date, then two rows, Mariam (pink) and Yashar (green), each with 5 little circle buttons labelled with the prayer name. Tap to tick/untick. Optimistic UI (instant), then sync.
  - Each person can only tick **their own** circles; the other person's row is visible but read-only.
  - Can go back to past days to fill in. Can't tick future days.
  - A small celebration (a soft heart burst) when someone completes all 5, and a special one when **both** do.
- **Month view:** calendar grid. Each day shows both people's progress at a glance (e.g. a split ring or two small dot rows, pink + green). Tap a day → day view.
- **Year view:** 12 mini-months on one page, each day tinted by how many prayers were done (pink/green). Tap a month → month view.
- Dates are local calendar dates (Europe/London). Compute `day` on the client in local time, store as a `date`.
- Nice-to-have: Supabase Realtime so when one of us ticks, the other's screen updates live. Gentle streak counter.

## Tab 2: Our Book

A book of little sticky notes (phrases, messages, memories) that slowly grows over time.

- **Opens on a random page** every visit.
- **Turn pages** with arrows and swipe; a soft page-flip animation. Page indicator ("page 3 of 7"). Single page on mobile; a two-page spread on wide screens if it looks good.
- **Add a note:** a "+" button opens a small composer (text, optionally choose note colour; default to the author's colour). On save, the note goes onto a **random page that still has room**; if no page has room, a new page is added at the end. So the book gets longer over time.
- **Notes size to their text:** a short phrase is a small square, a longer message is a bigger note (min/max size, wraps nicely). Slight random rotation (about ±6°) and a random position on the page, avoiding overlaps as best as possible (try several random positions, keep the least-overlapping one). Positions are stored so they stay put.
- **Two reading modes** (toggle at the top of the book):
  - **Surprise:** every note is face-down (back shows a small heart). Tap a note to flip it over and read it.
  - **Open:** all notes face-up so you can just read the page.
  - Flipped state is per session (not saved).
- Author can delete their own notes (with a confirm). No editing needed at first.

## Tab 3: Play

- A hub of cards, one per mini-game. Start with a single "Coming soon ♡" card.
- Structure it so adding a game later = a new folder `src/games/<game-name>/` + one entry in `src/games/registry.ts`.

## Database (Supabase)

All tables have **Row Level Security enabled**. Since only our two accounts exist, logged-in users may read everything; writes are limited to your own rows.

```
profiles      id uuid PK → auth.users.id, display_name text, color text check in ('pink','green')
prayer_logs   id bigint identity PK, user_id uuid → auth.users.id default auth.uid(),
              day date, prayer text check in ('fajr','zuhr','asr','maghrib','isha'),
              created_at timestamptz default now(), unique (user_id, day, prayer)
notes         id uuid PK default gen_random_uuid(), author_id uuid → auth.users.id default auth.uid(),
              body text (1–500 chars), color text, page int, x real, y real, rotation real,
              created_at timestamptz default now()
```

- Ticking a prayer = insert a row; unticking = delete it.
- Policies: `select` for `authenticated`; `insert`/`delete` only where `user_id = auth.uid()` (or `author_id` for notes).
- The two profile rows get inserted by looking up our emails in `auth.users` (ask me for the emails when writing that SQL).

## Build order

1. Skeleton: Vite/React/TS/Tailwind, port 8080, Supabase client, design tokens (colours/fonts), login, empty tabs, `vercel.json`, `.env.example`. Push to GitHub.
2. Prayer tracker: tables + day view, then month view, then year view.
3. Our Book: notes table, composer, random-page placement, page turning, flip modes.
4. Play hub (placeholder).
5. Polish: hearts, celebrations, home-screen icon, realtime.

## How to work with me

- I'm not a developer; explain things simply and tell me exactly what to click or run when you need me.
- **Database changes:** write the SQL to `supabase/migrations/NNN_description.sql`, then tell me to paste it into Supabase → **SQL Editor → New query → Run**. Wait for me to confirm it ran.
- Run `npm run build` before saying a task is done, and fix any errors.
- Never commit `.env.local` or any key other than the two `VITE_` values above.
- When we change a decision, update this file so it stays the source of truth.
