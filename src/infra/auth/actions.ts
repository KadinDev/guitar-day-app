import { supabase } from "./supabase";
import { isExistingAccount } from "./signup-result";
export const AUTH_CALLBACK = "guitarday://auth/callback";
function client() {
  if (!supabase)
    throw new Error(
      "Account services are being configured. Please check back soon.",
    );
  return supabase;
}
export async function signIn(email: string, password: string) {
  const { error } = await client().auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error)
    throw new Error(
      error.status === 429
        ? "Too many attempts. Try again later."
        : "Unable to sign in. Check your details and confirm your email.",
    );
}

export async function signUp(email: string, password: string) {
  const result = await client().auth.signUp({
    email: email.trim(),
    password,
    options: { emailRedirectTo: AUTH_CALLBACK },
  });
  if (isExistingAccount(result))
    throw new Error(
      "This email is already registered. Sign in or reset your password.",
    );
  if (result.error)
    throw new Error("Unable to create an account right now. Try again later.");
}

export async function sendRecovery(email: string) {
  const { error } = await client().auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${AUTH_CALLBACK}?next=reset`,
  });
  if (error && error.status === 429)
    throw new Error("Too many requests. Try again later.");
  if (error && (!error.status || error.status >= 500))
    throw new Error("Email service is unavailable. Please try again.");
}
export async function resendConfirmation(email: string) {
  const { error } = await client().auth.resend({
    type: "signup",
    email: email.trim(),
    options: { emailRedirectTo: AUTH_CALLBACK },
  });
  if (error && error.status === 429)
    throw new Error("Too many requests. Try again later.");
  if (error && (!error.status || error.status >= 500))
    throw new Error("Email service is unavailable. Please try again.");
}
export async function signOut() {
  const { error } = await client().auth.signOut({ scope: "local" });
  if (error) throw new Error("Could not sign out. Please try again.");
}
export async function changePassword(password: string) {
  const auth = client().auth;
  const { data, error: userError } = await auth.getUser();
  if (userError || !data.user)
    throw new Error("Your reset session expired. Request a new email.");
  const { error } = await auth.updateUser({ password });
  if (error)
    throw new Error(
      "Could not update your password. Choose a different password and try again.",
    );
  const { error: signOutError } = await auth.signOut({ scope: "global" });
  if (signOutError)
    throw new Error("Password updated. Please sign out and sign in again.");
}
// React may remount the callback when the auth provider receives a session.
// Reuse only the latest exchange promise so one-time codes are not consumed twice.
let latest: { code: string; promise: Promise<void> } | undefined;
export function exchangeCode(code: string) {
  if (latest?.code === code) return latest.promise;
  const promise = (async () => {
    if (!code || code.length > 4096) throw new Error("Invalid link.");
    const { error } = await client().auth.exchangeCodeForSession(code);
    if (error)
      throw new Error(
        "This link is invalid or expired. Request a new email and open it on this device.",
      );
  })();
  latest = { code, promise };
  return promise;
}
