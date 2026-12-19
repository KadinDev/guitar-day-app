import type { ReactNode } from "react";
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, useWindowDimensions, type ImageSourcePropType } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Box, Text } from "./theme";
import { Brand } from "./components";

const mark = require("../../assets/guitarday-mark.png");

export function AuthLayout({ children, artwork }: { children: ReactNode; artwork?: ImageSourcePropType }) {
  const { width, height } = useWindowDimensions();
  return (
    <Box flex={1} backgroundColor="background" overflow="hidden">
      {artwork && (
        <Image source={artwork} resizeMode="cover" accessible={false}
          style={[styles.artwork, { width: Math.max(width, height * 2 / 3) }]} />
      )}
      <SafeAreaView style={styles.fill}>
        <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Box width="100%" maxWidth={440} alignSelf="center" paddingHorizontal="xl" paddingVertical="xxl" gap="lg">
              {children}
            </Box>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Box>
  );
}

export function AuthBrand({ hero = false }: { hero?: boolean }) {
  const size = hero ? 80 : 34;
  return (
    <Brand large={hero} stacked={hero}
      mark={<Image source={mark} accessible={false} style={{ width: size, height: size }} />} />
  );
}

export function AuthFeedback({ message, error = false }: { message: string; error?: boolean }) {
  return (
    <Box padding="md" borderRadius="md" backgroundColor={error ? "dangerSurface" : "successSurface"}>
      <Text accessibilityRole={error ? "alert" : undefined} accessibilityLiveRegion={error ? "assertive" : "polite"}
        color={error ? "danger" : "success"}>{message}</Text>
    </Box>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { flexGrow: 1, justifyContent: "center" },
  artwork: { position: "absolute", top: 0, right: 0, height: "100%", opacity: 0.65 },
});
