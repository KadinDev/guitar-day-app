import type { ReactNode } from "react";
import { useState } from "react";
import { Pressable } from "react-native";
import { useLocale } from "../locale/LocaleProvider";
import type { AppLocale } from "../locale/messages";
import { AuthBrand } from "./AuthLayout";
import { Icon, Sheet } from "./components";
import { Box, Text } from "./theme";

const languages = [
  { locale: "pt-BR", flag: "🇧🇷", short: "PT", label: "Português do Brasil" },
  { locale: "en-US", flag: "🇺🇸", short: "EN", label: "English (United States)" },
] as const satisfies readonly { locale: AppLocale; flag: string; short: string; label: string }[];

export function MainHeader({ action }: { action?: ReactNode }) {
  const { locale, setLocale, text } = useLocale();
  const [languageSheetOpen, setLanguageSheetOpen] = useState(false);
  const selectedLanguage = languages.find((language) => language.locale === locale) ?? languages[1];
  return (
    <Box flexDirection="row" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap="sm">
      <AuthBrand />
      <Box flexDirection="row" alignItems="center" gap="xs">
        <Pressable accessibilityRole="button" accessibilityLabel={text.common.language}
          accessibilityState={{ expanded: languageSheetOpen }} onPress={() => setLanguageSheetOpen(true)}>
          <Box minHeight={44} flexDirection="row" alignItems="center" gap="xs" paddingHorizontal="sm"
            backgroundColor="surface" borderWidth={1} borderColor="border" borderRadius="md">
            <Text variant="label">{selectedLanguage.flag}</Text>
            <Text variant="caption">{selectedLanguage.short}</Text>
            <Icon icon="chevron-down" color="muted" size={16} />
          </Box>
        </Pressable>
        {action}
      </Box>
      <Sheet open={languageSheetOpen} title={text.common.language} closeLabel={text.common.close}
        onClose={() => setLanguageSheetOpen(false)}>
        {languages.map((language) => {
          const selected = locale === language.locale;
          return (
            <Pressable key={language.locale} accessibilityRole="button" accessibilityLabel={language.label}
              accessibilityLanguage={language.locale} accessibilityState={{ selected }}
              onPress={() => { setLocale(language.locale); setLanguageSheetOpen(false); }}>
              <Box minHeight={52} flexDirection="row" alignItems="center" gap="md" paddingHorizontal="md"
                backgroundColor={selected ? "selected" : "surface"} borderWidth={1}
                borderColor={selected ? "accent" : "border"} borderRadius="md">
                <Text variant="label">{language.flag}</Text>
                <Text flex={1} variant="label" color={selected ? "accent" : "text"}>{language.label}</Text>
                {selected && <Icon icon="check" color="accent" />}
              </Box>
            </Pressable>
          );
        })}
      </Sheet>
    </Box>
  );
}
