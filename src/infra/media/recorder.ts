import { useEffect, useRef } from "react";
import { AppState, Platform } from "react-native";
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";
export const communityRecordingOptions = {
  ...RecordingPresets.HIGH_QUALITY,
  extension: ".m4a",
  sampleRate: 48000,
  numberOfChannels: 1,
  bitRate: 96000,
};
export function useCommunityRecorder() {
  const recorder = useAudioRecorder(communityRecordingOptions);
  const state = useAudioRecorderState(recorder, 250);
  const busy = useRef(false);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (status) => {
      if (status !== "active" && recorder.isRecording) void recorder.stop();
    });
    return () => {
      sub.remove();
      if (recorder.isRecording) void recorder.stop();
    };
  }, [recorder]);
  return {
    recorder,
    state,
    async start() {
      if (busy.current || recorder.isRecording) return;
      busy.current = true;
      try {
        if (Platform.OS === "web")
          throw new Error("Record community audio in the Android or iOS app.");
        const permission = await AudioModule.requestRecordingPermissionsAsync();
        if (!permission.granted)
          throw new Error("Microphone permission is required.");
        await setAudioModeAsync({
          allowsRecording: true,
          playsInSilentMode: true,
          shouldPlayInBackground: false,
        });
        await recorder.prepareToRecordAsync();
        recorder.recordForDuration(60);
      } finally {
        busy.current = false;
      }
    },
    async stop() {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false });
      return recorder.uri;
    },
  };
}
