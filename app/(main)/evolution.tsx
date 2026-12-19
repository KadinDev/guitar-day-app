import { useEffect, useMemo, useState } from "react";
import { Alert, Pressable } from "react-native";
import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../src/infra/auth/AuthProvider";
import { formatPracticeDate, practiceWeekStart, shiftPracticeDate } from "../../src/domains/practiceDate";
import { usePracticeCalendarDate } from "../../src/domains/useTodayPractice";
import { usePracticeSummary } from "../../src/domains/usePracticeSummary";
import { getPracticeStats, getPracticeWeek } from "../../src/repositories/practiceRepository";
import { deleteLocalWeeklyGoal, getLocalWeeklyGoal, saveLocalWeeklyGoal, type LocalWeeklyGoal } from "../../src/repositories/localWeeklyGoalRepository";
import { CACHE } from "../../src/infra/cache/policy";
import { useLocale } from "../../src/locale/LocaleProvider";
import { MainHeader } from "../../src/ui/MainHeader";
import { Button, Card, Header, Icon, MetricCard, ProgressBar, Screen, StateNotice, Stepper, TrendChart } from "../../src/ui/components";
import { Box, Text } from "../../src/ui/theme";

type EvolutionTab = "overview" | "bpm" | "time" | "goals";
type PracticeSession = NonNullable<ReturnType<typeof usePracticeSummary>["data"]>[number];
type BpmTrend = { exercise: string; values: number[]; first: number; latest: number; change: number };

function buildBpmTrends(sessions: readonly PracticeSession[] | undefined): BpmTrend[] {
  const grouped = new Map<string, { exercise: string; samples: { date: string; createdAt: string; bpm: number }[] }>();
  for (const session of sessions ?? []) {
    for (const entry of session.practice_entries) {
      if (!Number.isFinite(entry.bpm)) continue;
      const key = entry.exercise_name.trim().toLocaleLowerCase();
      const sample = { date: session.practice_date, createdAt: session.created_at, bpm: entry.bpm };
      const group = grouped.get(key);
      if (group) group.samples.push(sample);
      else grouped.set(key, { exercise: entry.exercise_name, samples: [sample] });
    }
  }
  return [...grouped.values()]
    .filter(({ samples }) => samples.length >= 2)
    .map(({ exercise, samples }) => {
      samples.sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
      const recent = samples.slice(-8).map(({ bpm }) => bpm);
      const first = recent[0] ?? 0;
      const latest = recent.at(-1) ?? first;
      return { exercise, values: recent, first, latest, change: latest - first };
    })
    .sort((a, b) => b.values.length - a.values.length || b.latest - a.latest);
}

function formatTotalTime(seconds: number, locale: string) {
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (!hours) return `${minutes} ${locale === "pt-BR" ? "min" : "min"}`;
  return locale === "pt-BR"
    ? `${hours}h ${remainingMinutes}min`
    : `${hours}h ${remainingMinutes}m`;
}

function formatHours(hours: number, locale: string) {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(hours);
}

export default function Evolution() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const { locale, text } = useLocale();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<EvolutionTab>("overview");
  const statsQuery = useQuery({
    queryKey: [userId, "practice-statistics"],
    queryFn: ({ signal }) => getPracticeStats(signal),
    enabled: !!userId,
    staleTime: CACHE.practiceStaleTime,
  });
  const summary = usePracticeSummary();
  const goalQuery = useQuery({
    queryKey: [userId, "local-weekly-goal"],
    queryFn: () => userId ? getLocalWeeklyGoal(userId) : Promise.resolve(null),
    enabled: !!userId,
    staleTime: Infinity,
  });
  const goalMutation = useMutation({
    mutationFn: async (goal: LocalWeeklyGoal | null) => {
      if (!userId) throw new Error("Account unavailable.");
      if (goal) return saveLocalWeeklyGoal(userId, goal);
      await deleteLocalWeeklyGoal(userId);
      return null;
    },
    onSuccess: (goal) => {
      if (userId) queryClient.setQueryData([userId, "local-weekly-goal"], goal);
    },
  });
  const { date: today, timezone } = usePracticeCalendarDate(locale);
  const weekStart = today ? practiceWeekStart(today) : undefined;
  const weekEnd = weekStart ? shiftPracticeDate(weekStart, 6) : undefined;
  const practiceWeek = useQuery({
    queryKey: [userId, "practice-week", weekStart],
    queryFn: userId && weekStart && weekEnd
      ? ({ signal }) => getPracticeWeek(userId, weekStart, weekEnd, signal)
      : skipToken,
    staleTime: CACHE.practiceStaleTime,
  });
  const stats = statsQuery.data;
  const bpmTrends = useMemo(() => buildBpmTrends(summary.data), [summary.data]);
  const mainBpmTrend = bpmTrends[0];
  const practicedDates = new Set(practiceWeek.data ?? []);
  const weekDays = weekStart
    ? Array.from({ length: 7 }, (_, index) => {
      const date = shiftPracticeDate(weekStart, index);
      return {
        date,
        weekday: formatPracticeDate(date, { weekday: "narrow" }, locale),
        completed: practicedDates.has(date),
      };
    })
    : [];
  const tabs: { id: EvolutionTab; label: string }[] = [
    { id: "overview", label: text.evolution.tabs.overview },
    { id: "bpm", label: text.evolution.tabs.bpm },
    { id: "time", label: text.evolution.tabs.time },
    { id: "goals", label: text.evolution.tabs.goals },
  ];

  return (
    <Screen edges={["top"]}>
      <MainHeader />
      <Header title={text.evolution.title} subtitle={text.evolution.subtitle} />
      <Box flexDirection="row" gap="xs" backgroundColor="surface" borderRadius="md" padding="xs">
        {tabs.map(({ id, label }) => {
          const selected = tab === id;
          return (
            <Pressable key={id} accessibilityRole="radio" accessibilityState={{ checked: selected }}
              onPress={() => setTab(id)} style={{ flex: 1 }}>
              <Box minHeight={38} paddingHorizontal="xs" borderRadius="sm" borderWidth={1}
                borderColor={selected ? "accent" : "transparent"}
                backgroundColor={selected ? "selected" : "transparent"}
                alignItems="center" justifyContent="center">
                <Text variant="caption" color={selected ? "accent" : "muted"} fontWeight={selected ? "700" : "500"}
                  textAlign="center" numberOfLines={1}>{label}</Text>
              </Box>
            </Pressable>
          );
        })}
      </Box>

      {tab === "goals" ? (
        <GoalPanel goal={goalQuery.data ?? null} loading={goalQuery.isPending}
          loadError={goalQuery.isError} onRetry={() => void goalQuery.refetch()}
          saving={goalMutation.isPending} error={goalMutation.isError}
          daysPracticed={stats?.weekDays} secondsPracticed={stats?.weekSeconds}
          locale={locale}
          onSave={(goal) => goalMutation.mutateAsync(goal)}
          onDelete={() => goalMutation.mutateAsync(null)} text={text} />
      ) : stats ? (
        <EvolutionContent tab={tab} stats={stats} weekDays={weekDays} bpmTrend={mainBpmTrend}
          bpmTrends={bpmTrends} locale={locale} text={text}
          weeklyGoal={goalQuery.data ?? null} goalLoading={goalQuery.isPending} />
      ) : (
        <StateNotice title={timezone.isError || statsQuery.isError ? text.evolution.loadError : text.evolution.loading}
          busy={statsQuery.isPending && !statsQuery.isPaused}
          action={statsQuery.isError && !statsQuery.isPaused ? {
            label: text.common.retry, variant: "outline", onPress: () => void statsQuery.refetch(),
          } : undefined} />
      )}
    </Screen>
  );
}

function EvolutionContent({ tab, stats, weekDays, bpmTrend, bpmTrends, locale, text, weeklyGoal, goalLoading }: {
  tab: EvolutionTab;
  stats: NonNullable<ReturnType<typeof getPracticeStats> extends Promise<infer T> ? T : never>;
  weekDays: readonly { date: string; weekday: string; completed: boolean }[];
  bpmTrend?: BpmTrend;
  bpmTrends: readonly BpmTrend[];
  locale: string;
  text: ReturnType<typeof useLocale>["text"];
  weeklyGoal: LocalWeeklyGoal | null;
  goalLoading: boolean;
}) {
  const total = formatTotalTime(stats.totalSeconds, locale);
  const thisWeek = formatTotalTime(stats.weekSeconds, locale);
  const percentage = weeklyGoal
    ? Math.min(100, Math.round((stats.weekDays / weeklyGoal.targetDays) * 100))
    : 0;
  const bpmChange = bpmTrend ? `${bpmTrend.change > 0 ? "+" : ""}${bpmTrend.change}` : "—";
  const bpmPercent = bpmTrend?.first
    ? Math.round((bpmTrend.change / bpmTrend.first) * 100)
    : 0;
  const bpmDetail = bpmTrend
    ? `${bpmTrend.exercise} · ${bpmPercent > 0 ? "+" : ""}${bpmPercent}%`
    : text.evolution.bpmNoRecords;
  const weeklyGoalSeconds = weeklyGoal ? weeklyGoal.targetHoursPerWeek * 3600 : 0;

  if (tab === "bpm") return bpmTrends.length ? (
    <Box gap="md">
      <SectionHeading icon="activity" title={text.evolution.bpmTitle} />
      {bpmTrends.map((trend) => {
        const change = trend.change;
        const changeLabel = `${change > 0 ? "+" : ""}${change} BPM`;
        return (
          <Card key={trend.exercise} gap="md">
            <Box flexDirection="row" alignItems="center" gap="sm">
              <Box flex={1} gap="xs">
                <Text variant="heading">{trend.exercise}</Text>
                <Text variant="caption">{text.evolution.bpmRecentSessions}</Text>
              </Box>
              <Text variant="metric" color={change >= 0 ? "success" : "accent"}>{changeLabel}</Text>
            </Box>
            <TrendChart values={trend.values} label={`${trend.exercise}: ${trend.values.join(", ")} BPM`} />
            <Text variant="caption">{trend.first} → {trend.latest} BPM</Text>
          </Card>
        );
      })}
    </Box>
  ) : (
    <StateNotice title={text.evolution.bpmNoHistory} description={text.evolution.bpmNoRecords} />
  );

  if (tab === "time") return (
    <Box gap="md">
      <SectionHeading icon="clock" title={text.evolution.timeTitle} />
      <MetricCard label={text.evolution.totalTime} value={total} icon="clock" detail={text.evolution.allTime} />
      <Card gap="sm">
        <Box flexDirection="row" alignItems="center" gap="sm">
          <Icon icon="calendar" color="accent" />
          <Text variant="heading" flex={1}>{text.evolution.week}</Text>
        </Box>
        <Text variant="metric">{thisWeek}</Text>
        <Text variant="caption">{text.evolution.daysPracticed(stats.weekDays)}</Text>
        {weeklyGoal && (
          <>
            <ProgressBar value={stats.weekSeconds} target={weeklyGoalSeconds} label={text.evolution.week} />
            <Text variant="caption">{text.evolution.goalWeeklyTime(weeklyGoal.targetHoursPerWeek)}</Text>
          </>
        )}
      </Card>
      {weekDays.length > 0 && (
        <Card gap="sm">
          <Text variant="label">{text.evolution.weekActivity}</Text>
          <WeekDots days={weekDays} locale={locale} />
        </Card>
      )}
    </Box>
  );

  return (
    <Box gap="md">
      <Card gap="md">
        <Box flexDirection="row" alignItems="center" gap="md">
          <Icon icon="zap" color="primary" size={30} />
          <Box flex={1} gap="xxs">
            <Text variant="caption">{text.evolution.streak}</Text>
            <Text variant="metric">{text.common.days(stats.streakDays)}</Text>
            <Text variant="caption">{text.evolution.keepGoing}</Text>
          </Box>
        </Box>
        <WeekDots days={weekDays} locale={locale} />
      </Card>

      {goalLoading ? (
        <StateNotice title={text.evolution.goalLoading} busy />
      ) : weeklyGoal ? (
        <GoalProgressCard days={stats.weekDays} targetDays={weeklyGoal.targetDays}
          percentage={percentage} text={text} />
      ) : (
        <Card gap="sm">
          <Box flexDirection="row" alignItems="center" gap="sm">
            <Icon icon="target" color="accent" />
            <Text variant="heading" flex={1}>{text.evolution.weeklyGoal}</Text>
          </Box>
          <Text variant="label">{text.evolution.noGoal}</Text>
          <Text variant="caption">{text.evolution.noGoalDetail}</Text>
        </Card>
      )}

      <Box flexDirection="row" gap="sm">
        <MetricCard label={text.evolution.bpmMetric} value={bpmChange} icon="activity" detail={bpmDetail}
          trend={bpmTrend ? { values: bpmTrend.values, label: `${bpmTrend.exercise} BPM trend` } : undefined} />
        <MetricCard label={text.evolution.totalTime} value={total} icon="clock" detail={`${text.evolution.week}: ${thisWeek}`} />
      </Box>

      <Card flexDirection="row" alignItems="center" gap="sm">
        <Icon icon="music" color="primary" />
        <Text flex={1} variant="caption" fontStyle="italic">{text.evolution.quote}</Text>
      </Card>
    </Box>
  );
}

function SectionHeading({ icon, title }: { icon: "activity" | "clock" | "target"; title: string }) {
  return (
    <Box flexDirection="row" alignItems="center" gap="sm">
      <Icon icon={icon} color="accent" />
      <Text variant="heading" accessibilityRole="header">{title}</Text>
    </Box>
  );
}

function GoalPanel({ goal, loading, loadError, onRetry, saving, error, daysPracticed, secondsPracticed, onSave, onDelete, locale, text }: {
  goal: LocalWeeklyGoal | null;
  loading: boolean;
  loadError: boolean;
  onRetry: () => void;
  saving: boolean;
  error: boolean;
  daysPracticed?: number;
  secondsPracticed?: number;
  locale: string;
  onSave: (goal: LocalWeeklyGoal) => Promise<LocalWeeklyGoal | null>;
  onDelete: () => Promise<LocalWeeklyGoal | null>;
  text: ReturnType<typeof useLocale>["text"];
}) {
  const [editing, setEditing] = useState(!goal);
  const [targetDays, setTargetDays] = useState(goal?.targetDays ?? 3);
  const [targetHoursPerWeek, setTargetHoursPerWeek] = useState(goal?.targetHoursPerWeek ?? 2);

  useEffect(() => {
    setTargetDays(goal?.targetDays ?? 3);
    setTargetHoursPerWeek(goal?.targetHoursPerWeek ?? 2);
    setEditing(!goal);
  }, [goal]);

  if (loading) return <StateNotice title={text.evolution.goalLoading} busy />;
  if (loadError) return <StateNotice title={text.evolution.goalLoadError}
    action={{ label: text.common.retry, variant: "outline", onPress: onRetry }} />;

  const applyExample = (days: number, hoursPerWeek: number) => {
    setTargetDays(days);
    setTargetHoursPerWeek(hoursPerWeek);
  };
  const save = async () => {
    try {
      await onSave({ targetDays, targetHoursPerWeek });
      setEditing(false);
    } catch { /* The mutation error is shown below. */ }
  };
  const confirmDelete = () => Alert.alert(text.evolution.deleteGoalTitle, text.evolution.deleteGoalDetail, [
    { text: text.common.cancel, style: "cancel" },
    { text: text.evolution.deleteGoal, style: "destructive", onPress: () => { void onDelete().catch(() => undefined); } },
  ]);

  return (
    <Box gap="md">
      <SectionHeading icon="target" title={text.evolution.goalsTitle} />
      <Text variant="caption">{text.evolution.goalStoredLocally}</Text>

      {goal && !editing ? (
        <>
          {daysPracticed !== undefined ? (
            <GoalProgressCard days={daysPracticed} targetDays={goal.targetDays}
              percentage={Math.min(100, Math.round((daysPracticed / goal.targetDays) * 100))} text={text} />
          ) : <Text variant="caption">{text.evolution.currentProgressLoading}</Text>}
          {secondsPracticed !== undefined && (
            <Card gap="sm">
              <Box flexDirection="row" alignItems="center" gap="sm">
                <Icon icon="clock" color="accent" />
                <Text variant="heading" flex={1}>{text.evolution.week}</Text>
              </Box>
              <Text variant="metric">{formatTotalTime(secondsPracticed, locale)} / {formatHours(goal.targetHoursPerWeek, locale)} h</Text>
              <ProgressBar value={secondsPracticed} target={goal.targetHoursPerWeek * 3600} label={text.evolution.week} />
              <Text variant="caption">{text.evolution.goalWeeklyTime(goal.targetHoursPerWeek)}</Text>
            </Card>
          )}
          <Button label={text.evolution.editGoal} icon="edit-2" variant="outline"
            disabled={saving} onPress={() => setEditing(true)} />
          <Button label={text.evolution.deleteGoal} icon="trash-2" variant="danger"
            disabled={saving} onPress={confirmDelete} />
        </>
      ) : editing ? (
        <Card gap="md">
          <Box gap="xs">
            <Text variant="heading">{goal ? text.evolution.editGoal : text.evolution.createGoal}</Text>
            <Text variant="caption">{text.evolution.goalFormHint}</Text>
          </Box>
          <Text variant="label">{text.evolution.goalExamples}</Text>
          <Pressable accessibilityRole="button" onPress={() => applyExample(3, 2)}>
            <Card selected={targetDays === 3 && targetHoursPerWeek === 2} padding="sm">
              <Text variant="label">{text.evolution.goalStarterExample}</Text>
              <Text variant="caption">{text.evolution.goalStarterDetails}</Text>
            </Card>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => applyExample(5, 5)}>
            <Card selected={targetDays === 5 && targetHoursPerWeek === 5} padding="sm">
              <Text variant="label">{text.evolution.goalSteadyExample}</Text>
              <Text variant="caption">{text.evolution.goalSteadyDetails}</Text>
            </Card>
          </Pressable>
          <Stepper label={text.evolution.goalDays} value={targetDays} min={1} max={7}
            decrementLabel={text.evolution.decreaseGoalDays} incrementLabel={text.evolution.increaseGoalDays}
            onChange={setTargetDays} />
          <Stepper label={text.evolution.goalHours} value={targetHoursPerWeek} min={0.5} max={40} step={0.5}
            decrementLabel={text.evolution.decreaseGoalHours} incrementLabel={text.evolution.increaseGoalHours}
            valueFormatter={(value) => formatHours(value, locale)} onChange={setTargetHoursPerWeek} />
          {error && <Text color="danger" accessibilityLiveRegion="polite">{text.evolution.goalSaveError}</Text>}
          <Button label={saving ? text.evolution.savingGoal : text.evolution.saveGoal}
            icon="check" busy={saving} onPress={() => void save()} />
          <Button label={text.common.cancel} variant="ghost" disabled={saving}
            onPress={() => {
              setTargetDays(goal?.targetDays ?? 3);
              setTargetHoursPerWeek(goal?.targetHoursPerWeek ?? 2);
              setEditing(false);
            }} />
        </Card>
      ) : (
        <Card gap="md">
          <Text variant="heading">{text.evolution.noGoal}</Text>
          <Text variant="caption">{text.evolution.noGoalDetail}</Text>
          <Button label={text.evolution.createGoal} icon="plus" onPress={() => setEditing(true)} />
        </Card>
      )}
      {error && !editing && <Text color="danger" accessibilityLiveRegion="polite">{text.evolution.goalDeleteError}</Text>}
    </Box>
  );
}

function GoalProgressCard({ days, targetDays, percentage, text }: {
  days: number; targetDays: number; percentage: number; text: ReturnType<typeof useLocale>["text"];
}) {
  return (
    <Card gap="sm">
      <Box flexDirection="row" alignItems="center" gap="sm">
        <Icon icon="target" color="accent" />
        <Text variant="heading" flex={1}>{text.evolution.weeklyGoal}</Text>
      </Box>
      <Box flexDirection="row" alignItems="center" justifyContent="space-between" gap="sm">
        <Text variant="metric">{text.evolution.goalDaysProgress(days, targetDays)}</Text>
        <Text variant="caption">{percentage}%</Text>
      </Box>
      <ProgressBar value={days} target={targetDays} label={text.evolution.weeklyGoal} />
    </Card>
  );
}

function WeekDots({ days, locale }: { days: readonly { date: string; weekday: string; completed: boolean }[]; locale: string }) {
  return (
    <Box flexDirection="row" gap="xs">
      {days.map((day) => (
        <Box key={day.date} flex={1} alignItems="center" gap="xs" accessible
          accessibilityLabel={`${formatPracticeDate(day.date, { weekday: "long" }, locale)} ${day.date}`}
          accessibilityState={{ checked: day.completed }}>
          <Text variant="caption" textAlign="center">{day.weekday}</Text>
          <Box width={10} height={10} borderRadius="pill" backgroundColor={day.completed ? "success" : "border"} />
        </Box>
      ))}
    </Box>
  );
}
