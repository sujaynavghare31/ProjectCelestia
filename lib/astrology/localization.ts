import type { CelestialLanguage } from "@/lib/kundali-types";

const PLANET_NAMES: Record<string, { hi: string; mr: string; initials: string }> = {
  Sun: { hi: "सूर्य", mr: "सूर्य", initials: "Su" },
  Moon: { hi: "चन्द्र", mr: "चंद्र", initials: "Mo" },
  Mars: { hi: "मंगल", mr: "मंगळ", initials: "Ma" },
  Mercury: { hi: "बुध", mr: "बुध", initials: "Me" },
  Jupiter: { hi: "गुरु", mr: "गुरु", initials: "Ju" },
  Venus: { hi: "शुक्र", mr: "शुक्र", initials: "Ve" },
  Saturn: { hi: "शनि", mr: "शनि", initials: "Sa" },
  Rahu: { hi: "राहु", mr: "राहू", initials: "Ra" },
  Ketu: { hi: "केतु", mr: "केतू", initials: "Ke" },
  Uranus: { hi: "अरुण", mr: "अरुण", initials: "Ur" },
  Neptune: { hi: "वरुण", mr: "वरुण", initials: "Ne" },
  Pluto: { hi: "यम", mr: "यम", initials: "Pl" },
  Chiron: { hi: "कीरोन", mr: "कीरोन", initials: "Ch" },
  Lilith: { hi: "लिलिथ", mr: "लिलिथ", initials: "Li" },
  Ascendant: { hi: "लग्‍न", mr: "लग्न", initials: "As" },
  "Part of Fortune": { hi: "भाग्य बिंदु", mr: "भाग्य बिंदू", initials: "PoF" },
  Mandi: { hi: "मांदि", mr: "मांदी", initials: "Md" },
  Gulika: { hi: "गुलिक", mr: "गुलिक", initials: "Gu" },
};

const SIGN_NAMES: Record<string, { hi: string; mr: string }> = {
  Aries: { hi: "मेष", mr: "मेष" },
  Taurus: { hi: "वृषभ", mr: "वृषभ" },
  Gemini: { hi: "मिथुन", mr: "मिथुन" },
  Cancer: { hi: "कर्क", mr: "कर्क" },
  Leo: { hi: "सिंह", mr: "सिंह" },
  Virgo: { hi: "कन्या", mr: "कन्या" },
  Libra: { hi: "तुला", mr: "तुला" },
  Scorpio: { hi: "वृश्चिक", mr: "वृश्चिक" },
  Sagittarius: { hi: "धनु", mr: "धनु" },
  Capricorn: { hi: "मकर", mr: "मकर" },
  Aquarius: { hi: "कुंभ", mr: "कुंभ" },
  Pisces: { hi: "मीन", mr: "मीन" },
};

export function planetName(name: string, language: CelestialLanguage, fallback?: string): string {
  if (language === "en") return name;
  const translation = PLANET_NAMES[name];
  if (!translation) return fallback ?? name;
  if (language === "initials") return translation.initials;
  return translation[language];
}

export function planetChartName(name: string, language: CelestialLanguage, fallback?: string): string {
  return planetName(name, language === "en" ? "initials" : language, fallback);
}

export function planetChartDisplayName(
  name: string,
  language: CelestialLanguage,
  useIcons: boolean,
  glyph?: string,
  fallback?: string,
): string {
  if (name === "Part of Fortune") return glyph ?? "⊗";
  return useIcons ? glyph ?? fallback ?? name : planetChartName(name, language, fallback);
}

export function signName(name: string, language: CelestialLanguage): string {
  if (language === "en" || language === "initials") return name;
  return SIGN_NAMES[name]?.[language] ?? name;
}

export function formatPlanetDegree(degree: number): string {
  if (!Number.isFinite(degree)) return "—";
  const totalMinutes = Math.round(degree * 60);
  return `${Math.floor(totalMinutes / 60)}°${String(totalMinutes % 60).padStart(2, "0")}'`;
}

const NAKSHATRA_ORDER = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"];
const NAKSHATRA_HI = ["अश्विनी", "भरणी", "कृत्तिका", "रोहिणी", "मृगशिरा", "आर्द्रा", "पुनर्वसु", "पुष्य", "आश्लेषा", "मघा", "पूर्वा फाल्गुनी", "उत्तरा फाल्गुनी", "हस्त", "चित्रा", "स्वाती", "विशाखा", "अनुराधा", "ज्येष्ठा", "मूल", "पूर्वाषाढ़ा", "उत्तराषाढ़ा", "श्रवण", "धनिष्ठा", "शतभिषा", "पूर्वा भाद्रपद", "उत्तरा भाद्रपद", "रेवती"];
const NAKSHATRA_MR = ["अश्विनी", "भरणी", "कृत्तिका", "रोहिणी", "मृग", "आर्द्रा", "पुनर्वसू", "पुष्य", "आश्लेषा", "मघा", "पूर्वा फाल्गुनी", "उत्तरा फाल्गुनी", "हस्त", "चित्रा", "स्वाती", "विशाखा", "अनुराधा", "ज्येष्ठा", "मूळ", "पूर्वाषाढा", "उत्तराषाढा", "श्रवण", "धनिष्ठा", "शततारका", "पूर्वा भाद्रपदा", "उत्तरा भाद्रपदा", "रेवती"];
const NAKSHATRA_ALIASES: Record<string, string> = { Aswini: "Ashwini", Krittika: "Krittika", Krttika: "Krittika", Mrigasira: "Mrigashira", Arudra: "Ardra", Pushyami: "Pushya", Aslesha: "Ashlesha", Swathi: "Swati", Jyestha: "Jyeshtha", Moola: "Mula", Dhanishtha: "Dhanishta", Shatabhishak: "Shatabhisha", Satabhisha: "Shatabhisha" };

/** Nakshatra name by index (0–26) or English name, in Hindi / Marathi when that language is selected. */
export function nakshatraName(nameOrIndex: string | number, language: CelestialLanguage): string {
  const index = typeof nameOrIndex === "number"
    ? ((Math.floor(nameOrIndex) % 27) + 27) % 27
    : NAKSHATRA_ORDER.indexOf(NAKSHATRA_ALIASES[nameOrIndex] ?? nameOrIndex);
  if (index < 0) return String(nameOrIndex);
  if (language === "hi") return NAKSHATRA_HI[index];
  if (language === "mr") return NAKSHATRA_MR[index];
  return NAKSHATRA_ORDER[index];
}
