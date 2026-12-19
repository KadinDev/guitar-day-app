import { supabase } from "../infra/auth/supabase";
import { completeMediaUpload, newMediaId, uploadMedia } from "../infra/media/upload";
import { File } from "expo-file-system";
import * as ImageManipulator from "expo-image-manipulator";

const base = process.env.EXPO_PUBLIC_API_URL;

export type CommunityProfile = {
  id: string;
  username?: string;
  name: string;
  bio: string;
  instruments: string[];
  level: "beginner" | "intermediate" | "advanced";
  goal: string;
  avatarId: string | null;
};

export type CommunityMe = {
  profile: CommunityProfile | null;
  isVip: boolean;
  canAccessCommunity: boolean;
  canPublish: boolean;
  canCreatePost: boolean;
  canCommentOnOthers: boolean;
  communityPostsUsed: number;
  dailyPostLimit: number;
};

export type CommunityPublicProfile = CommunityProfile & {
  following: boolean;
  followers: number;
  followingCount: number;
};

export type CommunityPost = {
  id: string;
  createdAt: string;
  body: string;
  kind: "feedback" | "tip" | "progress";
  instrument: string;
  audioId: string | null;
  author: CommunityUser;
  saved: boolean;
  commentCount: number;
};

export type CommunityUser = {
  id: string;
  username?: string;
  name: string;
  avatarId: string | null;
  createdAt?: string;
};

export type CommunityPage<T> = {
  items: T[];
  hasMore: boolean;
  nextCursor: { beforeTime: string; beforeId: string } | null;
};

export type CommunityComment = {
  id: string;
  postId: string;
  body: string;
  author: CommunityUser;
  createdAt: string;
};

async function communityRequest<T>(
  owner: string,
  path: string,
  input?: { method?: "GET" | "POST"; body?: unknown; signal?: AbortSignal },
): Promise<T> {
  if (!base || !supabase) throw new Error("Community service is not configured.");
  const { data } = await supabase.auth.getSession();
  if (data.session?.user.id !== owner) throw new Error("Account changed.");
  const response = await fetch(`${base.replace(/\/$/, "")}/api/v1/community/${path}`, {
    method: input?.method ?? "GET",
    headers: {
      Authorization: `Bearer ${data.session.access_token}`,
      ...(input?.body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    ...(input?.body === undefined ? {} : { body: JSON.stringify(input.body) as string }),
    signal: input?.signal ?? AbortSignal.timeout(15000),
  });
  const result = await response.json();
  if ((await supabase.auth.getSession()).data.session?.user.id !== owner)
    throw new Error("Account changed.");
  if (!response.ok)
    throw Object.assign(new Error(result.error ?? "Community request failed."), {
      status: response.status,
    });
  return result as T;
}

export async function getMyCommunityProfile(owner: string, signal?: AbortSignal) {
  const result = await communityRequest<{
    profile: (Omit<CommunityProfile, "id" | "avatarId"> & {
      user_id: string;
      avatar_id: string | null;
    }) | null;
    canAccessCommunity?: boolean;
    canPublish?: boolean;
    isVip?: boolean;
    canCreatePost?: boolean;
    canCommentOnOthers?: boolean;
    communityPostsUsed?: number;
    dailyPostLimit?: number;
  }>(owner, "me", { signal });
  return {
    isVip: result.isVip ?? result.canPublish === true,
    canAccessCommunity: result.canAccessCommunity ?? result.canPublish === true,
    canPublish: result.canPublish === true,
    canCreatePost: result.canCreatePost ?? result.canPublish === true,
    canCommentOnOthers: result.canCommentOnOthers ?? result.canPublish === true,
    communityPostsUsed: result.communityPostsUsed ?? 0,
    dailyPostLimit: result.dailyPostLimit ?? (result.canPublish ? 2 : 1),
    profile: result.profile
      ? {
          ...result.profile,
          id: result.profile.user_id,
          avatarId: result.profile.avatar_id,
        }
      : null,
  } satisfies CommunityMe;
}

export function getCommunityPosts(
  owner: string,
  profileId: string,
  cursor: { beforeTime: string; beforeId: string } | null,
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({ userId: profileId, limit: "5" });
  if (cursor) {
    params.set("beforeTime", cursor.beforeTime);
    params.set("beforeId", cursor.beforeId);
  }
  return communityRequest<CommunityPage<CommunityPost>>(owner, `posts?${params.toString()}`, { signal });
}

export function getCommunityFeed(
  owner: string,
  feed: "latest" | "following",
  cursor: { beforeTime: string; beforeId: string } | null,
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({ limit: "20" });
  if (cursor) {
    params.set("beforeTime", cursor.beforeTime);
    params.set("beforeId", cursor.beforeId);
  }
  return communityRequest<CommunityPage<CommunityPost>>(owner, `${feed}?${params.toString()}`, { signal });
}

export function getCommunitySavedPosts(
  owner: string,
  cursor: { beforeTime: string; beforeId: string } | null,
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({ limit: "20" });
  if (cursor) {
    params.set("beforeTime", cursor.beforeTime);
    params.set("beforeId", cursor.beforeId);
  }
  return communityRequest<CommunityPage<CommunityPost>>(owner, `saved?${params.toString()}`, { signal });
}

export function getCommunityPublicProfile(owner: string, userId: string, signal?: AbortSignal) {
  const params = new URLSearchParams({ userId });
  return communityRequest<CommunityPublicProfile>(owner, `profile?${params.toString()}`, { signal });
}

export function setCommunityFollow(owner: string, userId: string, enabled: boolean) {
  return communityRequest<{ ok: boolean }>(owner, "follow", {
    method: "POST",
    body: { userId, enabled },
  });
}

export function createCommunityPost(owner: string, input: {
  id: string; kind: CommunityPost["kind"]; body: string; instrument: string;
}) {
  return communityRequest<{ id: string }>(owner, "post", {
    method: "POST",
    body: { ...input, audioId: null },
  });
}

export function setCommunityPostMark(owner: string, postId: string, enabled: boolean) {
  return communityRequest<{ ok: boolean }>(owner, "saved", {
    method: "POST",
    body: { postId, enabled },
  });
}

export function getCommunityComments(
  owner: string,
  postId: string,
  cursor: { beforeTime: string; beforeId: string } | null,
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({ postId, limit: "20" });
  if (cursor) {
    params.set("beforeTime", cursor.beforeTime);
    params.set("beforeId", cursor.beforeId);
  }
  return communityRequest<CommunityPage<CommunityComment>>(owner, `comments?${params.toString()}`, { signal });
}

export function createCommunityComment(owner: string, input: { id: string; postId: string; body: string }) {
  return communityRequest<{ id: string }>(owner, "comment", { method: "POST", body: input });
}

export function getMyCommunityPosts(
  owner: string,
  cursor: { beforeTime: string; beforeId: string } | null,
  signal?: AbortSignal,
) {
  return getCommunityPosts(owner, owner, cursor, signal);
}

export function getCommunityConnections(
  owner: string,
  profileId: string,
  type: "followers" | "following-users",
  cursor: { beforeTime: string; beforeId: string } | null,
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({ userId: profileId, limit: "10" });
  if (cursor) {
    params.set("beforeTime", cursor.beforeTime);
    params.set("beforeId", cursor.beforeId);
  }
  return communityRequest<CommunityPage<CommunityUser>>(owner, `${type}?${params.toString()}`, { signal });
}

export type CommunityProfileInput = {
  nickname: string;
  bio: string;
  instrument: string;
  level: CommunityProfile["level"];
  goal: string;
  avatarId: string | null;
};

function privateHandle(owner: string) {
  // The backend currently requires a unique handle. It is generated internally
  // and never shown as part of the app profile.
  return `player_${owner.replace(/-/g, "").slice(0, 16).toLowerCase()}`;
}

export function saveMyCommunityProfile(
  owner: string,
  input: CommunityProfileInput,
  defaultName: string,
) {
  return communityRequest<{ id: string }>(owner, "profile", {
    method: "POST",
    body: {
      username: privateHandle(owner),
      name: input.nickname.trim() || defaultName,
      bio: input.bio.trim(),
      instruments: [input.instrument],
      level: input.level,
      goal: input.goal.trim(),
      avatarId: input.avatarId,
    },
  });
}

export async function updateMyCommunityAvatar(owner: string, uri: string) {
  let optimizedUri: string | undefined;
  for (const [size, compress] of [[512, 0.82], [384, 0.72], [256, 0.62], [256, 0.45]] as const) {
    const result = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: size, height: size } }],
      { compress, format: ImageManipulator.SaveFormat.JPEG },
    );
    const candidate = new File(result.uri);
    if (candidate.size <= 102400) {
      optimizedUri = result.uri;
      break;
    }
    candidate.delete();
  }
  if (!optimizedUri) throw new Error("Profile photo is too large to upload.");

  const id = newMediaId();
  try {
    const uploaded = await uploadMedia(owner, id, optimizedUri, "avatar");
    if (!uploaded.ready) {
      const complete = await completeMediaUpload(owner, id);
      if (!complete.ready) throw new Error("Photo upload is still processing.");
    }
    return id;
  } finally {
    const file = new File(optimizedUri);
    if (file.exists) file.delete();
  }
}

export function deleteMyCommunityPost(owner: string, id: string) {
  return communityRequest<{ ok: boolean }>(owner, "delete-post", {
    method: "POST",
    body: { id },
  });
}
