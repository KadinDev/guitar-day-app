import { randomUUID } from "expo-crypto";
import { supabase } from "../infra/auth/supabase";

export type CreatePracticeInput = {
  practiceDate: string;
  durationSeconds: number;
  exerciseName: string;
  bpm: number;
  difficulty: number;
  notes: string;
};

export async function createPractice(userId: string, input: CreatePracticeInput) {
  if (!supabase) throw new Error("Practice service is not configured.");
  const { data } = await supabase.auth.getSession();
  if (data.session?.user.id !== userId) throw new Error("Account changed.");
  const id = randomUUID();
  const { data: savedId, error } = await supabase.rpc("log_practice", {
    p_id: id,
    p_practice_date: input.practiceDate,
    p_duration_seconds: input.durationSeconds,
    p_exercise_name: input.exerciseName,
    p_bpm: input.bpm,
    p_difficulty: input.difficulty,
    p_notes: input.notes,
  });
  if ((await supabase.auth.getSession()).data.session?.user.id !== userId)
    throw new Error("Account changed.");
  if (error)
    throw Object.assign(
      new Error(error.message || "Unable to save practice."),
      { code: error.code === "P0409" ? "FREE_DAILY_PRACTICE_LIMIT" : error.code },
    );
  return savedId ?? id;
}

export async function deletePractice(userId: string, practiceId: string) {
  if (!supabase) throw new Error("Practice service is not configured.");
  const { data } = await supabase.auth.getSession();
  if (data.session?.user.id !== userId) throw new Error("Account changed.");
  const { data: deleted, error } = await supabase.rpc("delete_practice", {
    p_id: practiceId,
  });
  if ((await supabase.auth.getSession()).data.session?.user.id !== userId)
    throw new Error("Account changed.");
  if (error) throw Object.assign(new Error("Unable to delete practice."), { code: error.code });
  return deleted === true;
}

function practiceEntries<T>(entries: T | T[] | null): T[] {
  return entries === null ? [] : Array.isArray(entries) ? entries : [entries];
}

const summaryColumns =
  "id,practice_date,created_at,duration_seconds,practice_entries(exercise_name,bpm,difficulty)";

export async function getPracticeTimezone(userId: string, signal: AbortSignal) {
  if (!supabase) throw new Error("Service is not configured.");
  const { data, error } = await supabase
    .from("profiles")
    .select("timezone")
    .eq("id", userId)
    .abortSignal(signal)
    .single();
  if (error || !data)
    throw new Error("Unable to load your practice time zone.");
  return data.timezone as string;
}

export async function getPracticeDay(
  userId: string,
  date: string,
  signal: AbortSignal,
) {
  if (!supabase) throw new Error("Service is not configured.");
  const pageSize = 250;
  let cursor: string | undefined;
  let durationSeconds = 0;
  let sessionCount = 0;
  const exerciseNames = new Set<string>();

  for (;;) {
    const query = supabase
      .from("practice_sessions")
      .select("id,duration_seconds,practice_entries(exercise_name)")
      .eq("user_id", userId)
      .eq("practice_date", date)
      .order("id")
      .limit(pageSize)
      .abortSignal(signal);
    const { data, error } = await (cursor ? query.gt("id", cursor) : query);
    if (error) throw new Error("Unable to load today's practice.");
    for (const session of data) {
      durationSeconds += session.duration_seconds;
      for (const entry of practiceEntries(session.practice_entries))
        exerciseNames.add(entry.exercise_name);
    }
    sessionCount += data.length;
    cursor = data.at(-1)?.id;
    if (data.length < pageSize || !cursor) break;
  }
  return { durationSeconds, sessionCount, exerciseNames: [...exerciseNames] };
}

type PracticeStats = {
  totalSeconds: number;
  streakDays: number;
  weekSeconds: number;
  weekDays: number;
  weeklyGoal: { targetMinutes: number; targetDays: number } | null;
};

export async function getPracticeStats(
  signal: AbortSignal,
): Promise<PracticeStats> {
  if (!supabase) throw new Error("Service is not configured.");
  const { data, error } = await supabase
    .rpc("community_read", { p_view: "me", p_data: {} })
    .abortSignal(signal);
  if (error || !data?.practice)
    throw new Error("Unable to load your practice statistics.");
  return data.practice;
}

export async function getPracticeSummary(signal?: AbortSignal) {
  if (!supabase) throw new Error("Service is not configured.");
  const { data, error } = await supabase
    .from("practice_sessions")
    .select(summaryColumns)
    .order("practice_date", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id")
    .limit(50)
    .abortSignal(signal ?? new AbortController().signal);
  if (error) throw new Error("Unable to load practice.");
  return data.map((session) => ({
    ...session,
    practice_entries: practiceEntries(session.practice_entries),
  }));
}

export type HistoryCursor = { date: string; id: string };

export async function getPracticeHistory(
  userId: string,
  date: string | undefined,
  cursor: HistoryCursor | null,
  signal: AbortSignal,
) {
  if (!supabase) throw new Error("Service is not configured.");
  const pageSize = 20;
  const query = supabase
    .from("practice_sessions")
    .select(summaryColumns)
    .eq("user_id", userId)
    .order("practice_date", { ascending: false })
    .order("id")
    .limit(pageSize + 1)
    .abortSignal(signal);
  if (date) query.eq("practice_date", date);
  if (cursor) {
    query.or(
      `practice_date.lt.${cursor.date},and(practice_date.eq.${cursor.date},id.gt.${cursor.id})`,
    );
  }
  const { data, error } = await query;
  if (error) throw new Error("Unable to load practice history.");
  const sessions = data.slice(0, pageSize).map((session) => ({
    ...session,
    practice_entries: practiceEntries(session.practice_entries),
  }));
  const last = sessions.at(-1);
  const nextCursor =
    data.length > pageSize && last
      ? { date: last.practice_date, id: last.id }
      : undefined;
  return { sessions, nextCursor };
}

export async function getPracticeWeek(
  userId: string,
  start: string,
  end: string,
  signal: AbortSignal,
) {
  if (!supabase) throw new Error("Service is not configured.");
  const dates = new Set<string>();
  const pageSize = 250;
  let cursor: string | undefined;
  for (;;) {
    const query = supabase
      .from("practice_sessions")
      .select("id,practice_date")
      .eq("user_id", userId)
      .gte("practice_date", start)
      .lte("practice_date", end)
      .order("id")
      .limit(pageSize)
      .abortSignal(signal);
    const { data, error } = await (cursor ? query.gt("id", cursor) : query);
    if (error) throw new Error("Unable to load your practice calendar.");
    for (const session of data) dates.add(session.practice_date);
    cursor = data.at(-1)?.id;
    if (data.length < pageSize || !cursor || dates.size === 7)
      return [...dates];
  }
}

export async function getPracticeDetail(
  userId: string,
  id: string,
  signal: AbortSignal,
) {
  if (!supabase) throw new Error("Service is not configured.");
  const { data, error } = await supabase
    .from("practice_sessions")
    .select(`${summaryColumns},notes`)
    .eq("user_id", userId)
    .eq("id", id)
    .abortSignal(signal)
    .maybeSingle();
  if (error) throw new Error("Unable to load the practice session.");
  if (!data) return null;
  return { ...data, practice_entries: practiceEntries(data.practice_entries) };
}
