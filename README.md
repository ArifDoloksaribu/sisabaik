# SisaBaik: surplus food donation for warungs & canteens

Arbiter Hacks V1 · Theme Track: **Rethinking Waste**

**Live app:** https://[app].vercel.app · **Demo video:** https://youtu.be/[id]

SisaBaik is a mobile-first web app that lets small food stalls (*warung*), canteens and caterers give their
unsold ready-to-eat food to nearby orphanages, communities and people in need, for free, and measures every
kilogram that changes hands.

## The waste problem

Food is the single largest category of waste in Indonesia: 40.77% of national waste in 2025 was food scraps
(SIPSN), and Bappenas estimates 23–48 million tonnes of food are lost or wasted every year, enough to feed up
to 125 million people. SisaBaik targets one specific, fixable slice of this: ready-to-eat food that small
warungs, canteens and caterers fail to sell each day and throw away within hours. We measure success in
**kilograms of edible food transferred from a donor to a recipient**, recorded at pickup with a one-time code
so the number cannot be inflated. Supporting metrics are the claim rate (completed ÷ posted listings),
portions delivered, and posting-to-pickup time.

## Impact so far

Numbers below are read from the app's public dashboard (home page). **They currently come from seeded demo
data** (`scripts/seed.ts`, accounts ending in `@sisabaik.demo`), not from real handovers.

| Metric | Value |
| --- | --- |
| Food saved | 35.56 kg (demo data) |
| Handovers | 12 (demo data) |
| Portions | 159 (demo data) |
| Claim rate | 60% (12 of 20 seeded listings) |

## Features

- **Post surplus food in under a minute:** photo (compressed in the browser), portions, estimated kg,
  pickup window and a food-safety checklist that must be ticked before posting.
- **Nearby listings on a list and a map** (Leaflet + OpenStreetMap), sorted by distance from the recipient.
- **Atomic one-tap claim:** a Postgres function locks the listing, so two recipients can never claim the same
  food. The recipient gets a 4-digit pickup code and the donor's WhatsApp contact.
- **Pickup confirmation:** the donor enters the code and the actual weight; a wrong code is rejected and an
  unusual weight asks for confirmation.
- **Public impact dashboard:** total kg, portions, handovers and a 14-day chart (with a table view).
- **Expiry:** listings past their deadline disappear from search and show as expired.
- Role-based areas (donor / recipient / admin) guarded on the server.

## Demo accounts

All demo accounts share the password `DemoSisaBaik2026` (demo only; the data is fictional, located in Bandung).

| Role | Email |
| --- | --- |
| Donor (warung) | donor.warung@sisabaik.demo |
| Donor (canteen) | donor.kantin@sisabaik.demo |
| Recipient (orphanage, verified) | penerima.panti1@sisabaik.demo |
| Recipient (community) | penerima.komunitas@sisabaik.demo |

Tip for judges: log in as the recipient on one device and the donor on another to try claim → pickup code →
confirm pickup, then watch the kg total on the home page go up.

## Tech stack

Next.js 16.5.1 (App Router, Route Handlers), React 19.3.1, TypeScript (strict), Tailwind CSS 4,
Supabase (Postgres, Auth, Storage, Row Level Security), Leaflet 1.9.4 + react-leaflet, Recharts 3.11.3,
zod 4 + react-hook-form, date-fns. Hosted on Vercel; GitHub Actions runs lint, typecheck and tests before every
production deploy. Full version list: [docs/03-tech-spec.html](docs/03-tech-spec.html).

## Run locally

1. `nvm use` (Node 24)
2. `npm ci`
3. Copy `.env.example` to `.env.local` and fill in the Supabase URL and anon (publishable) key
4. In the Supabase SQL Editor run, in order:
   `supabase/migrations/20261214000000_init.sql`, then `supabase/migrations/20261218000000_service_role_grants.sql`
5. Optional demo data: add `SUPABASE_SERVICE_ROLE_KEY` to `.env.local` (never commit it), then
   `node --env-file=.env.local scripts/seed.ts`
6. `npm run dev` → http://localhost:3000

Checks: `npm run lint && npm run typecheck && npm test`.

## Architecture & security

- All reads go through the Supabase server client; all writes go through `/api/*` Route Handlers that validate
  input with the same zod schemas the forms use and return `{ error: { code, message } }`.
- Claim, pickup and cancel only happen inside Postgres functions (`claim_listing`, `complete_pickup`,
  `cancel_claim`), so the rules hold even if someone calls the database directly.
- Row Level Security is enabled on every table. Phone numbers and addresses are not readable by anonymous
  users, and the pickup code is never sent to the donor (only the claiming recipient can read it).
- The service role key is used only by local scripts, never by the app.
- Design docs: [mind map](docs/01-mindmap.html), [ERD](docs/02-erd.html), [tech spec](docs/03-tech-spec.html).

## AI usage disclosure

Rules do not mention AI tools, so we disclose them. We used Claude (Anthropic) for research, planning documents
(mind map, ERD, API spec) and coding assistance. All code was reviewed, tested and integrated by the team.
Project work started on 14 Dec 2026, inside the submission period.

## License

[MIT](LICENSE)
