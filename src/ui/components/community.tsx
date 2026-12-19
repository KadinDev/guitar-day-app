import type { ReactNode } from "react";
import { Pressable } from "react-native";
import { Box, Text } from "../theme";
import { Badge, Button, Card, Icon, type IconName } from "./foundation";
import { Field } from "./forms";
import { AudioPlayer, type AudioPlayerProps } from "./media";
import { ProfileRow, type ProfileIdentity } from "./account";

export type PostAction = {
  id: string; icon: IconName; label: string; count?: number; active?: boolean;
  onPress: () => void; disabled?: boolean;
};

export function PostActions({ actions }: { actions: readonly PostAction[] }) {
  return (
    <Box flexDirection="row" flexWrap="wrap" gap="md">
      {actions.map(({ id, icon, label, count, active, disabled, onPress }) => (
        <Pressable key={id} accessibilityRole="button" accessibilityState={{ selected: active, disabled }}
          onPress={onPress} disabled={disabled} style={({ pressed }) => ({ opacity: disabled || pressed ? 0.55 : 1 })}>
          <Box minHeight={44} flexDirection="row" alignItems="center" gap="xs">
            <Icon icon={icon} size={18} color={active ? "accent" : "text"} />
            <Text variant="caption" color={active ? "accent" : "text"}>{label}{count !== undefined ? ` ${count}` : ""}</Text>
          </Box>
        </Pressable>
      ))}
    </Box>
  );
}

export function PostCard({ author, timestamp, title, body, audio, tags, actions, menu, onOpen }: {
  author: ProfileIdentity; timestamp?: string; title?: string; body: string;
  audio?: AudioPlayerProps; tags?: readonly string[]; actions?: readonly PostAction[];
  menu?: ReactNode; onOpen?: () => void;
}) {
  const copy = <Box gap="xs">
    {title && <Text variant="heading">{title}</Text>}
    <Text>{body}</Text>
  </Box>;
  return (
    <Card>
      <ProfileRow profile={author} detail={timestamp} action={menu} />
      {onOpen ? <Pressable accessibilityRole="button" onPress={onOpen}>{copy}</Pressable> : copy}
      {audio && <AudioPlayer {...audio} />}
      {!!tags?.length && <Box flexDirection="row" flexWrap="wrap" gap="xs">
        {tags.map((tag) => <Badge key={tag} label={tag} tone="muted" />)}
      </Box>}
      {!!actions?.length && <PostActions actions={actions} />}
    </Card>
  );
}

export function CommentRow({ author, timestamp, body, menu }: {
  author: ProfileIdentity; timestamp?: string; body: string; menu?: ReactNode;
}) {
  return (
    <Box gap="sm" borderBottomWidth={1} borderColor="border" paddingVertical="sm">
      <ProfileRow profile={author} detail={timestamp} action={menu} />
      <Text>{body}</Text>
    </Box>
  );
}

export function CommentComposer({ label, value, onChange, onSend, sendLabel, sending, maxLength }: {
  label: string; value: string; onChange: (text: string) => void; onSend: () => void;
  sendLabel: string; sending?: boolean; maxLength?: number;
}) {
  return (
    <Box gap="sm">
      <Field label={label} value={value} onChangeText={onChange} maxLength={maxLength} />
      <Button label={sendLabel} icon="send" variant="secondary" onPress={onSend}
        busy={sending} disabled={!value.trim()} />
    </Box>
  );
}

