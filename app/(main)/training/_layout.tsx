import { Stack } from "expo-router";
import { theme } from "../../../src/ui/theme";

export const unstable_settings = { initialRouteName: "index" };

export default function TrainingLayout() {
  return <Stack screenOptions={{ headerShown: false, animation: "slide_from_right", animationDuration: 220,
    contentStyle: { backgroundColor: theme.colors.background } }} />;
}
