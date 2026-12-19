import { useState } from "react";
import { Alert } from "react-native";
import { Redirect, router } from "expo-router";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import Animated, { FadeInDown, LinearTransition, ReduceMotion } from "react-native-reanimated";
import { useAuth } from "../../../src/infra/auth/AuthProvider";
import { CACHE } from "../../../src/infra/cache/policy";
import { useLocale } from "../../../src/locale/LocaleProvider";
import { deleteMyCommunityPost, getMyCommunityPosts, getMyCommunityProfile, type CommunityProfile, type CommunityPost } from "../../../src/repositories/communityRepository";
import { accountMediaCache } from "../../../src/infra/media/cache";
import { communityProfileErrorMessage } from "../../../src/domains/communityPresentation";
import { Badge, Button, Card, Header, Icon, IconButton, ProfileHeader, Screen, SectionTitle, StateNotice } from "../../../src/ui/components";
import { Box, Text } from "../../../src/ui/theme";

const listLayout = LinearTransition.duration(180).reduceMotion(ReduceMotion.System);

export default function MyProfile() {
  const { session } = useAuth();
  const { locale, text } = useLocale();
  const userId = session?.user.id;
  const queryClient = useQueryClient();
  const [loadingMore, setLoadingMore] = useState(false);
  const me = useQuery({
    queryKey: [userId, "community-me"],
    queryFn: ({ signal }) => getMyCommunityProfile(userId!, signal),
    enabled: !!userId,
    staleTime: CACHE.communityStaleTime,
    gcTime: 0,
    refetchOnMount: "always",
  });
  const profile = me.data?.profile ?? null;
  const canAccessCommunity = me.data?.canAccessCommunity === true;
  const avatar = useQuery({
    queryKey: [userId, "community-avatar", profile?.avatarId],
    queryFn: () => accountMediaCache(userId!).get(profile!.avatarId!),
    enabled: !!userId && !!profile?.avatarId,
    staleTime: 50_000,
    gcTime: 0,
    retry: false,
  });
  const posts = useInfiniteQuery({
    queryKey: [userId, "community-own-posts"],
    queryFn: ({ pageParam, signal }) => getMyCommunityPosts(userId!, pageParam, signal),
    initialPageParam: null as { beforeTime: string; beforeId: string } | null,
    getNextPageParam: (page) => page.hasMore ? page.nextCursor ?? undefined : undefined,
    enabled: !!userId && canAccessCommunity && !!profile,
    staleTime: CACHE.communityStaleTime,
  });
  const remove = useMutation({
    mutationFn: ({ id }: { id: string }) => deleteMyCommunityPost(userId!, id),
    onSuccess: (_result, { id }) => {
      queryClient.setQueryData<InfiniteData<Awaited<ReturnType<typeof getMyCommunityPosts>>, { beforeTime: string; beforeId: string } | null>>(
        [userId, "community-own-posts"],
        (current) => current && ({
          ...current,
          pages: current.pages.map((page) => ({ ...page, items: page.items.filter((post) => post.id !== id) })),
        }),
      );
      Alert.alert(text.common.completed, text.more.deletePostSuccess);
    },
    onError: () => Alert.alert(text.more.deletePost, text.more.deletePostError),
  });
  if (!session) return <Redirect href="/login" />;

  function confirmDelete(post: CommunityPost) {
    Alert.alert(text.more.deletePostTitle, text.more.deletePostConfirm, [
      { text: text.common.cancel, style: "cancel" },
      { text: text.common.delete, style: "destructive", onPress: () => remove.mutate({ id: post.id }) },
    ]);
  }

  async function loadMore() {
    if (!posts.hasNextPage || posts.isFetchingNextPage || loadingMore) return;
    setLoadingMore(true);
    try {
      await posts.fetchNextPage();
    } finally {
      setLoadingMore(false);
    }
  }

  if (me.isLoading && !me.data) {
    return <Screen edges={["top"]}><Header title={text.more.myProfile} onBack={() => router.back()} backLabel={text.more.back} /><StateNotice title={text.more.loadingProfile} busy /></Screen>;
  }
  if (me.isError && !me.data) {
    return <Screen edges={["top"]}><Header title={text.more.myProfile} onBack={() => router.back()} backLabel={text.more.back} /><StateNotice title={text.more.profileLoadError} description={communityProfileErrorMessage(me.error, text.more)} action={{ label: text.common.retry, onPress: () => void me.refetch() }} /></Screen>;
  }

  const displayedName = profile?.name || text.more.defaultNickname;
  const tags = profile ? [instrumentLabel(profile.instruments[0], text.more.instruments), levelLabel(profile.level, text.more.skillLevels)] : [];
  const allPosts = posts.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <Screen edges={["top"]}>
      <Header title={text.more.myProfile} onBack={() => router.back()} backLabel={text.more.back} />
      {!profile && <StateNotice title={text.more.emptyProfile} />}
      <ProfileHeader
        profile={{ name: displayedName, avatar: avatar.data ? { uri: avatar.data } : undefined, vip: me.data?.isVip }}
        tags={tags}
        bio={profile?.bio || undefined}
        action={{ label: text.more.editProfile, icon: "edit-2", variant: "outline", onPress: () => router.push("/(main)/more/profile-edit") }}
      />
      {!!profile?.goal && (
        <Card gap="xs">
          <Text variant="label">{text.more.musicalGoal}</Text>
          <Text color="muted">{profile.goal}</Text>
        </Card>
      )}

      <Box gap="md">
        <SectionTitle title={text.more.recentPosts} />
        {!canAccessCommunity ? (
          <StateNotice title={text.more.noPosts} />
        ) : posts.isLoading ? (
          <StateNotice title={text.more.loadingProfile} busy />
        ) : posts.isError ? (
          <StateNotice title={text.more.profileLoadError} action={{ label: text.common.retry, onPress: () => void posts.refetch() }} />
        ) : allPosts.length === 0 ? (
          <StateNotice title={text.more.noPosts} />
        ) : (
          <Animated.View layout={listLayout}>
            {allPosts.map((post, index) => (
              <Animated.View key={post.id} entering={FadeInDown.delay(Math.min(index * 35, 180)).duration(220)} layout={listLayout}>
                <Card marginBottom="sm" gap="sm">
                  <Box flexDirection="row" alignItems="center" gap="sm">
                    <Badge label={text.more.postTypes[post.kind]} tone="accent" />
                    <Text flex={1} variant="caption">{formatPostDate(post.createdAt, locale)}</Text>
                    <IconButton icon="trash-2" color="danger" label={text.more.deletePost} disabled={remove.isPending} onPress={() => confirmDelete(post)} />
                  </Box>
                  <Text>{post.body}</Text>
                  {!!post.audioId && <Box flexDirection="row" alignItems="center" gap="xs"><Icon icon="mic" color="accent" size={16} /><Text variant="caption">{text.more.audioAttached}</Text></Box>}
                </Card>
              </Animated.View>
            ))}
          </Animated.View>
        )}
        {canAccessCommunity && posts.hasNextPage && (
          <Button label={text.more.loadMorePosts} variant="outline" busy={loadingMore || posts.isFetchingNextPage} onPress={() => void loadMore()} />
        )}
        {canAccessCommunity && posts.isFetchNextPageError && <Button label={text.common.retry} variant="ghost" onPress={() => void loadMore()} />}
      </Box>
    </Screen>
  );
}

function instrumentLabel(value: string | undefined, labels: readonly string[]) {
  const values = ["guitar", "acoustic_guitar", "bass", "ukulele", "other"];
  const index = values.indexOf(value ?? "guitar");
  return labels[Math.max(index, 0)] ?? labels[0] ?? "";
}

function levelLabel(value: CommunityProfile["level"], labels: readonly string[]) {
  const values = ["beginner", "intermediate", "advanced"];
  return labels[values.indexOf(value)] ?? value;
}

function formatPostDate(value: string, locale: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(date);
}
