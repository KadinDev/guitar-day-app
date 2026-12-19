import { useState } from "react";
import { Alert } from "react-native";
import { Redirect, router } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../../../src/infra/auth/AuthProvider";
import { CACHE } from "../../../../src/infra/cache/policy";
import { useLocale } from "../../../../src/locale/LocaleProvider";
import { createCommunityPost, getMyCommunityProfile, type CommunityPost } from "../../../../src/repositories/communityRepository";
import { newMediaId } from "../../../../src/infra/media/upload";
import { Button, ChoiceGroup, Field, Header, Screen, StateNotice, type Choice } from "../../../../src/ui/components";
import { Box, Text } from "../../../../src/ui/theme";
import { communityProfileErrorMessage } from "../../../../src/domains/communityPresentation";

type PostKind = CommunityPost["kind"];

export default function NewCommunityPost() {
  const { session } = useAuth();
  const { text } = useLocale();
  const owner = session?.user.id;
  const queryClient = useQueryClient();
  const [kind, setKind] = useState<PostKind>("progress");
  const [body, setBody] = useState("");
  const me = useQuery({
    queryKey: [owner, "community-me"],
    queryFn: ({ signal }) => getMyCommunityProfile(owner!, signal),
    enabled: !!owner,
    staleTime: CACHE.communityStaleTime,
    gcTime: 0,
    refetchOnMount: "always",
  });
  const publish = useMutation({
    mutationFn: () => {
      const instrument = me.data?.profile?.instruments[0];
      if (!owner || !instrument) throw new Error("Complete your community profile first.");
      return createCommunityPost(owner, { id: newMediaId(), kind, body: body.trim(), instrument });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: [owner, "community-feed"] });
      router.back();
    },
    onError: (error) => {
      const message = (error as Error).message;
      Alert.alert(text.more.communityNewPost, /daily post limit|allows one community post|allows two community posts/i.test(message)
        ? text.more.communityPostLimit(me.data?.dailyPostLimit ?? (me.data?.isVip ? 2 : 1))
        : text.more.communityPostError);
    },
  });

  if (!session) return <Redirect href="/login" />;

  const kinds: readonly Choice<PostKind>[] = [
    { value: "progress", label: text.more.postTypes.progress },
    { value: "tip", label: text.more.postTypes.tip },
    { value: "feedback", label: text.more.postTypes.feedback },
  ];

  return (
    <Screen edges={["top"]}>
      <Header title={text.more.communityNewPost} subtitle={text.more.communityPostSubtitle}
        onBack={() => router.back()} backLabel={text.more.back} />
      {me.isLoading && <StateNotice title={text.more.communityFeedLoading} busy />}
      {me.isError && !me.data && <StateNotice title={text.more.profileLoadError}
        description={communityProfileErrorMessage(me.error, text.more)}
        action={{ label: text.common.retry, onPress: () => void me.refetch(), variant: "outline" }} />}
      {me.data && !me.data.profile && <StateNotice title={text.more.communityProfileNeeded}
        description={text.more.communityProfileNeededDetail}
        action={{ label: text.more.editProfile, variant: "outline", onPress: () => router.push("/(main)/more/profile-edit") }} />}
      {me.data?.profile && <>
        {!me.data.canCreatePost && <StateNotice title={text.more.communityPostLimit(me.data.dailyPostLimit)} />}
        <Box gap="sm">
          <Text variant="label">{text.more.communityPostKind}</Text>
          <ChoiceGroup options={kinds} value={kind} onChange={setKind} />
        </Box>
        <Field label={text.more.communityPostBody} placeholder={text.more.communityPostPlaceholder}
          value={body} onChangeText={setBody} maxLength={2000} multiline showCount />
        <Text variant="caption" color="muted">{text.more.communityPostInstrumentNote}</Text>
        <Button label={text.more.communityPublish} busy={publish.isPending}
          disabled={!me.data.canCreatePost || !body.trim() || body.length > 2000}
          onPress={() => publish.mutate()} />
      </>}
    </Screen>
  );
}

