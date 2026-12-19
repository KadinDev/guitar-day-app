import { File } from "expo-file-system";
import { randomUUID } from "expo-crypto";
import { supabase } from "../infra/auth/supabase";

const base = process.env.EXPO_PUBLIC_API_URL;

export type EvolutionComparison = {
  id: string;
  focus: string;
  createdAt: string;
  state: "draft" | "ready";
  beforeBytes: number | null;
  beforeDurationMs: number | null;
  beforeWaveform: number[] | null;
  afterBytes: number | null;
  afterDurationMs: number | null;
  afterWaveform: number[] | null;
};
export type ComparisonClip = "before" | "after";
export type ComparisonMediaLease = {
  url: string;
  expiresIn: number;
  bytes: number;
  contentType: string;
};

async function comparisonRequest<T>(
  owner: string,
  path: string,
  input?: { method?: "POST" | "DELETE"; body?: unknown; contentType?: string },
): Promise<T> {
  if (!base || !supabase) throw new Error("Evolution service is not configured.");
  const { data } = await supabase.auth.getSession();
  if (data.session?.user.id !== owner) throw new Error("Account changed.");
  const response = await fetch(`${base.replace(/\/$/, "")}/api/v1/evolution/comparisons${path}`, {
    method: input?.method ?? "GET",
    headers: {
      Authorization: `Bearer ${data.session.access_token}`,
      ...(input?.body === undefined ? {} : { "Content-Type": input.contentType ?? "application/json" }),
    },
    ...(input?.body === undefined ? {} : { body: input.body as BodyInit }),
    signal: AbortSignal.timeout(60000),
  });
  const result = await response.json();
  if ((await supabase.auth.getSession()).data.session?.user.id !== owner)
    throw new Error("Account changed.");
  if (!response.ok)
    throw Object.assign(new Error(result.error ?? "Evolution request failed."), { status: response.status });
  return result as T;
}

export async function listEvolutionComparisons(owner: string, signal?: AbortSignal) {
  if (!base || !supabase) throw new Error("Evolution service is not configured.");
  const { data } = await supabase.auth.getSession();
  if (data.session?.user.id !== owner) throw new Error("Account changed.");
  const response = await fetch(`${base.replace(/\/$/, "")}/api/v1/evolution/comparisons`, {
    headers: { Authorization: `Bearer ${data.session.access_token}` },
    signal: signal ?? AbortSignal.timeout(15000),
  });
  const result = await response.json();
  if ((await supabase.auth.getSession()).data.session?.user.id !== owner) throw new Error("Account changed.");
  if (!response.ok) throw Object.assign(new Error(result.error ?? "Could not load comparisons."), { status: response.status });
  return (result.comparisons ?? []) as EvolutionComparison[];
}

export const createEvolutionComparison = (owner: string, focus: string, id: string) =>
  comparisonRequest<{ id: string; state: "draft" | "ready" }>(owner, "", {
    method: "POST", body: { id, focus },
  });

export async function uploadEvolutionComparisonClip(
  owner: string, id: string, kind: ComparisonClip, uri: string,
) {
  const file = new File(uri);
  if (!file.exists || file.size < 1 || file.size > 1048576)
    throw new Error("Each recording must be smaller than 1 MB.");
  const bytes = await file.arrayBuffer();
  return comparisonRequest<{ id: string; state: "draft" | "ready"; durationMs: number }>(
    owner, `/${id}/${kind}`, { method: "POST", body: bytes, contentType: "audio/mp4" },
  );
}

export const newEvolutionComparisonId = () => randomUUID();

export const deleteEvolutionComparison = (owner: string, id: string) =>
  comparisonRequest<{ id: string; deleted: true }>(owner, `/${id}`, { method: "DELETE" });

export const getEvolutionComparisonLease = (owner: string, id: string, kind: ComparisonClip) =>
  comparisonRequest<ComparisonMediaLease>(owner, `/${id}/${kind}`);
