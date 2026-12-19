import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { formatPracticeDate } from "../../../src/domains/practiceDate";
import { usePracticeCalendarDate } from "../../../src/domains/useTodayPractice";
import { useAuth } from "../../../src/infra/auth/AuthProvider";
import { useLocale } from "../../../src/locale/LocaleProvider";
import { createPractice } from "../../../src/repositories/practiceRepository";
import { MainHeader } from "../../../src/ui/MainHeader";
import { Button, Card, ChoiceGroup, Field, Header, Icon, Screen, Stepper, StateNotice } from "../../../src/ui/components";
import { Box, Text } from "../../../src/ui/theme";

function isPracticeDate(value: string | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export default function NewTraining() {
  const { date: selectedDate } = useLocalSearchParams<{ date?: string }>();
  const { session } = useAuth();
  const userId = session?.user.id;
  const { locale, text } = useLocale();
  const { date: today, timezone } = usePracticeCalendarDate(locale);
  const date = isPracticeDate(selectedDate) ? selectedDate : today;
  const queryClient = useQueryClient();
  const [exerciseName, setExerciseName] = useState("");
  const [minutes, setMinutes] = useState(15);
  const [bpm, setBpm] = useState(80);
  const [difficulty, setDifficulty] = useState("3");
  const [notes, setNotes] = useState("");
  const [validationError, setValidationError] = useState(false);
  const mutation = useMutation({
    mutationFn: () => {
      if (!userId || !date) throw new Error("Practice date is unavailable.");
      return createPractice(userId, {
        practiceDate: date,
        durationSeconds: minutes * 60,
        exerciseName: exerciseName.trim(),
        bpm,
        difficulty: Number(difficulty),
        notes: notes.trim(),
      });
    },
    onSuccess: async (id) => {
      if (userId) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: [userId, "practice-summary"] }),
          queryClient.invalidateQueries({ queryKey: [userId, "practice-history"] }),
          queryClient.invalidateQueries({ queryKey: [userId, "practice-week"] }),
          queryClient.invalidateQueries({ queryKey: [userId, "practice-day", date] }),
          queryClient.invalidateQueries({ queryKey: [userId, "practice-statistics"] }),
        ]);
      }
      router.replace({ pathname: "/training/[id]", params: { id } });
    },
  });

  function save() {
    const name = exerciseName.trim();
    if (!name || name.length > 120) {
      setValidationError(true);
      return;
    }
    setValidationError(false);
    mutation.mutate();
  }

  return (
    <Screen edges={["top"]}>
      <MainHeader />
      <Header title={text.training.newPractice} subtitle={text.training.newPracticeSubtitle}
        onBack={() => router.dismissTo("/training")} backLabel={text.training.back} />
      {!date ? (
        <StateNotice
          title={timezone.isError ? text.training.calendarError : text.training.savingPractice}
          busy={!timezone.isError}
          action={timezone.isError ? { label: text.common.retry, variant: "outline", onPress: () => void timezone.refetch() } : undefined}
        />
      ) : (
        <>
          <Card flexDirection="row" alignItems="center" gap="sm"
            backgroundColor="primary" borderColor="primary">
            <Icon icon="calendar" color="onPrimary" />
            <Box>
              <Text variant="caption" color="onPrimary">{text.training.practiceDate}</Text>
              <Text variant="label" color="onPrimary" fontWeight="700">
                {formatPracticeDate(date, { dateStyle: "long" }, locale)}
              </Text>
            </Box>
          </Card>
          <Field
            label={text.training.exerciseName}
            placeholder={text.training.titlePlaceholder}
            value={exerciseName}
            onChangeText={setExerciseName}
            maxLength={120}
            returnKeyType="next"
            error={validationError ? text.training.exerciseNameRequired : undefined}
          />
          <Card gap="md">
            <Stepper label={text.training.durationField} value={minutes} min={5} max={240} step={5}
              decrementLabel={text.training.decreaseDuration} incrementLabel={text.training.increaseDuration}
              onChange={setMinutes} />
            <Box height={1} backgroundColor="border" />
            <Stepper label={text.training.tempoField} value={bpm} min={20} max={400}
              decrementLabel={text.training.decreaseTempo} incrementLabel={text.training.increaseTempo}
              onChange={setBpm} />
          </Card>
          <Box gap="sm">
            <Text variant="label">{text.training.difficultyLabel}</Text>
            <ChoiceGroup
              value={difficulty}
              onChange={setDifficulty}
              wrap
              options={text.training.difficultyLevels.map((label, index) => ({
                value: String(index + 1), label,
              }))}
            />
          </Box>
          <Field
            label={text.training.notes}
            placeholder={text.training.notePlaceholder}
            hint={text.training.noteHint}
            value={notes}
            onChangeText={setNotes}
            maxLength={2000}
            showCount
            multiline
            textAlignVertical="top"
          />
          <Card flexDirection="row" alignItems="flex-start" gap="sm" backgroundColor="selected" borderColor="accent">
            <Icon icon="trending-up" color="accent" />
            <Box flex={1} gap="xs">
              <Text variant="label">{text.training.bpmTipTitle}</Text>
              <Text variant="caption" color="text">{text.training.bpmTip}</Text>
            </Box>
          </Card>
          {mutation.isError && <StateNotice title={(mutation.error as (Error & { code?: string }) | null)?.code === "FREE_DAILY_PRACTICE_LIMIT" ? text.training.practiceLimitReached : text.training.savePracticeError} />}
          <Button label={text.training.savePractice} icon="check" onPress={save} busy={mutation.isPending} />
        </>
      )}
    </Screen>
  );
}
