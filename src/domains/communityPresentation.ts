import { messages } from "../locale/messages";

type CommunityMessages = typeof messages["pt-BR"]["more"];

export function communityProfileErrorMessage(error: unknown, text: CommunityMessages) {
  const status = (error as { status?: unknown } | null)?.status;
  if (status === 401) return text.profileSessionExpired;
  if (status === 403) return text.profileEmailRequired;
  if (typeof status === "number" && status >= 500) return text.profileServerError;
  if (typeof status === "number") return text.profileRequestError;
  return text.profileConnectionError;
}
