import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, AppState, Platform } from "react-native";
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder, useAudioRecorderState } from "expo-audio";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CACHE } from "../../infra/cache/policy";
import { evolutionAudioCache, clearEvolutionAudioCache } from "../../infra/media/evolution-cache";
import { useLocale } from "../../locale/LocaleProvider";
import { createEvolutionComparison, deleteEvolutionComparison, listEvolutionComparisons, newEvolutionComparisonId, uploadEvolutionComparisonClip, type ComparisonClip, type EvolutionComparison } from "../../repositories/evolutionComparisonRepository";
import { AudioPlayer, Button, Card, Field, Icon, IconButton, RecorderCard, SectionTitle, StateNotice } from "../../ui/components";
import { Box, Text } from "../../ui/theme";

const recorderOptions = {
  ...RecordingPresets.HIGH_QUALITY,
  extension: ".m4a",
  sampleRate: 48000,
  numberOfChannels: 1,
  bitRate: 96000,
  isMeteringEnabled: true,
};
type LocalClip = { uri: string; durationMs: number };

export function ComparisonSection({ owner }: { owner: string }) {
  const { text, locale } = useLocale();
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [focus, setFocus] = useState("");
  const [clips, setClips] = useState<Partial<Record<ComparisonClip, LocalClip>>>({});
  const [activeKind, setActiveKind] = useState<ComparisonClip | null>(null);
  const [wave, setWave] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const comparisonId = useRef<string | null>(null);
  const comparisonFocus = useRef<string | null>(null);
  const finishing = useRef(false);
  const recorder = useAudioRecorder(recorderOptions);
  const recorderState = useAudioRecorderState(recorder, 250);

  const query = useQuery({
    queryKey: [owner, "evolution-comparisons"],
    queryFn: ({ signal }) => listEvolutionComparisons(owner, signal),
    staleTime: CACHE.comparisonStaleTime,
    enabled: !!owner,
  });
  const items = query.data ?? [];

  useEffect(() => {
    if (activeKind && recorderState.isRecording && Number.isFinite(recorderState.metering)) {
      const amplitude = Math.max(0.06, Math.min(1, (Number(recorderState.metering) + 60) / 60));
      setWave((current) => [...current.slice(-31), amplitude]);
    }
  }, [activeKind, recorderState.isRecording, recorderState.metering]);

  const resetForm = () => {
    setCreating(false);
    setFocus("");
    setClips({});
    setWave([]);
    setError("");
    comparisonId.current = null;
    comparisonFocus.current = null;
  };

  const finishCapture = async (kind: ComparisonClip) => {
    if (finishing.current) return;
    finishing.current = true;
    try {
      const durationMs = Math.max(0, Math.min(60000, recorderState.durationMillis));
      if (recorder.isRecording) await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false });
      const uri = recorder.uri;
      if (!uri || durationMs < 500) {
        setError(text.evolution.recordingPermission);
      } else {
        setClips((current) => ({ ...current, [kind]: { uri, durationMs } }));
        setWave([]);
      }
    } catch {
      setError(text.evolution.comparisonError);
    } finally {
      setActiveKind(null);
      finishing.current = false;
    }
  };

  useEffect(() => {
    if (activeKind && !recorderState.isRecording && recorderState.durationMillis >= 500 && !finishing.current)
      void finishCapture(activeKind);
  }, [activeKind, recorderState.isRecording, recorderState.durationMillis]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (next) => {
      if (next !== "active" && activeKind) void finishCapture(activeKind);
    });
    return () => {
      subscription.remove();
      if (recorder.isRecording) {
        void recorder.stop();
        void setAudioModeAsync({ allowsRecording: false });
      }
    };
  }, [activeKind, recorder]);

  const startCapture = async (kind: ComparisonClip) => {
    setError("");
    if (Platform.OS === "web") {
      setError(text.evolution.recordingPermission);
      return;
    }
    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) throw new Error("microphone");
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true, shouldPlayInBackground: false });
      setWave([]);
      await recorder.prepareToRecordAsync();
      recorder.recordForDuration(60);
      setActiveKind(kind);
    } catch {
      await setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
      setError(text.evolution.recordingPermission);
    }
  };

  const save = async () => {
    const before = clips.before;
    const after = clips.after;
    const normalizedFocus = comparisonFocus.current ?? focus.trim();
    if (!before || !after || !normalizedFocus) {
      setError(text.evolution.comparisonRequired);
      return;
    }
    setSaving(true);
    setError("");
    const id = comparisonId.current ?? newEvolutionComparisonId();
    comparisonId.current = id;
    comparisonFocus.current = normalizedFocus;
    try {
      await createEvolutionComparison(owner, normalizedFocus, id);
      await uploadEvolutionComparisonClip(owner, id, "before", before.uri);
      await uploadEvolutionComparisonClip(owner, id, "after", after.uri);
      await queryClient.invalidateQueries({ queryKey: [owner, "evolution-comparisons"] });
      resetForm();
    } catch (caught) {
      setError(text.evolution.comparisonError);
    } finally {
      setSaving(false);
    }
  };

  const cancel = async () => {
    if (comparisonId.current) {
      setSaving(true);
      try {
        await deleteEvolutionComparison(owner, comparisonId.current);
        await queryClient.invalidateQueries({ queryKey: [owner, "evolution-comparisons"] });
      } catch {
        setError(text.evolution.comparisonError);
        setSaving(false);
        return;
      }
      setSaving(false);
    }
    resetForm();
  };

  const removeComparison = (id: string) => Alert.alert(
    text.evolution.comparisonDeleteTitle,
    text.evolution.comparisonDeleteDetail,
    [
      { text: text.common.cancel, style: "cancel" },
      { text: text.common.delete, style: "destructive", onPress: () => {
        clearEvolutionAudioCache();
        void deleteEvolutionComparison(owner, id).then(async () => {
          await queryClient.invalidateQueries({ queryKey: [owner, "evolution-comparisons"] });
        }).catch(() => Alert.alert(text.evolution.comparisonDeleteError));
      } },
    ],
  );

  const playLabels = useMemo(() => ({
    before: { play: text.evolution.playBefore, pause: text.evolution.pauseBefore },
    after: { play: text.evolution.playAfter, pause: text.evolution.pauseAfter },
  }), [text]);

  return (
    <Box gap="md">
      <Box gap="sm">
        <SectionTitle title={text.evolution.comparisons} />
        <Text color="muted">{text.evolution.comparisonsSubtitle}</Text>
        {!creating && <Button label={text.evolution.newComparison} icon="mic" variant="outline" onPress={() => setCreating(true)} />}
      </Box>

      {creating && (
        <Card gap="md">
          <Text variant="heading">{text.evolution.newComparison}</Text>
          <Field label={text.evolution.focusLabel} value={focus} onChangeText={setFocus}
            placeholder={text.evolution.focusPlaceholder} hint={text.evolution.focusHint}
            maxLength={80} autoCapitalize="sentences" returnKeyType="done" editable={!saving && !comparisonId.current} />
          {(["before", "after"] as const).map((kind) => {
            const clip = clips[kind];
            const recording = activeKind === kind && recorderState.isRecording;
            return (
              <Box key={kind} gap="xs">
                <RecorderCard
                  label={kind === "before" ? text.evolution.beforeLabel : text.evolution.afterLabel}
                  recording={recording}
                  seconds={recording ? Math.floor(recorderState.durationMillis / 1000) : Math.floor((clip?.durationMs ?? 0) / 1000)}
                  samples={recording ? wave : []}
                  onToggle={() => recording ? void finishCapture(kind) : void startCapture(kind)}
                  onRemove={clip ? () => setClips((current) => ({ ...current, [kind]: undefined })) : undefined}
                  recordLabel={clip ? text.evolution.recordAgain : text.evolution.record}
                  stopLabel={text.evolution.stopRecording}
                  removeLabel={text.evolution.removeClip}
                  disabled={saving || (!!activeKind && activeKind !== kind)}
                />
                {!recording && <Text variant="caption">{text.evolution.clipHint}</Text>}
              </Box>
            );
          })}
          <Text variant="caption">{text.evolution.comparisonStorageHint}</Text>
          {!!error && <Text color="danger" accessibilityLiveRegion="polite">{error}</Text>}
          <Button label={saving ? text.evolution.savingComparison : text.evolution.saveComparison}
            icon="save" busy={saving} disabled={!focus.trim() || !clips.before || !clips.after || !!activeKind} onPress={() => void save()} />
          <Button label={text.evolution.cancelComparison} variant="ghost" disabled={saving || !!activeKind}
            onPress={() => void cancel()} />
        </Card>
      )}

      {query.isPending && !query.isPaused && <StateNotice title={text.evolution.comparisonsLoading} busy />}
      {query.isError && <StateNotice title={text.evolution.comparisonsLoadError}
        action={!query.isPaused ? { label: text.common.retry, variant: "outline", onPress: () => void query.refetch() } : undefined} />}
      {!query.isPending && !query.isError && !items.length && !creating && (
        <Card flexDirection="row" alignItems="flex-start" gap="md">
          <Box width={44} height={44} borderRadius="md" backgroundColor="selected" alignItems="center" justifyContent="center">
            <Icon icon="mic" color="accent" />
          </Box>
          <Box flex={1} gap="xs">
            <Text variant="label">{text.evolution.noComparisons}</Text>
            <Text variant="caption">{text.evolution.noComparisonsDetail}</Text>
          </Box>
        </Card>
      )}
      {items.map((item) => <ComparisonCard key={item.id} item={item} owner={owner}
        dateLabel={text.evolution.comparisonDate(new Date(item.createdAt).toLocaleDateString(locale))}
        beforeLabel={text.evolution.beforeLabel} afterLabel={text.evolution.afterLabel}
        playLabels={playLabels} deleteLabel={text.evolution.comparisonDelete}
        incompleteLabel={text.evolution.comparisonIncomplete}
        onDelete={() => removeComparison(item.id)} />)}
    </Box>
  );
}

function ComparisonCard({ item, owner, dateLabel, beforeLabel, afterLabel, playLabels, deleteLabel, incompleteLabel, onDelete }: {
  item: EvolutionComparison; owner: string; dateLabel: string; beforeLabel: string; afterLabel: string;
  playLabels: Record<ComparisonClip, { play: string; pause: string }>; deleteLabel: string; incompleteLabel: string; onDelete: () => void;
}) {
  const { text } = useLocale();
  const [active, setActive] = useState<ComparisonClip | null>(null);
  const [loading, setLoading] = useState<ComparisonClip | null>(null);
  const [error, setError] = useState("");
  const beforePlayer = useAudioPlayer();
  const afterPlayer = useAudioPlayer();
  const beforeStatus = useAudioPlayerStatus(beforePlayer);
  const afterStatus = useAudioPlayerStatus(afterPlayer);

  const toggle = async (kind: ComparisonClip) => {
    const player = kind === "before" ? beforePlayer : afterPlayer;
    const other = kind === "before" ? afterPlayer : beforePlayer;
    const currentStatus = kind === "before" ? beforeStatus : afterStatus;
    setError("");
    if (currentStatus.playing) { player.pause(); setActive(null); return; }
    other.pause();
    setActive(kind);
    setLoading(kind);
    try {
      const uri = await evolutionAudioCache(owner).get(`${item.id}:${kind}`);
      player.replace(uri);
      player.play();
    } catch {
      setError(text.evolution.audioLoadError);
      setActive(null);
    } finally { setLoading(null); }
  };

  useEffect(() => {
    if (active === "before" && !beforeStatus.playing && beforeStatus.duration > 0 && beforeStatus.currentTime >= beforeStatus.duration - 0.1) setActive(null);
    if (active === "after" && !afterStatus.playing && afterStatus.duration > 0 && afterStatus.currentTime >= afterStatus.duration - 0.1) setActive(null);
  }, [active, beforeStatus.playing, beforeStatus.currentTime, beforeStatus.duration, afterStatus.playing, afterStatus.currentTime, afterStatus.duration]);

  return (
    <Card gap="md">
      <Box flexDirection="row" alignItems="flex-start" gap="sm">
        <Box flex={1} gap="xxs">
          <Text variant="heading">{item.focus}</Text>
          <Text variant="caption">{dateLabel}</Text>
        </Box>
        <IconButton icon="trash-2" label={deleteLabel} color="danger" onPress={onDelete} />
      </Box>
      {item.state === "draft" ? <Text variant="caption">{incompleteLabel}</Text> : <>
        <AudioPlayer playing={active === "before" && beforeStatus.playing}
          positionSeconds={beforeStatus.currentTime} durationSeconds={beforeStatus.duration || (item.beforeDurationMs ?? 0) / 1000}
          samples={item.beforeWaveform ?? []}
          onToggle={() => void toggle("before")} disabled={loading !== null}
          playLabel={playLabels.before.play} pauseLabel={playLabels.before.pause} />
        <AudioPlayer playing={active === "after" && afterStatus.playing}
          positionSeconds={afterStatus.currentTime} durationSeconds={afterStatus.duration || (item.afterDurationMs ?? 0) / 1000}
          samples={item.afterWaveform ?? []}
          onToggle={() => void toggle("after")} disabled={loading !== null}
          playLabel={playLabels.after.play} pauseLabel={playLabels.after.pause} />
      </>}
      {!!error && <Text color="danger">{error}</Text>}
    </Card>
  );
}
