import type { ReactNode } from "react";
import { Pressable } from "react-native";
import { Box, Text } from "../theme";
import { Button, Card, Icon, type ButtonProps, type IconName } from "./foundation";
import { Stepper } from "./forms";
import { ProgressBar, WeekStrip, type CalendarDay } from "./progress";
import { AudioPlayer, type AudioPlayerProps } from "./media";

export function SectionTitle({ title, action }: {
  title: string; action?: { label: string; onPress: () => void };
}) {
  return (
    <Box flexDirection="row" alignItems="center" justifyContent="space-between" gap="md">
      <Text flex={1} variant="heading" accessibilityRole="header">{title}</Text>
      {action && <Button {...action} variant="ghost" />}
    </Box>
  );
}

export function PracticeRow({ title, date, details, icon = "music", completed, completedLabel = "Completed", onPress, action }: {
  title: string; date?: string; details?: string; icon?: IconName; completed?: boolean;
  completedLabel?: string; onPress?: () => void; action?: ReactNode;
}) {
  const content = (
    <Box flexDirection="row" alignItems="center" flex={1} minHeight={44} gap="md">
      <Icon icon={icon} color="primary" />
      <Box flex={1}>
        {date && <Text variant="caption">{date}</Text>}
        <Text variant="label">{title}</Text>
        {details && <Text variant="caption">{details}</Text>}
      </Box>
      {completed && <Box accessible accessibilityLabel={completedLabel}><Icon icon="check-circle" color="success" /></Box>}
    </Box>
  );
  return (
    <Card flexDirection="row" alignItems="center" gap="md">
      {onPress ? (
        <Pressable accessibilityRole="button" onPress={onPress}
          style={({ pressed }) => ({ flex: 1, opacity: pressed ? 0.72 : 1 })}>
          {content}
        </Pressable>
      ) : content}
      {action}
    </Card>
  );
}

export function GoalCard({ label, value, target, summary, icon, children }: {
  label: string; value: number; target: number; summary: string; icon: IconName; children?: ReactNode;
}) {
  return (
    <Card>
      <Box flexDirection="row" alignItems="center" gap="sm">
        <Icon icon={icon} color="accent" />
        <Text variant="heading" flex={1}>{label}</Text>
      </Box>
      <Text variant="metric">{summary}</Text>
      <ProgressBar value={value} target={target} label={label} />
      {children}
    </Card>
  );
}

export function GoalEditorCard({ label, value, target, summary, icon, min, max, step, onChange }: {
  label: string; value: number; target: number; summary: string; icon: IconName;
  min: number; max: number; step?: number; onChange: (target: number) => void;
}) {
  return (
    <GoalCard label={label} value={value} target={target} summary={summary} icon={icon}>
      <Stepper label={label} value={target} min={min} max={max} step={step} onChange={onChange} />
    </GoalCard>
  );
}

export function StreakCard({ label, summary, days }: {
  label: string; summary: string; days: readonly CalendarDay[];
}) {
  return (
    <Card>
      <Box flexDirection="row" alignItems="center" gap="md">
        <Icon icon="zap" color="primary" size={30} />
        <Box flex={1}>
          <Text variant="caption">{label}</Text>
          <Text variant="metric">{summary}</Text>
        </Box>
      </Box>
      <WeekStrip days={days} />
    </Card>
  );
}

export function ComparisonCard({ title, date, before, after, action }: {
  title: string; date?: string;
  before: { label: string; audio: AudioPlayerProps };
  after: { label: string; audio: AudioPlayerProps };
  action?: ButtonProps;
}) {
  return (
    <Card>
      <Text variant="heading">{title}</Text>
      {date && <Text variant="caption">{date}</Text>}
      <Text variant="label">{before.label}</Text>
      <AudioPlayer {...before.audio} />
      <Text variant="label">{after.label}</Text>
      <AudioPlayer {...after.audio} />
      {action && <Button {...action} />}
    </Card>
  );
}
