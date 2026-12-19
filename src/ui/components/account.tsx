import type { ReactNode } from "react";
import type { ImageSourcePropType } from "react-native";
import { Box, Text, type ThemeColor } from "../theme";
import {
  Badge,
  Button,
  Card,
  Icon,
  VipBadge,
  type ButtonProps,
  type IconName,
} from "./foundation";
import { Avatar } from "./media";

export type ProfileIdentity = {
  name: string;
  handle?: string;
  avatar?: ImageSourcePropType;
  vip?: boolean;
};

export function ProfileRow({
  profile,
  detail,
  action,
}: {
  profile: ProfileIdentity;
  detail?: string;
  action?: ReactNode;
}) {
  return (
    <Box flexDirection="row" alignItems="center" gap="sm">
      <Avatar name={profile.name} source={profile.avatar} />
      <Box flex={1}>
        <Box flexDirection="row" flexWrap="wrap" alignItems="center" gap="xs">
          <Text variant="label">{profile.name}</Text>
          {profile.vip && <VipBadge />}
        </Box>
        {profile.handle && <Text variant="caption">{profile.handle}</Text>}
        {detail && <Text variant="caption">{detail}</Text>}
      </Box>
      {action}
    </Box>
  );
}

export function ProfileHeader({
  profile,
  bio,
  tags,
  editAvatar,
  action,
  connections,
}: {
  profile: ProfileIdentity;
  bio?: string;
  tags?: readonly string[];
  editAvatar?: { label: string; onPress: () => void };
  action?: ButtonProps;
  connections?: ReactNode;
}) {
  return (
    <Card alignItems="stretch" gap="md">
      <Box alignItems="center" gap="sm">
        <Box>
          <Avatar
            name={profile.name}
            source={profile.avatar}
            size={88}
            edit={editAvatar}
          />
        </Box>
        {editAvatar && <Text variant="caption" color="accent">{editAvatar.label}</Text>}
        <Text variant="title" textAlign="center">
          {profile.name}
        </Text>
        {profile.vip && (
          <Box>
            <VipBadge />
          </Box>
        )}
        {profile.handle && <Text variant="caption">{profile.handle}</Text>}
        {!!tags?.length && (
          <Box
            flexDirection="row"
            flexWrap="wrap"
            justifyContent="center"
            gap="sm"
          >
            {tags.map((tag) => (
              <Badge key={tag} label={tag} tone="muted" />
            ))}
          </Box>
        )}
        {bio && (
          <Text textAlign="center" color="muted">
            {bio}
          </Text>
        )}
      </Box>
      {action && <Button {...action} />}
      {connections}
    </Card>
  );
}

export function ConnectionRow({
  profile,
  action,
  detail,
}: {
  profile: ProfileIdentity;
  action?: ButtonProps;
  detail?: string;
}) {
  return (
    <Card>
      <ProfileRow
        profile={profile}
        detail={detail}
        action={action && <Button {...action} />}
      />
    </Card>
  );
}

export function AuthMessage({
  icon,
  title,
  body,
  address,
  action,
  secondary,
}: {
  icon: IconName;
  title: string;
  body: string;
  address?: string;
  action?: ButtonProps;
  secondary?: ButtonProps;
}) {
  return (
    <Box gap="lg">
      <Box alignItems="center" gap="sm">
        <Icon icon={icon} size={44} color="primary" />
        <Text variant="title" textAlign="center" accessibilityRole="header">
          {title}
        </Text>
        <Text textAlign="center" color="muted">
          {body}
        </Text>
      </Box>
      {address && (
        <Card flexDirection="row" alignItems="center">
          <Icon icon="mail" color="muted" />
          <Text flex={1}>{address}</Text>
        </Card>
      )}
      {action && <Button {...action} />}
      {secondary && <Button {...secondary} />}
    </Box>
  );
}

export function PlanCard({
  title,
  subtitle,
  price,
  period,
  dateLabel,
  status,
  benefits,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  price?: string;
  period?: string;
  dateLabel?: string;
  status?: { label: string; tone: ThemeColor };
  benefits: readonly {
    id: string;
    label: string;
    detail?: string;
    icon?: IconName;
  }[];
  action?: ButtonProps;
  children?: ReactNode;
}) {
  return (
    <Card gap="md">
      <Box flexDirection="row" alignItems="center" gap="md">
        <Icon icon="award" color="primary" size={32} />
        <Box flex={1} gap="xs">
          <Text variant="heading">{title}</Text>
          {subtitle && <Text variant="caption">{subtitle}</Text>}
          {status && <Badge label={status.label} tone={status.tone} />}
        </Box>
      </Box>
      {benefits.map(({ id, label, detail, icon = "check" }) => (
        <Box key={id} flexDirection="row" gap="sm" alignItems="center">
          <Icon icon={icon} color="primary" />
          <Box flex={1}>
            <Text variant="label">{label}</Text>
            {detail && <Text variant="caption">{detail}</Text>}
          </Box>
        </Box>
      ))}
      {price && (
        <Text variant="metric">
          {price}
          {period && <Text variant="caption"> {period}</Text>}
        </Text>
      )}
      {dateLabel && (
        <Box flexDirection="row" alignItems="center" gap="sm">
          <Icon icon="calendar" color="muted" />
          <Text flex={1} variant="caption">
            {dateLabel}
          </Text>
        </Box>
      )}
      {action && <Button {...action} />}
      {children}
    </Card>
  );
}
