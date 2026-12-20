import type { ComponentProps, ReactNode } from "react";
import { useEffect, useState } from "react";
import { ActivityIndicator, Keyboard, Platform, Pressable, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";
import { useTheme } from "@shopify/restyle";
import Feather from "@expo/vector-icons/Feather";
import { Box, Text, type Theme, type ThemeColor } from "../theme";

export type IconName = ComponentProps<typeof Feather>["name"];

export function Icon({ icon, color = "text", size = 20 }: {
  icon: IconName; color?: ThemeColor; size?: number;
}) {
  const { colors } = useTheme<Theme>();
  return <Feather name={icon} color={colors[color]} size={size} accessible={false} />;
}

export function Screen({ children, footer, floatingAction, scroll = true, edges = ["top", "bottom"] }: {
  children: ReactNode; footer?: ReactNode; floatingAction?: ReactNode; scroll?: boolean; edges?: Edge[];
}) {
  const { colors } = useTheme<Theme>();
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    const show = Keyboard.addListener("keyboardDidShow", ({ endCoordinates }) => {
      setKeyboardHeight(endCoordinates.height);
    });
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardHeight(0));
    return () => { show.remove(); hide.remove(); };
  }, []);

  const scrollBottomPadding = keyboardHeight > 0
    ? keyboardHeight + 32
    : floatingAction ? 80 : 32;

  return (
    <SafeAreaView edges={edges} style={[styles.fill, { backgroundColor: colors.background }]}>
      {scroll ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="none"
          automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
          contentContainerStyle={[styles.scroll, { paddingBottom: scrollBottomPadding }]}>
          <Box padding="lg" gap="lg">{children}</Box>
        </ScrollView>
      ) : <Box flex={1} padding="lg" gap="lg">{children}</Box>}
      {footer}
      {floatingAction && (
        <Box position="absolute" right={24} bottom={16} zIndex={10}>
          {floatingAction}
        </Box>
      )}
    </SafeAreaView>
  );
}

export function FloatingActionButton({ label, onPress, icon = "plus" }: {
  label: string; onPress: () => void; icon?: IconName;
}) {
  const { colors } = useTheme<Theme>();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => ({
        width: 58, height: 58, borderRadius: 29, alignItems: "center", justifyContent: "center",
        backgroundColor: colors[pressed ? "primaryPressed" : "primary"],
        opacity: pressed ? 0.9 : 1,
        transform: [{ scale: pressed ? 0.96 : 1 }],
        elevation: 7,
        shadowColor: "#000000",
        shadowOpacity: 0.32,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
      })}>
      <Icon icon={icon} color="onPrimary" size={25} />
    </Pressable>
  );
}

export function Card({ selected = false, ...props }: ComponentProps<typeof Box> & { selected?: boolean }) {
  return (
    <Box backgroundColor={selected ? "selected" : "surface"} borderColor={selected ? "accent" : "border"}
      borderWidth={1} borderRadius="lg" padding="md" gap="sm" {...props} />
  );
}

export function Brand({ large = false, stacked = false, mark }: { large?: boolean; stacked?: boolean; mark?: ReactNode }) {
  return (
    <Box flexDirection={stacked ? "column" : "row"} alignItems="center" gap="sm" accessible accessibilityLabel="GuitarDay">
      {mark ?? <Icon icon={"music"} color="primary" size={large ? 36 : 23} />}
      <Text variant={large ? "display" : "heading"}>Guitar<Text color="primary">Day</Text></Text>
    </Box>
  );
}

export type ButtonProps = {
  label: string; onPress: () => void; icon?: IconName;
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  disabled?: boolean; busy?: boolean;
};

const buttonColors = {
  primary: { bg: "primary", pressed: "primaryPressed", fg: "onPrimary", border: "primary" },
  secondary: { bg: "selected", pressed: "raised", fg: "text", border: "accent" },
  outline: { bg: "transparent", pressed: "raised", fg: "accent", border: "accent" },
  ghost: { bg: "transparent", pressed: "raised", fg: "text", border: "transparent" },
  danger: { bg: "transparent", pressed: "raised", fg: "danger", border: "danger" },
} as const;

export function Button({ label, onPress, icon, variant = "primary", disabled = false, busy = false }: ButtonProps) {
  const { colors, spacing, borderRadii } = useTheme<Theme>();
  const tone = buttonColors[variant];
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy} onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 48, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm,
        borderRadius: borderRadii.md, borderWidth: 1, borderColor: colors[tone.border],
        backgroundColor: colors[pressed ? tone.pressed : tone.bg], opacity: disabled ? 0.55 : 1,
        flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm,
      })}>
      {busy ? <ActivityIndicator color={colors[tone.fg]} /> : icon && <Icon icon={icon} color={tone.fg} />}
      <Text variant="button" color={tone.fg} textAlign="center">{label}</Text>
    </Pressable>
  );
}

export function IconButton({ icon, label, onPress, color = "text", selected = false, disabled = false }: {
  icon: IconName; label: string; onPress: () => void; color?: ThemeColor;
  selected?: boolean; disabled?: boolean;
}) {
  const { colors, borderRadii } = useTheme<Theme>();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled}
      accessibilityState={{ disabled, selected }} onPress={onPress}
      style={({ pressed }) => ({
        width: 44, height: 44, alignItems: "center", justifyContent: "center",
        borderRadius: borderRadii.pill, opacity: disabled ? 0.5 : 1,
        backgroundColor: colors[pressed || selected ? "selected" : "transparent"],
      })}>
      <Icon icon={icon} color={color} />
    </Pressable>
  );
}

export function Header({ title, subtitle, onBack, backLabel = "Go back", action }: {
  title: string; subtitle?: string; onBack?: () => void; backLabel?: string; action?: ReactNode;
}) {
  return (
    <Box gap="xs">
      <Box flexDirection="row" alignItems="center" gap="sm">
        {onBack && <IconButton icon={"arrow-left"} label={backLabel} onPress={onBack} />}
        <Text flex={1} variant="title" accessibilityRole="header">{title}</Text>
        {action}
      </Box>
      {subtitle && <Text color="muted">{subtitle}</Text>}
    </Box>
  );
}

export function Badge({ label, tone = "accent", icon }: { label: string; tone?: ThemeColor; icon?: IconName }) {
  return (
    <Box flexDirection="row" alignItems="center" alignSelf="flex-start" gap="xs"
      borderRadius="pill" borderWidth={1} borderColor={tone} paddingVertical="xxs" paddingHorizontal="sm">
      {icon && <Icon icon={icon} color={tone} size={13} />}
      <Text variant="caption" color={tone} fontWeight="700">{label}</Text>
    </Box>
  );
}

export function VipBadge({ label = "VIP" }: { label?: string }) {
  return <Badge label={label} tone="primary" icon={"award"} />;
}

export function Divider({ label }: { label?: string }) {
  return (
    <Box flexDirection="row" alignItems="center" gap="md">
      <Box flex={1} height={1} backgroundColor="border" />
      {label && <Text variant="caption">{label}</Text>}
      {label && <Box flex={1} height={1} backgroundColor="border" />}
    </Box>
  );
}

export function StateNotice({ title, description, busy = false, action }: {
  title: string; description?: string; busy?: boolean; action?: ButtonProps;
}) {
  const { colors } = useTheme<Theme>();
  return (
    <Card accessibilityLiveRegion="polite">
      {busy && <ActivityIndicator color={colors.accent} />}
      <Text variant="heading">{title}</Text>
      {description && <Text color="muted">{description}</Text>}
      {action && <Button {...action} />}
    </Card>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { flexGrow: 1, paddingBottom: 32 },
});
