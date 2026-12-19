import { DarkTheme, Stack, ThemeProvider as NavigationThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ActivityIndicator } from "react-native";
import { useEffect } from "react";
import * as SystemUI from "expo-system-ui";
import { ThemeProvider } from "@shopify/restyle";
import { Box, theme } from "../src/ui/theme";
import { AuthProvider, useAuth } from "../src/infra/auth/AuthProvider";
import { LocaleProvider } from "../src/locale/LocaleProvider";

const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: theme.colors.background,
    card: theme.colors.navigation,
    text: theme.colors.text,
    primary: theme.colors.primary,
    border: theme.colors.border,
    notification: theme.colors.accent,
  },
};

function Routes() {
  const { ready } = useAuth();
  if (!ready)
    return (
      <Box flex={1} backgroundColor="background" justifyContent="center">
        <ActivityIndicator color={theme.colors.primary} />
      </Box>
    );
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "fade",
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    />
  );
}
export default function Layout() {
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(theme.colors.background).catch(() => undefined);
  }, []);

  return (
    <SafeAreaProvider style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ThemeProvider theme={theme}>
        <NavigationThemeProvider value={navigationTheme}>
          <LocaleProvider>
            <AuthProvider>
              <StatusBar style="light" />
              <Routes />
            </AuthProvider>
          </LocaleProvider>
        </NavigationThemeProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
