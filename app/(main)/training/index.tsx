import { useState } from "react";
import { Alert } from "react-native";
import {
  skipToken,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { router } from "expo-router";
import Animated, {
  FadeInDown,
  FadeOutLeft,
  LinearTransition,
  ReduceMotion,
} from "react-native-reanimated";
import {
  formatHomeDate,
  formatPracticeDate,
  practiceWeekStart,
  shiftPracticeDate,
} from "../../../src/domains/practiceDate";
import {
  formatTrainingDuration,
  trainingDifficulty,
} from "../../../src/domains/practicePresentation";
import { usePracticeSummary } from "../../../src/domains/usePracticeSummary";
import { usePracticeCalendarDate } from "../../../src/domains/useTodayPractice";
import { useAuth } from "../../../src/infra/auth/AuthProvider";
import { useLocale } from "../../../src/locale/LocaleProvider";
import {
  deletePractice,
  getPracticeHistory,
  getPracticeWeek,
  type HistoryCursor,
} from "../../../src/repositories/practiceRepository";
import { CACHE } from "../../../src/infra/cache/policy";
import { MainHeader } from "../../../src/ui/MainHeader";
import {
  Button,
  Card,
  FloatingActionButton,
  Header,
  IconButton,
  PracticeRow,
  Screen,
  SectionTitle,
  StateNotice,
  WeekStrip,
} from "../../../src/ui/components";
import { Box, Text } from "../../../src/ui/theme";

type HistoryView = { type: "recent" | "all" } | { type: "day"; date?: string };
const rowLayout = LinearTransition.duration(200).reduceMotion(
  ReduceMotion.System,
);

export default function Training() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const { locale, text } = useLocale();
  const queryClient = useQueryClient();
  const [weekOffset, setWeekOffset] = useState(0);
  const [view, setView] = useState<HistoryView>({ type: "day" });
  const { date: today, timezone } = usePracticeCalendarDate(locale);
  const start = today
    ? shiftPracticeDate(practiceWeekStart(today), weekOffset * 7)
    : undefined;
  const end = start && shiftPracticeDate(start, 6);
  const selectedDay = view.type === "day" ? (view.date ?? today) : undefined;
  const historyFilter =
    view.type === "all" ? "all" : (selectedDay ?? "unselected");

  const recent = usePracticeSummary();
  const calendar = useQuery({
    queryKey: [userId, "practice-week", start],
    queryFn:
      userId && start && end
        ? ({ signal }) => getPracticeWeek(userId, start, end, signal)
        : skipToken,
    staleTime: CACHE.practiceStaleTime,
  });
  const history = useInfiniteQuery({
    queryKey: [userId, "practice-history", historyFilter],
    queryFn:
      userId && (view.type === "all" || selectedDay)
        ? ({ pageParam, signal }) =>
            getPracticeHistory(userId, selectedDay, pageParam, signal)
        : skipToken,
    initialPageParam: null as HistoryCursor | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    staleTime: CACHE.practiceStaleTime,
  });
  const remove = useMutation({
    mutationFn: async ({ id }: { id: string; date: string }) => {
      if (!userId) throw new Error("Account unavailable.");
      const deleted = await deletePractice(userId, id);
      if (!deleted) throw new Error("Practice session not found.");
      return id;
    },
    onSuccess: async (_id, { date }) => {
      if (!userId) return;
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: [userId, "practice-summary"],
        }),
        queryClient.invalidateQueries({
          queryKey: [userId, "practice-history"],
        }),
        queryClient.invalidateQueries({ queryKey: [userId, "practice-week"] }),
        queryClient.invalidateQueries({
          queryKey: [userId, "practice-day", date],
        }),
        queryClient.invalidateQueries({
          queryKey: [userId, "practice-statistics"],
        }),
      ]);
    },
  });

  const result = view.type === "recent" ? recent : history;
  const recentRows = recent.data ?? [];
  const newestPracticeDate = recentRows[0]?.practice_date;
  const newestDateCount = recentRows.filter(
    (row) => row.practice_date === newestPracticeDate,
  ).length;
  const recentLimit = Math.max(4, newestDateCount);
  const sessions =
    view.type === "recent"
      ? recent.data?.slice(0, recentLimit)
      : history.data?.pages.flatMap((page) => page.sessions);
  const practiced = new Set(
    calendar.data ?? recent.data?.map((session) => session.practice_date),
  );
  const days = start
    ? Array.from({ length: 7 }, (_, index) => {
        const id = shiftPracticeDate(start, index);
        const completed = practiced.has(id);
        const dateLabel = formatPracticeDate(id, { dateStyle: "full" }, locale);
        return {
          id,
          label: formatHomeDate(id, locale).weekday,
          date: formatPracticeDate(id, { day: "numeric" }, locale),
          completed,
          accessibilityLabel: completed
            ? text.training.practicedOn(dateLabel)
            : dateLabel,
        };
      })
    : [];
  const heading = selectedDay
    ? formatPracticeDate(selectedDay, { dateStyle: "long" }, locale)
    : view.type === "all"
      ? text.training.all
      : view.type === "recent"
        ? text.training.recent
        : text.training.loading;

  function moveWeek(direction: number) {
    if (!start) return;
    const nextOffset = Math.min(0, weekOffset + direction);
    const nextStart = shiftPracticeDate(start, (nextOffset - weekOffset) * 7);
    setWeekOffset(nextOffset);
    setView({
      type: "day",
      date: nextOffset === 0 && today ? today : nextStart,
    });
  }

  function confirmDelete(id: string, date: string) {
    Alert.alert(
      text.training.deletePracticeConfirmTitle,
      text.training.deletePracticeConfirm,
      [
        { text: text.common.cancel, style: "cancel" },
        {
          text: text.common.delete,
          style: "destructive",
          onPress: () => remove.mutate({ id, date }),
        },
      ],
    );
  }

  function openNewPractice() {
    const practiceDate = selectedDay ?? (weekOffset === 0 ? today : start);
    router.push(
      practiceDate
        ? { pathname: "/training/new", params: { date: practiceDate } }
        : "/training/new",
    );
  }

  return (
    <Screen
      edges={["top"]}
      floatingAction={
        <FloatingActionButton
          label={text.training.newPractice}
          onPress={openNewPractice}
        />
      }
    >
      <MainHeader />
      <Header title={text.training.title} subtitle={text.training.subtitle} />
      {start && end ? (
        <Card gap="xs" padding="sm">
          <Box flexDirection="row" alignItems="center">
            <IconButton
              icon="chevron-left"
              label={text.training.previousWeek}
              onPress={() => moveWeek(-1)}
            />
            <Text flex={1} variant="label" textAlign="center">
              {weekOffset === 0
                ? text.training.currentWeek
                : `${formatHomeDate(start, locale).label} – ${formatHomeDate(end, locale).label}`}
            </Text>
            <IconButton
              icon="chevron-right"
              label={text.training.nextWeek}
              disabled={weekOffset === 0}
              onPress={() => moveWeek(1)}
            />
          </Box>
          <WeekStrip
            days={days}
            selected={selectedDay}
            onSelect={(date) => setView({ type: "day", date })}
          />
          {calendar.isError && (
            <Button
              label={text.training.calendarError}
              onPress={() => void calendar.refetch()}
              variant="ghost"
            />
          )}
        </Card>
      ) : timezone.isError ? (
        <StateNotice
          title={text.training.calendarError}
          action={{
            label: text.common.retry,
            variant: "outline",
            onPress: () => void timezone.refetch(),
          }}
        />
      ) : null}

      {remove.isError && (
        <StateNotice title={text.training.deletePracticeError} />
      )}
      {!sessions ? (
        <StateNotice
          title={
            result.isPaused
              ? text.common.offline
              : result.isError
                ? text.training.loadError
                : text.training.loading
          }
          busy={result.isPending && !result.isPaused}
          action={
            result.isError && !result.isPaused
              ? {
                  label: text.common.retry,
                  variant: "outline",
                  onPress: () => void result.refetch(),
                }
              : undefined
          }
        />
      ) : sessions.length === 0 ? (
        <StateNotice
          title={selectedDay ? text.training.dayEmpty : text.training.empty}
          description={selectedDay ? undefined : text.training.emptyDetail}
        />
      ) : (
        <Box gap="sm">
          {sessions.map((row, index) => {
            const exercise = row.practice_entries[0];
            const duration = formatTrainingDuration(
              row.duration_seconds,
              text.common,
            );
            const details = [
              duration,
              exercise && `${exercise.bpm} BPM`,
              exercise &&
                trainingDifficulty(exercise.difficulty, text.training),
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <Animated.View
                key={row.id}
                collapsable={false}
                entering={FadeInDown.delay(Math.min(index * 32, 128))
                  .duration(220)
                  .reduceMotion(ReduceMotion.System)}
                exiting={FadeOutLeft.duration(180).reduceMotion(
                  ReduceMotion.System,
                )}
                layout={rowLayout}
              >
                <PracticeRow
                  title={exercise?.exercise_name ?? text.training.session}
                  date={formatPracticeDate(
                    row.practice_date,
                    { dateStyle: "medium" },
                    locale,
                  )}
                  details={details}
                  completed
                  completedLabel={text.common.completed}
                  onPress={() =>
                    router.push({
                      pathname: "/training/[id]",
                      params: { id: row.id },
                    })
                  }
                  action={
                    <IconButton
                      icon="trash-2"
                      label={text.training.deletePractice}
                      color="danger"
                      disabled={remove.isPending}
                      onPress={() => confirmDelete(row.id, row.practice_date)}
                    />
                  }
                />
              </Animated.View>
            );
          })}
          {view.type !== "recent" && history.hasNextPage && (
            <Button
              label={
                history.isFetchNextPageError
                  ? text.common.retry
                  : text.training.loadMore
              }
              variant="outline"
              busy={history.isFetchingNextPage}
              onPress={() => void history.fetchNextPage()}
            />
          )}
        </Box>
      )}
    </Screen>
  );
}
