import type { ImageSourcePropType } from "react-native";
import { Image } from "react-native";
import { Box, Text } from "../theme";
import { Card, IconButton } from "./foundation";

export function Avatar({ name, source, size = 44, edit }: {
  name: string; source?: ImageSourcePropType; size?: number;
  edit?: { label: string; onPress: () => void };
}) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "?";
  return (
    <Box width={size} height={size} alignSelf="flex-start">
      <Box width={size} height={size} backgroundColor="raised" borderWidth={1} borderColor="border"
        borderRadius="pill" overflow="hidden" alignItems="center" justifyContent="center" accessible accessibilityLabel={name}>
        {source ? <Image source={source} style={{ width: size, height: size }} /> : <Text variant="label">{initials}</Text>}
      </Box>
      {edit && <Box position="absolute" right={-8} bottom={-8} borderRadius="pill" backgroundColor="selected">
        <IconButton icon={"camera"} label={edit.label} color="accent" onPress={edit.onPress} />
      </Box>}
    </Box>
  );
}

export function Waveform({ samples, progress = 0, height = 28 }: {
  samples: readonly number[]; progress?: number; height?: number;
}) {
  const bars = samples.length > 32
    ? Array.from({ length: 32 }, (_, index) => samples[Math.floor(index * samples.length / 32)] ?? 0)
    : samples;
  if (!bars.length) return <Box height={height} justifyContent="center"><Box height={1} backgroundColor="border" /></Box>;
  return (
    <Box height={height} flexDirection="row" alignItems="center" accessible={false}>
      {bars.map((sample, index) => {
        const amplitude = Number.isFinite(sample) ? Math.min(1, Math.abs(sample)) : 0;
        return <Box key={index} flex={1} style={{ paddingHorizontal: 0.5 }}>
          <Box height={Math.max(2, amplitude * height)} borderRadius="pill"
            backgroundColor={index / bars.length < progress ? "accent" : "muted"} />
        </Box>;
      })}
    </Box>
  );
}

export function formatAudioTime(seconds: number) {
  const time = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${Math.floor(time / 60)}:${String(time % 60).padStart(2, "0")}`;
}

export type AudioPlayerProps = {
  playing: boolean; positionSeconds: number; durationSeconds: number; samples?: readonly number[];
  onToggle: () => void; disabled?: boolean; playLabel?: string; pauseLabel?: string;
};

export function AudioPlayer({ playing, positionSeconds, durationSeconds, samples = [], onToggle,
  disabled, playLabel = "Play audio", pauseLabel = "Pause audio" }: AudioPlayerProps) {
  return (
    <Card flexDirection="row" alignItems="center" gap="md" padding="sm" backgroundColor="navigation">
      <IconButton icon={playing ? "pause" : "play"} label={playing ? pauseLabel : playLabel}
        onPress={onToggle} disabled={disabled} selected color="accent" />
      <Box flex={1} minWidth={24} alignSelf="center">
        <Waveform samples={samples} progress={durationSeconds > 0 ? positionSeconds / durationSeconds : 0} />
      </Box>
      <Text variant="caption">{formatAudioTime(positionSeconds)} / {formatAudioTime(durationSeconds)}</Text>
    </Card>
  );
}

export function RecorderCard({ label, recording, seconds, onToggle, onRemove, disabled, samples = [],
  recordLabel = "Start recording", stopLabel = "Stop recording", removeLabel = "Remove recording" }: {
  label: string; recording: boolean; seconds: number; onToggle: () => void;
  onRemove?: () => void; disabled?: boolean; samples?: readonly number[];
  recordLabel?: string; stopLabel?: string; removeLabel?: string;
}) {
  return (
    <Card selected={recording}>
      <Text variant="label">{label}</Text>
      <Box flexDirection="row" alignItems="center" gap="sm">
        <IconButton icon={recording ? "square" : "mic"} label={recording ? stopLabel : recordLabel}
          onPress={onToggle} disabled={disabled} selected color={recording ? "danger" : "accent"} />
        <Box flex={1}>
          <Waveform samples={samples} progress={recording ? 1 : 0} />
          <Text variant="caption">{formatAudioTime(seconds)}</Text>
        </Box>
        {onRemove && !recording && <IconButton icon={"x"} onPress={onRemove} label={removeLabel} />}
      </Box>
    </Card>
  );
}
