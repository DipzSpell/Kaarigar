# Kaarigar

An app to find local tradespeople based on how many of your own neighbours have already called them.

## The problem

People ask their neighbours for a plumber or electrician, not Google, because the neighbour has
already tested that person. That network works, but it is never written down — every building
re-learns the same names from scratch.

## How it works

- Pick your society — from the list, by GPS, or by typing your address.
- Pick the trade — AC repair, plumbing, electrical, carpentry, painting, tiling, TV repair —
  or just describe the problem ("nal tapak raha hai") by typing or speaking, and the app
  picks the trade (offline keyword matching; Kimi AI optional).
- See who your neighbours have already called: vouch count, flat numbers, short reviews,
  visit charge, whether they're free today, and a Verified badge when the society secretary
  has checked the number.
- Call or WhatsApp them directly, vouch with your flat number (one vouch per flat per worker)
  and an optional one-line review, save them to "My kaarigar", or report a wrong number.
- Know someone good who isn't listed? Add them — your flat becomes their first vouch.
- Share your society's list on WhatsApp in one tap.
- English, Hinglish and Hindi; light and dark mode; installable and works offline (PWA).

## App structure

A responsive web app that behaves like a native one: bottom tab bar and fixed action bars on
phones, a full website with a top navbar on desktop. Pages use hash routes, so the browser back
button and shared links work on any static host:

| Route | Screen |
|---|---|
| `#/` | Home — society picker, hero, services, most trusted kaarigar |
| `#/c/:category` | Kaarigar for one trade in your society |
| `#/w/:id` | Kaarigar profile — stats, flats that called them, reviews, call / WhatsApp / vouch |
| `#/search` | Describe a problem (type or speak) or search by name |
| `#/saved` | My kaarigar |
| `#/account` | Society, language, dark mode, about |

## Running locally

Requires Node.js 18 or later.

```bash
npm install
cp .env.example .env   # optional: Kimi key, Supabase keys
npm run dev
```

### Kimi AI (optional)

Off by default — problem matching uses the offline keyword matcher. To turn Kimi on, set
`VITE_ENABLE_KIMI=true` plus `KIMI_API_KEY`, `KIMI_BASE_URL` and `KIMI_MODEL` in `.env`. The key is read only by the
Vite server (`server/understand.js`, route `POST /api/understand`) and never reaches the
browser. Without it — or if the call fails — problem matching falls back to an offline
keyword matcher in `src/understand.js`, so the demo never breaks.

### Shared backend (optional)

By default vouches, added kaarigar and reports live in the browser's `localStorage`. To share
them between neighbours, create a Supabase project, run `supabase/schema.sql` in its SQL
editor, and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env`. The schema
enforces one vouch and one report per flat per worker.

## Built with

Vite, React and Tailwind CSS. Built in 7 hours at the Rookery AI Hackathon 2026, LTCE, using Kimi K3.

## What is built and what is not

Seed data (societies, kaarigar, reviews) is hardcoded in `src/data.js`. "Free today" and
"Verified" are seed fields — in production the kaarigar would update availability by
WhatsApp, and the society secretary would verify numbers. Flat numbers are not verified;
production would confirm residents with the society (or an OTP) before their vouch counts.

## Team

Team CoDeOn — Dipanshu Dilip Gupta, Vishal Dhirendra Pandey, Aniket Rai.
