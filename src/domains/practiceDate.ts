import type { AppLocale } from "../locale/messages";

export function practiceDate(now: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const get = (part: Intl.DateTimeFormatPartTypes) => parts.find(({ type }) => type === part)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function formatPracticeDate(date: string, options: Intl.DateTimeFormatOptions, locale = "en-US") {
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}

export function homePracticeDate(now: Date, locale: AppLocale, accountTimeZone?: string) {
  const timeZone = locale === "pt-BR" ? "America/Sao_Paulo" : accountTimeZone;
  return timeZone ? practiceDate(now, timeZone) : undefined;
}

export function formatHomeDate(date: string, locale: AppLocale) {
  const weekday = formatPracticeDate(date, { weekday: "short" }, locale);
  if (locale === "en-US") {
    return { weekday, label: formatPracticeDate(date, { month: "short", day: "numeric" }, locale) };
  }

  const capitalize = (value: string) => value.charAt(0).toLocaleUpperCase(locale) + value.slice(1).replace(/\.$/, "");
  const month = capitalize(formatPracticeDate(date, { month: "short" }, locale));
  const day = formatPracticeDate(date, { day: "numeric" }, locale);
  return { weekday: capitalize(weekday), label: `${month} ${day}` };
}

export function shiftPracticeDate(date: string, days: number) {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

export function practiceWeekStart(date: string) {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  return shiftPracticeDate(date, -((weekday + 6) % 7));
}

