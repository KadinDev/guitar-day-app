import { skipToken, useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { formatPracticeDate } from "../../../src/domains/practiceDate";
import { formatTrainingDuration, trainingDifficulty } from "../../../src/domains/practicePresentation";
import { useAuth } from "../../../src/infra/auth/AuthProvider";
import { useLocale } from "../../../src/locale/LocaleProvider";
import { getPracticeDetail } from "../../../src/repositories/practiceRepository";
import { CACHE } from "../../../src/infra/cache/policy";
import { MainHeader } from "../../../src/ui/MainHeader";
import { Card, Header, Icon, MetricCard, Screen, StateNotice } from "../../../src/ui/components";
import { Box, Text } from "../../../src/ui/theme";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function TrainingDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const userId = session?.user.id;
  const { locale, text } = useLocale();
  const valid = typeof id === "string" && uuid.test(id);
  const detail = useQuery({
    queryKey: [userId, "practice-detail", valid ? id : null],
    queryFn: valid && userId ? ({ signal }) => getPracticeDetail(userId, id, signal) : skipToken,
    staleTime: CACHE.practiceDetailStaleTime,
  });

  const row = detail.data;
  const exercise = row?.practice_entries[0];
  const difficulty = exercise ? trainingDifficulty(exercise.difficulty, text.training) : undefined;
  const back = () => router.dismissTo("/training");

  return (
    <Screen edges={["top"]}>
      <MainHeader />
      <Header title={text.training.detail} onBack={back} backLabel={text.training.back} />
      {!valid || row === null ? (
        <StateNotice title={text.training.notFound}
          action={{ label: text.training.back, variant: "outline", onPress: back }} />
      ) : row ? (
        <>
          <Card flexDirection="row" alignItems="center" gap="md" borderColor="selected">
            <Box width={54} height={54} borderRadius="md" backgroundColor="selected" alignItems="center" justifyContent="center">
              <Icon icon="music" color="accent" size={27} />
            </Box>
            <Box flex={1} gap="xs">
              <Text variant="heading">{exercise?.exercise_name ?? text.training.session}</Text>
              <Text variant="caption">{formatPracticeDate(row.practice_date, { dateStyle: "long" }, locale)}</Text>
            </Box>
            <Box accessible accessibilityLabel={text.common.completed}>
              <Icon icon="check-circle" color="success" size={24} />
            </Box>
          </Card>
          <Box gap="sm">
            <Box flexDirection="row" gap="sm">
              {exercise && <Box flex={1}><MetricCard label={text.training.tempo} value={`${exercise.bpm} BPM`} icon="activity" /></Box>}
              <Box flex={1}><MetricCard label={text.training.duration}
                value={formatTrainingDuration(row.duration_seconds, text.common)} icon="clock" /></Box>
            </Box>
            {difficulty && <MetricCard label={text.training.difficulty} value={difficulty} icon="bar-chart-2" />}
          </Box>
          <Card gap="md">
            <Box flexDirection="row" alignItems="center" gap="sm">
              <Icon icon="file-text" color="muted" />
              <Text variant="heading">{text.training.notes}</Text>
            </Box>
            <Text selectable color={row.notes?.trim() ? "text" : "muted"}>
              {row.notes?.trim() ? row.notes : text.training.emptyNotes}
            </Text>
          </Card>
        </>
      ) : (
        <StateNotice title={detail.isPaused ? text.common.offline : detail.isError ? text.training.detailError : text.training.detailLoading}
          busy={detail.isPending && !detail.isPaused}
          action={detail.isError && !detail.isPaused ? {
            label: text.common.retry, variant: "outline", onPress: () => void detail.refetch(),
          } : undefined} />
      )}
    </Screen>
  );
}
