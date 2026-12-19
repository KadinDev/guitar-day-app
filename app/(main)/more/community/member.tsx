import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../../../src/infra/auth/AuthProvider";
import { accountMediaCache } from "../../../../src/infra/media/cache";
import { CACHE } from "../../../../src/infra/cache/policy";
import { useLocale } from "../../../../src/locale/LocaleProvider";
import {
  getCommunityPosts,
  getCommunityPublicProfile,
  setCommunityFollow,
  setCommunityPostMark,
  type CommunityPost,
} from "../../../../src/repositories/communityRepository";
import { Button, Card, Header, ProfileHeader, Screen, StateNotice } from "../../../../src/ui/components";
import { Box, Text } from "../../../../src/ui/theme";
import { CommunityFeedPost } from "../../../../src/features/community/CommunityFeedPost";

function param(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export default function CommunityMember() {
  const { session } = useAuth();
  const { locale, text } = useLocale();
  const params = useLocalSearchParams<{ userId?: string | string[] }>();
  const owner = session?.user.id;
  const targetId = param(params.userId);
  const queryClient = useQueryClient();
  const profile = useQuery({
    queryKey: [owner, "community-profile", targetId],
    queryFn: ({ signal }) => getCommunityPublicProfile(owner!, targetId, signal),
    enabled: !!owner && !!targetId && targetId !== owner,
    staleTime: CACHE.communityStaleTime,
  });
  const avatar = useQuery({
    queryKey: [owner, "community-avatar", profile.data?.avatarId],
    queryFn: () => accountMediaCache(owner!).get(profile.data!.avatarId!),
    enabled: !!owner && !!profile.data?.avatarId,
    staleTime: 50_000,
    gcTime: 0,
    retry: false,
  });
  const posts = useInfiniteQuery({
    queryKey: [owner, "community-profile-posts", targetId],
    queryFn: ({ pageParam, signal }) => getCommunityPosts(owner!, targetId, pageParam, signal),
    initialPageParam: null as { beforeTime: string; beforeId: string } | null,
    getNextPageParam: (page) => page.hasMore ? page.nextCursor ?? undefined : undefined,
    enabled: !!owner && !!targetId && targetId !== owner && !!profile.data,
    staleTime: CACHE.communityStaleTime,
  });
  const follow = useMutation({
    mutationFn: (enabled: boolean) => setCommunityFollow(owner!, targetId, enabled),
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: [owner, "community-profile", targetId] }),
      queryClient.invalidateQueries({ queryKey: [owner, "community-feed"] }),
    ]),
  });
  const markSaved = useMutation({
    mutationFn: ({ postId, enabled }: { postId: string; enabled: boolean }) => setCommunityPostMark(owner!, postId, enabled),
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: [owner, "community-profile-posts", targetId] }),
      queryClient.invalidateQueries({ queryKey: [owner, "community-saved"] }),
    ]),
  });

  if (!session) return <Redirect href="/login" />;
  if (!targetId) return <Redirect href="/(main)/more/community" />;
  if (targetId === owner) return <Redirect href="/(main)/more/profile" />;
  const allPosts = posts.data?.pages.flatMap((page) => page.items) ?? [];

  function openPost(post: CommunityPost) {
    router.push({
      pathname: "/(main)/more/community/post",
      params: {
        postId: post.id, body: post.body, kind: post.kind, instrument: post.instrument,
        audioId: post.audioId ?? "", createdAt: post.createdAt, authorId: post.author.id,
        authorName: post.author.name, authorAvatarId: post.author.avatarId ?? "",
        saved: String(post.saved), commentCount: String(post.commentCount),
      },
    });
  }

  return (
    <Screen edges={["top"]}>
      <Header title={text.more.communityMemberProfile} onBack={() => router.back()} backLabel={text.more.back} />
      {profile.isLoading && <StateNotice title={text.more.loadingProfile} busy />}
      {profile.isError && <StateNotice title={text.more.profileLoadError}
        action={{ label: text.common.retry, onPress: () => void profile.refetch(), variant: "outline" }} />}
      {profile.data && <>
        <ProfileHeader profile={{ name: profile.data.name, avatar: avatar.data ? { uri: avatar.data } : undefined }}
          bio={profile.data.bio || undefined}
          tags={[profile.data.instruments[0] ?? "", levelLabel(profile.data.level)]}
          action={{ label: profile.data.following ? text.more.communityUnfollow : text.more.communityFollow,
            icon: profile.data.following ? "user-check" : "user-plus", variant: profile.data.following ? "outline" : "secondary",
            busy: follow.isPending, onPress: () => follow.mutate(!profile.data!.following) }} />
        {!!profile.data.goal && <Card gap="xs"><Text variant="label">{text.more.musicalGoal}</Text><Text color="muted">{profile.data.goal}</Text></Card>}
        <Box flexDirection="row" gap="sm">
          <Card flex={1} alignItems="center"><Text variant="metric">{profile.data.followers}</Text><Text variant="caption">{text.more.communityFollowers}</Text></Card>
          <Card flex={1} alignItems="center"><Text variant="metric">{profile.data.followingCount}</Text><Text variant="caption">{text.more.communityFollowing}</Text></Card>
        </Box>
        <Text variant="heading" accessibilityRole="header">{text.more.communityMemberPosts}</Text>
        {posts.isLoading && <StateNotice title={text.more.communityFeedLoading} busy />}
        {posts.isError && !posts.data && <StateNotice title={text.more.communityFeedError}
          action={{ label: text.common.retry, onPress: () => void posts.refetch(), variant: "outline" }} />}
        {!posts.isLoading && !posts.isError && allPosts.length === 0 && <StateNotice title={text.more.communityNoMemberPosts} />}
        {allPosts.map((post) => <CommunityFeedPost key={post.id} post={post} owner={owner!} locale={locale}
          text={text.more} pending={markSaved.isPending && markSaved.variables?.postId === post.id} onOpen={() => openPost(post)}
          onAuthorPress={() => router.push({ pathname: "/(main)/more/community/member", params: { userId: post.author.id } })}
          onSave={() => markSaved.mutate({ postId: post.id, enabled: !post.saved })} />)}
        {posts.hasNextPage && <Button label={text.more.communityLoadMore} variant="outline"
          busy={posts.isFetchingNextPage} onPress={() => void posts.fetchNextPage()} />}
      </>}
    </Screen>
  );
}

function levelLabel(level: "beginner" | "intermediate" | "advanced") {
  return level.charAt(0).toUpperCase() + level.slice(1);
}
