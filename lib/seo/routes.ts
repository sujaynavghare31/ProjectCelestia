// Public pages of the portal: clean URLs, titles, descriptions and the text that search engines and AI
// assistants can read. The interactive app is the same on every page; the URL decides which tool opens.

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://jyotishi.tech").replace(/\/$/, "");
export const SITE_NAME = "Project Celestia";

/** Top navigation item → URL. */
export const NAV_PATHS: Record<string, string> = {
  panchang: "/panchang",
  kundali: "/kundali",
  numerology: "/numerology",
  jamakkol: "/jamakkol",
  match: "/kundali-milan",
  returns: "/varshaphal",
  about: "/about",
  help: "/help",
};

/** Kundali dashboard tab → URL (tabs without an entry stay on /kundali?tab=…). */
export const DASHBOARD_PATHS: Record<string, string> = {
  core: "/kundali",
  kp: "/kp-astrology",
  jaimini: "/jaimini",
  "secondary-progression": "/secondary-progression",
  nadi: "/nadi-btr",
  dasha: "/dasha",
  medical: "/prediction",
  "transit-calendar": "/transit-calendar",
  jamakkol: "/jamakkol",
  "vedic-horary": "/vedic-horary",
  vargas: "/vargas",
};

export const MUHURAT_PATH = "/muhurat";

/** Which app view a path opens: [top navigation id, dashboard tab or null]. */
export function viewForPath(pathname: string): { nav: string; dashboardTab: string | null } | null {
  const path = pathname.replace(/\/$/, "") || "/";
  if (path === "/") return null;
  if (path === MUHURAT_PATH) return { nav: "panchang", dashboardTab: null };
  const dash = Object.entries(DASHBOARD_PATHS).find(([, p]) => p === path)?.[0];
  if (dash) return { nav: dash === "jamakkol" ? "jamakkol" : "kundali", dashboardTab: dash };
  const nav = Object.entries(NAV_PATHS).find(([, p]) => p === path)?.[0];
  return nav ? { nav, dashboardTab: null } : null;
}

export type Faq = { q: string; a: string };
export type SeoPage = {
  path: string;
  title: string;
  description: string;
  h1: string;
  intro: string[];
  howTo?: string[];
  faqs: Faq[];
  keywords: string[];
};

const COMMON_FAQ: Faq[] = [
  { q: "Is Project Celestia free?", a: "Yes. All calculators on Project Celestia are free to use. Signing in only lets you save charts to your account." },
  { q: "How accurate are the calculations?", a: "Planet positions come from the Swiss Ephemeris. Jaimini dashas, special lagnas and other techniques are checked against Jagannatha Hora and published worksheets with automated tests. Results still depend on an accurate birth time and place." },
];

export const SEO_PAGES: SeoPage[] = [
  {
    path: "/",
    title: "Free Vedic Astrology: Kundli, Panchang, KP, Jaimini & Jamakkol",
    description: "Free Vedic astrology portal: janam kundli with D1/D9 and all vargas, Vimshottari and Jaimini dashas, KP astrology and horary, Jamakkol prasannam, Nadi birth-time rectification, panchang, shubh muhurat, numerology and kundli milan.",
    h1: "Project Celestia — free Vedic astrology tools",
    intro: [
      "Project Celestia is a free, detailed Vedic astrology portal. Enter a birth date, time and place to get a complete janam kundli in North, South or East Indian style, with all divisional charts (D1 to D150), planetary strengths, Ashtakavarga, yogas and avasthas.",
      "It goes further than most free sites: KP astrology with significators and 174 horary questions, Jaimini Chara and Narayana dashas matched to Jagannatha Hora, Tamil Jamakkol prasannam with upagrahas and a D9 chart, Chandra Kala Nadi nadiamsa for birth-time rectification, Tajik varshaphal, fixed stars for Sayana charts, and plain-language predictions for career, marriage, children, education and health.",
    ],
    faqs: [
      { q: "What can I calculate on Project Celestia?", a: "Kundli (birth chart) with vargas, dashas, KP, Jaimini, Jamakkol, Nadi & BTR, midpoints, Ashtakavarga and strength, transit calendar, panchang and muhurat, numerology, kundli milan (match making), solar return / Tajik varshaphal and predictions." },
      ...COMMON_FAQ,
      { q: "Does it support Sayana (tropical) charts?", a: "Yes. Switch between Nirayana (sidereal, with Lahiri, True Citra, KP and many other ayanamsas) and Sayana (tropical). In Sayana mode the planet table shows Western dignities, decans, fixed stars and Arabic lunar mansions." },
    ],
    keywords: ["vedic astrology", "free kundli", "janam kundali online", "kp astrology", "jaimini astrology", "jamakkol", "panchang", "muhurat"],
  },
  {
    path: "/kundali",
    title: "Free Kundli Online — Janam Kundali with D1, D9, Vargas & Dasha",
    description: "Make your free janam kundli online: North/South/East Indian charts, D1 to D150 vargas, planet degrees, nakshatra & pada, Vimshottari dasha, Ashtakavarga, Shadbala, yogas and birth-time rectification.",
    h1: "Free Kundli (Janam Kundali) online",
    intro: [
      "Create a detailed Vedic birth chart in seconds. The Core Dashboard shows the D1 (Rasi) and D9 (Navamsa) charts side by side in North, South or East Indian style, planet positions with nakshatra, pada, dignity, declination and avasthas, and the panchang of the birth moment.",
      "Choose the ayanamsa (Lahiri, True Citra, KP and more), True or Mean node, whole-sign, Placidus, equal or Bhava-cusp (Carter) houses, and fine-tune the birth time with the rectification buttons.",
    ],
    howTo: [
      "Type a name, choose gender, then enter birth date, time (with seconds if known) and birth city.",
      "Press Calculate chart. The Core Dashboard opens with D1 and D9 charts and the planet table.",
      "Use Chart settings to change chart style, houses, labels, asteroids and upagrahas; switch Nirayana/Sayana and the ayanamsa above the charts.",
      "Open other tabs (Vargas, Dasha Systems, KP, Jaimini, Prediction…) for deeper analysis, and Save chart to keep it.",
    ],
    faqs: [
      { q: "Which kundli styles are available?", a: "North Indian (diamond), South Indian (square), East Indian, Placidus wheel and Bhava-cusp charts. Any chart can be expanded to full screen." },
      { q: "Can I rectify my birth time?", a: "Yes. Use the −5m/−1m/+1m/+5m buttons on the Core Dashboard, or the Nadi & BTR tab which lists neighbouring nadiamsas with the exact birth time for each." },
      ...COMMON_FAQ,
    ],
    keywords: ["free kundli", "janam kundali", "birth chart", "navamsa chart", "kundli online"],
  },
  {
    path: "/panchang",
    title: "Aaj ka Panchang — Tithi, Nakshatra, Yoga, Karana & Rahu Kaal",
    description: "Today's panchang for any city: tithi, nakshatra, yoga, karana, vara, sunrise and sunset, Rahu Kalam, Yamaganda, Gulika, Abhijit and Dur Muhurta — plus a shubh muhurat finder.",
    h1: "Panchang & Muhurat",
    intro: [
      "See the daily panchang for your location: tithi, nakshatra, yoga, karana and weekday with exact end times, sunrise and sunset, auspicious periods such as Abhijit Muhurta and inauspicious ones such as Rahu Kalam, Yamaganda, Gulika and Dur Muhurta.",
      "The Muhurat finder searches up to 45 days for 26 activities — marriage, griha pravesh, vehicle or property purchase, wearing a gemstone, travel and more — using Indian rules (tithi, nakshatra, yoga, Bhadra, lagna, Tara and Chandra bala) or electional rules.",
    ],
    faqs: [
      { q: "Is the panchang calculated for my city?", a: "Yes. Sunrise-based values (vara, Rahu Kalam, muhurtas) depend on the place, so the panchang uses the city you choose." },
      ...COMMON_FAQ,
    ],
    keywords: ["aaj ka panchang", "today panchang", "rahu kaal today", "tithi today", "shubh muhurat"],
  },
  {
    path: "/muhurat",
    title: "Shubh Muhurat Finder — Marriage, Griha Pravesh, Vehicle & More",
    description: "Find shubh muhurat dates and times for marriage, griha pravesh, property or vehicle purchase, gemstone wearing, travel and 20+ other activities, using classical Indian rules or electional astrology.",
    h1: "Shubh Muhurat finder",
    intro: [
      "Pick an activity and a date range; the finder checks every 10 minutes for tithi, weekday, nakshatra, yoga, Bhadra, Rahu Kalam, Yamaganda, Gulika, Dur Muhurta, lagna type, Guru/Shukra asta and your Tara and Chandra bala, and lists the best windows first.",
    ],
    faqs: [
      { q: "Does the muhurat use my birth Moon?", a: "Yes, if you tick “Tara & Chandra bala from my birth Moon”, windows that are unfavourable for your birth nakshatra are excluded." },
      ...COMMON_FAQ,
    ],
    keywords: ["shubh muhurat", "marriage muhurat", "griha pravesh muhurat", "vehicle purchase muhurat"],
  },
  {
    path: "/jamakkol",
    title: "Jamakkol Prasannam Online — Jama Grahas, Udayam, Aarudam & Kavippu",
    description: "Free Jamakkol prasannam (Tamil horary) chart: jama grahas, Udayam, Aarudam, Kavippu, gochara planets, all six upagrahas with degrees, Mean/True node, and a D9 chart in South and North Indian style. English and Tamil.",
    h1: "Jamakkol Prasannam online",
    intro: [
      "Jamakkol is the Tamil system of horary astrology (prasannam). For the moment of the question it places the eight jama grahas on the outer ring, the Udayam (rising point), Aarudam and Kavippu, and the actual planets inside the chart.",
      "Project Celestia shows the degree of every point inside its box, the MC, the upagrahas Yamaghantaka, Kala, Mrityu, Ardhaprahara, Gulika and Mandi, the panchang of the moment, and an optional Navamsa (D9) chart in South and North Indian style. Jama grahas are marked exalted in their Vedic exaltation signs.",
    ],
    howTo: [
      "Open Jamakkol; it uses the current time and your place, or switch to a specific question time.",
      "Tick the upagrahas you want on the chart, choose Mean or True node and the degree format.",
      "Tick “Show D9 (Navamsa) chart” and choose South, North or both styles.",
    ],
    faqs: [
      { q: "Which node does Jamakkol use?", a: "Mean node by default, which is the traditional choice; you can switch to True node in the Jamakkol header without changing the rest of the portal." },
      { q: "Is the chart available in Tamil?", a: "Yes, switch the language to தமிழ் at the top of the Jamakkol tab." },
      ...COMMON_FAQ,
    ],
    keywords: ["jamakkol", "jamakkol prasannam", "jama graha", "tamil horary astrology", "udayam aarudam kavippu"],
  },
  {
    path: "/vedic-horary",
    title: "Vedic Horary – Prashna by number 1–108",
    description: "Explore a Vedic horary chart from a number between 1 and 108, with Prashna Lagna, question factors, a traditional verdict and compressed Vimshottari periods.",
    h1: "Vedic Horary by number",
    intro: [
      "Vedic Horary (Prashna) uses the number chosen by the querent to set a Prashna Lagna at the start of one of 108 Navamsa padas. Read the resulting chart for the question and its traditional indications.",
      "Project Celestia calculates planetary positions for the question's moment and place, compares the Lagna and matter-house lords, and shows an optional Placidus bhava chart and Vimshottari dasha periods compressed to a span you select.",
    ],
    howTo: [
      "Enter a number from 1 to 108, then choose a question or describe it in your own words.",
      "Choose the Prashna Lagna from your number or the rising Lagna at the question moment.",
      "Set the date, time and place of the question; the chart uses the selected place's time zone.",
      "Review the factors, chart and dasha periods; expand rows to inspect deeper sub-periods.",
    ],
    faqs: [
      { q: "What does the number 1–108 represent?", a: "Each number selects one Navamsa pada. Its starting longitude becomes the Prashna Lagna when you use the From number mode." },
      ...COMMON_FAQ,
    ],
    keywords: ["prashna", "vedic horary", "horary astrology", "prashna kundali", "ank prashna"],
  },
  {
    path: "/kp-astrology",
    title: "KP Astrology Calculator & KP Horary (1–249) — Cusps, Sub-lords, Significators",
    description: "Free KP (Krishnamurti Paddhati) astrology: Placidus cusps with star and sub lords, planet and house significators, ruling planets, and KP horary with numbers 1–249 and 174 ready questions.",
    h1: "KP astrology and KP horary",
    intro: [
      "The KP tab gives the Krishnamurti Paddhati chart with KP ayanamsa: cusps with sign, star and sub lords, the four levels of planet and house significators, ruling planets and Vimshottari dasha.",
      "For prashna, pick a number between 1 and 249, choose a main topic (career, marriage, health, property, travel…) and a question; the judgement shows which houses the cusp sub-lord signifies.",
    ],
    faqs: [
      { q: "How many horary questions are there?", a: "174 questions in 25 groups, including career, business, marriage, children, property, vehicle, education, visa, travel, health (non-diagnostic), litigation and longevity (classical, non-predictive)." },
      ...COMMON_FAQ,
    ],
    keywords: ["kp astrology", "kp horary", "krishnamurti paddhati", "sub lord", "kp 249"],
  },
  {
    path: "/jaimini",
    title: "Jaimini Astrology — Chara Karakas, Special Lagnas, Chara & Narayana Dasha",
    description: "Jaimini astrology calculator: 7 and 8 chara karakas, arudha padas, special lagnas (Bhava, Hora, Ghati, Vighati, Sree, Pranapada, Varnada, Indu), Karakamsa, and Chara, Narayana and other rasi dashas matched to Jagannatha Hora.",
    h1: "Jaimini astrology",
    intro: [
      "See the chara karakas in the 7- and 8-karaka schemes, arudha padas, rasi aspects, Karakamsa and the special lagnas plotted on their own chart. Special lagnas use the Hindu sunrise exactly as Jagannatha Hora does.",
      "Rasi dashas (Chara, Narayana and more) follow the Jagannatha Hora rules for the stronger sign and planet, and are checked against it with automated tests.",
    ],
    faqs: [
      { q: "Do the results match Jagannatha Hora?", a: "Yes for the special lagnas and the rasi dashas we test against. Use the same ayanamsa (Lahiri) and node type when comparing." },
      ...COMMON_FAQ,
    ],
    keywords: ["jaimini astrology", "chara karaka", "chara dasha", "narayana dasha", "special lagna", "karakamsa"],
  },
  {
    path: "/secondary-progression",
    title: "Secondary Progression Chart — Day-for-a-Year Astrology",
    description: "Calculate secondary progressed planets and angles using the day-for-a-year method, with Solar Arc, Naibod and Quotidian angles, natal overlay and aspect contacts.",
    h1: "Secondary Progression Chart",
    intro: [
      "A secondary progression advances the ephemeris by one day for each year of age. Progressed planets are requested for the birth place using the same zodiac, ayanamsa and node settings as the natal chart.",
      "Compare the progressed chart with the natal chart through a P-marked overlay and a progressed-to-natal aspect table.",
    ],
    faqs: [
      { q: "How is the progressed moment calculated?", a: "The birth instant is advanced by one day for each tropical year of age. The target date or decimal age determines the progressed ephemeris moment." },
      ...COMMON_FAQ,
    ],
    keywords: ["secondary progression", "day for a year", "progressed chart", "solar arc", "naibod"],
  },
  {
    path: "/nadi-btr",
    title: "Nadi Astrology & Birth Time Rectification — Chandra Kala Nadi Nadiamsa",
    description: "Find your Lagna nadiamsa (D150) from Chandra Kala Nadi with three counting sequences, neighbouring nadiamsas with exact birth times for rectification, 108-navamsa counting and Amsha.",
    h1: "Nadi & birth time rectification",
    intro: [
      "Each sign has 150 nadiamsas of 12 minutes of arc, which is roughly one minute of birth time. The Nadi & BTR tab shows the Lagna nadiamsa and name in the counting sequence you choose, the planets' nadiamsas, and the three nadiamsas on each side with the exact birth time for each, so you can rectify the birth time against known life events.",
    ],
    faqs: [
      { q: "Why does the nadiamsa change so quickly?", a: "One nadiamsa is only 12′ of the zodiac, so the Lagna moves through one in about a minute. Accurate birth time is essential." },
      ...COMMON_FAQ,
    ],
    keywords: ["nadi astrology", "chandra kala nadi", "nadiamsa", "birth time rectification", "d150"],
  },
  {
    path: "/dasha",
    title: "Dasha Calculator — Vimshottari, Yogini, Ashtottari, Kalachakra & Chara",
    description: "Free dasha calculator with Mahadasha, Antardasha, Pratyantar and Sookshma periods: Vimshottari, Yogini, Ashtottari, Kalachakra and Chara dashas, with a dasha lagna chart.",
    h1: "Dasha systems",
    intro: [
      "See the running dasha and its sub-periods for Vimshottari and the other systems, with start and end dates in your time zone and the dasha lagna chart for the period you select.",
    ],
    faqs: [
      { q: "Which dasha systems are included?", a: "Vimshottari, Yogini, Ashtottari, Kalachakra and Chara dashas; Jaimini rasi dashas such as Narayana in the Jaimini tab; and Mudda, Patyayini and Tithi Ashtottari in the Tajik (varshaphal) section." },
      ...COMMON_FAQ,
    ],
    keywords: ["vimshottari dasha calculator", "yogini dasha", "antardasha", "chara dasha calculator"],
  },
  {
    path: "/prediction",
    title: "Astrology Predictions — Career, Marriage, Children, Education & Health",
    description: "Plain-language predictions from your birth chart: career (job vs business, promotion and change periods), marriage timing, children, education stages, health tendencies, longevity category, fixed stars and Nadi readings.",
    h1: "Predictions from your chart",
    intro: [
      "The Prediction tab turns the chart into plain language: a summary of what the chart shows, past periods to verify, the current period and upcoming periods grouped by age, with suggestions.",
      "Topics are read over sensible age windows — marriage and children from 21 to 60, education from 5 to 80, profession from 21 to 65 — and include a job-versus-business balance for career.",
    ],
    faqs: [
      { q: "Are the predictions guaranteed?", a: "No. They are traditional astrological indications for reflection, not medical, legal or financial advice. See the disclaimer on the page." },
      ...COMMON_FAQ,
    ],
    keywords: ["marriage prediction by date of birth", "career prediction astrology", "child birth prediction", "free astrology prediction"],
  },
  {
    path: "/transit-calendar",
    title: "Planet Transit Calendar — Sign Changes, Retrograde & Combust Dates",
    description: "Yearly planetary transit calendar: exact sign ingress dates and times, retrograde and direct stations, and retrograde and combust periods, in sidereal or tropical zodiac.",
    h1: "Planet transit calendar",
    intro: ["Every sign change and retrograde station of the year to the minute in your time zone, with one table of retrograde and combustion periods."],
    faqs: COMMON_FAQ,
    keywords: ["planet transit 2027", "saturn transit", "jupiter transit", "mercury retrograde dates"],
  },
  {
    path: "/vargas",
    title: "Divisional Charts (Vargas) — D1 to D150 Shodashvarga",
    description: "All 16 Parashara divisional charts plus D5, D6, D8, D11, D81, D108, D144 and D150 (Nadiamsa), with Vimshopaka strength.",
    h1: "Divisional charts (Vargas)",
    intro: ["View every divisional chart from D1 to D150 in your preferred style, with the scheme used for each varga and the Vimshopaka strength of the planets."],
    faqs: COMMON_FAQ,
    keywords: ["divisional charts", "shodashvarga", "d10 chart", "d60 chart", "navamsa"],
  },
  {
    path: "/numerology",
    title: "Numerology Calculator — Mulank, Bhagyank, Name Number & Lo Shu Grid",
    description: "Free numerology: Mulank (psychic number), Bhagyank (destiny number), Chaldean and Pythagorean name numbers, Lo Shu grid with arrows, Kua number, personal year and mobile, flat, bank account and vehicle number checks.",
    h1: "Numerology calculator",
    intro: ["Enter a name and date of birth to get the core numbers, the Lo Shu grid with planes and arrows, lucky and unlucky numbers, and asset alignment checks for mobile, flat, bank account and vehicle numbers."],
    faqs: COMMON_FAQ,
    keywords: ["numerology calculator", "mulank", "bhagyank", "lo shu grid", "mobile number numerology"],
  },
  {
    path: "/kundali-milan",
    title: "Kundli Milan — Guna Milan (Ashtakoot) & Manglik Match Making",
    description: "Free kundli milan for marriage: 36-point Ashtakoot guna milan, Manglik dosha check and compatibility details for both charts.",
    h1: "Kundli Milan (match making)",
    intro: ["Enter the birth details of both partners to get the Ashtakoot (36 guna) score with each koota explained, the Manglik check and a compatibility summary."],
    faqs: COMMON_FAQ,
    keywords: ["kundli milan", "guna milan", "match making", "kundali matching", "manglik dosha"],
  },
  {
    path: "/varshaphal",
    title: "Varshaphal (Tajik) & Solar Return — Muntha, Sahams, Mudda Dasha",
    description: "Annual chart (varshaphal / solar return) with Tajik strengths, Muntha, sahams, Mudda, Patyayini and one-year Vimshottari dashas, Tithi Pravesh, and the solar return superimposed on the birth chart.",
    h1: "Varshaphal and solar return",
    intro: ["See the chart for your solar return in Tajik or Western style, the strengths of the year lord candidates, sahams, and all annual dashas with sub-periods."],
    faqs: COMMON_FAQ,
    keywords: ["varshaphal", "solar return", "tajik", "muntha", "mudda dasha"],
  },
  {
    path: "/about",
    title: "About Project Celestia — Methodology, Accuracy and Authors",
    description: "How Project Celestia calculates: Swiss Ephemeris positions, ayanamsa options, Hindu sunrise, and validation against Jagannatha Hora and published worksheets. Built by Sujay Navghare and Ashutosh Vashishth.",
    h1: "About Project Celestia",
    intro: [
      "Project Celestia is built by Sujay Navghare and Ashutosh Vashishth to make serious Vedic and modern astrology tools free and easy to use.",
      "Methodology: planetary positions use the Swiss Ephemeris; you can choose Lahiri, True Citra, KP, Raman and many other ayanamsas, or the tropical zodiac. Sunrise-based techniques use the Hindu sunrise (centre of the Sun's disc, without refraction) as Jagannatha Hora does. Special lagnas, Jaimini dashas, Tajik strengths and the Excel-based prediction rules are verified against their reference sources with automated tests.",
    ],
    faqs: COMMON_FAQ,
    keywords: ["about project celestia", "astrology methodology", "swiss ephemeris"],
  },
];

export function seoPage(path: string) {
  return SEO_PAGES.find((p) => p.path === path) ?? SEO_PAGES[0];
}
