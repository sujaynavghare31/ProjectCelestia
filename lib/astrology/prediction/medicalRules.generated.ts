// GENERATED from Medical_Astrology_Disease_Combinations.xlsx (Rules sheet) by scripts/gen. Do not edit by hand.
import type { SheetFns } from "./medicalSheet";

export type MedicalRule = { disease: string; tradition: "Western" | "Vedic"; factor: string; test: (s: SheetFns) => boolean };

export const MEDICAL_RULES: MedicalRule[] = [
  { disease: "Cancer (malignancy)", tradition: "Western", factor: "Moon in hard aspect to Saturn / Pluto / Neptune", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("H55"), 1)) || truthy(eq(c("K55"), 1)) || truthy(eq(c("J55"), 1)))) ? (1) : (0))) },
  { disease: "Cancer (malignancy)", tradition: "Western", factor: "Sun in hard aspect to Pluto / Neptune / Saturn", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("K54"), 1)) || truthy(eq(c("J54"), 1)) || truthy(eq(c("H54"), 1)))) ? (1) : (0))) },
  { disease: "Cancer (malignancy)", tradition: "Western", factor: "Pluto in 1st, 6th or 8th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D11"), 1)) || truthy(eq(c("D11"), 6)) || truthy(eq(c("D11"), 8)))) ? (1) : (0))) },
  { disease: "Cancer (malignancy)", tradition: "Vedic", factor: "Rahu in 6th, 8th or 12th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D12"), 6)) || truthy(eq(c("D12"), 8)) || truthy(eq(c("D12"), 12)))) ? (1) : (0))) },
  { disease: "Cancer (malignancy)", tradition: "Vedic", factor: "6th or 8th lord afflicted by Rahu / Saturn / Mars", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy((truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D25"), r("A54:A67"), 0), match("Rahu", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D25"), r("A54:A67"), 0), match("Saturn", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D25"), r("A54:A67"), 0), match("Mars", r("B53:O53"), 0)), 1)), false)))) || truthy((truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D27"), r("A54:A67"), 0), match("Rahu", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D27"), r("A54:A67"), 0), match("Saturn", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D27"), r("A54:A67"), 0), match("Mars", r("B53:O53"), 0)), 1)), false)))))) ? (1) : (0))) },
  { disease: "Cancer (malignancy)", tradition: "Vedic", factor: "Moon in Cancer / Scorpio and afflicted by a malefic", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy((truthy(eq(c("B3"), "Cancer")) || truthy(eq(c("B3"), "Scorpio")))) && truthy((truthy(eq(c("F55"), 1)) || truthy(eq(c("H55"), 1)) || truthy(eq(c("L55"), 1)) || truthy(eq(c("M55"), 1)) || truthy(eq(c("I55"), 1)) || truthy(eq(c("J55"), 1)) || truthy(eq(c("K55"), 1)))))) ? (1) : (0))) },
  { disease: "Heart disease / heart attack", tradition: "Western", factor: "Sun in hard aspect to Saturn / Mars / Uranus", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("H54"), 1)) || truthy(eq(c("F54"), 1)) || truthy(eq(c("I54"), 1)))) ? (1) : (0))) },
  { disease: "Heart disease / heart attack", tradition: "Western", factor: "Saturn in Leo or Aquarius", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("B8"), "Leo")) || truthy(eq(c("B8"), "Aquarius")))) ? (1) : (0))) },
  { disease: "Heart disease / heart attack", tradition: "Vedic", factor: "Malefic in 4th or 5th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy((truthy(eq(c("D6"), 4)) || truthy(eq(c("D6"), 5)))) || truthy((truthy(eq(c("D8"), 4)) || truthy(eq(c("D8"), 5)))) || truthy((truthy(eq(c("D12"), 4)) || truthy(eq(c("D12"), 5)))) || truthy((truthy(eq(c("D13"), 4)) || truthy(eq(c("D13"), 5)))))) ? (1) : (0))) },
  { disease: "Heart disease / heart attack", tradition: "Vedic", factor: "4th or 5th lord afflicted by malefics", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy((truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D23"), r("A54:A67"), 0), match("Mars", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D23"), r("A54:A67"), 0), match("Saturn", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D23"), r("A54:A67"), 0), match("Rahu", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D23"), r("A54:A67"), 0), match("Ketu", r("B53:O53"), 0)), 1)), false)))) || truthy((truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D24"), r("A54:A67"), 0), match("Mars", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D24"), r("A54:A67"), 0), match("Saturn", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D24"), r("A54:A67"), 0), match("Rahu", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D24"), r("A54:A67"), 0), match("Ketu", r("B53:O53"), 0)), 1)), false)))))) ? (1) : (0))) },
  { disease: "Heart disease / heart attack", tradition: "Vedic", factor: "Sun debilitated / in detriment (Libra, Aquarius)", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("B2"), "Libra")) || truthy(eq(c("B2"), "Aquarius")))) ? (1) : (0))) },
  { disease: "Heart disease / heart attack", tradition: "Vedic", factor: "Sun in 6th, 8th or 12th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D2"), 6)) || truthy(eq(c("D2"), 8)) || truthy(eq(c("D2"), 12)))) ? (1) : (0))) },
  { disease: "High blood pressure", tradition: "Western", factor: "Mars in hard aspect to Sun", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("B58"), 1)) ? (1) : (0))) },
  { disease: "High blood pressure", tradition: "Western", factor: "Mars in hard aspect to Jupiter", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("G58"), 1)) ? (1) : (0))) },
  { disease: "High blood pressure", tradition: "Western", factor: "Uranus in hard aspect to Sun", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("B61"), 1)) ? (1) : (0))) },
  { disease: "High blood pressure", tradition: "Vedic", factor: "Mars in 4th or 5th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D6"), 4)) || truthy(eq(c("D6"), 5)))) ? (1) : (0))) },
  { disease: "High blood pressure", tradition: "Vedic", factor: "Malefic in Leo", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("B6"), "Leo")) || truthy(eq(c("B8"), "Leo")) || truthy(eq(c("B12"), "Leo")) || truthy(eq(c("B13"), "Leo")))) ? (1) : (0))) },
  { disease: "Stroke", tradition: "Western", factor: "Mars in hard aspect to Saturn", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("H58"), 1)) ? (1) : (0))) },
  { disease: "Stroke", tradition: "Western", factor: "Uranus in hard aspect to Sun or Moon", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("B61"), 1)) || truthy(eq(c("C61"), 1)))) ? (1) : (0))) },
  { disease: "Stroke", tradition: "Western", factor: "Mars or Uranus in Aries", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("B6"), "Aries")) || truthy(eq(c("B9"), "Aries")))) ? (1) : (0))) },
  { disease: "Stroke", tradition: "Vedic", factor: "Malefic in 1st house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D6"), 1)) || truthy(eq(c("D8"), 1)) || truthy(eq(c("D12"), 1)) || truthy(eq(c("D13"), 1)))) ? (1) : (0))) },
  { disease: "Stroke", tradition: "Vedic", factor: "Ascendant lord afflicted by malefics", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D20"), r("A54:A67"), 0), match("Mars", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D20"), r("A54:A67"), 0), match("Saturn", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D20"), r("A54:A67"), 0), match("Rahu", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D20"), r("A54:A67"), 0), match("Ketu", r("B53:O53"), 0)), 1)), false)))) ? (1) : (0))) },
  { disease: "Diabetes / hypoglycemia", tradition: "Western", factor: "Venus in hard aspect to Saturn / Mars / Neptune", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("H57"), 1)) || truthy(eq(c("F57"), 1)) || truthy(eq(c("J57"), 1)))) ? (1) : (0))) },
  { disease: "Diabetes / hypoglycemia", tradition: "Western", factor: "Jupiter in hard aspect to Saturn / Neptune", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("H59"), 1)) || truthy(eq(c("J59"), 1)))) ? (1) : (0))) },
  { disease: "Diabetes / hypoglycemia", tradition: "Vedic", factor: "Jupiter in 6th, 8th or 12th", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D7"), 6)) || truthy(eq(c("D7"), 8)) || truthy(eq(c("D7"), 12)))) ? (1) : (0))) },
  { disease: "Diabetes / hypoglycemia", tradition: "Vedic", factor: "Venus in 6th, 8th or 12th", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D5"), 6)) || truthy(eq(c("D5"), 8)) || truthy(eq(c("D5"), 12)))) ? (1) : (0))) },
  { disease: "Diabetes / hypoglycemia", tradition: "Vedic", factor: "Venus or Jupiter with Rahu (conjunction)", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("L40"), "Conj")) || truthy(eq(c("L42"), "Conj")))) ? (1) : (0))) },
  { disease: "Diabetes / hypoglycemia", tradition: "Vedic", factor: "Malefic in Libra", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("B6"), "Libra")) || truthy(eq(c("B8"), "Libra")) || truthy(eq(c("B12"), "Libra")) || truthy(eq(c("B13"), "Libra")))) ? (1) : (0))) },
  { disease: "Diabetes / hypoglycemia", tradition: "Vedic", factor: "Jupiter in Capricorn or Venus in Virgo (debilitated)", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("B7"), "Capricorn")) || truthy(eq(c("B5"), "Virgo")))) ? (1) : (0))) },
  { disease: "Asthma", tradition: "Western", factor: "Mercury in hard aspect to Saturn / Neptune", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("H56"), 1)) || truthy(eq(c("J56"), 1)))) ? (1) : (0))) },
  { disease: "Asthma", tradition: "Western", factor: "Moon in hard aspect to Saturn", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("H55"), 1)) ? (1) : (0))) },
  { disease: "Asthma", tradition: "Western", factor: "Malefic in Gemini", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("B6"), "Gemini")) || truthy(eq(c("B8"), "Gemini")) || truthy(eq(c("B12"), "Gemini")) || truthy(eq(c("B13"), "Gemini")) || truthy(eq(c("B9"), "Gemini")) || truthy(eq(c("B10"), "Gemini")) || truthy(eq(c("B11"), "Gemini")))) ? (1) : (0))) },
  { disease: "Asthma", tradition: "Vedic", factor: "Malefic in 3rd or 4th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy((truthy(eq(c("D6"), 3)) || truthy(eq(c("D6"), 4)))) || truthy((truthy(eq(c("D8"), 3)) || truthy(eq(c("D8"), 4)))) || truthy((truthy(eq(c("D12"), 3)) || truthy(eq(c("D12"), 4)))) || truthy((truthy(eq(c("D13"), 3)) || truthy(eq(c("D13"), 4)))))) ? (1) : (0))) },
  { disease: "Asthma", tradition: "Vedic", factor: "3rd lord afflicted by malefics", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D22"), r("A54:A67"), 0), match("Mars", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D22"), r("A54:A67"), 0), match("Saturn", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D22"), r("A54:A67"), 0), match("Rahu", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D22"), r("A54:A67"), 0), match("Ketu", r("B53:O53"), 0)), 1)), false)))) ? (1) : (0))) },
  { disease: "Pneumonia / lung disease", tradition: "Western", factor: "Mercury in hard aspect to Mars / Saturn", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("F56"), 1)) || truthy(eq(c("H56"), 1)))) ? (1) : (0))) },
  { disease: "Pneumonia / lung disease", tradition: "Western", factor: "Mars or Saturn in Gemini / Cancer", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy((truthy(eq(c("B6"), "Gemini")) || truthy(eq(c("B6"), "Cancer")))) || truthy((truthy(eq(c("B8"), "Gemini")) || truthy(eq(c("B8"), "Cancer")))))) ? (1) : (0))) },
  { disease: "Pneumonia / lung disease", tradition: "Vedic", factor: "Moon afflicted by Saturn / Rahu", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("H55"), 1)) || truthy(eq(c("L55"), 1)))) ? (1) : (0))) },
  { disease: "Pneumonia / lung disease", tradition: "Vedic", factor: "Malefic in 4th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D6"), 4)) || truthy(eq(c("D8"), 4)) || truthy(eq(c("D12"), 4)) || truthy(eq(c("D13"), 4)))) ? (1) : (0))) },
  { disease: "Tuberculosis", tradition: "Vedic", factor: "Moon afflicted by BOTH Saturn and Mars (Rajayakshma)", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("H55"), 1)) && truthy(eq(c("F55"), 1)))) ? (1) : (0))) },
  { disease: "Tuberculosis", tradition: "Vedic", factor: "Moon in Cancer / Scorpio and afflicted", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy((truthy(eq(c("B3"), "Cancer")) || truthy(eq(c("B3"), "Scorpio")))) && truthy((truthy(eq(c("F55"), 1)) || truthy(eq(c("H55"), 1)) || truthy(eq(c("L55"), 1)) || truthy(eq(c("M55"), 1)))))) ? (1) : (0))) },
  { disease: "Tuberculosis", tradition: "Vedic", factor: "Saturn in 4th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("D8"), 4)) ? (1) : (0))) },
  { disease: "Tuberculosis", tradition: "Vedic", factor: "Sun in Cancer and Moon in Leo (exchange)", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("B2"), "Cancer")) && truthy(eq(c("B3"), "Leo")))) ? (1) : (0))) },
  { disease: "Tuberculosis", tradition: "Western", factor: "Mercury in hard aspect to Saturn", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("H56"), 1)) ? (1) : (0))) },
  { disease: "Emphysema / COPD", tradition: "Western", factor: "Saturn in Gemini or 3rd house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("B8"), "Gemini")) || truthy(eq(c("D8"), 3)))) ? (1) : (0))) },
  { disease: "Emphysema / COPD", tradition: "Western", factor: "Mercury in hard aspect to Saturn", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("H56"), 1)) ? (1) : (0))) },
  { disease: "Emphysema / COPD", tradition: "Vedic", factor: "Moon afflicted by Saturn", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("H55"), 1)) ? (1) : (0))) },
  { disease: "Arthritis / rheumatism", tradition: "Western", factor: "Saturn in hard aspect to Mars", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("F60"), 1)) ? (1) : (0))) },
  { disease: "Arthritis / rheumatism", tradition: "Western", factor: "Saturn in hard aspect to Sun or Moon", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("B60"), 1)) || truthy(eq(c("C60"), 1)))) ? (1) : (0))) },
  { disease: "Arthritis / rheumatism", tradition: "Western", factor: "Malefic in Capricorn", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("B6"), "Capricorn")) || truthy(eq(c("B8"), "Capricorn")) || truthy(eq(c("B12"), "Capricorn")) || truthy(eq(c("B13"), "Capricorn")) || truthy(eq(c("B9"), "Capricorn")) || truthy(eq(c("B10"), "Capricorn")) || truthy(eq(c("B11"), "Capricorn")))) ? (1) : (0))) },
  { disease: "Arthritis / rheumatism", tradition: "Vedic", factor: "Saturn in 6th or 10th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D8"), 6)) || truthy(eq(c("D8"), 10)))) ? (1) : (0))) },
  { disease: "Arthritis / rheumatism", tradition: "Vedic", factor: "6th lord afflicted by Saturn", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D25"), r("A54:A67"), 0), match("Saturn", r("B53:O53"), 0)), 1)), false)) ? (1) : (0))) },
  { disease: "Osteoporosis / bone disease", tradition: "Western", factor: "Saturn in hard aspect to Sun", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("B60"), 1)) ? (1) : (0))) },
  { disease: "Osteoporosis / bone disease", tradition: "Western", factor: "Saturn in hard aspect to Moon", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("C60"), 1)) ? (1) : (0))) },
  { disease: "Osteoporosis / bone disease", tradition: "Vedic", factor: "Weak Sun (Libra / Aquarius or 6/8/12)", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy((truthy(eq(c("B2"), "Libra")) || truthy(eq(c("B2"), "Aquarius")))) || truthy((truthy(eq(c("D2"), 6)) || truthy(eq(c("D2"), 8)) || truthy(eq(c("D2"), 12)))))) ? (1) : (0))) },
  { disease: "Osteoporosis / bone disease", tradition: "Vedic", factor: "Malefic in 10th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D6"), 10)) || truthy(eq(c("D8"), 10)) || truthy(eq(c("D12"), 10)) || truthy(eq(c("D13"), 10)))) ? (1) : (0))) },
  { disease: "Epilepsy", tradition: "Western", factor: "Moon in hard aspect to Uranus", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("I55"), 1)) ? (1) : (0))) },
  { disease: "Epilepsy", tradition: "Western", factor: "Mercury in hard aspect to Uranus / Mars", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("I56"), 1)) || truthy(eq(c("F56"), 1)))) ? (1) : (0))) },
  { disease: "Epilepsy", tradition: "Vedic", factor: "Moon afflicted by Rahu / Ketu", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("L55"), 1)) || truthy(eq(c("M55"), 1)))) ? (1) : (0))) },
  { disease: "Epilepsy", tradition: "Vedic", factor: "Moon in 8th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("D3"), 8)) ? (1) : (0))) },
  { disease: "Epilepsy", tradition: "Vedic", factor: "Mars or Rahu in 1st house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D6"), 1)) || truthy(eq(c("D12"), 1)))) ? (1) : (0))) },
  { disease: "Multiple sclerosis / Autoimmune", tradition: "Western", factor: "Mercury in hard aspect to Neptune / Uranus", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("J56"), 1)) || truthy(eq(c("I56"), 1)))) ? (1) : (0))) },
  { disease: "Multiple sclerosis / Autoimmune", tradition: "Western", factor: "Saturn in hard aspect to Neptune", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("J60"), 1)) ? (1) : (0))) },
  { disease: "Multiple sclerosis / Autoimmune", tradition: "Western", factor: "Malefic in Pisces", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("B6"), "Pisces")) || truthy(eq(c("B8"), "Pisces")) || truthy(eq(c("B12"), "Pisces")) || truthy(eq(c("B13"), "Pisces")) || truthy(eq(c("B9"), "Pisces")) || truthy(eq(c("B10"), "Pisces")) || truthy(eq(c("B11"), "Pisces")))) ? (1) : (0))) },
  { disease: "Multiple sclerosis / Autoimmune", tradition: "Vedic", factor: "Rahu or Ketu in 6th or 12th", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy((truthy(eq(c("D12"), 6)) || truthy(eq(c("D12"), 12)))) || truthy((truthy(eq(c("D13"), 6)) || truthy(eq(c("D13"), 12)))))) ? (1) : (0))) },
  { disease: "Multiple sclerosis / Autoimmune", tradition: "Vedic", factor: "Ascendant lord afflicted", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D20"), r("A54:A67"), 0), match("Mars", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D20"), r("A54:A67"), 0), match("Saturn", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D20"), r("A54:A67"), 0), match("Rahu", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D20"), r("A54:A67"), 0), match("Ketu", r("B53:O53"), 0)), 1)), false)))) ? (1) : (0))) },
  { disease: "Parkinson's", tradition: "Western", factor: "Saturn in hard aspect to Uranus", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("I60"), 1)) ? (1) : (0))) },
  { disease: "Parkinson's", tradition: "Western", factor: "Saturn in hard aspect to Mercury", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("D60"), 1)) ? (1) : (0))) },
  { disease: "Parkinson's", tradition: "Western", factor: "Neptune in hard aspect to Mercury", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("D62"), 1)) ? (1) : (0))) },
  { disease: "Parkinson's", tradition: "Vedic", factor: "Saturn in 1st or 8th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D8"), 1)) || truthy(eq(c("D8"), 8)))) ? (1) : (0))) },
  { disease: "Alzheimer's / senility", tradition: "Western", factor: "Mercury in hard aspect to Neptune", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("J56"), 1)) ? (1) : (0))) },
  { disease: "Alzheimer's / senility", tradition: "Western", factor: "Mercury in hard aspect to Saturn", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("H56"), 1)) ? (1) : (0))) },
  { disease: "Alzheimer's / senility", tradition: "Vedic", factor: "Moon afflicted by Saturn / Rahu", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("H55"), 1)) || truthy(eq(c("L55"), 1)))) ? (1) : (0))) },
  { disease: "Alzheimer's / senility", tradition: "Vedic", factor: "5th lord afflicted (intellect)", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D24"), r("A54:A67"), 0), match("Mars", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D24"), r("A54:A67"), 0), match("Saturn", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D24"), r("A54:A67"), 0), match("Rahu", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D24"), r("A54:A67"), 0), match("Ketu", r("B53:O53"), 0)), 1)), false)))) ? (1) : (0))) },
  { disease: "Allergies", tradition: "Western", factor: "Neptune in hard aspect to Mercury or Moon", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D62"), 1)) || truthy(eq(c("C62"), 1)))) ? (1) : (0))) },
  { disease: "Allergies", tradition: "Western", factor: "Malefic in Virgo or Pisces", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy((truthy(eq(c("B6"), "Virgo")) || truthy(eq(c("B6"), "Pisces")))) || truthy((truthy(eq(c("B8"), "Virgo")) || truthy(eq(c("B8"), "Pisces")))) || truthy((truthy(eq(c("B12"), "Virgo")) || truthy(eq(c("B12"), "Pisces")))) || truthy((truthy(eq(c("B13"), "Virgo")) || truthy(eq(c("B13"), "Pisces")))) || truthy((truthy(eq(c("B9"), "Virgo")) || truthy(eq(c("B9"), "Pisces")))) || truthy((truthy(eq(c("B10"), "Virgo")) || truthy(eq(c("B10"), "Pisces")))) || truthy((truthy(eq(c("B11"), "Virgo")) || truthy(eq(c("B11"), "Pisces")))))) ? (1) : (0))) },
  { disease: "Allergies", tradition: "Vedic", factor: "Rahu afflicting Moon or Mercury", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("C64"), 1)) || truthy(eq(c("D64"), 1)))) ? (1) : (0))) },
  { disease: "Allergies", tradition: "Vedic", factor: "Malefic in 6th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D6"), 6)) || truthy(eq(c("D8"), 6)) || truthy(eq(c("D12"), 6)) || truthy(eq(c("D13"), 6)))) ? (1) : (0))) },
  { disease: "AIDS / immune deficiency", tradition: "Western", factor: "Venus in hard aspect to Neptune / Pluto", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("J57"), 1)) || truthy(eq(c("K57"), 1)))) ? (1) : (0))) },
  { disease: "AIDS / immune deficiency", tradition: "Western", factor: "Malefic in Scorpio or Pisces", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy((truthy(eq(c("B6"), "Scorpio")) || truthy(eq(c("B6"), "Pisces")))) || truthy((truthy(eq(c("B8"), "Scorpio")) || truthy(eq(c("B8"), "Pisces")))) || truthy((truthy(eq(c("B12"), "Scorpio")) || truthy(eq(c("B12"), "Pisces")))) || truthy((truthy(eq(c("B13"), "Scorpio")) || truthy(eq(c("B13"), "Pisces")))) || truthy((truthy(eq(c("B9"), "Scorpio")) || truthy(eq(c("B9"), "Pisces")))) || truthy((truthy(eq(c("B10"), "Scorpio")) || truthy(eq(c("B10"), "Pisces")))) || truthy((truthy(eq(c("B11"), "Scorpio")) || truthy(eq(c("B11"), "Pisces")))))) ? (1) : (0))) },
  { disease: "AIDS / immune deficiency", tradition: "Vedic", factor: "Rahu in 6th, 8th or 12th", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D12"), 6)) || truthy(eq(c("D12"), 8)) || truthy(eq(c("D12"), 12)))) ? (1) : (0))) },
  { disease: "AIDS / immune deficiency", tradition: "Vedic", factor: "Malefic in 8th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D6"), 8)) || truthy(eq(c("D8"), 8)) || truthy(eq(c("D12"), 8)) || truthy(eq(c("D13"), 8)))) ? (1) : (0))) },
  { disease: "AIDS / immune deficiency", tradition: "Vedic", factor: "6th lord afflicted", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D25"), r("A54:A67"), 0), match("Mars", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D25"), r("A54:A67"), 0), match("Saturn", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D25"), r("A54:A67"), 0), match("Rahu", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D25"), r("A54:A67"), 0), match("Ketu", r("B53:O53"), 0)), 1)), false)))) ? (1) : (0))) },
  { disease: "STD / Sexually transmitted", tradition: "Western", factor: "Venus in hard aspect to Mars / Pluto", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("F57"), 1)) || truthy(eq(c("K57"), 1)))) ? (1) : (0))) },
  { disease: "STD / Sexually transmitted", tradition: "Western", factor: "Malefic in Scorpio", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("B6"), "Scorpio")) || truthy(eq(c("B8"), "Scorpio")) || truthy(eq(c("B12"), "Scorpio")) || truthy(eq(c("B13"), "Scorpio")) || truthy(eq(c("B9"), "Scorpio")) || truthy(eq(c("B10"), "Scorpio")) || truthy(eq(c("B11"), "Scorpio")))) ? (1) : (0))) },
  { disease: "STD / Sexually transmitted", tradition: "Vedic", factor: "Venus afflicted by Rahu", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("L57"), 1)) ? (1) : (0))) },
  { disease: "STD / Sexually transmitted", tradition: "Vedic", factor: "Malefic in 7th or 8th", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy((truthy(eq(c("D6"), 7)) || truthy(eq(c("D6"), 8)))) || truthy((truthy(eq(c("D8"), 7)) || truthy(eq(c("D8"), 8)))) || truthy((truthy(eq(c("D12"), 7)) || truthy(eq(c("D12"), 8)))) || truthy((truthy(eq(c("D13"), 7)) || truthy(eq(c("D13"), 8)))))) ? (1) : (0))) },
  { disease: "STD / Sexually transmitted", tradition: "Vedic", factor: "7th lord afflicted", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D26"), r("A54:A67"), 0), match("Mars", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D26"), r("A54:A67"), 0), match("Saturn", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D26"), r("A54:A67"), 0), match("Rahu", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D26"), r("A54:A67"), 0), match("Ketu", r("B53:O53"), 0)), 1)), false)))) ? (1) : (0))) },
  { disease: "Kidney problems", tradition: "Western", factor: "Venus in hard aspect to Saturn / Mars", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("H57"), 1)) || truthy(eq(c("F57"), 1)))) ? (1) : (0))) },
  { disease: "Kidney problems", tradition: "Western", factor: "Malefic in Libra", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("B6"), "Libra")) || truthy(eq(c("B8"), "Libra")) || truthy(eq(c("B12"), "Libra")) || truthy(eq(c("B13"), "Libra")) || truthy(eq(c("B9"), "Libra")) || truthy(eq(c("B10"), "Libra")) || truthy(eq(c("B11"), "Libra")))) ? (1) : (0))) },
  { disease: "Kidney problems", tradition: "Vedic", factor: "Malefic in 7th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D6"), 7)) || truthy(eq(c("D8"), 7)) || truthy(eq(c("D12"), 7)) || truthy(eq(c("D13"), 7)))) ? (1) : (0))) },
  { disease: "Kidney problems", tradition: "Vedic", factor: "Venus in 6th, 8th or 12th", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D5"), 6)) || truthy(eq(c("D5"), 8)) || truthy(eq(c("D5"), 12)))) ? (1) : (0))) },
  { disease: "Liver / Pancreas / Spleen", tradition: "Western", factor: "Jupiter in hard aspect to Saturn / Neptune", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("H59"), 1)) || truthy(eq(c("J59"), 1)))) ? (1) : (0))) },
  { disease: "Liver / Pancreas / Spleen", tradition: "Western", factor: "Malefic in Sagittarius", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("B6"), "Sagittarius")) || truthy(eq(c("B8"), "Sagittarius")) || truthy(eq(c("B12"), "Sagittarius")) || truthy(eq(c("B13"), "Sagittarius")) || truthy(eq(c("B9"), "Sagittarius")) || truthy(eq(c("B10"), "Sagittarius")) || truthy(eq(c("B11"), "Sagittarius")))) ? (1) : (0))) },
  { disease: "Liver / Pancreas / Spleen", tradition: "Vedic", factor: "Jupiter conjunct Rahu (Guru-Chandala)", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("L42"), "Conj")) ? (1) : (0))) },
  { disease: "Liver / Pancreas / Spleen", tradition: "Vedic", factor: "Jupiter in 6th, 8th or 12th", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D7"), 6)) || truthy(eq(c("D7"), 8)) || truthy(eq(c("D7"), 12)))) ? (1) : (0))) },
  { disease: "Liver / Pancreas / Spleen", tradition: "Vedic", factor: "5th lord afflicted", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D24"), r("A54:A67"), 0), match("Mars", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D24"), r("A54:A67"), 0), match("Saturn", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D24"), r("A54:A67"), 0), match("Rahu", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D24"), r("A54:A67"), 0), match("Ketu", r("B53:O53"), 0)), 1)), false)))) ? (1) : (0))) },
  { disease: "Gastrointestinal / Bowel", tradition: "Western", factor: "Moon in hard aspect to Mars / Saturn", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("F55"), 1)) || truthy(eq(c("H55"), 1)))) ? (1) : (0))) },
  { disease: "Gastrointestinal / Bowel", tradition: "Western", factor: "Mercury in hard aspect to Mars", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("F56"), 1)) ? (1) : (0))) },
  { disease: "Gastrointestinal / Bowel", tradition: "Western", factor: "Malefic in Virgo or Cancer", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy((truthy(eq(c("B6"), "Virgo")) || truthy(eq(c("B6"), "Cancer")))) || truthy((truthy(eq(c("B8"), "Virgo")) || truthy(eq(c("B8"), "Cancer")))) || truthy((truthy(eq(c("B12"), "Virgo")) || truthy(eq(c("B12"), "Cancer")))) || truthy((truthy(eq(c("B13"), "Virgo")) || truthy(eq(c("B13"), "Cancer")))) || truthy((truthy(eq(c("B9"), "Virgo")) || truthy(eq(c("B9"), "Cancer")))) || truthy((truthy(eq(c("B10"), "Virgo")) || truthy(eq(c("B10"), "Cancer")))) || truthy((truthy(eq(c("B11"), "Virgo")) || truthy(eq(c("B11"), "Cancer")))))) ? (1) : (0))) },
  { disease: "Gastrointestinal / Bowel", tradition: "Vedic", factor: "Mars or Saturn in 6th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D6"), 6)) || truthy(eq(c("D8"), 6)))) ? (1) : (0))) },
  { disease: "Gastrointestinal / Bowel", tradition: "Vedic", factor: "Malefic in 5th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D6"), 5)) || truthy(eq(c("D8"), 5)) || truthy(eq(c("D12"), 5)) || truthy(eq(c("D13"), 5)))) ? (1) : (0))) },
  { disease: "Eye problems", tradition: "Western", factor: "Sun in hard aspect to Mars / Saturn", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("F54"), 1)) || truthy(eq(c("H54"), 1)))) ? (1) : (0))) },
  { disease: "Eye problems", tradition: "Western", factor: "Moon in hard aspect to Mars / Saturn", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("F55"), 1)) || truthy(eq(c("H55"), 1)))) ? (1) : (0))) },
  { disease: "Eye problems", tradition: "Vedic", factor: "Malefic in 2nd or 12th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy((truthy(eq(c("D6"), 2)) || truthy(eq(c("D6"), 12)))) || truthy((truthy(eq(c("D8"), 2)) || truthy(eq(c("D8"), 12)))) || truthy((truthy(eq(c("D12"), 2)) || truthy(eq(c("D12"), 12)))) || truthy((truthy(eq(c("D13"), 2)) || truthy(eq(c("D13"), 12)))))) ? (1) : (0))) },
  { disease: "Eye problems", tradition: "Vedic", factor: "Sun or Moon in 6th, 8th or 12th", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy((truthy(eq(c("D2"), 6)) || truthy(eq(c("D2"), 8)) || truthy(eq(c("D2"), 12)))) || truthy((truthy(eq(c("D3"), 6)) || truthy(eq(c("D3"), 8)) || truthy(eq(c("D3"), 12)))))) ? (1) : (0))) },
  { disease: "Eye problems", tradition: "Vedic", factor: "2nd lord afflicted", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D21"), r("A54:A67"), 0), match("Mars", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D21"), r("A54:A67"), 0), match("Saturn", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D21"), r("A54:A67"), 0), match("Rahu", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D21"), r("A54:A67"), 0), match("Ketu", r("B53:O53"), 0)), 1)), false)))) ? (1) : (0))) },
  { disease: "Ear / hearing problems", tradition: "Western", factor: "Mercury in hard aspect to Saturn", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("H56"), 1)) ? (1) : (0))) },
  { disease: "Ear / hearing problems", tradition: "Vedic", factor: "Malefic in 3rd or 11th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy((truthy(eq(c("D6"), 3)) || truthy(eq(c("D6"), 11)))) || truthy((truthy(eq(c("D8"), 3)) || truthy(eq(c("D8"), 11)))) || truthy((truthy(eq(c("D12"), 3)) || truthy(eq(c("D12"), 11)))) || truthy((truthy(eq(c("D13"), 3)) || truthy(eq(c("D13"), 11)))))) ? (1) : (0))) },
  { disease: "Ear / hearing problems", tradition: "Vedic", factor: "Jupiter afflicted by Saturn / Rahu", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("H59"), 1)) || truthy(eq(c("L59"), 1)))) ? (1) : (0))) },
  { disease: "Ear / hearing problems", tradition: "Vedic", factor: "3rd lord afflicted", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D22"), r("A54:A67"), 0), match("Mars", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D22"), r("A54:A67"), 0), match("Saturn", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D22"), r("A54:A67"), 0), match("Rahu", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D22"), r("A54:A67"), 0), match("Ketu", r("B53:O53"), 0)), 1)), false)))) ? (1) : (0))) },
  { disease: "Skin disease", tradition: "Western", factor: "Venus in hard aspect to Saturn", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("H57"), 1)) ? (1) : (0))) },
  { disease: "Skin disease", tradition: "Western", factor: "Malefic in Capricorn", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("B6"), "Capricorn")) || truthy(eq(c("B8"), "Capricorn")) || truthy(eq(c("B12"), "Capricorn")) || truthy(eq(c("B13"), "Capricorn")) || truthy(eq(c("B9"), "Capricorn")) || truthy(eq(c("B10"), "Capricorn")) || truthy(eq(c("B11"), "Capricorn")))) ? (1) : (0))) },
  { disease: "Skin disease", tradition: "Vedic", factor: "Mercury afflicted by Saturn / Rahu / Mars", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("H56"), 1)) || truthy(eq(c("L56"), 1)) || truthy(eq(c("F56"), 1)))) ? (1) : (0))) },
  { disease: "Skin disease", tradition: "Vedic", factor: "Mars in 6th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("D6"), 6)) ? (1) : (0))) },
  { disease: "Skin disease", tradition: "Vedic", factor: "Saturn or Rahu in 1st house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D8"), 1)) || truthy(eq(c("D12"), 1)))) ? (1) : (0))) },
  { disease: "Brain / headaches", tradition: "Western", factor: "Mars in hard aspect to Sun", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("B58"), 1)) ? (1) : (0))) },
  { disease: "Brain / headaches", tradition: "Western", factor: "Uranus in hard aspect to Sun / Moon / Mars", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("B61"), 1)) || truthy(eq(c("C61"), 1)) || truthy(eq(c("F61"), 1)))) ? (1) : (0))) },
  { disease: "Brain / headaches", tradition: "Western", factor: "Malefic in Aries", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("B6"), "Aries")) || truthy(eq(c("B8"), "Aries")) || truthy(eq(c("B12"), "Aries")) || truthy(eq(c("B13"), "Aries")) || truthy(eq(c("B9"), "Aries")) || truthy(eq(c("B10"), "Aries")) || truthy(eq(c("B11"), "Aries")))) ? (1) : (0))) },
  { disease: "Brain / headaches", tradition: "Vedic", factor: "Malefic in 1st house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D6"), 1)) || truthy(eq(c("D8"), 1)) || truthy(eq(c("D12"), 1)) || truthy(eq(c("D13"), 1)))) ? (1) : (0))) },
  { disease: "Brain / headaches", tradition: "Vedic", factor: "Ascendant lord afflicted", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D20"), r("A54:A67"), 0), match("Mars", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D20"), r("A54:A67"), 0), match("Saturn", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D20"), r("A54:A67"), 0), match("Rahu", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D20"), r("A54:A67"), 0), match("Ketu", r("B53:O53"), 0)), 1)), false)))) ? (1) : (0))) },
  { disease: "Accident / injury", tradition: "Western", factor: "Mars in hard aspect to Uranus", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("I58"), 1)) ? (1) : (0))) },
  { disease: "Accident / injury", tradition: "Western", factor: "Mars in hard aspect to Ascendant", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("N58"), 1)) ? (1) : (0))) },
  { disease: "Accident / injury", tradition: "Vedic", factor: "Mars in 1st or 8th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D6"), 1)) || truthy(eq(c("D6"), 8)))) ? (1) : (0))) },
  { disease: "Accident / injury", tradition: "Vedic", factor: "Mars afflicted by Saturn / Rahu", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("H58"), 1)) || truthy(eq(c("L58"), 1)))) ? (1) : (0))) },
  { disease: "Accident / injury", tradition: "Vedic", factor: "8th lord afflicted by Mars", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D27"), r("A54:A67"), 0), match("Mars", r("B53:O53"), 0)), 1)), false)) ? (1) : (0))) },
  { disease: "Surgery", tradition: "Western", factor: "Mars in hard aspect to Pluto", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("K58"), 1)) ? (1) : (0))) },
  { disease: "Surgery", tradition: "Western", factor: "Mars in hard aspect to Ascendant", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("N58"), 1)) ? (1) : (0))) },
  { disease: "Surgery", tradition: "Vedic", factor: "Mars or Ketu in 6th or 8th", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy((truthy(eq(c("D6"), 6)) || truthy(eq(c("D6"), 8)))) || truthy((truthy(eq(c("D13"), 6)) || truthy(eq(c("D13"), 8)))))) ? (1) : (0))) },
  { disease: "Surgery", tradition: "Vedic", factor: "Mars conjunct Ketu", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("M41"), "Conj")) ? (1) : (0))) },
  { disease: "Paralysis", tradition: "Western", factor: "Saturn in hard aspect to Uranus / Neptune", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("I60"), 1)) || truthy(eq(c("J60"), 1)))) ? (1) : (0))) },
  { disease: "Paralysis", tradition: "Western", factor: "Saturn in hard aspect to Mercury", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("D60"), 1)) ? (1) : (0))) },
  { disease: "Paralysis", tradition: "Vedic", factor: "Saturn in 1st or 8th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D8"), 1)) || truthy(eq(c("D8"), 8)))) ? (1) : (0))) },
  { disease: "Paralysis", tradition: "Vedic", factor: "Saturn afflicted by Rahu", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("L60"), 1)) ? (1) : (0))) },
  { disease: "Depression", tradition: "Western", factor: "Moon in hard aspect to Saturn", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("H55"), 1)) ? (1) : (0))) },
  { disease: "Depression", tradition: "Western", factor: "Sun in hard aspect to Saturn", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("H54"), 1)) ? (1) : (0))) },
  { disease: "Depression", tradition: "Western", factor: "Moon in hard aspect to Neptune", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("J55"), 1)) ? (1) : (0))) },
  { disease: "Depression", tradition: "Vedic", factor: "Moon in Capricorn or Scorpio", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("B3"), "Capricorn")) || truthy(eq(c("B3"), "Scorpio")))) ? (1) : (0))) },
  { disease: "Depression", tradition: "Vedic", factor: "Moon in 6th, 8th or 12th", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D3"), 6)) || truthy(eq(c("D3"), 8)) || truthy(eq(c("D3"), 12)))) ? (1) : (0))) },
  { disease: "Depression", tradition: "Vedic", factor: "Malefic in 4th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D6"), 4)) || truthy(eq(c("D8"), 4)) || truthy(eq(c("D12"), 4)) || truthy(eq(c("D13"), 4)))) ? (1) : (0))) },
  { disease: "Bipolar disorder", tradition: "Western", factor: "Moon in hard aspect to Uranus", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("I55"), 1)) ? (1) : (0))) },
  { disease: "Bipolar disorder", tradition: "Western", factor: "Moon in hard aspect to Mars", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("F55"), 1)) ? (1) : (0))) },
  { disease: "Bipolar disorder", tradition: "Western", factor: "Mercury in hard aspect to Uranus / Neptune", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("I56"), 1)) || truthy(eq(c("J56"), 1)))) ? (1) : (0))) },
  { disease: "Bipolar disorder", tradition: "Vedic", factor: "Moon afflicted by Rahu", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("L55"), 1)) ? (1) : (0))) },
  { disease: "Bipolar disorder", tradition: "Vedic", factor: "Moon in 6th, 8th or 12th", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D3"), 6)) || truthy(eq(c("D3"), 8)) || truthy(eq(c("D3"), 12)))) ? (1) : (0))) },
  { disease: "Schizophrenia / psychosis", tradition: "Western", factor: "Neptune in hard aspect to Moon or Mercury", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("C62"), 1)) || truthy(eq(c("D62"), 1)))) ? (1) : (0))) },
  { disease: "Schizophrenia / psychosis", tradition: "Vedic", factor: "Moon afflicted by Rahu / Saturn", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("L55"), 1)) || truthy(eq(c("H55"), 1)))) ? (1) : (0))) },
  { disease: "Schizophrenia / psychosis", tradition: "Vedic", factor: "Mercury afflicted by Rahu / Saturn", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("L56"), 1)) || truthy(eq(c("H56"), 1)))) ? (1) : (0))) },
  { disease: "Schizophrenia / psychosis", tradition: "Vedic", factor: "Unmada: Mars in 1st/5th/7th with afflicted Moon", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy((truthy(eq(c("D6"), 1)) || truthy(eq(c("D6"), 5)) || truthy(eq(c("D6"), 7)))) && truthy((truthy(eq(c("F55"), 1)) || truthy(eq(c("H55"), 1)) || truthy(eq(c("L55"), 1)) || truthy(eq(c("M55"), 1)))))) ? (1) : (0))) },
  { disease: "Schizophrenia / psychosis", tradition: "Vedic", factor: "Malefic in 5th or 12th", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy((truthy(eq(c("D6"), 5)) || truthy(eq(c("D6"), 12)))) || truthy((truthy(eq(c("D8"), 5)) || truthy(eq(c("D8"), 12)))) || truthy((truthy(eq(c("D12"), 5)) || truthy(eq(c("D12"), 12)))) || truthy((truthy(eq(c("D13"), 5)) || truthy(eq(c("D13"), 12)))))) ? (1) : (0))) },
  { disease: "Anxiety / phobias", tradition: "Western", factor: "Mercury in hard aspect to Uranus / Neptune", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("I56"), 1)) || truthy(eq(c("J56"), 1)))) ? (1) : (0))) },
  { disease: "Anxiety / phobias", tradition: "Western", factor: "Moon in hard aspect to Saturn", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("H55"), 1)) ? (1) : (0))) },
  { disease: "Anxiety / phobias", tradition: "Vedic", factor: "Moon afflicted by Rahu", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("L55"), 1)) ? (1) : (0))) },
  { disease: "Anxiety / phobias", tradition: "Vedic", factor: "Malefic in 4th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D6"), 4)) || truthy(eq(c("D8"), 4)) || truthy(eq(c("D12"), 4)) || truthy(eq(c("D13"), 4)))) ? (1) : (0))) },
  { disease: "Alcohol abuse", tradition: "Western", factor: "Neptune in hard aspect to Moon / Venus / Jupiter", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("C62"), 1)) || truthy(eq(c("E62"), 1)) || truthy(eq(c("G62"), 1)))) ? (1) : (0))) },
  { disease: "Alcohol abuse", tradition: "Western", factor: "Neptune in 1st or 12th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D10"), 1)) || truthy(eq(c("D10"), 12)))) ? (1) : (0))) },
  { disease: "Alcohol abuse", tradition: "Vedic", factor: "Moon conjunct Rahu", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("L38"), "Conj")) ? (1) : (0))) },
  { disease: "Alcohol abuse", tradition: "Vedic", factor: "Venus afflicted by Rahu", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("L57"), 1)) ? (1) : (0))) },
  { disease: "Alcohol abuse", tradition: "Vedic", factor: "Malefic in 2nd or 12th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy((truthy(eq(c("D6"), 2)) || truthy(eq(c("D6"), 12)))) || truthy((truthy(eq(c("D8"), 2)) || truthy(eq(c("D8"), 12)))) || truthy((truthy(eq(c("D12"), 2)) || truthy(eq(c("D12"), 12)))) || truthy((truthy(eq(c("D13"), 2)) || truthy(eq(c("D13"), 12)))))) ? (1) : (0))) },
  { disease: "Drug abuse / addictions", tradition: "Western", factor: "Neptune in hard aspect to Sun / Moon / Mercury", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("B62"), 1)) || truthy(eq(c("C62"), 1)) || truthy(eq(c("D62"), 1)))) ? (1) : (0))) },
  { disease: "Drug abuse / addictions", tradition: "Western", factor: "Neptune in hard aspect to Mars", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("F62"), 1)) ? (1) : (0))) },
  { disease: "Drug abuse / addictions", tradition: "Vedic", factor: "Rahu afflicting Moon or Ascendant", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("C64"), 1)) || truthy(eq(c("N64"), 1)))) ? (1) : (0))) },
  { disease: "Drug abuse / addictions", tradition: "Vedic", factor: "Rahu in 2nd or 12th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D12"), 2)) || truthy(eq(c("D12"), 12)))) ? (1) : (0))) },
  { disease: "Drug abuse / addictions", tradition: "Vedic", factor: "Malefic in Pisces", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("B6"), "Pisces")) || truthy(eq(c("B8"), "Pisces")) || truthy(eq(c("B12"), "Pisces")) || truthy(eq(c("B13"), "Pisces")))) ? (1) : (0))) },
  { disease: "Eating disorder", tradition: "Western", factor: "Moon in hard aspect to Saturn / Neptune", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("H55"), 1)) || truthy(eq(c("J55"), 1)))) ? (1) : (0))) },
  { disease: "Eating disorder", tradition: "Western", factor: "Moon in Virgo or Capricorn", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("B3"), "Virgo")) || truthy(eq(c("B3"), "Capricorn")))) ? (1) : (0))) },
  { disease: "Eating disorder", tradition: "Vedic", factor: "Malefic in 2nd house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D6"), 2)) || truthy(eq(c("D8"), 2)) || truthy(eq(c("D12"), 2)) || truthy(eq(c("D13"), 2)))) ? (1) : (0))) },
  { disease: "Eating disorder", tradition: "Vedic", factor: "Moon in 6th, 8th or 12th", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D3"), 6)) || truthy(eq(c("D3"), 8)) || truthy(eq(c("D3"), 12)))) ? (1) : (0))) },
  { disease: "ADHD / ADD / Dyslexia", tradition: "Western", factor: "Mercury in hard aspect to Uranus", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy(eq(c("I56"), 1)) ? (1) : (0))) },
  { disease: "ADHD / ADD / Dyslexia", tradition: "Vedic", factor: "Mercury afflicted by Mars / Rahu / Saturn", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("F56"), 1)) || truthy(eq(c("L56"), 1)) || truthy(eq(c("H56"), 1)))) ? (1) : (0))) },
  { disease: "ADHD / ADD / Dyslexia", tradition: "Vedic", factor: "Malefic in 3rd house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D6"), 3)) || truthy(eq(c("D8"), 3)) || truthy(eq(c("D12"), 3)) || truthy(eq(c("D13"), 3)))) ? (1) : (0))) },
  { disease: "ADHD / ADD / Dyslexia", tradition: "Vedic", factor: "5th lord afflicted", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D24"), r("A54:A67"), 0), match("Mars", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D24"), r("A54:A67"), 0), match("Saturn", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D24"), r("A54:A67"), 0), match("Rahu", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D24"), r("A54:A67"), 0), match("Ketu", r("B53:O53"), 0)), 1)), false)))) ? (1) : (0))) },
  { disease: "Sleep disorders", tradition: "Western", factor: "Moon in hard aspect to Uranus / Mars", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("I55"), 1)) || truthy(eq(c("F55"), 1)))) ? (1) : (0))) },
  { disease: "Sleep disorders", tradition: "Vedic", factor: "Malefic in 12th house", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(eq(c("D6"), 12)) || truthy(eq(c("D8"), 12)) || truthy(eq(c("D12"), 12)) || truthy(eq(c("D13"), 12)))) ? (1) : (0))) },
  { disease: "Sleep disorders", tradition: "Vedic", factor: "12th lord afflicted", test: ({ c, r, eq, truthy, iferror, index, match }) => truthy((truthy((truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D31"), r("A54:A67"), 0), match("Mars", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D31"), r("A54:A67"), 0), match("Saturn", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D31"), r("A54:A67"), 0), match("Rahu", r("B53:O53"), 0)), 1)), false)) || truthy(iferror(() => (eq(index(r("B54:O67"), match(c("D31"), r("A54:A67"), 0), match("Ketu", r("B53:O53"), 0)), 1)), false)))) ? (1) : (0))) },
];

export const DISEASE_REFERENCE = [
 {
  "disease": "Cancer (malignancy)",
  "western": "Pluto/Neptune afflicting Moon, Sun or 6th/8th rulers; Moon square/opposite Saturn & Pluto; heavy Scorpio/Cancer emphasis",
  "vedic": "Rahu with 6th/8th lord; Saturn+Mars+Rahu afflicting Moon or Lagna lord; afflicted 6th, 8th & 12th; Moon in Cancer/Scorpio aspected by malefics",
  "planets": "Pluto, Saturn, Rahu, Mars, Moon",
  "signs": "Cancer, Scorpio, Capricorn",
  "houses": "6, 8, 12"
 },
 {
  "disease": "Heart disease / heart attack",
  "western": "Sun or Leo afflicted by Saturn/Mars/Uranus; Saturn in Leo or square Sun; afflicted 5th (Western) house",
  "vedic": "Sun afflicted by Saturn/Rahu; malefics in 4th or 5th; 4th lord with 6th/8th lord; weak Sun in Libra/with Saturn",
  "planets": "Sun, Saturn, Mars, Uranus",
  "signs": "Leo, Aquarius",
  "houses": "4, 5, 6"
 },
 {
  "disease": "High blood pressure",
  "western": "Mars–Jupiter or Mars–Sun hard aspects; afflictions in Leo/Aquarius; Uranus–Sun",
  "vedic": "Mars + Sun affliction; Mars in 4th/5th; Mars aspecting Sun/Moon; afflicted Leo",
  "planets": "Mars, Sun, Jupiter",
  "signs": "Leo, Aquarius, Aries",
  "houses": "4, 5, 6"
 },
 {
  "disease": "Stroke",
  "western": "Mars/Uranus afflicting Aries or 1st house; Saturn–Mars hard aspect involving Sun/Moon; afflicted Aries–Libra axis",
  "vedic": "Mars & Saturn in 1st or afflicting Lagna lord; Rahu in Lagna with afflicted Moon; malefics in Aries",
  "planets": "Mars, Saturn, Uranus",
  "signs": "Aries, Leo, Aquarius",
  "houses": "1, 6, 8"
 },
 {
  "disease": "Diabetes / hypoglycemia",
  "western": "Afflicted Venus and/or Jupiter (sugar metabolism); Jupiter in Libra/Venus in Sagittarius afflicted; Libra–Sagittarius emphasis",
  "vedic": "Venus/Jupiter afflicted in 6th or 8th; Jupiter in 6th/8th/12th; Venus with Saturn/Rahu; afflicted Libra (Prameha yoga)",
  "planets": "Venus, Jupiter, Saturn",
  "signs": "Libra, Sagittarius, Leo, Virgo",
  "houses": "6, 7, 8"
 },
 {
  "disease": "Asthma",
  "western": "Mercury afflicted by Saturn/Neptune; Gemini/Sagittarius emphasis; afflicted 3rd house",
  "vedic": "Mercury & Moon afflicted in 3rd/4th; Saturn in 4th; Gemini/Cancer afflicted; Moon–Saturn conjunction",
  "planets": "Mercury, Saturn, Moon, Neptune",
  "signs": "Gemini, Sagittarius, Cancer",
  "houses": "3, 4, 6"
 },
 {
  "disease": "Pneumonia / lung disease",
  "western": "Mercury/Moon afflicted in Gemini or 3rd; Mars in Gemini (inflammation)",
  "vedic": "Moon with Saturn/Rahu in 4th; afflicted Mercury; malefics in 3rd/4th",
  "planets": "Mercury, Moon, Mars, Saturn",
  "signs": "Gemini, Cancer",
  "houses": "3, 4"
 },
 {
  "disease": "Tuberculosis",
  "western": "Saturn afflicting Moon/Mercury in Gemini/Cancer; Neptune involvement",
  "vedic": "Moon in Cancer/afflicted by Saturn & Mars (Rajayakshma yoga); Sun & Moon in each other's sign afflicted",
  "planets": "Moon, Saturn, Mars, Mercury",
  "signs": "Gemini, Cancer, Pisces",
  "houses": "4, 6, 8"
 },
 {
  "disease": "Emphysema / COPD",
  "western": "Saturn in/afflicting Gemini; Mercury–Saturn hard aspects",
  "vedic": "Saturn in 3rd/4th, Moon–Saturn; afflicted Mercury",
  "planets": "Saturn, Mercury",
  "signs": "Gemini",
  "houses": "3, 4"
 },
 {
  "disease": "Arthritis / rheumatism",
  "western": "Saturn afflicted (esp. in Capricorn, Cancer, or hard to Sun/Moon); Saturn–Mars (inflammatory joints)",
  "vedic": "Saturn in 6th or aspecting 6th; Saturn–Mars combination; vata imbalance (Saturn, Rahu)",
  "planets": "Saturn, Mars",
  "signs": "Capricorn, Aquarius, Cancer",
  "houses": "6, 10"
 },
 {
  "disease": "Osteoporosis / bone disease",
  "western": "Saturn afflicted; Capricorn emphasis; Saturn–Moon (calcium)",
  "vedic": "Weak Sun (bones) and Saturn affliction; afflicted 10th",
  "planets": "Saturn, Sun",
  "signs": "Capricorn",
  "houses": "10, 6"
 },
 {
  "disease": "Epilepsy",
  "western": "Uranus/Mars afflicting Moon & Mercury; Moon–Uranus hard aspects; afflicted Aries",
  "vedic": "Moon & Mercury afflicted by Rahu/Saturn/Mars (Apasmara yoga); Moon in 8th with malefics",
  "planets": "Uranus, Moon, Mercury, Mars",
  "signs": "Aries, Aquarius, Gemini",
  "houses": "1, 6, 8"
 },
 {
  "disease": "Multiple sclerosis / Autoimmune",
  "western": "Neptune/Uranus afflicting Mercury; Saturn–Neptune; mutable signs (Pisces) emphasis",
  "vedic": "Mercury & Saturn afflicted; Rahu–Ketu axis on 6/12; afflicted Lagna lord",
  "planets": "Neptune, Uranus, Saturn, Mercury",
  "signs": "Pisces, Virgo, Aquarius",
  "houses": "6, 12"
 },
 {
  "disease": "Parkinson's",
  "western": "Saturn–Uranus or Saturn–Mercury hard aspects; Neptune affecting nervous system",
  "vedic": "Saturn afflicting Mercury & Moon; Saturn in Lagna/8th",
  "planets": "Saturn, Mercury, Uranus",
  "signs": "Gemini, Virgo, Aquarius",
  "houses": "1, 6, 8"
 },
 {
  "disease": "Alzheimer's / senility",
  "western": "Neptune/Saturn afflicting Mercury & Moon; afflicted 3rd & 9th",
  "vedic": "Mercury & Moon afflicted by Saturn/Rahu; weak 5th house (intellect)",
  "planets": "Mercury, Moon, Saturn, Neptune",
  "signs": "Gemini, Virgo",
  "houses": "3, 5, 9"
 },
 {
  "disease": "Allergies",
  "western": "Neptune afflicting Mercury/Moon; Virgo–Pisces emphasis",
  "vedic": "Rahu affliction of Moon/Mercury; afflicted 6th",
  "planets": "Neptune, Mercury, Rahu",
  "signs": "Virgo, Pisces",
  "houses": "6"
 },
 {
  "disease": "AIDS / immune deficiency",
  "western": "Neptune & Pluto afflicting Venus, Scorpio or 8th; Neptune–Venus hard aspects",
  "vedic": "Rahu/Ketu + Venus affliction; malefics in 7th/8th; afflicted 6th lord",
  "planets": "Neptune, Pluto, Venus, Rahu",
  "signs": "Scorpio, Pisces",
  "houses": "6, 8, 12"
 },
 {
  "disease": "STD / Sexually transmitted",
  "western": "Venus–Mars–Pluto hard aspects; afflicted Scorpio",
  "vedic": "Venus with Mars/Rahu in 7th/8th; afflicted 7th lord",
  "planets": "Venus, Mars, Pluto, Rahu",
  "signs": "Scorpio, Libra",
  "houses": "7, 8"
 },
 {
  "disease": "Kidney problems",
  "western": "Venus afflicted; malefics in Libra; afflicted Libra–Aries axis",
  "vedic": "Venus afflicted in 6th/8th; malefics in Libra/7th",
  "planets": "Venus, Saturn, Mars",
  "signs": "Libra, Scorpio",
  "houses": "7"
 },
 {
  "disease": "Liver / Pancreas / Spleen",
  "western": "Jupiter afflicted (esp. by Saturn/Neptune); Sagittarius emphasis",
  "vedic": "Jupiter in 6th/8th/12th afflicted; Jupiter–Rahu (Guru Chandala); afflicted 5th",
  "planets": "Jupiter, Saturn, Neptune",
  "signs": "Sagittarius, Virgo",
  "houses": "5, 6"
 },
 {
  "disease": "Gastrointestinal / Bowel",
  "western": "Moon/Mercury afflicted in Cancer/Virgo; Mars in Virgo",
  "vedic": "Afflicted 5th & 6th; Mars/Saturn in 6th; weak Moon",
  "planets": "Moon, Mercury, Mars",
  "signs": "Cancer, Virgo",
  "houses": "5, 6"
 },
 {
  "disease": "Eye problems",
  "western": "Sun/Moon conjunct or near fixed stars (Pleiades, Antares, Aldebaran); Mars/Saturn afflicting luminaries",
  "vedic": "Sun/Moon in 2nd/12th afflicted; malefics in 2nd & 12th; Venus afflicted in Lagna (Venus = eyesight)",
  "planets": "Sun, Moon, Mars, Saturn",
  "signs": "Aries",
  "houses": "2, 12"
 },
 {
  "disease": "Ear / hearing problems",
  "western": "Saturn afflicting Mercury; afflicted 3rd/11th",
  "vedic": "Malefics in 3rd/11th; Saturn/Mercury afflicted (Jupiter = ears in Vedic)",
  "planets": "Saturn, Mercury, Jupiter",
  "signs": "Taurus, Gemini",
  "houses": "3, 11"
 },
 {
  "disease": "Skin disease",
  "western": "Saturn afflicting Venus/Moon; Capricorn emphasis",
  "vedic": "Mercury afflicted by Saturn/Rahu/Mars (Mercury = skin); Moon–Mars in 6th (leprosy/kushta yoga)",
  "planets": "Mercury, Saturn, Venus, Rahu",
  "signs": "Capricorn, Libra",
  "houses": "1, 6"
 },
 {
  "disease": "Brain / headaches",
  "western": "Afflictions to Aries & 1st house; Mars/Uranus to Sun/Moon",
  "vedic": "Malefics in Lagna; afflicted Lagna lord; Sun–Mars in Lagna",
  "planets": "Mars, Sun, Uranus",
  "signs": "Aries",
  "houses": "1"
 },
 {
  "disease": "Accident / injury",
  "western": "Mars–Uranus hard aspects; Mars/Uranus on angles; Mars in 1st/8th",
  "vedic": "Mars & Saturn/Rahu in 8th; Mars in Lagna afflicted; 8th lord with Mars",
  "planets": "Mars, Uranus, Saturn",
  "signs": "Aries, Scorpio",
  "houses": "1, 8"
 },
 {
  "disease": "Surgery",
  "western": "Mars–Pluto contacts; Mars in 6th/8th; strong Mars to Ascendant",
  "vedic": "Mars + Ketu; Mars in 6th/8th; Ketu in 8th",
  "planets": "Mars, Pluto, Ketu",
  "signs": "Aries, Scorpio",
  "houses": "6, 8"
 },
 {
  "disease": "Paralysis",
  "western": "Saturn–Uranus/Neptune hard aspects; Saturn afflicting Mercury",
  "vedic": "Saturn in Lagna/8th afflicting Mercury & Moon; Rahu–Saturn",
  "planets": "Saturn, Uranus, Mercury",
  "signs": "Aquarius, Capricorn",
  "houses": "1, 6, 8"
 },
 {
  "disease": "Depression",
  "western": "Saturn hard aspects to Moon/Sun; Moon in Capricorn afflicted; strong 12th house",
  "vedic": "Moon afflicted by Saturn (Vish yoga Moon–Saturn); weak Moon (Kemadruma); afflicted 4th",
  "planets": "Saturn, Moon, Neptune",
  "signs": "Capricorn, Cancer, Pisces",
  "houses": "4, 8, 12"
 },
 {
  "disease": "Bipolar disorder",
  "western": "Moon–Uranus/Mars hard aspects; Jupiter–Saturn tension with Moon; mutable emphasis",
  "vedic": "Moon & Mercury afflicted by Rahu/Mars; Moon in 6/8/12; Unmada yogas",
  "planets": "Moon, Uranus, Mars, Mercury",
  "signs": "Gemini, Pisces, Cancer",
  "houses": "1, 4, 5"
 },
 {
  "disease": "Schizophrenia / psychosis",
  "western": "Neptune/Uranus hard to Moon & Mercury; afflicted 12th",
  "vedic": "Moon & Mercury afflicted by Rahu/Saturn/Mars; Unmada yoga (Moon, Mars in 1st/7th/5th); weak 5th",
  "planets": "Neptune, Moon, Mercury, Rahu",
  "signs": "Pisces, Gemini",
  "houses": "1, 5, 12"
 },
 {
  "disease": "Anxiety / phobias",
  "western": "Mercury–Uranus/Neptune; Moon–Saturn; Gemini/Virgo affliction",
  "vedic": "Moon & Mercury afflicted by Rahu; afflicted 4th",
  "planets": "Mercury, Moon, Uranus, Rahu",
  "signs": "Gemini, Virgo",
  "houses": "4, 6"
 },
 {
  "disease": "Alcohol abuse",
  "western": "Neptune hard to Moon/Venus/Jupiter; Pisces emphasis; afflicted 12th",
  "vedic": "Rahu/Saturn in 2nd (food, intake); Moon–Rahu; afflicted 12th & 2nd; Venus–Rahu",
  "planets": "Neptune, Moon, Rahu, Venus",
  "signs": "Pisces, Cancer",
  "houses": "2, 12"
 },
 {
  "disease": "Drug abuse / addictions",
  "western": "Neptune hard to Moon/Sun/Mercury; Neptune–Mars; afflicted 12th",
  "vedic": "Rahu with Moon/Lagna lord; Rahu in 12th/2nd; afflicted Pisces",
  "planets": "Neptune, Rahu, Moon",
  "signs": "Pisces, Scorpio",
  "houses": "2, 8, 12"
 },
 {
  "disease": "Eating disorder",
  "western": "Moon afflicted (Cancer/Virgo); Moon–Saturn or Moon–Neptune",
  "vedic": "Moon afflicted in 2nd/6th; malefics in 2nd",
  "planets": "Moon, Saturn, Neptune",
  "signs": "Cancer, Virgo",
  "houses": "2, 6"
 },
 {
  "disease": "ADHD / ADD / Dyslexia",
  "western": "Mercury–Uranus hard aspects; Mercury retrograde/afflicted",
  "vedic": "Mercury afflicted by Rahu/Mars/Saturn; afflicted 3rd & 5th",
  "planets": "Mercury, Uranus",
  "signs": "Gemini, Virgo",
  "houses": "3, 5"
 },
 {
  "disease": "Sleep disorders",
  "western": "Moon–Uranus/Mars; afflicted 12th house",
  "vedic": "Malefics in 12th; afflicted 12th lord & Moon",
  "planets": "Moon, Uranus, Mars",
  "signs": "Pisces",
  "houses": "12"
 }
] as const;

export const SIGN_BODY = [
 {
  "sign": "Aries",
  "body": "Head, face, brain, upper jaw, eyes (general)",
  "ailments": "Headaches/migraine, fevers, inflammations, head injuries, strokes, acne, sinusitis, insomnia"
 },
 {
  "sign": "Taurus",
  "body": "Throat, neck, thyroid, vocal cords, tonsils, ears (lower), cervical spine",
  "ailments": "Sore throat, tonsillitis, thyroid disorders, goitre, neck stiffness, obesity tendency"
 },
 {
  "sign": "Gemini",
  "body": "Lungs, bronchi, shoulders, arms, hands, nervous system",
  "ailments": "Bronchitis, asthma, pneumonia, nervous exhaustion, arm/shoulder injuries, speech issues, anxiety"
 },
 {
  "sign": "Cancer",
  "body": "Stomach, breasts, chest, oesophagus, digestive mucous, womb (fluid)",
  "ailments": "Gastritis, indigestion, ulcers, breast disorders, fluid retention, emotional eating"
 },
 {
  "sign": "Leo",
  "body": "Heart, spine (dorsal), upper back, circulation (arterial)",
  "ailments": "Heart disease, palpitations, back pain, high fevers, circulatory problems"
 },
 {
  "sign": "Virgo",
  "body": "Intestines, digestive tract, pancreas (partial), nervous digestion",
  "ailments": "IBS, colitis, malabsorption, food allergies, hypochondria, nervous stomach"
 },
 {
  "sign": "Libra",
  "body": "Kidneys, lumbar region, lower back, adrenals, skin (balance)",
  "ailments": "Kidney stones/disorders, lower back pain, diabetes (Venus-sugar), skin eruptions"
 },
 {
  "sign": "Scorpio",
  "body": "Reproductive & excretory organs, bladder, colon/rectum, prostate",
  "ailments": "STDs, urinary/bladder infections, hemorrhoids, gynaecological issues, fistulas"
 },
 {
  "sign": "Sagittarius",
  "body": "Liver, hips, thighs, sciatic nerve, arterial system",
  "ailments": "Liver disorders, sciatica, hip injuries, obesity, excess-related ailments"
 },
 {
  "sign": "Capricorn",
  "body": "Knees, bones, joints, teeth, skin, skeletal system",
  "ailments": "Arthritis, rheumatism, knee problems, skin diseases, dental issues, osteoporosis, depression"
 },
 {
  "sign": "Aquarius",
  "body": "Ankles, calves, shins, circulation (venous), electrical/nervous impulses",
  "ailments": "Varicose veins, poor circulation, ankle injuries, spasms, cramps, nervous disorders"
 },
 {
  "sign": "Pisces",
  "body": "Feet, lymphatic system, immune system, pineal gland, body fluids",
  "ailments": "Foot problems, lymphatic/immune weakness, addictions, allergies, mysterious illnesses, oedema"
 }
] as const;

export const PLANET_HEALTH = [
 {
  "planet": "Sun",
  "governs": "Vitality, heart, spine, right eye (male)/left eye (female), constitution",
  "ailments": "Heart disease, fevers, eye problems, low vitality, bone weakness (Vedic), baldness"
 },
 {
  "planet": "Moon",
  "governs": "Body fluids, stomach, breasts, left eye (male), mind & emotions, lymph, menstrual cycle",
  "ailments": "Fluid imbalance, digestive upset, hormonal/menstrual issues, emotional disorders, insomnia, TB (Vedic, with Saturn)"
 },
 {
  "planet": "Mercury",
  "governs": "Nervous system, lungs/respiration, speech, hands, skin (Vedic), intestines",
  "ailments": "Nervous disorders, speech defects, stammering, asthma, anxiety, skin issues, dyslexia"
 },
 {
  "planet": "Venus",
  "governs": "Kidneys, throat, veins, sugar metabolism, reproductive (female), skin beauty",
  "ailments": "Kidney problems, diabetes, venereal disease, thyroid/throat issues, cysts"
 },
 {
  "planet": "Mars",
  "governs": "Muscles, blood (red cells), adrenals, head, genitals (male), inflammation, surgery",
  "ailments": "Accidents, burns, cuts, surgery, fevers, inflammations, haemorrhage, high BP, infections"
 },
 {
  "planet": "Jupiter",
  "governs": "Liver, fat, growth, arterial blood, pancreas, hips",
  "ailments": "Liver disorders, obesity, diabetes, tumours (excess growth), jaundice"
 },
 {
  "planet": "Saturn",
  "governs": "Bones, teeth, skin, joints, knees, spleen, chronic conditions, ageing",
  "ailments": "Chronic illness, arthritis, rheumatism, paralysis, depression, deafness, dental problems, slow diseases"
 },
 {
  "planet": "Uranus",
  "governs": "Electrical/nervous impulses, circulation (ankles), spasms",
  "ailments": "Sudden attacks, spasms, cramps, epilepsy, accidents, neurological disorders"
 },
 {
  "planet": "Neptune",
  "governs": "Immune system, pineal, lymph, psychic/mental boundaries, drugs, toxins",
  "ailments": "Addictions, poisoning, misdiagnosis, immune deficiency, psychosis, allergies, wasting diseases"
 },
 {
  "planet": "Pluto",
  "governs": "Elimination, cell regeneration, reproductive, deep tissue",
  "ailments": "Cancer/malignant growths, degenerative disease, hereditary issues, elimination disorders"
 },
 {
  "planet": "Rahu (N. Node)",
  "governs": "Toxins, poison, mysterious and hard-to-diagnose illness",
  "ailments": "Poisoning, infections, epidemics, phobias, addiction, cancer (with Saturn/Mars), skin disease"
 },
 {
  "planet": "Ketu (S. Node)",
  "governs": "Wounds, surgery, viral infection, nerve ends",
  "ailments": "Mysterious fevers, surgical issues, viral infections, spinal/nerve problems, wounds"
 }
] as const;

export const HOUSE_HEALTH = [
 {
  "house": 1,
  "body": "Body as a whole, head, constitution, vitality",
  "health": "Overall health & resistance; afflicted Asc/Asc-lord weakens health"
 },
 {
  "house": 2,
  "body": "Face, right eye, teeth, tongue, throat, food intake",
  "health": "Eye/dental/speech disorders; maraka (death-inflicting) house in Vedic"
 },
 {
  "house": 3,
  "body": "Arms, shoulders, ears (right), lungs (upper), nervous system",
  "health": "Arm/shoulder/ear problems, respiratory, nervous issues"
 },
 {
  "house": 4,
  "body": "Chest, heart (Vedic), breasts, lungs, mind's peace",
  "health": "Chest/heart disorders, emotional disturbance"
 },
 {
  "house": 5,
  "body": "Stomach & upper abdomen (Vedic), heart (Western), spine, womb (pregnancy)",
  "health": "Digestive & heart issues, problems with pregnancy"
 },
 {
  "house": 6,
  "body": "Disease itself, intestines, navel area, immunity, enemies",
  "health": "Primary house of disease; planets & lord show nature of illness"
 },
 {
  "house": 7,
  "body": "Lower abdomen, kidneys, bladder, reproductive organs",
  "health": "Kidney/urogenital problems; maraka house in Vedic"
 },
 {
  "house": 8,
  "body": "Genitals, excretory organs, longevity, chronic & hidden illness, surgery",
  "health": "Chronic/incurable/surgical conditions, longevity"
 },
 {
  "house": 9,
  "body": "Hips, thighs, liver (Western)",
  "health": "Hip/thigh issues"
 },
 {
  "house": 10,
  "body": "Knees, bones, joints",
  "health": "Knee & joint problems"
 },
 {
  "house": 11,
  "body": "Calves, ankles, left ear, circulation",
  "health": "Ankle/calf/circulatory issues"
 },
 {
  "house": 12,
  "body": "Feet, left eye, sleep, hospitalisation, confinement",
  "health": "Hospitalisation, eye/foot issues, insomnia, losses"
 }
] as const;
