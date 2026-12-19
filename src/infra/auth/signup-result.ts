export function isExistingAccount(result: {
  data: { user: { identities?: unknown[] } | null; session: unknown };
  error: { code?: string } | null;
}) {
  return (
    result.error?.code === "user_already_exists" ||
    result.error?.code === "email_exists" ||
    (!result.error &&
      !result.data.session &&
      Array.isArray(result.data.user?.identities) &&
      result.data.user.identities.length === 0)
  );
}
