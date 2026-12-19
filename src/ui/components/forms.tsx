import { useState } from "react";
import { Pressable, Switch, TextInput, type TextInputProps } from "react-native";
import { useTheme } from "@shopify/restyle";
import { Box, Text, type Theme } from "../theme";
import { Icon, IconButton, type IconName } from "./foundation";

export type FieldProps = Omit<TextInputProps, "style"> & {
  label: string; error?: string; hint?: string; icon?: IconName; trailing?: React.ReactNode;
  showCount?: boolean; hideLabel?: boolean;
};

export function Field({ label, error, hint, icon, trailing, showCount, hideLabel, ...input }: FieldProps) {
  const { colors, spacing } = useTheme<Theme>();
  return (
    <Box gap="xs">
      {!hideLabel && <Text variant="label">{label}</Text>}
      <Box flexDirection="row" alignItems={input.multiline ? "flex-start" : "center"}
        gap="sm" backgroundColor="surface" borderRadius="md" borderWidth={1}
        borderColor={error ? "danger" : "border"} paddingHorizontal="md">
        {icon && <Box paddingTop={input.multiline ? "md" : "none"}><Icon icon={icon} color="muted" /></Box>}
        <TextInput {...input} accessibilityLabel={input.accessibilityLabel ?? label}
          placeholderTextColor={colors.muted} selectionColor={colors.accent}
          style={{ flex: 1, minHeight: input.multiline ? 108 : 48, textAlignVertical: input.multiline ? "top" : "center",
            paddingVertical: spacing.md, color: colors.text, fontSize: 15 }} />
        {trailing}
      </Box>
      {!!(error || hint || (showCount && input.maxLength !== undefined)) && <Box flexDirection="row" justifyContent="flex-end" gap="sm">
        {!!(error || hint) && <Text flex={1} variant="caption" color={error ? "danger" : "muted"} accessibilityLiveRegion="polite">{error || hint}</Text>}
        {showCount && input.maxLength !== undefined && (
          <Text variant="caption">{input.value?.length ?? 0}/{input.maxLength}</Text>
        )}
      </Box>}
    </Box>
  );
}

export function PasswordField({ showPasswordLabel = "Show password", hidePasswordLabel = "Hide password", ...props }:
  Omit<FieldProps, "secureTextEntry" | "trailing"> & { showPasswordLabel?: string; hidePasswordLabel?: string }) {
  const [visible, setVisible] = useState(false);
  return <Field {...props} secureTextEntry={!visible}
    trailing={<IconButton icon={visible ? "eye-off" : "eye"} label={visible ? hidePasswordLabel : showPasswordLabel}
      onPress={() => setVisible((current) => !current)} color="muted" />} />;
}

export type Choice<T extends string> = { value: T; label: string; icon?: IconName; disabled?: boolean };

export function ChoiceGroup<T extends string>({ options, value, onChange, wrap = false }: {
  options: readonly Choice<T>[]; value?: T; onChange: (value: T) => void; wrap?: boolean;
}) {
  const { colors, spacing, borderRadii } = useTheme<Theme>();
  return (
    <Box flexDirection="row" flexWrap={wrap ? "wrap" : "nowrap"} gap="sm" accessibilityRole="radiogroup">
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <Pressable key={option.value} onPress={() => onChange(option.value)}
            accessibilityRole="radio" accessibilityState={{ checked: selected, disabled: option.disabled }}
            disabled={option.disabled}
            style={({ pressed }) => ({
              flex: wrap ? undefined : 1, minHeight: 44, gap: spacing.xs, alignItems: "center",
              paddingHorizontal: spacing.sm, paddingVertical: spacing.sm, justifyContent: "center",
              borderRadius: wrap ? borderRadii.pill : borderRadii.md, borderWidth: 1,
              borderColor: colors[selected ? "accent" : "border"], opacity: option.disabled ? 0.5 : 1,
              backgroundColor: colors[selected || pressed ? "selected" : "surface"],
            })}>
            {option.icon && <Icon icon={option.icon} color={selected ? "accent" : "muted"} size={18} />}
            <Text variant="label" textAlign="center">{option.label}</Text>
          </Pressable>
        );
      })}
    </Box>
  );
}

export function Stepper({ label, value, min, max, step = 1, onChange, decrementLabel, incrementLabel, valueFormatter }: {
  label: string; value: number; min: number; max: number; step?: number;
  onChange: (value: number) => void; decrementLabel?: string; incrementLabel?: string;
  valueFormatter?: (value: number) => string;
}) {
  return (
    <Box flexDirection="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap="sm">
      <Text variant="label">{label}</Text>
      <Box flexDirection="row" alignItems="center" gap="xs" backgroundColor="surface" borderRadius="md">
        <IconButton icon={"minus"} label={decrementLabel ?? `Decrease ${label}`} disabled={value <= min}
          onPress={() => onChange(Math.max(min, value - step))} />
        <Text variant="metric" minWidth={44} textAlign="center" accessibilityLiveRegion="polite">
          {valueFormatter ? valueFormatter(value) : value}
        </Text>
        <IconButton icon={"plus"} label={incrementLabel ?? `Increase ${label}`} disabled={value >= max}
          onPress={() => onChange(Math.min(max, value + step))} />
      </Box>
    </Box>
  );
}

export function ToggleRow({ label, description, value, onChange, disabled }: {
  label: string; description?: string; value: boolean; onChange: (value: boolean) => void; disabled?: boolean;
}) {
  const { colors } = useTheme<Theme>();
  return (
    <Box flexDirection="row" alignItems="center" justifyContent="space-between" gap="md" minHeight={48}>
      <Box flex={1}>
        <Text variant="label">{label}</Text>
        {description && <Text variant="caption">{description}</Text>}
      </Box>
      <Switch accessibilityLabel={label} value={value} onValueChange={onChange}
        disabled={disabled} trackColor={{ false: colors.border, true: colors.accent }} />
    </Box>
  );
}

export function Checklist({ items }: { items: readonly { id: string; label: string; complete: boolean }[] }) {
  return (
    <Box gap="sm">
      {items.map(({ id, label, complete }) => (
        <Box key={id} flexDirection="row" alignItems="center" gap="sm" accessible
          accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked: complete }}>
          <Box width={19} height={19} borderRadius="pill" borderWidth={1}
            borderColor={complete ? "success" : "muted"} alignItems="center" justifyContent="center">
            {complete && <Icon icon={"check"} color="success" size={14} />}
          </Box>
          <Text flex={1} variant="caption" color={complete ? "text" : "muted"}>{label}</Text>
        </Box>
      ))}
    </Box>
  );
}
