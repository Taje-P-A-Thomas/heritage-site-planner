# Heritage Site Planner

![CI](https://github.com/Taje-P-A-Thomas/heritage-site-planner/actions/workflows/ci.yml/badge.svg)

Balance visitor revenue against the cost of keeping a heritage site standing, with five-year scenarios for revenue, crowding and condition.

Designed and Developed by Tajé Pierre André Thomas.

**Live demo:** https://taje-heritage-simulator.vercel.app  
**Portfolio pillar:** Ventures & Strategy  
**More of my work:** [all projects](https://github.com/Taje-P-A-Thomas?tab=repositories)

## Screenshots

![Heritage sites: visitors, ticket revenue, preservation cover and condition after five years](docs/screenshots/sites.jpg)
_Heritage sites: visitors, ticket revenue, preservation cover and condition after five years._

![Scenarios: levers for price, timed entry and the preservation fund, compared side by side](docs/screenshots/scenarios.jpg)
_Scenarios: levers for price, timed entry and the preservation fund, compared side by side._

![Owner view (read-only in the demo): accounts, data health and records by table](docs/screenshots/owner-view.jpg)
_Owner view (read-only in the demo): accounts, data health and records by table._

## The problem

Heritage sites need visitors to pay for upkeep, but too many visitors wear the site down faster than the money can fix it.

## What it does

Model fictional sites inspired by Jamaican great houses and the archaeology of Port Royal and Pompeii: set visitor tiers and seasons, cap daily entry, earmark a preservation fund and see revenue, crowding and physical condition over five years.

- Sites with seasons, carrying capacity and fragility
- Visitor tiers in JMD and USD with secondary spend and wear
- Scenarios: price changes, timed-entry caps, preservation fund %
- Five-year condition score, crowding days and turned-away visitors
- Monthly actuals vs the baseline plan

## Who it's for

Heritage managers, tourism planners and feasibility consultants.

## How it works

Each fictional site, inspired by Jamaican great houses and the archaeology of Port Royal and Pompeii, has seasons, a carrying capacity and a fragility rating. Visitor tiers in JMD and USD bring in ticket and secondary spend, and also cause wear. A five-year simulation runs scenarios for price changes, timed-entry caps and the share of revenue set aside for preservation, then reports revenue, crowding days, turned-away visitors and the site's condition score, with monthly actuals against the plan.

## Built with

| | |
|---|---|
| **Languages** | JavaScript (JSX), SQL, CSS |
| **Tools** | Next.js 15 (App Router), React 19, Server Actions, Route Handlers, Neon Postgres (pg), shared @pillar/core package (sign-in, database, SVG charts), Vercel, scenario simulation model, SVG charts |
| **Architecture** | Browser → Next.js 15 App Router on Vercel (React Server Components and Server Actions) → five-year visitor, revenue and condition simulation → shared core: hashed cookie session tokens, scrypt-hashed passwords, activity log and owner view → Neon Postgres (own table prefix) |

## Accessibility and quality

- Every field has a name a screen reader reads out, including the fields inside tables.
- A "Skip to content" link, a clear keyboard focus ring, and dialogs that keep focus inside until you close them.
- Text colours meet contrast guidelines, and buttons are at least 40 px tall on phones.
- Loading, error and "page not found" screens, so nothing ever shows a blank page.
- A share image and preview text for links posted in chats and social apps.
- Security headers (HSTS, no-sniff, frame and referrer rules) on every response.

## Accounts, owner view and your data

- **Accounts.** Email and password sign-up (scrypt with a salt per password), or one tap on the shared demo account. The session cookie holds a random 32-byte token and the database keeps only its SHA-256 hash; sessions last 30 days. Wrong passwords are limited per email (5) and per address (20) in 15 minutes, counted in Postgres.
- **Your records only.** Every API route needs a signed-in account and looks records up together with the account's id, so nobody can read or change someone else's rows (a test checks every route for this).
- **Your account** (`/account`): change your name, download everything you saved (one JSON file, or a CSV per table), see your recent activity, sign out other devices, or delete the account and all its data.
- **Owner view** (`/admin`): accounts with their role, records and last visit, recent activity across the app, rows per table and data-health checks (database response time, demo freshness, old sessions, sign-in lockouts). Owners can change roles. The demo account sees a read-only version with every other person's name and email hidden.
- **Activity log.** Every sign-in, sign-out and change through the API is written to `hs_activity` (what and when, never passwords, tokens or form contents). The newest 500 entries per account are kept, for 90 days.
- **When the database is away,** the sign-in page and every save say so plainly instead of failing silently, and requests time out after 25 seconds with a clear message.

### Colour

One primary button colour (the brand, solid, with white text at 4.5:1 contrast or better), green only for done or confirmed, amber for pending or needs a look, red only for errors and delete buttons, and calm white or grey for everything else. A test checks every brand colour against these rules. Brand colour moved from amber brown `#92400e` to a deeper earth brown `#7c4a2d` (and `#78350f` → `#5c3a24`), so the main buttons no longer look like "needs attention" warnings.

### Data model

Shared tables: `hs_users` (email, name, password hash, `role` = member or owner, last seen), `hs_sessions` (token hash, expiry), `hs_login_attempts` and `hs_activity`. This app's own tables, each tied to an account:

| Table | Holds |
|---|---|
| `hs_sites` | Sites |
| `hs_tiers` | Ticket tiers |
| `hs_scenarios` | Scenarios |
| `hs_actuals` | Monthly actuals |

### API

| Method | Path | Who |
|---|---|---|
| POST | `/api/actuals` | signed in, own records only |
| DELETE | `/api/actuals/:id` | signed in, own records only |
| GET | `/api/health` | public |
| POST | `/api/scenarios` | signed in, own records only |
| PATCH, DELETE | `/api/scenarios/:id` | signed in, own records only |
| GET | `/api/simulate` | signed in, own records only |
| GET, POST | `/api/sites` | signed in, own records only |
| PATCH, DELETE | `/api/sites/:id` | signed in, own records only |
| POST | `/api/tiers` | signed in, own records only |
| PATCH, DELETE | `/api/tiers/:id` | signed in, own records only |
| GET | `/api/account/export?format=json` or `?format=csv&table=<name>` | signed in, own records only |

## Outcome

A concept with fictional sites and figures. It shows how a heritage site can stay open and stay standing at the same time.

## Checks

`npm run lint`, `npm run format:check`, `npm run typecheck` (JSDoc type check) and `npm test` (unit tests of the calculations and of sign-in) run anywhere.
`npm run build && npm run test:smoke` starts the app against a Postgres `DATABASE_URL` and opens every page.
GitHub Actions runs all of these on every push.

## Run it on your own computer

You need Node.js 20 or newer and a Postgres database (a free Neon one works).

```bash
npm install
cp .env.example .env.local    # then put your connection string in it
npx next dev -p 3108
```

Open http://localhost:3108 and press **Explore the demo account**. The app creates its own tables on first use and builds the demo account the first time someone opens it.

## Deploy on Vercel + Neon

1. In Neon, create a project, press **Connect**, turn on **Connection pooling** and copy the connection string (the host has `-pooler` in it).
2. In Vercel, import this repository as a new project. Leave **Root Directory** empty; Next.js is detected automatically.
3. Add one environment variable, `DATABASE_URL`, with the Neon string, and deploy.

Sign-in uses the database, so no other key is needed. Optionally, set `ADMIN_EMAILS` (comma-separated account emails) to choose who gets the owner view. Optionally, set `ADMIN_EMAILS` (comma-separated account emails) to choose who gets the owner view. The app's tables have their own prefix, so it can share a database with my other apps.

## Code layout

```
app/              pages, server actions and API routes (Next.js App Router)
components/       this app's React components
lib/              this app's logic and database helpers
packages/core/    shared core: sign-in, database helper, charts, formatting and styles
```

`packages/core` is the same small library all ten of my data and venture apps use, copied in so this repo stands alone.

## Licence

All rights reserved. Copyright (c) 2026 Tajé Pierre André Thomas. The code is published so people can read it; copying, modifying, distributing or using it needs his written permission. See [LICENSE](LICENSE).
