import { useState } from "react";
import { ActivityIndicator, Alert, Linking, Pressable } from "react-native";
import { Redirect, router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { signOut } from "../../../src/infra/auth/actions";
import { useAuth } from "../../../src/infra/auth/AuthProvider";
import { CACHE } from "../../../src/infra/cache/policy";
import { useLocale } from "../../../src/locale/LocaleProvider";
import { getMyCommunityProfile } from "../../../src/repositories/communityRepository";
import { communityProfileErrorMessage } from "../../../src/domains/communityPresentation";
import { accountMediaCache } from "../../../src/infra/media/cache";
import { AuthFeedback } from "../../../src/ui/AuthLayout";
import { MainHeader } from "../../../src/ui/MainHeader";
import { Avatar, Badge, Button, Card, Icon, MenuRow, Screen, StateNotice } from "../../../src/ui/components";
import { Box, Text, theme } from "../../../src/ui/theme";

const billingUrl = "https://guitarday.com.br/login";
const privacyPolicyUrl = "https://guitarday.com.br/privacy";
const termsOfServiceUrl = "https://guitarday.com.br/terms";

export default function More() {
  const { session } = useAuth();
  const { text } = useLocale();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const userId = session?.user.id;
  const account = useQuery({
    queryKey: [userId, "community-me"],
    queryFn: ({ signal }) => getMyCommunityProfile(userId!, signal),
    enabled: !!userId,
    staleTime: CACHE.accessStaleTime,
    gcTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });
  const avatar = useQuery({
    queryKey: [userId, "community-avatar", account.data?.profile?.avatarId],
    queryFn: () => accountMediaCache(userId!).get(account.data!.profile!.avatarId!),
    enabled: !!userId && !!account.data?.profile?.avatarId,
    staleTime: 50_000,
    gcTime: 0,
    retry: false,
  });
  if (!session) return <Redirect href="/login" />;

  async function leave() {
    setBusy(true);
    setError(false);
    try {
      await signOut();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  async function openBilling() {
    await openExternalUrl(billingUrl, text.more.subscription);
  }

  async function openExternalUrl(url: string, title: string) {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(title, text.common.retry);
    }
  }

  const displayName = account.data?.profile?.name || String(session.user.user_metadata?.full_name ?? "").trim() || text.more.account;
  const isVip = account.data?.isVip === true;

  return (
    <Screen edges={["top"]}>
      <MainHeader />
      <Pressable accessibilityRole="button" onPress={() => router.push("/(main)/more/profile")}>
        <Card flexDirection="row" alignItems="center" gap="md" minHeight={88}>
          <Avatar name={displayName} source={avatar.data ? { uri: avatar.data } : undefined} />
          <Box flex={1} gap="xs">
            <Box flexDirection="row" alignItems="center" flexWrap="wrap" gap="sm">
              <Text variant="heading">{displayName}</Text>
              {isVip && <Badge label="VIP" tone="primary" icon="award" />}
            </Box>
            <Text variant="caption" numberOfLines={1}>{account.data?.profile?.bio || account.data?.profile?.goal || text.more.myProfile}</Text>
          </Box>
          <Icon icon="chevron-right" color="muted" />
        </Card>
      </Pressable>
      {account.isError && <StateNotice title={text.more.profileLoadError} description={communityProfileErrorMessage(account.error, text.more)} action={{ label: text.common.retry, onPress: () => void account.refetch(), variant: "outline" }} />}

      <Box gap="sm">
        <MenuRow label={text.more.community} icon="users" onPress={() => router.push("/(main)/more/community")} />
        <Pressable accessibilityRole="button" accessibilityLabel={text.more.subscription} onPress={() => void openBilling()}>
          <Card minHeight={56} flexDirection="row" alignItems="center" justifyContent="center" borderColor="primary" backgroundColor="selected">
            <MaterialCommunityIcons name="crown" color={theme.colors.primary} size={31} accessible={false} />
          </Card>
        </Pressable>
        <ExternalMenuRow label={text.more.privacyPolicy} icon="file-text"
          onPress={() => void openExternalUrl(privacyPolicyUrl, text.more.privacyPolicy)} />
        <ExternalMenuRow label={text.more.termsOfService} icon="file-text"
          onPress={() => void openExternalUrl(termsOfServiceUrl, text.more.termsOfService)} />
      </Box>

      {error && <AuthFeedback error message={text.more.signOutError} />}
      <Button label={text.more.signOut} icon="log-out" variant="outline" busy={busy} onPress={() => void leave()} />
      {account.isLoading && !account.data && <ActivityIndicator color="#FFBF42" />}
    </Screen>
  );
}

function ExternalMenuRow({ label, icon, onPress }: {
  label: string;
  icon: "file-text";
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}>
      <Card minHeight={52} flexDirection="row" alignItems="center" gap="md">
        <Icon icon={icon} color="text" />
        <Text flex={1} variant="label">{label}</Text>
        <Icon icon="chevron-right" color="muted" size={18} />
      </Card>
    </Pressable>
  );
}
