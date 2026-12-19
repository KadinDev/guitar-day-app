import type { messages, AppLocale } from "../locale/messages";

type TrainingMessages = (typeof messages)[AppLocale];

export function formatTrainingDuration(seconds: number, text: TrainingMessages["common"]) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  if (!minutes) return text.seconds(seconds);
  if (!remainder) return text.minutes(minutes);
  return `${text.minutes(minutes)} ${text.seconds(remainder)}`;
}

export function trainingDifficulty(level: number, text: TrainingMessages["training"]) {
  return text.difficultyLevels[level - 1];
}
