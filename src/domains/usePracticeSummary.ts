import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../infra/auth/AuthProvider";
import { getPracticeSummary } from "../repositories/practiceRepository";
import { CACHE } from "../infra/cache/policy";
export function usePracticeSummary() {
  const { session } = useAuth();
  return useQuery({
    queryKey: [session?.user.id, "practice-summary"],
    enabled: !!session,
    queryFn: ({ signal }) => getPracticeSummary(signal),
    staleTime: CACHE.practiceStaleTime,
  });
}
