import { clearMediaCache } from "../media/cache";
import { clearEvolutionAudioCache } from "../media/evolution-cache";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { AppState } from "react-native";
import { supabase } from "./supabase";
const AuthContext = createContext<{ session: Session | null; ready: boolean }>({
  session: null,
  ready: false,
});
export const useAuth = () => useContext(AuthContext);
export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!supabase) {
      setReady(true);
      return;
    }
    const client = supabase;
    let alive = true;
    let mediaOwner: string | undefined;
    // INITIAL_SESSION is emitted after storage hydration; avoids a stale getSession race.
    const { data } = client.auth.onAuthStateChange((_event, value) => {
      if (alive) {
        if (mediaOwner !== value?.user.id || _event === "SIGNED_OUT") {
          clearMediaCache();
          clearEvolutionAudioCache();
          mediaOwner = value?.user.id;
        }
        setSession(value);
        setReady(true);
      }
    });
    const refresh = (state: typeof AppState.currentState) => {
      if (state === "active") client.auth.startAutoRefresh();
      else client.auth.stopAutoRefresh();
    };
    refresh(AppState.currentState);
    const listener = AppState.addEventListener("change", refresh);
    return () => {
      alive = false;
      data.subscription.unsubscribe();
      listener.remove();
      client.auth.stopAutoRefresh();
    };
  }, []);
  return (
    <AuthContext.Provider value={{ session, ready }}>
      {children}
    </AuthContext.Provider>
  );
}
