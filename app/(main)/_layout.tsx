import { Redirect, Tabs } from "expo-router";
import { Keyboard } from "react-native";
import { useEffect, useState } from "react";
import { useAuth } from "../../src/infra/auth/AuthProvider";
import { QueryProvider } from "../../src/infra/query/QueryProvider";
import { useLocale } from "../../src/locale/LocaleProvider";
import { BottomNavigation, type IconName } from "../../src/ui/components";
import { Box, theme } from "../../src/ui/theme";

const tabs = [
  { id: "index", icon: "home" },
  { id: "training", icon: "music" },
  { id: "evolution", icon: "bar-chart-2" },
  { id: "more", icon: "more-horizontal" },
] as const satisfies readonly { id: string; icon: IconName }[];

export const unstable_settings = { initialRouteName: "index" };

export default function MainLayout() {
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const { session } = useAuth();
  const { ready, text } = useLocale();
  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboardVisible(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardVisible(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  if (!session) return <Redirect href="/login" />;
  if (!ready) return <Box flex={1} backgroundColor="background" />;

  const items = tabs.map((tab) => ({ ...tab, label: text.tabs[tab.id] }));
  return (
    <QueryProvider key={session.user.id} userId={session.user.id}>
      <Tabs
        screenOptions={{ headerShown: false, tabBarHideOnKeyboard: true,
          sceneStyle: { backgroundColor: theme.colors.background } }}
        tabBar={({ state, emitter, navigateToTab }) => {
          const active = items.find((item) => item.id === state.routes[state.index]?.name);
          if (!active || keyboardVisible) return null;
          return (
            <BottomNavigation items={items} active={active.id} onChange={(id) => {
              const route = state.routes.find(({ name }) => name === id);
              if (!route) return;
              const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
              if (id !== active.id && !event.defaultPrevented) navigateToTab(route.key);
            }} />
          );
        }}
      >
        {items.map(({ id, label }) => <Tabs.Screen key={id} name={id} options={{ title: label }} />)}
      </Tabs>
    </QueryProvider>
  );
}
