# Project Celestia (jyotishi.tech)

An open-source, high-precision astronomical calculation and classical chart-analysis platform built with Next.js 16, React 19, TypeScript, and the native C Swiss Ephemeris engine.

> **Independent & non-commercial:** Project Celestia is a free educational and research initiative. It has no paywalls or ads, and chart calculation and analysis do not require a login.

**Live portal:** [https://jyotishi.tech](https://jyotishi.tech)

## Engineering highlights

- **Native ephemeris computation:** Swiss Ephemeris calculations run through Next.js server routes and the `swisseph` native module.
- **Guest-first access:** Anonymous chart calculations are available without authentication or database access. Clerk and PostgreSQL are used only for optional saved profiles.
- **Local development mode:** Set `NEXT_PUBLIC_LOCAL_MODE=true` to run the full calculation engine without Clerk or PostgreSQL.
- **Compact share links:** Chart parameters can be stored in a stateless binary v2 URL token and shared through an immutable OpenGraph chart card.
- **Deferred computation:** Divisional charts, detailed tables, exports, and heavier analytical views compute or load only when requested.
- **Dynamic exports:** PNG and PDF export dependencies are loaded only when an export is requested.
- **Automated verification:** Vitest covers coordinate calculations, chart geometry, Dasha timelines, Varga divisions, URL codecs, store state, and API routes.

## Architecture

```mermaid
flowchart LR
    subgraph Browser["Browser · Next.js + React"]
        UI["Interactive charts and tables"]
        Store["Zustand state"]
        Export["Lazy PNG and PDF exports"]
        Codec["Binary v2 share-link codec"]
    end

    subgraph Edge["Vercel"]
        Shell["Static app shell"]
        Share["Share links and chart previews"]
    end

    subgraph Compute["Serverless calculation"]
        API["Astrology API routes"]
        Swe["Native Swiss Ephemeris"]
    end

    subgraph Optional["Optional persistence"]
        Clerk["Clerk authentication"]
        DB["PostgreSQL via Prisma"]
    end

    Shell --> UI
    UI --> Store
    UI --> Export
    Codec --> Share
    UI --> API
    API --> Swe
    UI -. optional .-> Clerk
    Clerk -. saved profiles .-> DB
```

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 App Router, React 19, TypeScript |
| Styling | Tailwind CSS 4, custom responsive SVG charts |
| State | Zustand 5 |
| Astronomy | Native Swiss Ephemeris (`swisseph`) |
| Database | PostgreSQL, Prisma 7 |
| Authentication | Clerk with a zero-auth local mode |
| Exports | Canvas/SVG serialization and lazy-loaded jsPDF |
| Validation | Zod |
| Testing | Vitest |
| Deployment | Vercel |

## Calculation modules

- Sidereal and tropical positions, configurable ayanamsas, lunar nodes, fixed stars, dignities, avasthas, retrograde status, declination, and combustion.
- Whole-sign, equal, Placidus, Carter, and other supported house/lagna systems.
- North, South, East Indian, Placidus, Bhava Chalit, and divisional chart layouts.
- Vimshottari, Yogini, Chara, Ashtottari, Kalachakra, and annual Dasha systems.
- Sarvashtakavarga, aspects/drishti, Jaimini karakas and Argala, KP cusps and sub-lords, Nadi, and birth-time rectification.
- Panchang, Muhurat, Jamakkol, numerology, matchmaking, transits, returns, and secondary progressions.

## Local development

### Prerequisites

- Node.js 26.x
- npm
- C/C++ build tools for the native `swisseph` module

### Quick start

```bash
git clone https://github.com/sujaynavghare31/ProjectCelestia.git
cd ProjectCelestia
npm install
```

Create `.env.local` for guest-only local mode:

```dotenv
NEXT_PUBLIC_LOCAL_MODE=true
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Start the development server:

```bash
npm run dev
```

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_LOCAL_MODE` | Optional | Set to `true` to bypass Clerk and use local profile storage |
| `NEXT_PUBLIC_SITE_URL` | Optional | Canonical site URL; defaults to `https://jyotishi.tech` |
| `DATABASE_URL` | Production | Pooled PostgreSQL connection string |
| `DIRECT_URL` | Migrations | Direct PostgreSQL connection string |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Production | Clerk publishable key |
| `CLERK_SECRET_KEY` | Production | Clerk secret key |
| `LOCAL_DATA_DIR` | Optional | Directory for local profile and reading data |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Optional | Google Search Console verification code |
| `NEXT_PUBLIC_BING_SITE_VERIFICATION` | Optional | Bing Webmaster Tools verification code |

Copy `.env.example` for the database and authentication variables. Never commit real credentials or `.env.local`.

## Commands

```bash
npm run dev          # Start Next.js development server
npm test             # Run the Vitest suite
npx tsc --noEmit     # Strict TypeScript check
npm run build        # Production build
npm run fetch-ephe   # Download optional asteroid ephemeris data
npm run db:generate  # Generate the Prisma client
npm run db:push      # Push the Prisma schema to PostgreSQL
```

## Community and disclaimer

Project Celestia is maintained as a free, non-commercial educational and research initiative supported by open-source engineering contributions.

Charts and analytical outputs are provided for astronomical study, learning, and personal reflection. They are not a substitute for professional advice.

For feedback or bug reports, open a GitHub issue or email [celestia.helpdesk@gmail.com](mailto:celestia.helpdesk@gmail.com).
