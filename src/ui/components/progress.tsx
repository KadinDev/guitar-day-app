import { Pressable } from "react-native";
import { Box, Text, type Theme, type ThemeColor } from "../theme";
import { Card, Icon, type IconName } from "./foundation";

function fraction(value: number, target: number) {
  return Number.isFinite(value) && Number.isFinite(target) && target > 0
    ? Math.min(1, Math.max(0, value / target)) : 0;
}

export function ProgressBar({ value, target, label, color = "success" }: {
  value: number; target: number; label: string; color?: ThemeColor;
}) {
  const percentage = fraction(value, target) * 100;
  return (
    <Box accessibilityRole="progressbar" accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(percentage) }}
      height={8} backgroundColor="border" borderRadius="pill" overflow="hidden">
      <Box height="100%" width={`${percentage}%`} backgroundColor={color} borderRadius="pill" />
    </Box>
  );
}

export function ProgressRing({ value, target, label, unit, detail, icon, valueLabel }: {
  value: number; target: number; label: string; unit?: string; detail?: string; icon?: IconName; valueLabel?: string;
}) {
  const percentage = fraction(value, target);
  const segments = 48;
  return (
    <Box width={150} height={150} alignSelf="center" alignItems="center" justifyContent="center" accessible
      accessibilityRole="progressbar" accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(percentage * 100),
        text: valueLabel && detail ? `${valueLabel}, ${detail}` : `${value} / ${target}${unit ? ` ${unit}` : ""}` }}>
      {Array.from({ length: segments }, (_, index) => {
        const angle = (index * Math.PI * 2) / segments;
        return <Box key={index} position="absolute" width={8} height={8} borderRadius="pill"
          left={71 + Math.sin(angle) * 66} top={71 - Math.cos(angle) * 66}
          backgroundColor={index < Math.round(percentage * segments) ? "primary" : "border"} />;
      })}
      {icon && <Icon icon={icon} color="primary" />}
      <Text variant="metric">{valueLabel ?? `${value}${unit ? ` ${unit}` : ""}`}</Text>
      {detail && <Text variant="caption" textAlign="center">{detail}</Text>}
    </Box>
  );
}

export type CalendarDay<T extends string = string> = {
  id: T; label: string; date?: string; accessibilityLabel?: string; completed?: boolean;
};

export function WeekStrip<T extends string>({ days, selected, onSelect }: {
  days: readonly CalendarDay<T>[]; selected?: T; onSelect?: (id: T) => void;
}) {
  return (
    <Box flexDirection="row" gap="xs">
      {days.map((day) => {
        const content = (
          <Box alignItems="center" gap="xs" paddingVertical="sm" borderRadius="sm" minHeight={44}
            borderWidth={1} borderColor={day.id === selected ? "accent" : "border"}
            backgroundColor={day.id === selected ? "selected" : "surface"}>
            <Text variant="caption" textAlign="center">{day.label}</Text>
            {day.date && <Text variant="label" textAlign="center">{day.date}</Text>}
            <Box width={7} height={7} borderRadius="pill" backgroundColor={day.completed ? "success" : "border"} />
          </Box>
        );
        return onSelect ? (
          <Pressable key={day.id} style={{ flex: 1 }} accessibilityRole="button"
            accessibilityLabel={day.accessibilityLabel ?? [day.label, day.date].filter(Boolean).join(" ")}
            accessibilityState={{ selected: day.id === selected }} onPress={() => onSelect(day.id)}>{content}</Pressable>
        ) : <Box key={day.id} flex={1} accessible accessibilityLabel={day.accessibilityLabel}>{content}</Box>;
      })}
    </Box>
  );
}

export function TrendChart({ values, label }: { values: readonly number[]; label: string }) {
  const valid = values.filter(Number.isFinite).slice(-24);
  const min = Math.min(...valid);
  const range = Math.max(...valid) - min;
  return (
    <Box height={36} flexDirection="row" alignItems="flex-end" gap="xxs"
      accessible accessibilityRole="image" accessibilityLabel={label}>
      {valid.map((value, index) => <Box key={index} flex={1} height={range ? 4 + (value - min) / range * 32 : 18}
        borderRadius="sm" backgroundColor={index === valid.length - 1 ? "accent" : "success"} />)}
    </Box>
  );
}

export function MetricCard({ label, value, detail, icon, trend }: {
  label: string; value: string; detail?: string; icon?: IconName;
  trend?: { values: readonly number[]; label: string };
}) {
  return (
    <Card flexGrow={1}>
      <Box flexDirection="row" alignItems="center" gap="sm">
        {icon && <Icon icon={icon} color="accent" size={18} />}
        <Text variant="caption" flex={1}>{label}</Text>
      </Box>
      <Text variant="metric">{value}</Text>
      {trend && <TrendChart {...trend} />}
      {detail && <Text variant="caption">{detail}</Text>}
    </Card>
  );
}
