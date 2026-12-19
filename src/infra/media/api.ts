import { supabase } from "../auth/supabase";
const base = process.env.EXPO_PUBLIC_API_URL;
export async function mediaRequest<T>(
  owner: string,
  path: string,
  input?: unknown,
): Promise<T> {
  if (!base || !supabase) throw new Error("Media service is not configured.");
  const { data } = await supabase.auth.getSession();
  if (data.session?.user.id !== owner) throw new Error("Account changed.");
  const response = await fetch(
    `${base.replace(/\/$/, "")}/api/v1/community/media/${path}`,
    {
      method: input === undefined ? "GET" : "POST",
      headers: {
        Authorization: `Bearer ${data.session.access_token}`,
        ...(input === undefined ? {} : { "Content-Type": "application/json" }),
      },
      ...(input === undefined ? {} : { body: JSON.stringify(input) }),
      signal: AbortSignal.timeout(60000),
    },
  );
  const result = await response.json();
  if ((await supabase.auth.getSession()).data.session?.user.id !== owner)
    throw new Error("Account changed.");
  if (!response.ok)
    throw Object.assign(new Error(result.error ?? "Media request failed."), {
      status: response.status,
    });
  return result;
}
