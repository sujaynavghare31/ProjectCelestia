"use client";

import { useEffect, useMemo } from "react";
import { TABLES, chaldeanSum, computeProfile, digitSum, kuaOf, masterReduce, pythSum, reduce, relationLabel } from "@/lib/numerology";
import { useKundaliStore } from "@/lib/kundali-store";

const gridNumbers = [4, 9, 2, 3, 5, 7, 8, 1, 6];
const arrowDefinitions = [
  { numbers: [2, 5, 8], label: "Spirituality", explanation: "Inner awareness & intuition", color: "cyan" },
  { numbers: [4, 5, 6], label: "Willpower", explanation: "Focus & determination", color: "yellow" },
  { numbers: [1, 5, 9], label: "Intuition", explanation: "Vision & clear direction", color: "violet" },
  { numbers: [4, 9, 2], label: "Mental plane", explanation: "Analytical & imaginative thinking", color: "blue" },
];

const planetDetails: Record<number, {
  planet: string;
  traits: string;
  colors: string[];
  swatches: string[];
  gemstone: string;
  unfavorableColors: string[];
  enemies: number[];
  friends: number[];
  luckyDay: string;
}> = {
  1: { planet: "Sun", traits: "Initiative, leadership, confidence", colors: ["Gold", "Orange"], swatches: ["bg-amber-300", "bg-amber-400"], gemstone: "Ruby", unfavorableColors: ["Black", "Deep blue"], enemies: [6, 8], friends: [2, 3, 9], luckyDay: "Sunday" },
  2: { planet: "Moon", traits: "Intuition, empathy, imagination", colors: ["White", "Silver"], swatches: ["bg-slate-100", "bg-slate-400"], gemstone: "Pearl", unfavorableColors: ["Dark red", "Black"], enemies: [8], friends: [1, 3, 5], luckyDay: "Monday" },
  3: { planet: "Jupiter", traits: "Wisdom, expression, optimism", colors: ["Yellow", "Violet"], swatches: ["bg-yellow-400", "bg-violet-500"], gemstone: "Yellow sapphire", unfavorableColors: ["Black", "Dark green"], enemies: [6], friends: [1, 2, 9], luckyDay: "Thursday" },
  4: { planet: "Rahu", traits: "Originality, discipline, persistence", colors: ["Electric blue", "Grey"], swatches: ["bg-sky-300", "bg-stone-400"], gemstone: "Hessonite", unfavorableColors: ["Red", "Orange"], enemies: [1, 8], friends: [5, 6], luckyDay: "Saturday" },
  5: { planet: "Mercury", traits: "Adaptability, curiosity, communication", colors: ["Emerald", "Turquoise"], swatches: ["bg-emerald-500", "bg-teal-400"], gemstone: "Emerald", unfavorableColors: ["Red", "Black"], enemies: [], friends: [1, 3, 6], luckyDay: "Wednesday" },
  6: { planet: "Venus", traits: "Harmony, aesthetics, responsibility", colors: ["Rose", "Sky blue"], swatches: ["bg-rose-400", "bg-sky-400"], gemstone: "Diamond", unfavorableColors: ["Dark red", "Black"], enemies: [1, 3], friends: [2, 5, 8], luckyDay: "Friday" },
  7: { planet: "Ketu", traits: "Reflection, insight, independence", colors: ["Sea green", "White"], swatches: ["bg-teal-500", "bg-slate-100"], gemstone: "Cat’s eye", unfavorableColors: ["Black", "Dark red"], enemies: [8], friends: [1, 2, 5], luckyDay: "Monday" },
  8: { planet: "Saturn", traits: "Ambition, resilience, achievement", colors: ["Navy", "Charcoal"], swatches: ["bg-slate-500", "bg-stone-700"], gemstone: "Blue sapphire", unfavorableColors: ["Red", "Orange"], enemies: [1, 2, 4], friends: [5, 6], luckyDay: "Saturday" },
  9: { planet: "Mars", traits: "Courage, compassion, determination", colors: ["Red", "Coral"], swatches: ["bg-rose-300", "bg-rose-200"], gemstone: "Red coral", unfavorableColors: ["Black", "Navy"], enemies: [], friends: [1, 3, 5], luckyDay: "Tuesday" },
};

function parseBirthDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  if (year < 1900 || year > 2100) return null;
  const check = new Date(year, month - 1, day);
  if (check.getFullYear() !== year || check.getMonth() !== month - 1 || check.getDate() !== day) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (check > today) return null;
  return { year, month, day };
}

export type NumerologyDashboardData = {
  fullName: string;
  birth: ReturnType<typeof parseBirthDate>;
  digitCounts: Record<number, number>;
  mulank: number | null;
  mulankBreakdown: string;
  bhagyank: number | null;
  bhagyankBreakdown: string;
  nameCompound: number | null;
  nameNumber: number | null;
  nameTrace: string;
  letters: Array<{ character: string; value: number; index: number }>;
  kuaNumber: number | null;
  kuaMaleNumber: number | null;
  kuaFemaleNumber: number | null;
  personalYear: number | null;
  personalYearTrace: string;
  personalYearProgress: number;
  profile: ReturnType<typeof computeProfile> | null;
  mulankInfo: (typeof planetDetails)[number] | null;
  destinyInfo: (typeof planetDetails)[number] | null;
  nameInfo: (typeof planetDetails)[number] | null;
  luckyNumbers: number[];
  enemyNumbers: number[];
  planes: Array<{ name: string; numbers: number[]; count: number; complete: boolean | null }>;
  arrows: Array<{ numbers: number[]; label: string; explanation: string; color: string; complete: boolean | null; count: number }>;
  missingNumbers: number[];
  luckyDates: number[];
  relationship: string;
};

export function NumerologyCalculator({
  system,
  kuaGender,
  currentYear,
  onCalculated,
}: {
  system: boolean;
  kuaGender: "male" | "female";
  currentYear: number;
  onCalculated: (data: NumerologyDashboardData) => void;
}) {
  const fullName = useKundaliStore((state) => state.profile.name);
  const dateOfBirth = useKundaliStore((state) => state.profile.date);
  const data = useMemo<NumerologyDashboardData>(() => {
    const birth = parseBirthDate(dateOfBirth);
    const letterMap = system ? TABLES.pythagorean : TABLES.chaldean;
    const letters = Array.from(fullName.toUpperCase()).flatMap((character, index) => {
      const value = letterMap[character];
      return value ? [{ character, value, index }] : [];
    });
    const nameTotal = system ? pythSum(fullName) : chaldeanSum(fullName);
    const nameNumber = !letters.length ? null : system ? masterReduce(nameTotal) : reduce(nameTotal);

    let profile: ReturnType<typeof computeProfile> | null = null;
    let digitCounts: Record<number, number> = {};
    let mulank: number | null = null;
    let mulankBreakdown = "";
    let bhagyank: number | null = null;
    let bhagyankBreakdown = "";
    let finalNameNumber = nameNumber;
    let nameTrace = letters.length ? `${nameTotal} → ${nameNumber}` : "";
    let kuaNumber: number | null = null;
    let kuaMaleNumber: number | null = null;
    let kuaFemaleNumber: number | null = null;
    let personalYear: number | null = null;
    let personalYearTrace = "";
    let personalYearProgress = 0;

    if (birth) {
      const todayDate = new Date();
      const todayISO = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, "0")}-${String(todayDate.getDate()).padStart(2, "0")}`;
      profile = computeProfile({
        fullName,
        dob: dateOfBirth,
        gender: kuaGender === "male" ? "Male" : "Female",
        forecastYear: currentYear,
        today: todayISO,
      });
      const currentDate = new Date();
      const thisYearBirthday = new Date(currentDate.getFullYear(), birth.month - 1, birth.day);
      const cycleStart = thisYearBirthday <= currentDate
        ? thisYearBirthday
        : new Date(currentDate.getFullYear() - 1, birth.month - 1, birth.day);
      const cycleEnd = new Date(cycleStart.getFullYear() + 1, birth.month - 1, birth.day);
      const cycleLength = cycleEnd.getTime() - cycleStart.getTime();
      personalYearProgress = Math.max(0, Math.min(100, ((currentDate.getTime() - cycleStart.getTime()) / cycleLength) * 100));
      const dateDigits = dateOfBirth.replaceAll("-", "").split("").map(Number);
      nameTrace = `${nameTotal} → ${nameNumber}`;
      digitCounts = profile.loShu.counts;
      mulank = profile.chaldean.moolank;
      mulankBreakdown = `${String(birth.day).split("").join(" + ")} → ${profile.chaldean.moolank}`;
      bhagyank = profile.chaldean.bhagyank;
      bhagyankBreakdown = `${dateDigits.join(" + ")} = ${digitSum(dateOfBirth)} → ${profile.chaldean.bhagyank}`;
      finalNameNumber = letters.length ? (system ? profile.pythagorean.expression : profile.chaldean.nameNumber) : null;
      kuaNumber = profile.chaldean.kua;
      kuaMaleNumber = kuaOf(dateOfBirth, "Male");
      kuaFemaleNumber = kuaOf(dateOfBirth, "Female");
      personalYear = profile.forecast.personalYear;
      personalYearTrace = profile.forecast.personalYearTheme;
    }

    const mulankInfo = mulank ? planetDetails[mulank] : null;
    const destinyInfo = bhagyank ? planetDetails[bhagyank] : null;
    const nameInfo = finalNameNumber ? planetDetails[finalNameNumber] : null;
    const luckyNumbers = [...new Set([mulank, bhagyank, finalNameNumber].filter((value): value is number => value !== null))];
    const enemyNumbers = mulank
      ? [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((number) => relationLabel(mulank!, number) === "Enemy")
      : [];
    const planes = [
      { name: "Mental", numbers: [4, 9, 2] },
      { name: "Emotional", numbers: [3, 5, 7] },
      { name: "Practical", numbers: [8, 1, 6] },
    ].map((plane) => ({
      ...plane,
      count: birth ? plane.numbers.filter((number) => (digitCounts[number] ?? 0) > 0).length : 0,
      complete: birth ? plane.numbers.every((number) => (digitCounts[number] ?? 0) > 0) : null,
    }));
    const arrows = arrowDefinitions.map((arrow) => ({
      ...arrow,
      complete: birth ? arrow.numbers.every((number) => (digitCounts[number] ?? 0) > 0) : null,
      count: birth ? arrow.numbers.filter((number) => (digitCounts[number] ?? 0) > 0).length : 0,
    }));
    const missingNumbers = birth ? gridNumbers.filter((number) => !(digitCounts[number] > 0)) : [];
    const luckyDates = profile?.lucky.datesEveryMonth ?? [];
    const relationship = mulank && bhagyank
      ? relationLabel(mulank, bhagyank) === "Friend"
        ? "Friendly"
        : relationLabel(mulank, bhagyank)
      : "—";

    return {
      fullName,
      birth,
      digitCounts,
      mulank,
      mulankBreakdown,
      bhagyank,
      bhagyankBreakdown,
      nameCompound: letters.length ? nameTotal : null,
      nameNumber: finalNameNumber,
      nameTrace,
      letters,
      kuaNumber,
      kuaMaleNumber,
      kuaFemaleNumber,
      personalYear,
      personalYearTrace,
      personalYearProgress,
      profile,
      mulankInfo,
      destinyInfo,
      nameInfo,
      luckyNumbers,
      enemyNumbers,
      planes,
      arrows,
      missingNumbers,
      luckyDates,
      relationship,
    };
  }, [dateOfBirth, fullName, system, kuaGender, currentYear]);

  useEffect(() => onCalculated(data), [data, onCalculated]);
  return null;
}
