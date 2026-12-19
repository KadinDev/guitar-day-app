import { useState } from "react";
import { Link, Redirect, router } from "expo-router";
import { useAuth } from "../infra/auth/AuthProvider";
import { supabase } from "../infra/auth/supabase";
import { changePassword, resendConfirmation, sendRecovery, signIn, signUp } from "../infra/auth/actions";
import { validEmail, validNewPassword } from "../infra/auth/validation";
import { AuthBrand, AuthFeedback, AuthLayout } from "./AuthLayout";
import { AuthMessage, Button, Checklist, Divider, Field, Header, PasswordField } from "./components";
import { Box, Text } from "./theme";

type Mode = "login" | "signup" | "recover" | "reset";

const guitarArtwork = require("../../assets/auth-guitar.jpg");

const copy = {
  signup: { title: "Create account", subtitle: "Join GuitarDay and start your journey.", submit: "Create account" },
  recover: { title: "Forgot your password?", subtitle: "Enter your email and we'll send you a link to reset your password.", submit: "Send reset link" },
  reset: { title: "Reset password", subtitle: "Choose a new password for your account.", submit: "Save password" },
};

export function AuthScreen({ mode }: { mode: Mode }) {
  const { session } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [checkEmail, setCheckEmail] = useState(false);
  const [busy, setBusy] = useState<"submit" | "resend" | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  if (session && (mode === "login" || mode === "signup")) return <Redirect href="/" />;
  if (!session && mode === "reset") return <Redirect href="/forgot-password" />;

  const creatingPassword = mode === "signup" || mode === "reset";
  const backToLogin = () => router.replace("/login");

  async function submit(action: "submit" | "resend" = "submit") {
    if (busy || !supabase) return;
    setError("");
    setMessage("");

    if (mode !== "reset" && !validEmail(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (action === "submit" && creatingPassword && !validNewPassword(password, confirmation)) {
      setError("Passwords must match and contain 12–128 characters.");
      return;
    }
    if (action === "submit" && mode === "login" && !password) {
      setError("Enter your password.");
      return;
    }

    setBusy(action);
    try {
      if (action === "resend") {
        await resendConfirmation(email);
        setMessage("If your account is eligible, you will receive a confirmation email.");
      } else if (mode === "login") {
        await signIn(email, password);
        router.replace("/");
      } else if (mode === "signup") {
        await signUp(email, password);
        setCheckEmail(true);
      } else if (mode === "recover") {
        await sendRecovery(email);
        setCheckEmail(true);
      } else {
        await changePassword(password);
        backToLogin();
      }
      setPassword("");
      setConfirmation("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Connection failed. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  const feedback = (
    <>
      {!supabase && <AuthFeedback error message="Account services are being configured. Please check back soon." />}
      {!!error && <AuthFeedback error message={error} />}
      {!!message && <AuthFeedback message={message} />}
    </>
  );

  if (checkEmail) {
    return (
      <AuthLayout>
        <AuthMessage icon="mail" title="Check your email" address={email.trim()}
          body={mode === "recover"
            ? "If your account is eligible, you'll receive a password reset link. Open the link on this device."
            : "We sent a confirmation link to complete your account. Open the link on this device."}
          action={mode === "signup" ? {
            label: "Resend email", variant: "outline", onPress: () => void submit("resend"),
            busy: busy === "resend", disabled: !supabase,
          } : undefined}
          secondary={{ label: "Back to sign in", variant: "ghost", onPress: backToLogin }}
        />
        {feedback}
      </AuthLayout>
    );
  }

  return (
    <AuthLayout artwork={mode === "login" || mode === "recover" ? guitarArtwork : undefined}>
      {mode === "login" ? (
        <Box alignItems="center" gap="md" marginBottom="sm">
          <AuthBrand hero />
          <Text color="muted" textAlign="center" fontSize={18} lineHeight={24}>
            {"Practice today.\nPlay better tomorrow."}
          </Text>
        </Box>
      ) : (
        <>
          {mode === "recover" && <AuthBrand />}
          <Header title={copy[mode].title} subtitle={copy[mode].subtitle}
            onBack={mode === "reset" ? backToLogin : undefined} />
        </>
      )}

      <Box gap="md">
        {mode !== "reset" && (
          <Field label="Email" placeholder="Email" hideLabel icon="mail" value={email}
            onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none"
            autoCorrect={false} autoComplete="email" maxLength={254} editable={!busy}
            returnKeyType={mode === "recover" ? "go" : "done"}
            onSubmitEditing={mode === "recover" ? () => void submit() : undefined} />
        )}
        {mode !== "recover" && (
          <PasswordField label={mode === "reset" ? "New password" : "Password"}
            placeholder={mode === "reset" ? "New password" : "Password"}
            hideLabel icon="lock" value={password} onChangeText={setPassword}
            autoCapitalize="none" autoCorrect={false}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            maxLength={128} editable={!busy} returnKeyType={mode === "login" ? "go" : "done"}
            onSubmitEditing={mode === "login" ? () => void submit() : undefined} />
        )}
        {creatingPassword && (
          <>
            <PasswordField label="Confirm password" placeholder="Confirm password" hideLabel icon="lock"
              value={confirmation} onChangeText={setConfirmation} autoCapitalize="none" autoCorrect={false}
              autoComplete="new-password" maxLength={128} editable={!busy} returnKeyType="go"
              onSubmitEditing={() => void submit()} />
            <Box backgroundColor="surface" padding="md" borderRadius="md">
              <Checklist items={[
                { id: "length", label: "Use 12–128 characters", complete: password.length >= 12 && password.length <= 128 },
                { id: "match", label: "Passwords match", complete: !!password && password === confirmation },
              ]} />
            </Box>
          </>
        )}
        {mode === "login" && (
          <Box alignSelf="flex-end">
            <Link href="/forgot-password" style={{ paddingVertical: 8 }}>
              <Text variant="label" color="accent">Forgot password?</Text>
            </Link>
          </Box>
        )}
      </Box>

      {feedback}

      <Button label={mode === "login" ? "Sign in" : copy[mode].submit} onPress={() => void submit()}
        busy={busy === "submit"} disabled={!supabase || busy === "resend"} />

      {mode === "login" ? (
        <>
          <Divider label="OR" />
          <Button variant="outline" label="Create account" onPress={() => router.push("/signup")} />
          {(!!error || !!message || busy === "resend") && <Box alignItems="center">
            <Button variant="ghost" label="Resend confirmation email"
              onPress={() => void submit("resend")} busy={busy === "resend"} disabled={!supabase || busy === "submit"} />
          </Box>}
          <Text variant="caption" fontStyle="italic" marginTop="md">
            {"Better guitar players\nbuild brighter tomorrows."}
          </Text>
        </>
      ) : mode !== "reset" ? (
        <>
          <Divider label="OR" />
          <Button variant="ghost" label={mode === "signup" ? "Already a member? Sign in" : "Back to sign in"}
            onPress={backToLogin} />
        </>
      ) : null}
    </AuthLayout>
  );
}
