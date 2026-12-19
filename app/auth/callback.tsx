import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { exchangeCode } from "../../src/infra/auth/actions";
import { callbackDestination } from "../../src/infra/auth/validation";
import { AuthBrand, AuthFeedback, AuthLayout } from "../../src/ui/AuthLayout";
import { Button, StateNotice } from "../../src/ui/components";

export default function Callback() {
  const { code, next } = useLocalSearchParams<{ code?: string; next?: string }>();
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    void exchangeCode(typeof code === "string" ? code : "")
      .then(() => {
        if (alive) router.replace(callbackDestination(next));
      })
      .catch((failure) => {
        if (alive) setError(failure instanceof Error ? failure.message : "Could not verify this link.");
      });
    return () => { alive = false; };
  }, [code, next]);

  return (
    <AuthLayout>
      <AuthBrand />
      {error ? (
        <>
          <AuthFeedback error message={error} />
          <Button label="Back to sign in" variant="outline" onPress={() => router.replace("/login")} />
          <Button label="Request a new recovery email" variant="ghost" onPress={() => router.replace("/forgot-password")} />
        </>
      ) : <StateNotice title="Verifying your link…" busy />}
    </AuthLayout>
  );
}
