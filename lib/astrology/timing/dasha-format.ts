const DAYS_PER_YEAR = 365.2425;

export function formatDashaDate(timestamp: number, timezone = "UTC") {
  const offset = timezone.match(/^([+-])(\d{2}):(\d{2})$/);
  const date = offset
    ? new Date(timestamp + (offset[1] === "+" ? 1 : -1) * (Number(offset[2]) * 60 + Number(offset[3])) * 60_000)
    : new Date(timestamp);

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: offset ? "UTC" : timezone,
  }).format(date);
}

function pluralize(value: number, unit: string) {
  return `${value} ${unit}${value === 1 ? "" : "s"}`;
}

export function formatDashaDuration(days: number) {
  if (!Number.isFinite(days) || days < 0) {
    throw new RangeError("Dasha duration must be a finite, non-negative number of days.");
  }

  if (days >= 365) {
    const years = Number((days / DAYS_PER_YEAR).toFixed(1));
    const value = Number.isInteger(years) ? String(years) : years.toFixed(1);
    return `${value} ${years === 1 ? "yr" : "yrs"}`;
  }

  if (days >= 2) {
    return pluralize(Math.round(days), "day");
  }

  const totalHours = Math.round(days * 24);
  if (totalHours < 24) {
    return pluralize(totalHours, "hr");
  }

  const wholeDays = Math.floor(totalHours / 24);
  const remainingHours = totalHours % 24;
  return [
    pluralize(wholeDays, "day"),
    remainingHours > 0 ? pluralize(remainingHours, "hr") : "",
  ].filter(Boolean).join(" ");
}
