import type { ReactNode } from "react";
import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@shopify/restyle";
import { Box, Text, type Theme } from "../theme";
import { Card, Icon, IconButton, type IconName } from "./foundation";
import type { Choice } from "./forms";

export function MenuRow({ label, description, icon, trailing, onPress }: {
  label: string; description?: string; icon?: IconName; trailing?: ReactNode; onPress: () => void;
}) {
  const { colors } = useTheme<Theme>();
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={({ pressed }) => ({ opacity: pressed ? 0.72 : 1 })}>
      <Card minHeight={52} flexDirection="row" alignItems="center" gap="md">
        {icon && <Icon icon={icon} />}
        <Box flex={1}>
          <Text variant="label">{label}</Text>
          {description && <Text variant="caption">{description}</Text>}
        </Box>
        {trailing}
        <Icon icon="chevron-right" color="muted" size={18} />
      </Card>
    </Pressable>
  );
}

export function BottomNavigation<T extends string>({ items, active, onChange }: {
  items: readonly { id: T; label: string; icon: IconName }[]; active: T; onChange: (id: T) => void;
}) {
  const { colors, spacing } = useTheme<Theme>();
  return (
    <SafeAreaView edges={["bottom"]} style={{ backgroundColor: colors.navigation, borderTopWidth: 1, borderColor: colors.border }}>
      <Box flexDirection="row" accessibilityRole="tablist">
        {items.map(({ id, label, icon }) => {
          const selected = id === active;
          return (
            <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected }} onPress={() => onChange(id)}
              style={{ flex: 1, minHeight: 56, alignItems: "center", justifyContent: "center",
                gap: spacing.xs, paddingHorizontal: spacing.xs, paddingVertical: spacing.sm }}>
              <Icon icon={icon} color={selected ? "primary" : "muted"} />
              <Text variant="caption" textAlign="center" color={selected ? "primary" : "muted"}>{label}</Text>
            </Pressable>
          );
        })}
      </Box>
    </SafeAreaView>
  );
}

export function Sheet({ open, title, onClose, children, closeLabel = "Close" }: {
  open: boolean; title: string; onClose: () => void; children: ReactNode; closeLabel?: string;
}) {
  return (
    <Modal visible={open} onRequestClose={onClose} transparent animationType="slide">
      <Box flex={1} justifyContent="flex-end" backgroundColor="overlay">
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessible={false} />
        <Card accessibilityViewIsModal borderBottomLeftRadius="none" borderBottomRightRadius="none"
          maxHeight="90%" paddingBottom="none">
          <SafeAreaView edges={["bottom"]}>
            <Box flexDirection="row" alignItems="center" marginBottom="sm">
              <Text flex={1} variant="heading" accessibilityRole="header">{title}</Text>
              <IconButton icon={"x"} label={closeLabel} onPress={onClose} />
            </Box>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Box gap="md" paddingBottom="md">{children}</Box>
            </ScrollView>
          </SafeAreaView>
        </Card>
      </Box>
    </Modal>
  );
}

export function SelectField<T extends string>({ label, value, options, onChange, placeholder }: {
  label: string; value?: T; options: readonly Choice<T>[]; onChange: (value: T) => void; placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);
  return (
    <Box gap="xs">
      <Text variant="label">{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${selected?.label ?? placeholder}`}
        accessibilityState={{ expanded: open }} onPress={() => setOpen(true)}>
        <Card flexDirection="row" alignItems="center" minHeight={48}>
          {selected?.icon && <Icon icon={selected.icon} />}
          <Text flex={1} color={selected ? "text" : "muted"}>{selected?.label ?? placeholder}</Text>
          <Icon icon={"chevron-down"} color="muted" size={17} />
        </Card>
      </Pressable>
      <Sheet open={open} title={label} onClose={() => setOpen(false)}>
        <Box gap="sm" accessibilityRole="radiogroup">
          {options.map((option) => (
            <Pressable key={option.value} accessibilityRole="radio"
              accessibilityState={{ checked: option.value === value, disabled: option.disabled }}
              disabled={option.disabled} onPress={() => { setOpen(false); onChange(option.value); }}>
              <Card selected={option.value === value} flexDirection="row" alignItems="center"
                opacity={option.disabled ? 0.5 : 1}>
                {option.icon && <Icon icon={option.icon} />}
                <Text>{option.label}</Text>
              </Card>
            </Pressable>
          ))}
        </Box>
      </Sheet>
    </Box>
  );
}

export function AccordionItem({ title, subtitle, icon, children }: {
  title: string; subtitle?: string; icon?: IconName; children: ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <Card>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)}>
        <Box flexDirection="row" alignItems="center" gap="md" minHeight={44}>
          {icon && <Icon icon={icon} color="accent" />}
          <Box flex={1}>
            <Text variant="label">{title}</Text>
            {subtitle && <Text variant="caption">{subtitle}</Text>}
          </Box>
          <Icon icon={expanded ? "chevron-up" : "chevron-down"} color="muted" size={17} />
        </Box>
      </Pressable>
      {expanded && children}
    </Card>
  );
}
