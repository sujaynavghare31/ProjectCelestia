# Update 16: Residential strength and Secondary Progression

> Added Residential Strength under Ashtakavarga & Strength and a Secondary Progression Kundali tab. Residential strength uses Sripati Raman madhyas/sandhis or chart cusps. Secondary progression supports date/age controls, Secondary/Minor/Tertiary types, periodic/synodic lunar months, Solar Arc/Naibod/Quotidian angles, lunar cycle phase and exact-date aspects.

# Update 15: My Dashboard midpoints & Deha, Vitality, cleaner pages, Jamakkol place

> On top of Update 14. 537 tests pass; `next build` is clean. Windows: `start-windows.bat` rebuilds automatically (RELEASE.txt = update-15).

## My Dashboard
- **Midpoints (planets & cusps)** replaces the midpoint tree: pairs of Sun … Pluto, Rahu, **Ketu**, ASC, MC and house cusps (cusp/cusp pairs skipped), with the planets or cusps that fall on each midpoint. Orb option, **1° by default**; aspect chips; "show all midpoints".
- **Vimshottari** with a "Down to" drop-down: Maha, Antar, Pratyantar, Sookshma, Prana, **Deha** (running periods + the sub-periods of the current parent).
- New widget **Triplicity & quadruplicity**.

## Dasha Systems
- Vimshottari now expands to **Prana and Deha** (table and cascading timeline).

## Prediction → Vitality (was Longevity)
- Giver of life after Bonatti: Sun in 1/10/11 or in 7/8/9 in a masculine sign; else Moon in 1/4/7/10 or in 2/5/8/11 in a feminine sign; else Ascendant (waxing Moon) or Part of Fortune (waning Moon: Asc + Moon − Sun). The 6th/12th-house 25° rule, Sun–Jupiter trine/exchange, Ascendant ruler, benefic aspects, anareta (Mars/Saturn) and Moon affliction are weighed internally.
- Shows **one overall verdict** plus the "not final — contact your astrologer" note.

## Other
- Text below the tools ("Free Kundli (Janam Kundali) online", how-to, FAQs) removed; only **Free tools** links and **Help & FAQ** remain (page title kept for screen readers / search engines).
- Solar Arc: natal planets in the charts are labelled **N** (not T).
- Jamakkol: **Custom place** search (like Vedic Horary) and "Chart place" to go back.

# Update 14: elements grid, Quadrant–Hemisphere, Solar Arc progression, horary moments

> On top of Update 13. 532 tests pass; `next build` is clean.

## Drishti & Aspects
- New **Triplicity & Quadruplicity** grid before the Vedic and Western aspects: rows Fire/Earth/Air/Water, columns Cardinal/Fixed/Mutable, planet glyphs with AC and MC, totals, strongest and missing element. Optional tropical (Sayana) signs.

## Progression (Solar Arc) — new Kundali tab before Prediction
- Enter an age: every planet, Lagna, MC, cusps and points move 1° per year (age 10 → 10°).
- D1 always shown; tick D3, D5, D6, D7, D9, D10, D12, D16, D20, D24, D27, D30 (normal), D30 (cyclic), D40, D45, D60.
- Natal → directed table with sign changes, and directed-to-natal contacts within 1°. Optional natal planets in the charts.

## Prediction
- Every sub-tab shows: "this is not a final judgement … please contact your astrologer".
- New **Quadrant–Hemisphere** sub-tab: planets by quadrant and hemisphere with a written judgement.
- **Longevity** now judges from the horoscope with the giver-of-life (hyleg) method, tropical signs and degree aspects: hyleg places, Sun–Jupiter trine/exchange, Ascendant ruler, benefic aspects to the Ascendant and hyleg, Mars/Saturn afflictions, 8th house. The Jaimini category was removed from this screen. Clear "not final" note.
- **Marriage / Children**: possibility of marriage and of children, and quality of married life.
- **Nadi**: renamed "Eventful years from the Navamsa". Once shown, the timeline stays open and recalculates automatically when birth details change.

## Horary moments
- **Vedic Horary**: opens at the current date/time every time; "Use now" and "Custom" buttons; no question pre-selected (general judgement of the querent's own query until a question is chosen).
- **KP horary**: judgment moment defaults to now (was the birth time), with "Use now" / "Custom".
- **Jamakkol**: Moment bar with "Use now", "Custom" date/time and "Back to chart time".

# Update 13: Vedic Horary (Prashna) tab, Hyleg longevity, Patel Navamsa eventful years

> Built on the GitHub `main` snapshot of 2 Dec 2026 (including the Copilot Vedic Horary work). 525 tests pass; `next build` is clean.

## Kundali → Vedic Horary (Prashna)
- Vedic Horary is now a normal Kundali tab, right after **Vargas** (it was a separate top menu item). `/vedic-horary` still opens it directly.
- Lagna from the number 1–108 (start of that navamsa) or the rising Lagna; prashna factors with a verdict; Vimshottari from the Moon at the question moment over 1 year by default (1 / 2 / 3 buttons, or type a span); bhava cusps (Placidus) chart option.
- Removed the duplicate root `app/page.tsx` (it clashed with `app/(app)/page.tsx`).

## Prediction → Longevity: Hyleg
- New `lib/astrology/prediction/hyleg.ts` (+ tests). Sun or Moon is hyleg in bhava 1, 10, 11; in bhava 6 or 12 at 25°+ past the cusp; in bhava 7, 8, 9 in a male (odd) sign.
- Supports: Sun–Jupiter trine (1/5/9) or exchange; Lagna lord in a good bhava (1, 2, 4, 5, 7, 9, 10, 11); benefic occupying or aspecting the Lagna.
- Hyleg + 2 or more supports → **Dirgha ayu — longevity and health good**.
- The Moon uses the same rule but must be unafflicted (Mars/Saturn/Rahu/Ketu conjunction or aspect, dark Moon, Scorpio). A checkbox lets an afflicted Moon still count.

## Prediction → Nadi: eventful years (C.S. Patel)
- New `src/lib/nadi/patelEventful.ts` (+ tests matching `Patel_Navamsa_Eventful_Years.xlsx` exactly): five methods (Body→Lagna, Lagna→Body, 0° Aries→Body with exact date, Body→navamsa lord, Body→Moon), optional Gulika.
- Nothing is calculated until **Show timeline** is pressed. Table: year, age, from/to, body, method, good/difficult, hits per year; filter for years with 2+ hits.

# Update 12: search visibility (SEO / AI search) and Help

> This release is merged on top of the current GitHub code. That code is Update 11 plus the later team changes: the numerology calculator and profile-field components, the API caches (`lru-cache`, `points-cache`, `api-metrics`), font loading and the saved-charts improvements. Everything from both sides is kept, and all 510 tests pass.

## Own page for every tool
- Each tool has a clean address that opens it directly and can be shared:
  - `/kundali`, `/panchang`, `/muhurat`, `/jamakkol`, `/kp-astrology`, `/jaimini`, `/nadi-btr`, `/dasha`, `/prediction`, `/transit-calendar`;
  - `/vargas`, `/numerology`, `/kundali-milan`, `/varshaphal`, `/about`, `/help`.
- Switching tools or Kundali tabs updates the address, and Back/Forward work.
- Old `?tab=` links still work.
- The portal stays loaded while moving between pages (shared layout `app/(app)/layout.tsx`).

## Text for search engines and AI assistants
- Every page has its own title, description, canonical address, Open Graph / Twitter preview and keywords (`lib/seo/routes.ts`).
- Under the tools, each page shows readable text: what the tool does, how to use it, FAQs, and links to related tools (`components/seo/seo-section.tsx`).
- Structured data (JSON-LD) on each page:
  - WebApplication and BreadcrumbList on every page;
  - FAQPage on each page's FAQs;
  - Organization and WebSite on the home page;
  - HowTo steps for the tutorials.
- `sitemap.xml`, `robots.txt` and `llms.txt`.
  - `robots.txt` allows Google, Bing and the AI crawlers: GPTBot, OAI-SearchBot, ChatGPT-User, Google-Extended, PerplexityBot, ClaudeBot, Claude-SearchBot and Applebot-Extended.
  - API, account and saved-chart pages stay private.
- Share-preview image (`/opengraph-image`), drawn without internet so the build works offline.
- Google and Bing verification: set `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` / `NEXT_PUBLIC_BING_SITE_VERIFICATION`. Set `NEXT_PUBLIC_SITE_URL` if the domain changes.
- Brand: "Jyotishi" (Project Celestia) in titles, header and footer.

## Help & FAQ
- New **Help & FAQ** item in the top menu and the phone menu (`/help`):
  - **12 step-by-step tutorials:** first kundli, Core Dashboard, Panchang & Muhurat, Jamakkol, KP, Jaimini, Nadi & BTR, Dasha, Prediction, Numerology, Kundli Milan, Varshaphal;
  - **11 FAQs**;
  - links that open each tool.
- The footer has Help & FAQ and About links.

## GitHub
- `push-branch.bat` replaces the old push scripts. It asks for the branch name and refuses to run outside the git clone or when a sub-folder has its own `.git`, which is what caused the empty branch. It shows the files before committing and pushes with `--force-with-lease`.
- `GITHUB_PUSH.md` is rewritten.

# Update 11 (final)

- **Jamakkol: Vedic exaltation fixed.** Jama grahas are now marked exalted in the correct signs: Sun Aries, Moon Taurus, Mars Capricorn, Mercury Virgo, Jupiter Cancer, Venus Pisces, Saturn Libra, Rahu (Snake) Taurus. Saturn in Pisces is no longer shown as exalted.
- **Jamakkol D9 in North Indian style.** With "Show D9 (Navamsa) chart" ticked, a new **D9 style** choice (South Indian / North Indian / South + North, default both) draws the Navamsa as a North Indian diamond as well as the South Indian square. It uses the same settings as the other charts: degrees, ticked upagrahas, node and vargottama marks. Houses count from the D9 Udayam (the Jamakkol lagna).
- **Prediction → Nadi:** the "Import my readings" and "Download workbook template" buttons are removed. The tab shows the nadiamsa readings, the rectification candidates and the planet nadiamsas.
- GitHub: `push-ashutoshupdates-branch.bat` pushes to the new branch **`ashutoshupdates`**.

# Update 10

## Fixes
- **Save chart:**
  - Saving a chart whose name already exists with the same birth details now updates it instead of failing.
  - If a save cannot complete (for example, a *different* person already has that name), the save dialog opens with the reason and the options to update or save a copy.
  - On Windows, saving no longer fails when antivirus or OneDrive holds the file: it retries, then writes directly.

## Jamakkol
- **Degrees inside every box:** for example `MA 7°13′`, `ASC 14°27′`, `Yk 14°14′`, `UD 15°18′`. The "Degrees in chart" choice offers Off, Degree, or Degree + minute.
- **MC** is shown in the chart and in the centre list.
- **All six upagrahas** (Yk, Kl, Mr, Ap, Gu, Md) are drawn with degrees when ticked, with one legend chip each. The Upagraha details table now fills in nakshatra-pada.
- **Rahu/Ketu node:** Jamakkol has its own dropdown and defaults to **Mean**. The Core Dashboard setting is not changed.
- **"Show D9 (Navamsa) chart":** a second chart with ASC, MC, all planets, UD, AR, KV and the ticked upagraha(s), each with its D9 degree. Vargottama points are marked **V**.

## Prediction
- **Age windows:**
  - marriage and children 21–60, education 5–80, profession 21–65, health 0–90;
  - Past, Current and Upcoming are shown in **5-year age blocks** (strongest two per block);
  - every card shows dates and ages.
- **Marriage / Children:**
  - the first favourable upcoming period is highlighted as **"Most likely next period"**;
  - Children ("if not, then when") lists the next two favourable periods with ages.
- **Education** is worded by stage: school years, board exams, college, higher studies.
- **Profession:**
  - **Job vs Business** bar with plain reasons;
  - career periods labelled **Opportunity / new role**, **Promotion / recognition**, **Job change / shift**, **Business start / expansion**, **Heavier responsibility**, or **Pressure in job — risk of break or change (prepare a backup)**, each with a suggestion.
- **New Nadi sub-tab (Chandra Kala Nadi):**
  - choose the counting sequence; see the Lagna nadiamsa, its reading, the neighbouring nadiamsas with birth times (rectification) and each planet's nadiamsa;
  - **Import my readings (.xlsx)** reads your notes from `Chandra_Kala_Nadi_Readings_Modern.xlsx`, saved in `.local-data/nadi-readings.json` on a laptop install;
  - portal-generated readings are clearly labelled as not from the book, and a disclaimer is shown.

## Core Dashboard (Sayana)
- The planet table has a **"Nakshatra (fixed star)"** column for every planet, angle and asteroid. It shows:
  - the nearest major star (★ = within 1°, angles 1.5°; "near" = within 5°);
  - the **Arabic lunar mansion** (28 manazil).
- A **"Planets on fixed stars"** summary sits under the table.

# Update 9

## Sayana (tropical) charts use fixed stars
- When **Sayana** is selected, the planet information table no longer shows Vedic columns (Jaimini karaka, nakshatra, pada, avasthas). Instead it shows:
  - essential dignity (domicile, exaltation, detriment, fall, peregrine);
  - the Chaldean decan;
  - **conjunctions with 48 major fixed stars** (orb 1°, angles 1.5°). Hover a star to see its nature and meaning.
- Rahu and Ketu are shown as North Node and South Node.
- Star positions come from the Swiss Ephemeris star catalogue (`sefstars.txt`, shipped with the `swisseph` package) through the new `/api/fixed-stars` endpoint.

## Prediction → Fixed stars (new sub-tab)
- Your planets and angles that sit on fixed stars, read in plain words.
- **Past (to verify) / Current / Upcoming** periods when a star is activated, marked Favourable, Take care or Turning point, with suggestions.
- Works in Sayana and Nirayana; the stars follow the chart's zodiac.

# Update 8

## Layout
- **Chart inputs:** Load, Calculate/Update and Save now sit in the same row as the inputs, at the same height.
- **Kundali tabs** wrap onto two rows, so every tab is visible without sideways scrolling. On phones they become a drop-down.
- **Fix:** a global style made many buttons larger than intended (chart style buttons, transit toggles, tabs). Buttons now use their designed sizes.
- **Mobile:** no page scrolls sideways on phone screens; wide tables scroll inside their own cards.

## Transit calendar
- The "(15th)" labels are removed. A new **Retrograde & combust periods** table lists each period once, with its exact start and end dates.
- Each month now shows only the periods that begin in it, so nothing repeats month after month.
- Rahu and Ketu ingresses are shown on one line.

## Prediction (plain language)
- Each topic shows:
  - **Summary** and **What the chart shows**;
  - **Past (to verify)**, **Current** and **Upcoming** periods, marked Favourable, Needs patience / Take care, or Eventful;
  - **Suggestions**.
- No technical terms are shown.
- **Built from your Excel workbooks.** Each one gives the same results as the workbook on its own sample chart (golden tests):

  | Workbook | Ported as | Matches |
  |---|---|---|
  | Vocation_Calculator.xlsx | scoring, almuten of the MC, careers, combinations, work style | Report sheet |
  | Medical_Astrology_Disease_Combinations.xlsx | all 174 rules, 37 conditions | every rule flag |
  | Midpoints_Aspects_Timing.xlsx | midpoints, timing events and transits to midpoints | all 209 events and the transit sheet |
  | Mrityu_Bhaga_Checker.xlsx | table and effects | — |

- Upcoming dates are worked out automatically for 10 years ahead; slow-planet passes are merged into single windows.

## Desktop release & GitHub
- `start-windows.bat` opens the portal in its own app window (Edge app mode).
- `push-ashutosh-branch.bat` pushes the code to a new **`ashutosh`** branch.
- README and GITHUB_PUSH.md have been rewritten with install steps for Windows, macOS/Linux and development.

# Update 7

## Fixes
- **Special lagnas now match Jagannatha Hora** (checked with 6 Sep 1985, 06:55, Delhi):
  - sunrise is now the Hindu sunrise (disc centre, no refraction), as JHora uses;
  - Vighati Lagna moves 5° a minute (was wrong);
  - Pranapada = Vighati Lagna + 0°/240°/120° by the Sun's sign type;
  - Varnada Lagna uses the BV Raman counting method.
  - Bhrigu Bindu depends on the node setting (JHora default is Mean node). For an exact match, use the Lahiri ayanamsa.
- **Numerology → Asset Alignment:** each of the four boxes keeps its own value. The boxes are labelled "Enter mobile / flat / bank account / vehicle number".

## New Kundali tabs
- **Graha Yuddha:** planetary war in the birth chart and the current sky. The winner is the planet further north; near wars (1–5°) are also listed.
- **Sphutas:**
  - Beeja, Kshetra, Yoga, Yogi, Avayoga, Tithi, Rahu-tithi, Tri, Chatur, Pancha, Prana, Deha, Mrityu and Sookshma tri sphutas;
  - tick boxes show them in the chart;
  - a Sahams sub-tab for the birth chart.
- **Sarvatobhadra:** 9×9 chakra with the 28 nakshatras (with Abhijit), signs, letters and tithi groups. It shows birth and transit planets, and the vedha of a chosen transit planet on the birth Moon and Lagna nakshatras.

## Prediction (replaces "Medical Astrology")
- Sub-tabs: Medical (previous tab), Profession (vocation), Education, Health report, Marriage, Children, Longevity.
- Each topic shows:
  - natal promise, from house rulers, occupants and aspects;
  - midpoint pictures;
  - solar-arc directions;
  - **"Find next possible dates"**, which uses Jupiter/Saturn transits supported by solar arcs, from a chosen year.
- Uses the chart's own zodiac, nirayana or sayana.
- Marriage and Children: "already married / already have children" option.
- Longevity: Jaimini three-pair classical category only. No ages or dates are given.
- A legal disclaimer is shown under the window.

## KP Horary
- New question: Health → Longevity (cusp 8/1; favourable 1, 3, 8, 11; denying 2, 7, 12).
- A legal disclaimer is shown under the horary window.

# Update 6

## Fixes
- **"This page couldn't load" after changing birth details** (e.g. 6 Sep 1985, 06:55, Delhi). The Jaimini tab briefly combined the new chart with the previous chart's sunrise data. That threw an error during rendering, which took down the whole page. Now:
  - sunrise data is tied to the chart it was calculated for;
  - a failed calculation shows a message instead of crashing;
  - every Kundali tab has its own error boundary with "Try again".

## Returns
- **Every annual dasha has sub-periods.** Click ▸ to open Antar → Pratyantar → Sookshma. This covers Mudda, Patyayini, Varsha Narayana, Tithi Ashtottari and Vimshottari.
- **Tajik:** a separate **Vimshottari (one year)** dasha from the Varsha chart's Moon, next to Mudda.

## Kundali
- The **My Dashboard** checkbox now sits inside Core Dashboard. Ticking it adds the tab.
- **Midpoints tab:**
  - "Cusps in pairs": house cusps are used inside midpoint pairs, not only as receivers.
  - "Asteroids & points": Chiron, Lilith, Fortune, Gulika, Mandi, etc.
- **My Dashboard midpoint trees:** include house cusps and asteroids/points (with toggles), and these can be chosen as focus points.
- **My Dashboard D9:** only the South style shows when South is ticked; otherwise North.

## KP horary
- The question catalogue is rebuilt from **kp-horary.xlsx**: 25 main topics and 161 questions, worded exactly as in the sheet, each with KP houses (cusp, favourable and denying houses).
- The 12 earlier portal questions that are not in the sheet are kept under the matching topic, for 173 in total.
- **Menu:** choose a **Main topic** first, then the **Question** sub-menu. Picking a question fills it in. Typed questions still auto-detect the topic and question.

## Panchang & Muhurat (renamed)
- New **Muhurat finder** for 26 activities:
  - **Family & samskaras:** marriage, engagement, namakaran, annaprashan, mundan, vidyarambh, upanayana.
  - **Property:** griha pravesh, bhoomi pujan, buy property.
  - **Purchase & remedies:** vehicle, gold/jewellery, wearing a gemstone (per planet, weekday and hora).
  - **Travel** (with Disha Shool).
  - **Work & money:** business/shop opening, job joining, interview/exam, agreements, investment, taking or repaying a loan.
  - **Health & other:** medical treatment, surgery, court case, puja, agriculture.
- **Indian rules:**
  - tithi (no Rikta / Amavasya), weekday, nakshatra, yoga (no Vyatipata, Vaidhriti …), Bhadra;
  - Rahu Kalam, Yamaganda, Gulika, Dur Muhurtam;
  - lagna type, Shukla paksha, Abhijit;
  - Guru/Shukra asta, Kharmas;
  - Tara and Chandra bala from the birth Moon.
- **Western (electional) button:**
  - Moon not void of course or combust, waxing, and applying to Jupiter/Venus;
  - no hard Moon aspects to Mars/Saturn;
  - no relevant retrogrades (Mercury, Venus or Mars, depending on the activity);
  - benefics angular, Ascendant ruler dignified.
- Results show scored windows (10-minute resolution, merged) with the reasons for and against each. If nothing is fully clean, the closest options are shown.

# Update 5

## Core dashboard
- The extra D1 / D9 (North + South) section under the main chart has been removed.
- The main chart (North, South, Placidus, Bhava cusps) has the ⤢ expand / ✕ close button, like all other charts.

## Returns
- **Tajik has three tabs above the charts:**
  - **Charts:** Varsha Pravesh details, the Varshaphala chart, the same chart superimposed on the birth chart, and the Sahams (each with a "show in chart" checkbox).
  - **Bala (strength):** Pancha-adhikari year-lord candidates, Harsha bala, Pancha-vargiya bala, Dwadasa-vargiya bala.
  - **Dasha** (one year each):
    - Mudda (Vimshottari);
    - Patyayini;
    - **Varsha Narayana** (new): Narayana dasa from the stronger of the Muntha and its 7th, on the Varsha chart, 3 units per dasa-year with 1 year = 360 units.
- **Tithi Pravesh has two tabs** (no strength):
  - **Charts:** the Tithi Pravesh chart and the same chart superimposed on the birth chart.
  - **Dasha:** Tithi Ashtottari (one year) and Vimshottari (one year).

## Jaimini
- The Navamsa (D9) chart is shown next to the Rashi chart.
- "Key points" is renamed "Key points with Lagna(s)".
- **Karakamsha tab:** a Karakamsha Lagna chart (KL = house 1, D9 or D1 switch) with the planets placed from it, plus a house table and the Ishta / Dharma devata.

## Ashtakavarga
- **Ashtakavarga kundli:** bindus only, no planets, North or South style. Choose SAV or any planet's BAV, and click a sign to see who contributes its bindus. It is shown in the Ashtakavarga tab and in My Dashboard.

## My Dashboard: new options under Customize
- **Returns**, with a checkbox for each: Tithi Pravesh, Tajik · Varshaphala, Solar return (Western).
- **Drishti & aspects.**
- **Jaimini karakas & special lagnas:** a chart with the special lagnas, the 7/8 karakas, and a lagna table.
- **Ashtakavarga kundli.**
- **Strength**, with checkboxes: Shadbala, Vimshopaka, Bhava bala, Yogas, Upagrahas.
- **Navamsa counting · Amsha · Lagna nadiamsa.**

# Update 4

## Jaimini dashas now match Jagannatha Hora
- All nine rasi dashas are re-implemented with Jagannatha Hora's default rules, following the open-source PyJHora engine (`src/lib/jaimini/jhora.ts`). The dashas are Chara (K.N. Rao), Chara (Parashara), Sthira, Shoola, Navamsa, Brahma, Mandooka, Trikona and Drig.
- The same rules now also decide:
  - the stronger sign and the stronger planet (the lords of Scorpio and Aquarius);
  - Brahma;
  - the Shoola and Trikona seeds.
- **Golden test:** every dasha's sign sequence and years match PyJHora on 8 charts (`__tests__/jhora-dashas.test.ts`). The one difference is a PyJHora modulo quirk in Brahma dasha: it gives −1 where the classical value is 11.
- Antardashas follow JHora's order: K.N. Rao, Parashara (stronger-of-7th, movable / fixed / dual steps), Shoola, Navamsa, Brahma and Mandooka.
- Rasi-dasha years use the sidereal year (365.256364 days), as JHora does.

## Jaimini dashboard
- "JHora extras" is renamed "Additional info".
- **Special lagnas** are shown as a chart with the planets and all special lagnas (BL, HL, GL, VgL, SL, PP, VL, IL, BB). A "Chart from" dropdown rotates the chart from any special lagna. A table lists each lagna's house and the planets with it.

## Core dashboard
- The D1 + D9 (North and South) section has a "Second chart" dropdown. D9 is the default; any other varga can replace it.
- The Carter "Show working" box is hidden.
- **Every chart has a ⤢ button.** It opens the chart large in a window on the same page; ✕, Esc or clicking outside closes it.

## Returns
- **Solar return (Western):** a Placidus wheel / Bhava cusps switch applies to both the return chart and the superimposed chart.
- **Tajik and Tithi Pravesh:**
  - Hindi and Marathi names for planets, signs and nakshatras.
  - The chart style (North/South) comes from the core dashboard.
  - A Reference Lagna dropdown rotates the chart.
  - House labels (H1, H2…) are removed; sign names stay.
- **Tajik additions:**
  - Patyayini dasha, with antardashas;
  - Harsha bala;
  - Pancha-vargiya bala;
  - Dwadasa-vargiya bala;
  - a checkbox for each Saham to show it in the Varshaphala chart ("Show all" / "Clear").
- Tested against PyJHora: Harsha bala and Patyayini match exactly. Pancha-vargiya matches PyJHora's own component values; PyJHora's total has a bug.

## Other
- **Essential dignities:** "Chart zodiac" is renamed "Nirayana".
- **KP:** "OCCU" is renamed "OCCUPANT".
- **Same look in Chrome, Edge, Firefox and Safari:** the fonts are now bundled with the app (Inter, Noto Serif, JetBrains Mono, Noto Sans Symbols 2 for the zodiac glyphs, Noto Sans Devanagari for Hindi/Marathi). They no longer depend on each browser's defaults. Text-size adjustment and font synthesis are normalised.

# Update 3

## Fixes
- **Carter bhava cusps** now use the real Carter (poli-equatorial) cusps for Sayana, Nirayana A and Nirayana B. The chart had been receiving equal 30° cusps because the helper defaulted to "equal".
- **Ashtakavarga:** Sun's BAV from Saturn was missing the 9th house. The Sun BAV now totals 48 and the SAV 337.
- **Upagrahas:**
  - Kala, Mrityu, Ardha Prahara, Yama Ghantaka, Gulika and Mandi are now calculated from sunrise/sunset and the weekday lord, as in Jagannatha Hora. Dhuma … Upaketu are calculated from the Sun. These values were previously placeholders.
  - The table shows real nakshatra names and lords.
- **Transit calendar** is calculated on the server (`/api/transit-calendar`):
  - exact sign ingresses and retrograde/direct stations, to the minute, in the chart's time zone;
  - Sayana or Nirayana (and the ayanamsa/node) taken from the core dashboard;
  - classical combustion orbs.
- **Aspects & Drishti:** asteroids/points whose ephemeris files are not installed are hidden (`GET /api/points` lists the ones available). The same filter applies to the chart asteroid dropdown.

## Changes
- **Jaimini:**
  - section buttons sit above the chart, and the selected section shows below;
  - the Dispositors tab and the as-of date are removed;
  - "JHora extras" is now its own tab.
- **Core dashboard:**
  - D1 and D9 shown in both North and South Indian style;
  - the Placidus wheel shows cusps with signs by default;
  - in bhava-cusp charts, a planet in a different sign from its bhava shows its sign (e.g. "Md 2°30′ Li").
- **Hindi / Marathi nakshatra names** in the planet tables and the Panchang strip.
- **KP:** the transit table and the Nadi significator cards use the chart's sign colours.
- **Ashtakavarga & Strength** is split into tabs: Ashtakavarga, Shadbala, Vimshopaka, Bhava bala, Essential dignities, Yogas, Upagrahas. New advanced Ashtakavarga content:
  - Prastara / Kakshya table;
  - natal kakshya;
  - Trikona and Ekadhipatya shodhana;
  - Shodhya pinda (Rashi and Graha pinda);
  - SAV house analysis.
- **Nadi & BTR:**
  - all sections show by default;
  - the calculation column and the readings box are removed;
  - Off / Custom transit / Current transit, with a "Transiting planets" column that includes Uranus, Neptune and Pluto.
- **Vargas:** D30 cyclic (parivritti) added.
- **Returns → Solar return:**
  - Placidus wheel with cusps;
  - Placidus bhava-cusp chart;
  - superimposed aspect grid (natal across, return down);
  - essential dignities of the return.
- **My Dashboard** (optional): tick "My dashboard" at the end of the Kundali tab bar. It shows a tab next to Core Dashboard. Under Customize you choose:
  - Chart: North / South / Bhava cusps (Placidus, Carter, Equal, Sripati) / Placidus wheel, with optional D9;
  - Vimshottari dasha;
  - midpoint trees, with your choice of aspects, focus points and orb;
  - planet info: degree, declination (OOB flagged), nakshatra, house, speed;
  - essential dignities;
  - solar return.

# Update — Vargas & Nadi, corrections, asteroids, aspects, essential dignities, local mode

## Chart corrections
- **Varga charts**: all vargas now come from one engine (`src/lib/vargas/engine.ts`), tested against a 251-longitude reference table generated with an independent implementation of Jagannatha Hora's default methods.
  - Fixed **D30 Trimshamsha** (odd signs 5–10° Aquarius, 25–30° Libra; even signs 12–20° Pisces, 20–25° Capricorn — they were Capricorn/Taurus/Sagittarius/Aquarius).
  - Fixed **D60 Shashtiamsha** (counts from the sign itself, was from Aries).
  - Fixed **D5, D6, D8, D11** (were a generic cyclic formula; now Parashara).
- **Declination** of Ascendant, MC, Part of Fortune, Gulika and Mandi had the wrong sign (N/S swapped). Fixed.
- **Asteroids / points API**: Part of Fortune always used the night formula and every point was put in house 1; Vertex and East Point fell back to the Ascendant. Fixed. Points now also return **declination** and **right ascension**.
- **Aspects tab**: asteroid positions were requested with local time treated as UTC (5½ h off for India) and always with Lahiri. Now uses the true UTC instant and the chart's own ayanamsa.
- **Applying / separating** sign error in the Western aspect grid fixed.

## Bhava Cusps chart
- Planet text is ~1.5 pt smaller (and line spacing tighter) whenever the chart is drawn by cusps, so cusp labels and planets don't overlap as much. North, East and South styles.

## "Vargas & Nadi" tab (renamed from "Vargas")
- **Other vargas** dropdown: D5, D6, D8, D11, D81, D108 ND (D12 of D9), D108 DN (D9 of D12), D108 cyclic, D144, D144 cyclic, D150 (JHora), D150 cyclic. Also in the Core dashboard chart selector under "Higher vargas".
- **Show Nadi insights** button (loaded only when clicked):
  - 108-navamsa counting from the Moon (or any body): 36th, 64th, 72nd, 96th + your own counts, with span, nakshatra-pada, D9 sign and amsha.
  - Amsha D1→D9 for Lagna and planets (Lagnamsha … Vyayamsha).
  - Chandra Kala Nadi Lagna nadiamsa (3 counting methods, 150 names, ±3 neighbours with clock-time shifts) and a box to keep your own book reading per nadiamsa (saved in the browser).

## Asteroids on the chart
- New **Asteroids** picker above the planetary-positions table: selected asteroids/points are drawn on the birth chart and listed in the table with nakshatra, longitude and **declination** (OOB flagged). Needs `npm run fetch-ephe` (done by the installer and now by `vercel-build`).

## Drishti & Aspects
- Vedic: full **graha drishti** matrix (planet → planet, houses aspected; optional Rahu/Ketu 5·7·9).
- Western: **aspect patterns** — Yod, T-Square, Grand Cross (Grand Square), Grand Trine, Kite, Mystic Rectangle (Mystic Square), Mystic Triangle (Minor Grand Trine).

## Ashtakavarga & Strength
- **Essential dignities (Western)**: domicile, exaltation, Dorothean triplicity (day/night), Egyptian terms, Chaldean faces, detriment, fall, peregrine with Lilly scores. Tropical by default, switchable to the chart zodiac.

## Local (laptop) mode
- `install-windows.bat` / `start-windows.bat` / `update-windows.bat`.
- `NEXT_PUBLIC_LOCAL_MODE=true`: no Clerk sign-in, saved charts in `.local-data/profiles.json`.

## Tests
- `npm test`: 71 files, 426 tests passing (new: varga engine, Nadi helpers, aspect patterns, applying/separating, essential dignities, local profile store).

# Update 2 — Nadi & BTR, Returns (Pravesh), KP & aspects improvements

- **Bhava Cusps chart** now uses the same sign colours as the Rashi chart (colour of each house = its cusp sign).
- **Carter cusps**: choosing Carter (in Bhava Cusps or House cusp) switches to **Nirayana Method A** by default.
- **KP tab**: new 4th chart **Bhava Cusps · KP (Placidus)**; **Bhav-Chalit** chart is numbered with the cusp signs (rashi numbering, not a fixed 1–12) and coloured; *Planets and cusps details* and *Cusps significators* rows use the chart colours (fire/earth/air/water), and the planet "Sign" column shows the sign.
- **Drishti & Aspects**: Vedic ASC/MC table removed; Graha drishti matrix kept; new **Sign-wise aspects** table (7th aspect of every planet + special 3/10, 4/8, 5/9; optional Rahu/Ketu) with **Jaimini rashi drishti**. Asteroid columns in the Western grid show glyphs.
- **Asteroids**: Chiron, Pholus, Ceres, Pallas, Juno, Vesta now work fully offline from the data file shipped inside the swisseph package (`node_modules/swisseph/ephe`). Chiron also appears in the main planet list. Others (Eros, Psyche, Eris, Sedna …) need `npm run fetch-ephe`.
- **Nadi & BTR** (new tab, Vargas is back to "Vargas"): section checkboxes — Kunda Lagna BTR (runs only on click; earlier/later suggested times with "Apply this time"; target = natal Asc nakshatra or Moon), Navamsa-108 counting · Amsha · Lagna nadiamsa, Nadiamsa of all planets.
- **Returns** (new top section after Match Making): Tithi Pravesh (moment, chart, weekday lord), Tajik/Varshaphala (chart, Muntha, Pancha-adhikari year-lord candidates, Mudda dasha, 17 Sahams), Solar return (Western) — return chart, superimposed natal + return wheel and return→natal aspects. Zodiac follows the Kundali setting.
- **Medical**: Element & Dosha Matrix includes ASC, MC and Fortuna.
- **Jaimini**: 7- and 8-karaka (with Rahu) table and Graha arudhas, as in Jagannatha Hora.
- **Installer**: finds a real Python (ignores the Microsoft Store alias) and points npm to it.
- Tests: 74 files, 433 tests.
# Update 17: Ashtakavarga and Secondary Progression updates
> Fixed Venus BAV (Mars contributes in the 5th, not the 4th). Added Lagna and the complete Ashtakavarga detail sub-tabs, and updated Secondary Progression with bhava cusps and the ±0.5° orb stepper.
