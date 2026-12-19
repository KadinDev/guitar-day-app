import { useState } from "react";
import { Alert, Pressable } from "react-native";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../../../src/infra/auth/AuthProvider";
import { accountMediaCache } from "../../../../src/infra/media/cache";
import { newMediaId } from "../../../../src/infra/media/upload";
import { CACHE } from "../../../../src/infra/cache/policy";
import { useLocale } from "../../../../src/locale/LocaleProvider";
import {
  createCommunityComment,
  getCommunityComments,
  getMyCommunityProfile,
  type CommunityComment,
  type CommunityPost,
  type CommunityUser,
} from "../../../../src/repositories/communityRepository";
import { Badge, Button, Card, CommentComposer, CommentRow, Header, IconButton, ProfileRow, Screen, StateNotice } from "../../../../src/ui/components";
import { Box, Text } from "../../../../src/ui/theme";
import { useCommunityManualRefresh } from "../../../../src/features/community/useCommunityManualRefresh";

function value(param: string | string[] | undefined) {
  return Array.isArray(param) ? param[0] ?? "" : param ?? "";
}

function PersonAndText({ owner, person, timestamp, body, locale }: {
  owner: string; person: CommunityUser; timestamp: string; body: string; locale: string;
}) {
  const avatar = useQuery({
    queryKey: [owner, "community-avatar", person.avatarId],
    queryFn: () => accountMediaCache(owner).get(person.avatarId!),
    enabled: !!person.avatarId,
    staleTime: 50_000,
    gcTime: 0,
    retry: false,
  });
  const date = new Date(timestamp);
  const formatted = Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(date);
  return <CommentRow author={{ name: person.name, avatar: avatar.data ? { uri: avatar.data } : undefined }}
    timestamp={formatted} body={body} />;
}

export default function CommunityPostDetail() {
  const params = useLocalSearchParams<{
    postId?: string | string[]; body?: string | string[]; kind?: string | string[];
    instrument?: string | string[]; audioId?: string | string[]; createdAt?: string | string[];
    authorId?: string | string[]; authorName?: string | string[]; authorAvatarId?: string | string[];
    saved?: string | string[]; commentCount?: string | string[];
  }>();
  const { session } = useAuth();
  const { locale, text } = useLocale();
  const owner = session?.user.id;
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");
  const postId = value(params.postId);
  const authorId = value(params.authorId);
  const kind = value(params.kind) as CommunityPost["kind"];
  const author: CommunityUser = {
    id: authorId,
    name: value(params.authorName),
    avatarId: value(params.authorAvatarId) || null,
  };
  const authorAvatar = useQuery({
    queryKey: [owner, "community-avatar", author.avatarId],
    queryFn: () => accountMediaCache(owner!).get(author.avatarId!),
    enabled: !!owner && !!author.avatarId,
    staleTime: 50_000,
    gcTime: 0,
    retry: false,
  });
  const me = useQuery({
    queryKey: [owner, "community-me"],
    queryFn: ({ signal }) => getMyCommunityProfile(owner!, signal),
    enabled: !!owner,
    staleTime: CACHE.communityStaleTime,
    gcTime: 0,
    refetchOnMount: "always",
  });
  const comments = useInfiniteQuery({
    queryKey: [owner, "community-comments", postId],
    queryFn: ({ pageParam, signal }) => getCommunityComments(owner!, postId, pageParam, signal),
    initialPageParam: null as { beforeTime: string; beforeId: string } | null,
    getNextPageParam: (page) => page.hasMore ? page.nextCursor ?? undefined : undefined,
    enabled: !!owner && !!postId,
    staleTime: CACHE.communityStaleTime,
  });
  const manualRefresh = useCommunityManualRefresh({
    scope: `${owner}:community-comments:${postId}`,
    dataUpdatedAt: comments.dataUpdatedAt,
    errorUpdatedAt: comments.errorUpdatedAt,
    isFetching: comments.isFetching,
    refetch: comments.refetch,
  });
  const send = useMutation({
    mutationFn: () => createCommunityComment(owner!, { id: newMediaId(), postId, body: body.trim() }),
    onSuccess: async () => {
      setBody("");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: [owner, "community-comments", postId] }),
        queryClient.invalidateQueries({ queryKey: [owner, "community-feed"] }),
      ]);
    },
    onError: () => Alert.alert(text.more.communityComments, text.more.communityCommentError),
  });

  if (!session) return <Redirect href="/login" />;
  if (!postId || !authorId) return <Redirect href="/(main)/more/community" />;

  const post: CommunityPost = {
    id: postId,
    createdAt: value(params.createdAt),
    body: value(params.body),
    kind: ["progress", "tip", "feedback"].includes(kind) ? kind : "progress",
    instrument: value(params.instrument),
    audioId: value(params.audioId) || null,
    author,
    saved: value(params.saved) === "true",
    commentCount: Number(value(params.commentCount)) || 0,
  };
  const canComment = me.data?.canCommentOnOthers === true || authorId === owner;
  const allComments = comments.data?.pages.flatMap((page) => page.items) ?? [];
  const date = new Date(post.createdAt);
  const timestamp = Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(date);

  return (
    <Screen edges={["top"]}>
      <Header title={text.more.communityPostDetail} onBack={() => router.back()} backLabel={text.more.back}
        action={<IconButton icon="refresh-cw" label={text.more.communityRefresh}
          onPress={manualRefresh.refresh} />} />
      <Card gap="sm">
        <Pressable accessibilityRole="button" accessibilityLabel={author.name} onPress={() => authorId === owner
          ? router.push("/(main)/more/profile")
          : router.push({ pathname: "/(main)/more/community/member", params: { userId: authorId } })}>
          <ProfileRow profile={{ name: author.name, avatar: authorAvatar.data ? { uri: authorAvatar.data } : undefined }} detail={timestamp} />
        </Pressable>
        <Badge label={text.more.postTypes[post.kind]} tone="accent" />
        <Text>{post.body}</Text>
      </Card>

      <Text variant="heading" accessibilityRole="header">{text.more.communityComments}</Text>
      {comments.isLoading && <StateNotice title={text.more.communityCommentsLoading} busy />}
      {comments.isError && !comments.data && <StateNotice title={text.more.communityCommentsError}
        action={{ label: text.common.retry, onPress: () => void comments.refetch(), variant: "outline" }} />}
      {!comments.isLoading && !comments.isError && allComments.length === 0 &&
        <Text variant="caption" color="muted">{text.more.communityNoComments}</Text>}
      {allComments.map((comment: CommunityComment) => <PersonAndText key={comment.id} owner={owner!} locale={locale}
        person={comment.author} timestamp={comment.createdAt} body={comment.body} />)}
      {comments.hasNextPage && <Button label={text.more.communityLoadMore} variant="outline"
        busy={comments.isFetchingNextPage} onPress={() => void comments.fetchNextPage()} />}
      {comments.isFetchNextPageError && <Button label={text.common.retry} variant="ghost" onPress={() => void comments.fetchNextPage()} />}

      {canComment ? <CommentComposer label={text.more.communityWriteComment} value={body}
        onChange={setBody} onSend={() => send.mutate()} sendLabel={text.more.communitySendComment}
        sending={send.isPending} maxLength={1000} /> : (
        <Box gap="sm" backgroundColor="surface" borderRadius="md" padding="md">
          <Text variant="caption" color="muted">{text.more.communityVipCommentOnly}</Text>
        </Box>
      )}
    </Screen>
  );
}
