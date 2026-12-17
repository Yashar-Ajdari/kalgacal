# Kalgacal

A private little website for two people: **Yashar** (me) and **Mariam**. Only the two of us ever log in.
It's romantic, but above all it should feel **calm**.

## Stack

- Vite + React + TypeScript + Tailwind CSS
- Supabase for login and the database
- Vercel for hosting (deploys from GitHub)
- Dev server runs on **port 8080** (`npm run dev`)

## Env vars & security

- Only two env vars, both read via `import.meta.env`: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
- **Never** use or ask for the Supabase secret / service_role key or the database password.
- Never commit `.env.local` or any key other than those two.
- Every table has Row Level Security enabled.

## Vibe

Calm, light and soft; never loud or blinding. Pink for Mariam, green for Yashar. A few hearts here and there.

## Features

- **Prayer tracker**: both of us tick off our five daily prayers, with day, month and year views.
- **Our Book**: a growing book of sticky notes placed on random pages.
- **Mini-games**: hidden games that get revealed like little events.
- **"Welcome home" login heart**: a loving animation that plays after logging in.

## How to work with me

- I'm not a developer: explain things simply and tell me exactly what to click or run.
- Database changes: write the SQL to `supabase/migrations/NNN_description.sql`, then tell me where to run it (Supabase → SQL Editor). Wait for me to confirm.
- Run `npm run build` before saying a task is done, and fix any errors.
- Never ask about committing or pushing; I do that myself.
