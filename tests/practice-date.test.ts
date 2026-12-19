import { test } from "node:test";
import assert from "node:assert/strict";
import { formatHomeDate, formatPracticeDate, homePracticeDate, practiceDate, practiceWeekStart, shiftPracticeDate } from "../src/domains/practiceDate";
import { formatTrainingDuration, trainingDifficulty } from "../src/domains/practicePresentation";
import { getWarmUp } from "../src/domains/practiceSuggestions";
import { messages } from "../src/locale/messages";

test("practice day follows the account time zone across midnight and DST", () => {
  const instant = new Date("2026-03-09T03:30:00Z");
  assert.equal(practiceDate(instant, "UTC"), "2026-03-09");
  assert.equal(practiceDate(instant, "America/New_York"), "2026-03-08");
  assert.equal(practiceDate(new Date("2026-03-09T04:00:00Z"), "America/New_York"), "2026-03-09");
  assert.equal(formatPracticeDate("2026-03-08", { dateStyle: "short" }, "pt-BR"), "08/03/2026");
});

test("the Home date uses Brasília for Portuguese and preserves the account time zone in English", () => {
  const instant = new Date("2026-12-11T01:00:00Z");
  const portuguese = homePracticeDate(instant, "pt-BR", "UTC");
  const english = homePracticeDate(instant, "en-US", "UTC");
  assert.equal(portuguese, "2026-12-10");
  assert.equal(english, "2026-12-11");
  assert.deepEqual(formatHomeDate("2026-12-10", "pt-BR"), { weekday: "Qui", label: "Dez 10" });
  assert.deepEqual(formatHomeDate("2026-12-11", "en-US"), { weekday: "Fri", label: "Dec 11" });
  assert.equal(homePracticeDate(new Date("2026-12-11T03:00:00Z"), "pt-BR"), "2026-12-11");
});

test("changing language translates the daily warm-up without changing the exercise", () => {
  const date = "2026-12-10";
  const portuguese = getWarmUp(date, "pt-BR");
  const english = getWarmUp(date, "en-US");
  assert.notEqual(portuguese.title, english.title);
  assert.notEqual(portuguese.directions, english.directions);
  assert.deepEqual(portuguese.exerciseNames, english.exerciseNames);
  assert.equal(portuguese.minutes, english.minutes);
});

test("each weekday offers a different warm-up in both languages, repeated the following week", () => {
  const week = ["07", "08", "09", "10", "11", "12", "13"];
  for (const locale of ["pt-BR", "en-US"] as const) {
    const suggestions = week.map((day) => getWarmUp(`2026-12-${day}`, locale));
    assert.equal(new Set(suggestions.map(({ title }) => title)).size, 7);
    assert.ok(suggestions.every(({ directions }) => directions.trim().length > 0));
    assert.deepEqual(suggestions[0], getWarmUp("2026-12-14", locale));
    assert.deepEqual(suggestions[6], getWarmUp("2026-12-20", locale));
  }
});

test("training calendar starts on Monday across month and year boundaries", () => {
  const start = practiceWeekStart("2027-01-03");
  assert.equal(start, "2026-12-28");
  assert.equal(shiftPracticeDate(start, 6), "2027-01-03");
  assert.equal(practiceWeekStart("2027-01-04"), "2027-01-04");
});

test("training details localize duration and the stored difficulty scale", () => {
  const pt = messages["pt-BR"];
  const en = messages["en-US"];
  assert.equal(formatTrainingDuration(930, pt.common), "15 min 30 s");
  assert.equal(formatTrainingDuration(930, en.common), "15 min 30 sec");
  assert.equal(trainingDifficulty(3, pt.training), "Média");
  assert.equal(trainingDifficulty(3, en.training), "Medium");
});
