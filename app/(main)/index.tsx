import { useState } from "react";
import { Image, StyleSheet } from "react-native";
import { router } from "expo-router";
import {
  formatHomeDate,
  formatPracticeDate,
} from "../../src/domains/practiceDate";
import { getWarmUp } from "../../src/domains/practiceSuggestions";
import { useTodayPractice } from "../../src/domains/useTodayPractice";
import { useLocale } from "../../src/locale/LocaleProvider";
import { MainHeader } from "../../src/ui/MainHeader";
import {
  Card,
  Header,
  Icon,
  IconButton,
  PracticeRow,
  ProgressRing,
  Screen,
  SectionTitle,
  Sheet,
  StateNotice,
} from "../../src/ui/components";
import { Box, Text } from "../../src/ui/theme";

const goalMinutes = 30;
const goalSeconds = goalMinutes * 60;
const guitarArtwork = require("../../assets/auth-guitar.jpg");

function formatPracticeTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  if (!minutes && seconds > 0) return "<1 min";
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function WarmUpSuggestion({
  date,
  loggedExercises,
}: {
  date: string;
  loggedExercises: readonly string[];
}) {
  const { locale, text } = useLocale();
  const [open, setOpen] = useState(false);
  const warmUp = getWarmUp(date, locale);
  const keys = warmUp.exerciseNames.map((name) => name.toLowerCase());
  const completed = loggedExercises.some((exercise) =>
    keys.includes(exercise.trim().toLowerCase()),
  );

  return (
    <Box gap="sm">
      <SectionTitle title={text.home.suggestions} />
      <PracticeRow
        title={text.home.warmUp}
        details={`${warmUp.title} · ${text.common.minutes(warmUp.minutes)}`}
        icon="activity"
        completed={completed}
        completedLabel={text.common.completed}
        onPress={() => setOpen(true)}
      />
      <Sheet
        open={open}
        title={warmUp.title}
        closeLabel={text.common.close}
        onClose={() => setOpen(false)}
      >
        <Text color="muted">{text.common.minutes(warmUp.minutes)}</Text>
        <Text>{warmUp.directions}</Text>
      </Sheet>
    </Box>
  );
}

export default function Home() {
  const { locale, text } = useLocale();
  const { date, day, timezone } = useTodayPractice(locale);
  const calendar = date ? formatHomeDate(date, locale) : undefined;
  const logged = day.data;
  const failed = (locale === "en-US" && timezone.isError) || day.isError;
  const offline = (locale === "en-US" && timezone.isPaused) || day.isPaused;

  function refreshPractice() {
    if (!date) void timezone.refetch();
    else void day.refetch();
  }

  return (
    <Screen edges={["top"]}>
      <MainHeader />
      <Header
        title={text.home.title}
        subtitle={text.home.subtitle}
        action={
          date &&
          calendar && (
            <Card
              alignItems="center"
              padding="sm"
              accessibilityLabel={formatPracticeDate(
                date,
                { dateStyle: "full" },
                locale,
              )}
              accessible
            >
              <Text variant="caption">{calendar.weekday}</Text>
              <Text variant="label">{calendar.label}</Text>
            </Card>
          )
        }
      />
      {logged ? (
        <Card padding="xl" gap="md" alignItems="center" overflow="hidden">
          <Image
            source={guitarArtwork}
            resizeMode="cover"
            accessible={false}
            style={styles.cardArtwork}
          />
          <ProgressRing
            label={text.home.goal}
            value={logged.durationSeconds}
            target={goalSeconds}
            valueLabel={formatPracticeTime(logged.durationSeconds)}
            detail={text.home.goalDuration(goalMinutes)}
            icon="zap"
          />
          <Text color="muted" textAlign="center">
            {logged.durationSeconds >= goalSeconds
              ? text.home.goalReached
              : logged.sessionCount
                ? text.home.inProgress
                : text.home.ready}
          </Text>
          {failed && (
            <Text variant="caption" textAlign="center">
              {text.home.cached}
            </Text>
          )}
        </Card>
      ) : (
        <StateNotice
          title={
            offline
              ? text.common.offline
              : failed
                ? text.home.loadError
                : text.home.loading
          }
          description={offline ? text.home.reconnect : undefined}
          busy={!failed && !offline}
          action={
            failed && !offline
              ? {
                  label: text.common.retry,
                  variant: "outline",
                  onPress: refreshPractice,
                }
              : undefined
          }
        />
      )}
      {date && (
        <WarmUpSuggestion
          key={date}
          date={date}
          loggedExercises={logged?.exerciseNames ?? []}
        />
      )}
      <Card flexDirection="row" alignItems="center" gap="sm">
        <Icon icon="trending-up" color="primary" />
        <Text flex={1} variant="caption" fontStyle="italic">
          {text.home.motto}
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cardArtwork: {
    position: "absolute",
    top: 0,
    right: 0,
    width: "68%",
    height: "125%",
    opacity: 0.3,
  },
});
