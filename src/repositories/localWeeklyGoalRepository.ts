import AsyncStorage from "@react-native-async-storage/async-storage";

export type LocalWeeklyGoal = {
  targetDays: number;
  targetHoursPerWeek: number;
};

type LegacyWeeklyMinutesGoal = { targetDays: number; targetMinutes: number };
type LegacyDailyMinutesGoal = { targetDays: number; targetMinutesPerDay: number };

const keyFor = (userId: string) => `@guitarday:weekly-goal:v3:${userId}`;
const dailyMinutesKeyFor = (userId: string) => `@guitarday:weekly-goal:v2:${userId}`;
const weeklyMinutesKeyFor = (userId: string) => `@guitarday:weekly-goal:v1:${userId}`;

function isLocalWeeklyGoal(value: unknown): value is LocalWeeklyGoal {
  if (!value || typeof value !== "object") return false;
  const goal = value as Partial<LocalWeeklyGoal>;
  return Number.isInteger(goal.targetDays) && goal.targetDays! >= 1 && goal.targetDays! <= 7
    && Number.isFinite(goal.targetHoursPerWeek) && goal.targetHoursPerWeek! >= 0.5
    && goal.targetHoursPerWeek! <= 40 && Number.isInteger(goal.targetHoursPerWeek! * 2);
}

function isLegacyWeeklyMinutesGoal(value: unknown): value is LegacyWeeklyMinutesGoal {
  if (!value || typeof value !== "object") return false;
  const goal = value as Partial<LegacyWeeklyMinutesGoal>;
  return Number.isInteger(goal.targetDays) && goal.targetDays! >= 1 && goal.targetDays! <= 7
    && Number.isInteger(goal.targetMinutes) && goal.targetMinutes! >= 15 && goal.targetMinutes! <= 600;
}

function isLegacyDailyMinutesGoal(value: unknown): value is LegacyDailyMinutesGoal {
  if (!value || typeof value !== "object") return false;
  const goal = value as Partial<LegacyDailyMinutesGoal>;
  return Number.isInteger(goal.targetDays) && goal.targetDays! >= 1 && goal.targetDays! <= 7
    && Number.isInteger(goal.targetMinutesPerDay) && goal.targetMinutesPerDay! >= 5
    && goal.targetMinutesPerDay! <= 360 && goal.targetMinutesPerDay! % 5 === 0;
}

function toHalfHour(hours: number) {
  return Math.min(40, Math.max(0.5, Math.round(hours * 2) / 2));
}

export async function getLocalWeeklyGoal(userId: string): Promise<LocalWeeklyGoal | null> {
  const stored = await AsyncStorage.getItem(keyFor(userId));
  if (stored) {
    try {
      const parsed: unknown = JSON.parse(stored);
      if (isLocalWeeklyGoal(parsed)) return parsed;
    } catch { /* Try the previous local format below. */ }
  }

  for (const [legacyKey, parseGoal] of [
    [dailyMinutesKeyFor(userId), (value: unknown) => isLegacyDailyMinutesGoal(value)
      ? { targetDays: value.targetDays, targetHoursPerWeek: toHalfHour(value.targetMinutesPerDay * value.targetDays / 60) }
      : null],
    [weeklyMinutesKeyFor(userId), (value: unknown) => isLegacyWeeklyMinutesGoal(value)
      ? { targetDays: value.targetDays, targetHoursPerWeek: toHalfHour(value.targetMinutes / 60) }
      : null],
  ] as const) {
    const legacyStored = await AsyncStorage.getItem(legacyKey);
    if (!legacyStored) continue;
    try {
      const migrated = parseGoal(JSON.parse(legacyStored));
      if (!migrated) continue;
      await AsyncStorage.setItem(keyFor(userId), JSON.stringify(migrated));
      await AsyncStorage.multiRemove([dailyMinutesKeyFor(userId), weeklyMinutesKeyFor(userId)]);
      return migrated;
    } catch {
      continue;
    }
  }
  return null;
}

export async function saveLocalWeeklyGoal(userId: string, goal: LocalWeeklyGoal) {
  if (!isLocalWeeklyGoal(goal)) throw new Error("Invalid weekly goal.");
  await AsyncStorage.setItem(keyFor(userId), JSON.stringify(goal));
  await AsyncStorage.multiRemove([dailyMinutesKeyFor(userId), weeklyMinutesKeyFor(userId)]);
  return goal;
}

export async function deleteLocalWeeklyGoal(userId: string) {
  await AsyncStorage.multiRemove([keyFor(userId), dailyMinutesKeyFor(userId), weeklyMinutesKeyFor(userId)]);
}
