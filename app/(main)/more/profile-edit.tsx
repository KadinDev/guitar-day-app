import { useEffect, useState } from "react";
import { Alert } from "react-native";
import { Redirect, router } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "../../../src/infra/auth/AuthProvider";
import { CACHE } from "../../../src/infra/cache/policy";
import { useLocale } from "../../../src/locale/LocaleProvider";
import { getMyCommunityProfile, saveMyCommunityProfile, updateMyCommunityAvatar } from "../../../src/repositories/communityRepository";
import { Button, ChoiceGroup, Field, Header, ProfileHeader, Screen, StateNotice, type Choice } from "../../../src/ui/components";
import { Box, Text } from "../../../src/ui/theme";
import { accountMediaCache } from "../../../src/infra/media/cache";
import { communityProfileErrorMessage } from "../../../src/domains/communityPresentation";

const instruments = ["guitar", "acoustic_guitar", "bass", "ukulele", "other"] as const;
const levels = ["beginner", "intermediate", "advanced"] as const;
type Instrument = (typeof instruments)[number];
type Level = (typeof levels)[number];

export default function EditMyProfile() {
  const { session } = useAuth();
  const { text } = useLocale();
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
  const profile = me.data?.profile;
  const avatar = useQuery({
    queryKey: [userId, "community-avatar", profile?.avatarId],
    queryFn: () => accountMediaCache(userId!).get(profile!.avatarId!),
    enabled: !!userId && !!profile?.avatarId,
    staleTime: 50_000,
    gcTime: 0,
    retry: false,
  });
  const [nickname, setNickname] = useState("");
  const [bio, setBio] = useState("");
  const [instrument, setInstrument] = useState<Instrument>("guitar");
  const [level, setLevel] = useState<Level>("beginner");
  const [goal, setGoal] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState<{ uri: string; id: string | null } | null>(null);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (!profile || initialized) return;
    setNickname(profile.name);
    setBio(profile.bio ?? "");
    setInstrument((instruments.find((item) => profile.instruments.includes(item)) ?? "guitar") as Instrument);
    setLevel(profile.level ?? "beginner");
    setGoal(profile.goal ?? "");
    setInitialized(true);
  }, [profile, initialized]);

  const save = useMutation({
    mutationFn: async () => {
      let avatarId = selectedAvatar?.id ?? profile?.avatarId ?? null;
      if (selectedAvatar && !selectedAvatar.id) {
        try {
          avatarId = await updateMyCommunityAvatar(userId!, selectedAvatar.uri);
          setSelectedAvatar({ ...selectedAvatar, id: avatarId });
        } catch {
          throw Object.assign(new Error("Profile photo upload failed."), { code: "AVATAR_UPLOAD" });
        }
      }
      return saveMyCommunityProfile(userId!, {
        nickname,
        bio,
        instrument,
        level,
        goal,
        avatarId,
      }, text.more.defaultNickname);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: [userId, "community-me"] });
      await queryClient.invalidateQueries({ queryKey: [userId, "community-own-posts"] });
      Alert.alert(text.common.completed, text.more.profileSaved, [{ text: text.common.close, onPress: () => router.back() }]);
    },
    onError: (error) => Alert.alert(
      text.more.editTitle,
      (error as Error & { code?: string }).code === "AVATAR_UPLOAD" ? text.more.photoError : text.more.saveProfileError,
    ),
  });

  if (!session) return <Redirect href="/login" />;
  if (me.isLoading && !me.data) {
    return <Screen edges={["top"]}><Header title={text.more.editTitle} onBack={() => router.back()} backLabel={text.more.back} /><StateNotice title={text.more.loadingProfile} busy /></Screen>;
  }
  if (me.isError && !me.data) {
    return <Screen edges={["top"]}><Header title={text.more.editTitle} onBack={() => router.back()} backLabel={text.more.back} /><StateNotice title={text.more.profileLoadError} description={communityProfileErrorMessage(me.error, text.more)} action={{ label: text.common.retry, onPress: () => void me.refetch() }} /></Screen>;
  }

  const instrumentChoices: readonly Choice<Instrument>[] = instruments.map((value, index) => ({ value, label: text.more.instruments[index]! }));
  const levelChoices: readonly Choice<Level>[] = levels.map((value, index) => ({ value, label: text.more.skillLevels[index]! }));

  async function chooseAvatar() {
    if (!userId || save.isPending) return;
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.9,
      });
      if (!result.canceled && result.assets[0]) {
        setSelectedAvatar({ uri: result.assets[0].uri, id: null });
      }
    } catch {
      Alert.alert(text.more.avatar, text.more.photoError);
    }
  }

  return (
    <Screen edges={["top"]}>
      <Header title={text.more.editTitle} onBack={() => router.back()} backLabel={text.more.back} />
      <ProfileHeader
        profile={{
          name: nickname.trim() || text.more.defaultNickname,
          avatar: selectedAvatar ? { uri: selectedAvatar.uri } : avatar.data ? { uri: avatar.data } : undefined,
          vip: me.data?.isVip,
        }}
        editAvatar={{ label: text.more.changePhoto, onPress: () => void chooseAvatar() }}
      />
      <Field label={text.more.nickname} value={nickname} onChangeText={setNickname} maxLength={80} hint={text.more.nicknameHint} />
      <Field label={text.more.bio} value={bio} onChangeText={setBio} placeholder={text.more.bioPlaceholder} maxLength={300} multiline showCount />
      <Box gap="sm">
        <Text variant="label">{text.more.instrument}</Text>
        <ChoiceGroup options={instrumentChoices} value={instrument} onChange={setInstrument} wrap />
      </Box>
      <Box gap="sm">
        <Text variant="label">{text.more.skillLevel}</Text>
        <ChoiceGroup options={levelChoices} value={level} onChange={setLevel} wrap />
      </Box>
      <Field label={text.more.musicalGoal} value={goal} onChangeText={setGoal} placeholder={text.more.musicalGoalPlaceholder} maxLength={160} multiline showCount />
      <Button label={text.more.saveProfile} icon="check" busy={save.isPending} disabled={nickname.length > 80 || bio.length > 300 || goal.length > 160} onPress={() => save.mutate()} />
    </Screen>
  );
}
