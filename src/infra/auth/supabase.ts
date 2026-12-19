import "react-native-url-polyfill/auto";
import "./crypto";
import * as SecureStore from "expo-secure-store";
import { createClient } from "@supabase/supabase-js";
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const supabase =
  url && key
    ? createClient(url, key, {
        auth: {
          storage: {
            getItem: (name) => SecureStore.getItemAsync(name),
            setItem: (name, value) => SecureStore.setItemAsync(name, value),
            removeItem: (name) => SecureStore.deleteItemAsync(name),
          },
          storageKey: "guitarday-auth",
          flowType: "pkce",
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
        },
        global: {
          fetch: (input, init) =>
            fetch(input, {
              ...init,
              signal: init?.signal ?? AbortSignal.timeout(15000),
            }),
        },
      })
    : null;
