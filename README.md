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
| `#/account` | Profile, society, language, dark mode, about |
| `#/login` | OTP login / sign up as a resident or a kaarigar |
| `#/partner` | Kaarigar landing page, application status and own listing |
| `#/partner/apply` | 5-step kaarigar application with document upload |
| `#/team` | Verification team panel (PIN) — review, approve, reject |

## Accounts and verification

- **Residents** sign up with mobile OTP, their society and flat. Vouches and reports use the
  flat from the account, so nobody can vouch "as" another flat.
- **Kaarigar** sign up with OTP and apply in 5 steps: personal details (18+), work (trade,
  societies, visit charge, days and hours, tools), documents (photo, Aadhaar front/back,
  optional PAN, ITI/NSDC/Skill India certificate, wireman licence, police verification),
  two resident references, and consent.
- **Aadhaar**: the number is checked with its Verhoeff check digit and only the last 4
  digits are kept. No bank details are collected — Kaarigar never handles payments.
- **Team** reviews each application with a checklist (OTP, Aadhaar, photo match, both
  references called; skill and police checks optional), then approves, asks for more info
  or rejects with a note. Only approved kaarigar are listed.
- **Residents can recommend** someone; that goes to the team, who invite them to apply.
  When that kaarigar is approved, the recommending resident's flat becomes their first vouch.

**Local demo mode** (no Supabase keys): OTPs are shown on screen, data stays in the browser
and the team panel uses `VITE_TEAM_PIN`. **With Supabase** (above) all of this moves to the
server. Still to do for a real launch: DigiLocker / Aadhaar e-KYC instead of card photos,
and a way to confirm a resident really lives in the flat they signed up with.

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

### Supabase setup (data on a server)

Without Supabase keys the app runs in **local demo mode** (everything in the browser, OTP
shown on screen). With them, accounts, applications, documents, vouches and reports are
stored in Supabase and protected by database rules.

1. **Create a project** — sign up at [supabase.com](https://supabase.com), *New project*,
   pick the Mumbai (ap-south-1) region. The free plan is enough.
2. **Create the tables** — *SQL Editor → New query*, paste all of `supabase/schema.sql`,
   *Run*. It is safe to run again later.
3. **Turn on phone login** — *Authentication → Sign In / Providers → Phone*: enable it and
   choose an SMS provider (Twilio, MessageBird, Vonage or Textlocal). Supabase requires one
   even for test numbers.
   - For the demo, add **Test Phone Numbers and OTPs**, e.g.
     `919876543210=123456, 919123456789=123456`, and set *Test OTPs Valid Until*. These
     numbers log in with that fixed code and no SMS is sent. Remove them before launch.
   - For real users, fill in the SMS provider's credentials (paid per SMS).
4. **Add a team member** — *Authentication → Users → Add user* (email + password), then in
   the SQL Editor:
   ```sql
   insert into public.team_members (user_id, name)
   select id, 'Team' from auth.users where email = 'team@example.com';
   ```
5. **Connect the app** — *Project Settings → API*: copy the *Project URL* and the
   *anon public* key into `.env`:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
   Restart `npm run dev`. Login now uses real OTPs (6 digits) and the team panel asks for
   the team email and password instead of the PIN.

What the database enforces (`supabase/schema.sql`, tested against Postgres with 35 checks):
residents vouch and report only as the flat on their profile, once per kaarigar, and can't
change that flat later; kaarigar can't approve themselves or edit while under review; only
the team sees applications and identity documents (private `kyc-docs` bucket); the public
sees approved listings through a view that exposes no documents, Aadhaar, address or
references.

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
| `#/account` | Profile, society, language, dark mode, about |
| `#/login` | OTP login / sign up as a resident or a kaarigar |
| `#/partner` | Kaarigar landing page, application status and own listing |
| `#/partner/apply` | 5-step kaarigar application with document upload |
| `#/team` | Verification team panel (PIN) — review, approve, reject |

## Accounts and verification

- **Residents** sign up with mobile OTP, their society and flat. Vouches and reports use the
  flat from the account, so nobody can vouch "as" another flat.
- **Kaarigar** sign up with OTP and apply in 5 steps: personal details (18+), work (trade,
  societies, visit charge, days and hours, tools), documents (photo, Aadhaar front/back,
  optional PAN, ITI/NSDC/Skill India certificate, wireman licence, police verification),
  two resident references, and consent.
- **Aadhaar**: the number is checked with its Verhoeff check digit and only the last 4
  digits are kept. No bank details are collected — Kaarigar never handles payments.
- **Team** reviews each application with a checklist (OTP, Aadhaar, photo match, both
  references called; skill and police checks optional), then approves, asks for more info
  or rejects with a note. Only approved kaarigar are listed.
- **Residents can recommend** someone; that goes to the team, who invite them to apply.
  When that kaarigar is approved, the recommending resident's flat becomes their first vouch.

**Local demo mode** (no Supabase keys): OTPs are shown on screen, data stays in the browser
and the team panel uses `VITE_TEAM_PIN`. **With Supabase** (above) all of this moves to the
server. Still to do for a real launch: DigiLocker / Aadhaar e-KYC instead of card photos,
and a way to confirm a resident really lives in the flat they signed up with.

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
