// Help centre: step-by-step tutorials for each part of the portal, and frequently asked questions.
export type Tutorial = { id: string; title: string; path: string; summary: string; steps: string[]; tips?: string[] };
export type HelpFaq = { q: string; a: string; group: string };

export const TUTORIALS: Tutorial[] = [
  {
    id: "first-chart", title: "Make your first kundli", path: "/kundali",
    summary: "Enter birth details once; every tool in the portal uses them.",
    steps: [
      "Open Kundali. In the top row type the chart name and choose the gender.",
      "Enter the birth date and the birth time. Use seconds if you know them — Nadi and KP need an exact time.",
      "Type the birth city and pick it from the suggestions (or use Coords to enter latitude/longitude).",
      "Press Calculate chart. After changing any detail the button reads Update chart.",
      "Press Save chart to keep it. Use Load to open a saved chart later.",
    ],
    tips: ["Saving again with the same name and birth details updates the same chart.", "On a phone, the Kundali sections are in the drop-down above the dashboard."],
  },
  {
    id: "core", title: "Read the Core Dashboard", path: "/kundali",
    summary: "D1 and D9 charts, the planet table and panchang of the birth moment.",
    steps: [
      "Choose Nirayana (sidereal) or Sayana (tropical), the ayanamsa and the house system above the charts.",
      "Switch the chart style (North, South, East, Placidus, Bhava cusps) under the main chart; the ⤢ button opens any chart full screen.",
      "Use Chart settings to show house numbers, asteroids, upagrahas, arudha padas and cusp labels.",
      "The Transit switch (Off / Live / Custom) overlays planets of now or of any date on the birth chart.",
      "Use −5m / −1m / +1m / +5m to test small birth-time corrections.",
    ],
    tips: ["In Sayana mode the planet table shows Western dignities, decans, the nearest fixed star and the Arabic lunar mansion."],
  },
  {
    id: "panchang", title: "Panchang and finding a muhurat", path: "/panchang",
    summary: "Today's panchang for your city and a muhurat search for 26 activities.",
    steps: [
      "Open Panchang & Muhurat; the place comes from your Kundali details.",
      "Read tithi, nakshatra, yoga, karana, sunrise/sunset and the good and bad periods of the day.",
      "In the Muhurat finder choose an activity (e.g. marriage, griha pravesh, vehicle), the start date and the number of days.",
      "Choose Indian (Vedic) or Western (electional) rules and press Find muhurat. The best windows are listed first with the reasons.",
    ],
    tips: ["Tick “Tara & Chandra bala from my birth Moon” to exclude days unsuitable for your birth star."],
  },
  {
    id: "jamakkol", title: "Cast a Jamakkol prasannam", path: "/jamakkol",
    summary: "Tamil horary chart for the moment of the question.",
    steps: [
      "Open Jamakkol. It uses the current time and place; for another time use the custom transit time.",
      "Read the jama grahas on the outer ring, Udayam (UD), Aarudam (AR), Kavippu (KV) and the planets with degrees inside the boxes.",
      "Tick the upagrahas (Yk, Kl, Mr, Ap, Gu, Md) you want on the chart; Show all / Reset change them together.",
      "Choose Mean or True node and Degrees in chart (Off, Degree, Degree + minute).",
      "Tick Show D9 (Navamsa) chart and pick South, North or both styles. V marks vargottama points.",
    ],
    tips: ["Switch to தமிழ் for Tamil labels. Jama grahas in their exaltation sign are marked ✓ / ↑."],
  },
  {
    id: "vedic-horary", title: "Vedic horary by number", path: "/vedic-horary",
    summary: "Read a Prashna chart from a selected number, question and moment.",
    steps: [
      "Open Vedic Horary and enter a whole number from 1 to 108; it selects the starting Navamsa pada for the Prashna Lagna.",
      "Choose a question from the grouped list, or enter question words that match a listed topic.",
      "Choose From number (PL) or Rising now, then set the moment and place of the question.",
      "Read the matter-house factors and verdict, and open the optional bhava-cusps chart if needed.",
      "Choose the Vimshottari span and depth; expand a period row to inspect its sub-periods.",
    ],
  },
  {
    id: "kp", title: "KP chart and KP horary", path: "/kp-astrology",
    summary: "Cusps, star and sub lords, significators and prashna with numbers 1–249.",
    steps: [
      "Open KP Astrology. The natal KP chart uses the KP ayanamsa automatically.",
      "Read the cusp table (sign, star and sub lord) and the planet and house significators.",
      "For prashna, choose Horary, enter a number from 1 to 249 (or open the KP 249 table), pick the main topic and then the question.",
      "Check the judgement: the cusp sub-lord should signify the favourable houses for a “yes”.",
    ],
  },
  {
    id: "jaimini", title: "Jaimini: karakas, special lagnas and rasi dashas", path: "/jaimini",
    summary: "Chara karakas (7 or 8), Karakamsa, arudhas, special lagnas and dashas.",
    steps: [
      "Open Jaimini and pick the 7- or 8-karaka scheme.",
      "Key points lists the Atmakaraka, Amatyakaraka and the other karakas with the lagnas.",
      "Special Lagnas shows Bhava, Hora, Ghati, Vighati, Sree, Pranapada, Varnada and Indu lagna on their own chart.",
      "Open the dasha section for Chara, Narayana and other rasi dashas with sub-periods.",
    ],
    tips: ["To compare with Jagannatha Hora use the Lahiri ayanamsa and the same node type."],
  },
  {
    id: "nadi", title: "Nadi and birth-time rectification", path: "/nadi-btr",
    summary: "Find the Lagna nadiamsa and test nearby birth times against life events.",
    steps: [
      "Open Nadi & BTR and choose the counting sequence (movable forward / fixed reverse / dual forward or from middle).",
      "Note the Lagna nadiamsa number and name.",
      "Read the neighbouring nadiamsas: each row gives the exact birth time that places the Lagna in it.",
      "Compare past events with each candidate; the one that fits gives the rectified time. Press the BTR buttons to apply it.",
    ],
  },
  {
    id: "dasha", title: "Dasha systems", path: "/dasha",
    summary: "Running periods and sub-periods for Vimshottari and other systems.",
    steps: [
      "Open Dasha Systems and pick the system (Vimshottari, Yogini, Ashtottari, Kalachakra, Chara).",
      "Click a Mahadasha to open its Antardashas and further levels.",
      "The dasha lagna chart shows the chart turned to the selected dasha lord.",
    ],
  },
  {
    id: "prediction", title: "Predictions", path: "/prediction",
    summary: "Plain-language readings for career, marriage, children, education, health, fixed stars and Nadi.",
    steps: [
      "Open Prediction and choose a topic.",
      "Read the Summary and “What the chart shows”.",
      "Check “Past (to verify)” against your life — if it matches, the birth time is reliable.",
      "Use Current and Upcoming (grouped by age) for planning, with the suggestions. Tick Already married / Already have children where relevant.",
    ],
    tips: ["Predictions are traditional indications, not medical, legal or financial advice."],
  },
  {
    id: "numerology", title: "Numerology", path: "/numerology",
    summary: "Mulank, Bhagyank, name number, Lo Shu grid and number checks.",
    steps: [
      "Open Numerology; the name and date of birth come from the Kundali details.",
      "Switch Chaldean / Pythagorean for the name number.",
      "Read the Lo Shu grid and its arrows; open Additional analysis to check a mobile, flat, bank account or vehicle number in its own box.",
    ],
  },
  {
    id: "match", title: "Kundli Milan (match making)", path: "/kundali-milan",
    summary: "Ashtakoot guna milan and Manglik check for two charts.",
    steps: [
      "Open Match Making and enter the birth details of both partners.",
      "Read the 36-point Ashtakoot score with each koota, and the Manglik check.",
    ],
  },
  {
    id: "returns", title: "Varshaphal (Tajik) and solar return", path: "/varshaphal",
    summary: "The chart of the year with Tajik strengths, sahams and annual dashas.",
    steps: [
      "Open Returns and choose the age or year.",
      "Switch between Tajik and Western presentation; the return chart can be superimposed on the birth chart.",
      "Open the Bala and Dasha tabs for year-lord strengths, Mudda, Patyayini and one-year Vimshottari dashas.",
    ],
  },
];

export const HELP_FAQS: HelpFaq[] = [
  { group: "Getting started", q: "Do I need an account?", a: "No. Every calculator works without signing in. An account (or the laptop version) lets you save charts." },
  { group: "Getting started", q: "Why do I get different results from another software?", a: "Check the ayanamsa (Lahiri, True Citra, KP…), True or Mean node, house system and birth time. Most differences come from these settings." },
  { group: "Getting started", q: "My birth time is not exact. What should I do?", a: "Use Nadi & BTR and the Prediction “Past (to verify)” periods to test nearby times, then apply the best one with the BTR buttons." },
  { group: "Charts", q: "How do I switch between North and South Indian charts?", a: "Under the main chart choose North, South, East, Placidus or Bhava Cusps. The D9 follows the same choice." },
  { group: "Charts", q: "How do I see asteroids or upagrahas on the chart?", a: "Open Chart settings and tick Asteroids or Upagrahas." },
  { group: "Charts", q: "What is Sayana mode?", a: "Sayana is the tropical zodiac used in Western astrology. The planet table then shows Western dignities, decans, fixed stars and lunar mansions instead of nakshatras." },
  { group: "Charts", q: "What is residential strength?", a: "Residential strength measures a planet or point by its position relative to the bhava madhya and sandhi. Strength is 1 rupa at the madhya, falls proportionally toward zero at the sandhis, and can be shown with a Sripati or selected chart-cusp frame." },
  { group: "Charts", q: "What is a secondary progression?", a: "Secondary progression advances the ephemeris by one day for each year of age from the birth moment. The target date produces progressed planets and angles using a day-for-a-year chart." },
  { group: "Charts", q: "What are lunar (minor and tertiary) progressions?", a: "Minor progressions use one lunar month of ephemeris motion per year of life. Tertiary progressions use one lunar month of life for each ephemeris day after birth. Both also update the progressed Moon–Sun lunation cycle." },
  { group: "Saving", q: "Save chart says the name already exists.", a: "Saving the same person again updates the existing chart. If a different person already uses the name, the dialog lets you choose another name or save a copy." },
  { group: "Saving", q: "Where are charts saved on the laptop version?", a: "In the .local-data folder inside the installation folder. Back up that folder to keep your charts." },
  { group: "Tools", q: "Which node does Jamakkol use?", a: "Mean node by default, with a True node option in the Jamakkol header." },
  { group: "Tools", q: "How is Vedic Horary's Prashna Lagna selected?", a: "In From number mode, the chosen number from 1 to 108 maps to the starting longitude of its Navamsa pada; Rising now uses the sidereal ascendant at the selected question moment." },
  { group: "Tools", q: "How are muhurats chosen?", a: "Every 10 minutes in the range is checked against tithi, weekday, nakshatra, yoga, Bhadra, Rahu Kalam and other bad periods, lagna, Guru/Shukra asta and Tara/Chandra bala; the cleanest windows are listed first." },
  { group: "Tools", q: "Are the predictions reliable?", a: "They are traditional indications to reflect on. Always use professional advice for medical, legal, financial and relationship decisions." },
];
