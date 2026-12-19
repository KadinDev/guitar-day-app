import { File } from "expo-file-system";
import { digest, CryptoDigestAlgorithm, randomUUID } from "expo-crypto";
import { supabase } from "../auth/supabase";
import { mediaRequest } from "./api";
const pending = new Map<string, Promise<unknown>>();
export const newMediaId = () => randomUUID();
export type MediaResult = {
  id: string;
  ready: boolean;
  kind?: string;
  bytes?: number;
  durationMs?: number;
};
export const completeMediaUpload = (owner: string, id: string) =>
  mediaRequest<MediaResult>(owner, `${id}/upload`, { action: "complete" });
// Retain the UUID in the form. After an uncertain completion call completeMediaUpload,
// never automatically create another UUID or re-upload. No base64 conversion.
export function uploadMedia(
  owner: string,
  id: string,
  uri: string,
  kind: "audio" | "avatar",
): Promise<MediaResult> {
  const key = `${owner}:${id}`;
  if (pending.has(key)) return pending.get(key) as Promise<MediaResult>;
  if (pending.size >= 2)
    return Promise.reject(new Error("Wait for the current uploads to finish."));
  const task = (async () => {
    if (!supabase) throw new Error("Media service is not configured.");
    const file = new File(uri);
    if (
      !file.exists ||
      file.size < 1 ||
      file.size > (kind === "avatar" ? 102400 : 1048576)
    )
      throw new Error("File exceeds the upload limit.");
    const buffer = await file.arrayBuffer();
    const sha256 = Array.from(
      new Uint8Array(await digest(CryptoDigestAlgorithm.SHA256, buffer)),
      (b) => b.toString(16).padStart(2, "0"),
    ).join("");
    const prepared = await mediaRequest<
      MediaResult & {
        bucket: string;
        path: string;
        token: string;
        contentType: string;
      }
    >(owner, `${id}/upload`, {
      action: "prepare",
      kind,
      bytes: buffer.byteLength,
      sha256,
    });
    if (prepared.ready) return prepared;
    if ((await supabase.auth.getSession()).data.session?.user.id !== owner)
      throw new Error("Account changed.");
    const result = await supabase.storage
      .from(prepared.bucket)
      .uploadToSignedUrl(prepared.path, prepared.token, buffer, {
        contentType: prepared.contentType,
        upsert: false,
      });
    if (result.error)
      throw new Error(
        "Upload incomplete. Check the upload status before retrying.",
      );
    return completeMediaUpload(owner, id);
  })().finally(() => pending.delete(key));
  pending.set(key, task);
  return task;
}
