# Heritage Site Planner

![CI](https://github.com/Taje-P-A-Thomas/heritage-site-planner/actions/workflows/ci.yml/badge.svg)

Balance visitor revenue against the cost of keeping a heritage site standing, with five-year scenarios for revenue, crowding and condition.

**Live demo:** https://taje-heritage-simulator.vercel.app  
**Portfolio pillar:** Ventures & Strategy  
**More of my work:** [all projects](https://github.com/Taje-P-A-Thomas?tab=repositories)

![Screenshot](docs/screenshot.jpg)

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
| **Architecture** | Browser → Next.js 15 App Router on Vercel (React Server Components and Server Actions) → five-year visitor, revenue and condition simulation → shared core: cookie sessions with scrypt-hashed passwords → Neon Postgres (own table prefix) |

## Accessibility and quality

- Every field has a name a screen reader reads out, including the fields inside tables.
- A "Skip to content" link, a clear keyboard focus ring, and dialogs that keep focus inside until you close them.
- Text colours meet contrast guidelines, and buttons are at least 40 px tall on phones.
- Loading, error and "page not found" screens, so nothing ever shows a blank page.
- A share image and preview text for links posted in chats and social apps.
- Security headers (HSTS, no-sniff, frame and referrer rules) on every response.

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

Sign-in uses the database, so no other key is needed. The app's tables have their own prefix, so it can share a database with my other apps.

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
