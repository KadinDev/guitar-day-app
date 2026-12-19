import { Redirect, router } from "expo-router";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../../../src/infra/auth/AuthProvider";
import { CACHE } from "../../../../src/infra/cache/policy";
import { useLocale } from "../../../../src/locale/LocaleProvider";
import { getCommunitySavedPosts, setCommunityPostMark, type CommunityPost } from "../../../../src/repositories/communityRepository";
import { Button, Header, Screen, StateNotice } from "../../../../src/ui/components";
import { CommunityFeedPost } from "../../../../src/features/community/CommunityFeedPost";

export default function SavedCommunityPosts() {
  const { session } = useAuth();
  const { locale, text } = useLocale();
  const owner = session?.user.id;
  const queryClient = useQueryClient();
  const posts = useInfiniteQuery({
    queryKey: [owner, "community-saved"],
    queryFn: ({ pageParam, signal }) => getCommunitySavedPosts(owner!, pageParam, signal),
    initialPageParam: null as { beforeTime: string; beforeId: string } | null,
    getNextPageParam: (page) => page.hasMore ? page.nextCursor ?? undefined : undefined,
    enabled: !!owner,
    staleTime: CACHE.communityStaleTime,
  });
  const unSave = useMutation({
    mutationFn: (postId: string) => setCommunityPostMark(owner!, postId, false),
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: [owner, "community-saved"] }),
      queryClient.invalidateQueries({ queryKey: [owner, "community-feed"] }),
    ]),
  });

  if (!session) return <Redirect href="/login" />;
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
      <Header title={text.more.communitySavedPosts} onBack={() => router.back()} backLabel={text.more.back} />
      {posts.isLoading && <StateNotice title={text.more.communityFeedLoading} busy />}
      {posts.isError && !posts.data && <StateNotice title={text.more.communityFeedError}
        action={{ label: text.common.retry, onPress: () => void posts.refetch(), variant: "outline" }} />}
      {!posts.isLoading && !posts.isError && allPosts.length === 0 && <StateNotice title={text.more.communityNoSavedPosts} />}
      {allPosts.map((post) => <CommunityFeedPost key={post.id} post={post} owner={owner!} locale={locale}
        text={text.more} pending={unSave.isPending && unSave.variables === post.id}
        onOpen={() => openPost(post)}
        onAuthorPress={() => post.author.id === owner
          ? router.push("/(main)/more/profile")
          : router.push({ pathname: "/(main)/more/community/member", params: { userId: post.author.id } })}
        onSave={() => unSave.mutate(post.id)} />)}
      {posts.hasNextPage && <Button label={text.more.communityLoadMore} variant="outline"
        busy={posts.isFetchingNextPage} onPress={() => void posts.fetchNextPage()} />}
      {posts.isFetchNextPageError && <Button label={text.common.retry} variant="ghost" onPress={() => void posts.fetchNextPage()} />}
    </Screen>
  );
}
