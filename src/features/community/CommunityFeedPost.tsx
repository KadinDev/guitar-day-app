import { useQuery } from "@tanstack/react-query";
import { Pressable } from "react-native";
import { accountMediaCache } from "../../infra/media/cache";
import type { CommunityPost } from "../../repositories/communityRepository";
import { Badge, Card, PostActions, ProfileRow } from "../../ui/components";
import { Text } from "../../ui/theme";

export function CommunityFeedPost({ post, owner, locale, text, pending, onOpen, onAuthorPress, onSave }: {
  post: CommunityPost;
  owner: string;
  locale: string;
  text: { postTypes: Record<CommunityPost["kind"], string>; comment: string; save: string; saved: string };
  pending: boolean;
  onOpen: () => void;
  onAuthorPress: () => void;
  onSave: () => void;
}) {
  const avatar = useQuery({
    queryKey: [owner, "community-avatar", post.author.avatarId],
    queryFn: () => accountMediaCache(owner).get(post.author.avatarId!),
    enabled: !!post.author.avatarId,
    staleTime: 50_000,
    gcTime: 0,
    retry: false,
  });
  const date = new Date(post.createdAt);
  const timestamp = Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(date);

  return (
    <Card gap="sm">
      <Pressable accessibilityRole="button" accessibilityLabel={post.author.name} onPress={onAuthorPress}>
        <ProfileRow
          profile={{ name: post.author.name, avatar: avatar.data ? { uri: avatar.data } : undefined }}
          detail={timestamp}
        />
      </Pressable>
      <Badge label={text.postTypes[post.kind]} tone="accent" />
      <Text onPress={onOpen}>{post.body}</Text>
      <PostActions actions={[
        { id: "comment", icon: "message-circle", label: text.comment, count: post.commentCount, onPress: onOpen },
        { id: "saved", icon: "bookmark", label: post.saved ? text.saved : text.save, active: post.saved, onPress: onSave, disabled: pending },
      ]} />
    </Card>
  );
}

