import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { skipToken, useQuery } from "@tanstack/react-query";
import { useAuth } from "../infra/auth/AuthProvider";
import type { AppLocale } from "../locale/messages";
import { getPracticeDay, getPracticeTimezone } from "../repositories/practiceRepository";
import { CACHE } from "../infra/cache/policy";
import { homePracticeDate } from "./practiceDate";

export function usePracticeCalendarDate(locale: AppLocale) {
  const { session } = useAuth();
  const userId = session?.user.id;
  const timezone = useQuery({
    queryKey: [userId, "practice-timezone"],
    queryFn: userId && locale === "en-US" ? ({ signal }) => getPracticeTimezone(userId, signal) : skipToken,
    staleTime: CACHE.profileStaleTime,
  });
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, 15_000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") tick();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);
  const date = homePracticeDate(new Date(now), locale, timezone.data);
  return { date, timezone };
}

export function useTodayPractice(locale: AppLocale) {
  const { session } = useAuth();
  const userId = session?.user.id;
  const { date, timezone } = usePracticeCalendarDate(locale);
  const day = useQuery({
    queryKey: [userId, "practice-day", date],
    queryFn: userId && date ? ({ signal }) => getPracticeDay(userId, date, signal) : skipToken,
    staleTime: CACHE.practiceStaleTime,
  });
  return { date, timezone, day };
}
