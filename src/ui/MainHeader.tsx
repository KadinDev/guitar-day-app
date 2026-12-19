import type { ReactNode } from "react";
import { Pressable } from "react-native";
import { useLocale } from "../locale/LocaleProvider";
import type { AppLocale } from "../locale/messages";
import { AuthBrand } from "./AuthLayout";
import { Box, Text } from "./theme";

const languages = [
  { locale: "pt-BR", flag: "🇧🇷", short: "PT", label: "Português do Brasil" },
  { locale: "en-US", flag: "🇺🇸", short: "EN", label: "English (United States)" },
] as const satisfies readonly { locale: AppLocale; flag: string; short: string; label: string }[];

export function MainHeader({ action }: { action?: ReactNode }) {
  const { locale, setLocale } = useLocale();
  return (
    <Box flexDirection="row" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap="sm">
      <AuthBrand />
      <Box flexDirection="row" alignItems="center" gap="xs">
        {languages.map((language) => {
          const selected = locale === language.locale;
          return (
            <Pressable key={language.locale} accessibilityRole="button" accessibilityLabel={language.label}
              accessibilityLanguage={language.locale} accessibilityState={{ selected }}
              onPress={() => setLocale(language.locale)}>
              <Box minHeight={44} minWidth={44} paddingHorizontal="xs" justifyContent="center" alignItems="center"
                backgroundColor={selected ? "selected" : "transparent"} borderWidth={1}
                borderColor={selected ? "accent" : "transparent"} borderRadius="md">
                <Text variant="label">{language.flag}</Text>
                <Text variant="caption" color={selected ? "text" : "muted"}>{language.short}</Text>
              </Box>
            </Pressable>
          );
        })}
        {action}
      </Box>
    </Box>
  );
}
