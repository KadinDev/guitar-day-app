import { useState } from "react";
import { Redirect, router } from "expo-router";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../../../src/infra/auth/AuthProvider";
import { CACHE } from "../../../../src/infra/cache/policy";
import { useLocale } from "../../../../src/locale/LocaleProvider";
import {
  getCommunityFeed,
  getMyCommunityProfile,
  setCommunityPostMark,
  type CommunityPost,
} from "../../../../src/repositories/communityRepository";
import { MainHeader } from "../../../../src/ui/MainHeader";
import { Button, Card, ChoiceGroup, FloatingActionButton, Header, IconButton, Screen, StateNotice, type Choice } from "../../../../src/ui/components";
import { Box, Text } from "../../../../src/ui/theme";
import { communityProfileErrorMessage } from "../../../../src/domains/communityPresentation";
import { CommunityFeedPost } from "../../../../src/features/community/CommunityFeedPost";
import { useCommunityManualRefresh } from "../../../../src/features/community/useCommunityManualRefresh";

type Feed = "latest" | "following";

export default function Community() {
  const { session } = useAuth();
  const { locale, text } = useLocale();
  const [feed, setFeed] = useState<Feed>("latest");
  const userId = session?.user.id;
  const queryClient = useQueryClient();
  const me = useQuery({
    queryKey: [userId, "community-me"],
    queryFn: ({ signal }) => getMyCommunityProfile(userId!, signal),
    enabled: !!userId,
    staleTime: CACHE.communityStaleTime,
    gcTime: 0,
    refetchOnMount: "always",
  });
  const posts = useInfiniteQuery({
    queryKey: [userId, "community-feed", feed],
    queryFn: ({ pageParam, signal }) => getCommunityFeed(userId!, feed, pageParam, signal),
    initialPageParam: null as { beforeTime: string; beforeId: string } | null,
    getNextPageParam: (page) => page.hasMore ? page.nextCursor ?? undefined : undefined,
    enabled: !!userId,
    staleTime: CACHE.communityStaleTime,
  });
  const manualRefresh = useCommunityManualRefresh({
    scope: `${userId}:community-feed:${feed}`,
    dataUpdatedAt: posts.dataUpdatedAt,
    errorUpdatedAt: posts.errorUpdatedAt,
    isFetching: posts.isFetching,
    refetch: posts.refetch,
  });
  const mark = useMutation({
    mutationFn: ({ postId, enabled }: { postId: string; enabled: boolean }) =>
      setCommunityPostMark(userId!, postId, enabled),
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: [userId, "community-feed"] }),
      queryClient.invalidateQueries({ queryKey: [userId, "community-saved"] }),
    ]),
  });

  if (!session) return <Redirect href="/login" />;

  const feedChoices: readonly Choice<Feed>[] = [
    { value: "latest", label: text.more.communityRecent },
    { value: "following", label: text.more.communityFollowing },
  ];
  const allPosts = posts.data?.pages.flatMap((page) => page.items) ?? [];

  function openPost(post: CommunityPost) {
    router.push({
      pathname: "/(main)/more/community/post",
      params: {
        postId: post.id,
        body: post.body,
        kind: post.kind,
        instrument: post.instrument,
        audioId: post.audioId ?? "",
        createdAt: post.createdAt,
        authorId: post.author.id,
        authorName: post.author.name,
        authorAvatarId: post.author.avatarId ?? "",
        saved: String(post.saved),
        commentCount: String(post.commentCount),
      },
    });
  }

  function goToNewPost() {
    if (!me.data?.profile) {
      router.push("/(main)/more/profile-edit");
      return;
    }
    router.push("/(main)/more/community/new-post");
  }

  return (
    <Screen edges={["top"]}
      floatingAction={<FloatingActionButton label={text.more.communityNewPost} onPress={goToNewPost} />}>
      <MainHeader />
      <Header title={text.more.communityTitle} subtitle={text.more.communitySubtitle}
        action={<IconButton icon="refresh-cw" label={text.more.communityRefresh}
          onPress={manualRefresh.refresh} />} />
      <ChoiceGroup options={feedChoices} value={feed} onChange={setFeed} />
      <Button label={text.more.communitySavedPosts} icon="bookmark" variant="outline"
        onPress={() => router.push("/(main)/more/community/saved")} />

      {me.isError && !me.data && (
        <StateNotice title={text.more.profileLoadError} description={communityProfileErrorMessage(me.error, text.more)}
          action={{ label: text.common.retry, onPress: () => void me.refetch(), variant: "outline" }} />
      )}
      {me.data && !me.data.profile && (
        <Card flexDirection="row" alignItems="center" gap="sm">
          <Box flex={1} gap="xs">
            <Text variant="label">{text.more.communityProfileNeeded}</Text>
            <Text variant="caption" color="muted">{text.more.communityProfileNeededDetail}</Text>
          </Box>
          <Button label={text.more.editProfile} variant="outline" onPress={() => router.push("/(main)/more/profile-edit")} />
        </Card>
      )}

      {posts.isLoading && <StateNotice title={text.more.communityFeedLoading} busy />}
      {posts.isError && !posts.data && (
        <StateNotice title={text.more.communityFeedError}
          action={{ label: text.common.retry, onPress: () => void posts.refetch(), variant: "outline" }} />
      )}
      {!posts.isLoading && !posts.isError && allPosts.length === 0 && (
        <StateNotice title={feed === "latest" ? text.more.communityNoRecent : text.more.communityNoFollowing} />
      )}

      {allPosts.map((post) => (
        <CommunityFeedPost
          key={post.id}
          post={post}
          owner={userId!}
          locale={locale}
          text={text.more}
          pending={mark.isPending && mark.variables?.postId === post.id}
          onOpen={() => openPost(post)}
          onAuthorPress={() => post.author.id === userId
            ? router.push("/(main)/more/profile")
            : router.push({ pathname: "/(main)/more/community/member", params: { userId: post.author.id } })}
          onSave={() => mark.mutate({ postId: post.id, enabled: !post.saved })}
        />
      ))}

      {posts.hasNextPage && <Button label={text.more.communityLoadMore} variant="outline"
        busy={posts.isFetchingNextPage} onPress={() => void posts.fetchNextPage()} />}
      {posts.isFetchNextPageError && <Button label={text.common.retry} variant="ghost" onPress={() => void posts.fetchNextPage()} />}
    </Screen>
  );
}
