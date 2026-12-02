# Jyotishi — Project Celestia (jyotishi.tech)

An interactive Vedic + modern astrology portal: Kundali, KP, Jaimini, dashas, Tajik returns, Panchang & Muhurat, numerology, match making and plain-language predictions.

## Tech stack

- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS v4, Zustand
- Swiss Ephemeris (`swisseph`, Moshier) for all planetary maths
- Prisma + PostgreSQL (Supabase) and Clerk sign-in for the online site; a **local mode** needs neither
- Vitest (unit / golden tests) and Playwright (browser checks)

## Features

- **Kundali**
  - Core Dashboard (North / South / East / Placidus / Bhava-cusp charts, D1 + any varga, transit overlay, BTR).
  - My Dashboard (optional, customisable).
  - Graha Yuddha, Sphutas & Sahams, Sarvatobhadra chakra.
  - Vargas & Nadi, KP (natal + horary with 174 questions), Jaimini (JHora-matched dashas and special lagnas), dasha systems.
  - Drishti & aspects, midpoints, Ashtakavarga & strength, Prediction, transit calendar.
- **Prediction**
  - Plain-language summary, past / current / upcoming periods and suggestions (including a Fixed stars sub-tab).
  - Sayana (tropical) charts show essential dignities, decans, the nearest fixed star and the Arabic lunar mansion for every planet and asteroid, instead of Vedic columns.
  - Topics are read over age windows: marriage and children 21–60, education 5–80, profession 21–65 (with a job vs business balance and labelled career events).
  - **Nadi** sub-tab: Chandra Kala Nadi nadiamsa of the Lagna and planets for the chosen counting sequence, with rectification candidates and disclaimer.
  - Covers profession, education, health, marriage, children and longevity (classical category only); the Medical sub-tab keeps the Ayurvedic anatomy view.
  - Built from four Excel workbooks (vocation calculator, medical rule set, midpoint timing, Mrityu Bhaga), ported into `lib/astrology/prediction`. Each is checked against the workbook's own sample in `lib/astrology/prediction/__tests__`.
- **Returns:** solar return, Tajik (Varshaphal) with balas, sahams and annual dashas, Tithi Pravesh.
- **Panchang & Muhurat:** daily panchang plus a muhurat finder (26 activities, Indian rules or electional rules).
- **Jamakkol:** degrees in every box, MC, all six upagrahas, its own Mean/True node switch and an optional D9 chart (South and/or North Indian style), Vedic exaltation marks.
- **Vedic Horary (Prashna)** (Kundali tab after Vargas, `/vedic-horary`): Lagna from a number 1–108 or rising Lagna, prashna factors and verdict, Vimshottari from the question Moon over 1–3 years, bhava cusps chart.
- **Prediction → Longevity:** Jaimini category plus a Hyleg check (Dirgha ayu when Sun/Moon is hyleg with supports). **Prediction → Nadi:** C.S. Patel navamsa eventful-years timeline (on demand).
- **Progression (Solar Arc)** (Kundali tab): 1° per year directions for D1 and selected vargas (D30 normal and cyclic), with directed-to-natal contacts. **Drishti & Aspects** starts with a triplicity / quadruplicity grid. **Prediction → Quadrant–Hemisphere** gives a hemisphere and quadrant judgement.
- **More:** Numerology (with asset alignment), Match making.
- **Help & FAQ** (`/help`): step-by-step tutorials for every module and common questions.

All pages work on phones: the Kundali tabs become a drop-down, and tables scroll inside their cards.

## Pages, search and help

- Every tool has its own address. The text, titles, FAQs and structured data for search engines are in `lib/seo/routes.ts`, and the Help tutorials are in `lib/seo/help.ts`.
- `app/sitemap.ts`, `app/robots.ts`, `public/llms.txt` and `app/opengraph-image.tsx` are generated with the site.
- After deploying:
  1. Add the site in **Google Search Console** and **Bing Webmaster Tools**.
  2. Put the verification codes in `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` and `NEXT_PUBLIC_BING_SITE_VERIFICATION` (Vercel → Settings → Environment Variables) and redeploy.
  3. Submit `https://jyotishi.tech/sitemap.xml`.
- Set `NEXT_PUBLIC_SITE_URL` if the domain changes.

## Install on Windows (desktop release, no sign-in)

1. Unzip the release (or clone from GitHub) into a folder without special characters, e.g. `C:\Jyotishi`.
2. Double-click **`install-windows.bat`**. It:
   - installs anything missing (Node.js LTS, Python, Visual Studio C++ build tools for Swiss Ephemeris);
   - switches on local mode (`.env.local`) and downloads the asteroid files;
   - builds the portal and creates a **"Jyotishi (Local)"** desktop shortcut.

   The first run takes 10–20 minutes.
3. Double-click the desktop shortcut (or `start-windows.bat`). The portal opens in its own app window (Microsoft Edge app mode, or your default browser) at http://localhost:3000. Keep the small black window open while you use it; close it to stop the portal.

Saved charts are stored in `.local-data/profiles.json` inside the folder. Back up the `.local-data` folder.

**Updating:**
- Copy a newer release over the folder, then run `update-windows.bat` (it reinstalls packages and rebuilds).
- If the folder is a git clone, `update-windows.bat` also pulls the latest code first.

## Install on macOS / Linux

```bash
# Node.js 20+ and a C/C++ compiler (Xcode CLT on macOS, build-essential on Linux)
npm install
echo "NEXT_PUBLIC_LOCAL_MODE=true" > .env.local
npm run fetch-ephe        # optional asteroid files
npm run build
npm run local:start       # http://localhost:3000
```

## Development

```bash
npm install
npm run dev               # http://localhost:3000 (add NEXT_PUBLIC_LOCAL_MODE=true to .env.local)
npm test                  # vitest – all unit and golden tests
npx tsc --noEmit          # type check
```

The online site (Vercel) uses Clerk + Supabase keys from its environment settings; never commit `.env*` files.

## GitHub

- To publish the current work on a branch (default **`ashutoshupdates`**), copy the release into your git clone and run **`push-branch.bat`**. Step-by-step instructions are in **GITHUB_PUSH.md**.
- Then open a pull request on GitHub to merge into `main`.
- See **GITHUB_PUSH.md** for the step-by-step guide and **CHANGES.md** for the release notes.

## Designers

- [Sujay](https://www.linkedin.com/in/sujaynavghare/)
- [Ashutosh Vashishth](https://www.linkedin.com/in/aashutosh-v-09781452/)
