import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  QueryClient,
  focusManager,
  onlineManager,
} from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import * as Network from "expo-network";
import { useEffect, useRef, useState, type PropsWithChildren } from "react";
import { AppState } from "react-native";
import { CACHE, canPersist } from "../cache/policy";
import { createAccountPersister } from "../cache/persister";

// Mount with key={userId}. A new account always receives a fresh in-memory client.
export function QueryProvider({
  userId,
  children,
}: PropsWithChildren<{ userId: string }>) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: CACHE.defaultStaleTime,
            gcTime: CACHE.maxAge,
            retry: 1,
            refetchOnReconnect: true,
            refetchOnWindowFocus: true,
          },
          mutations: { retry: false },
        },
      }),
  );
  const [cache] = useState(() => createAccountPersister(AsyncStorage, userId));
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    const state = AppState.addEventListener("change", (value) =>
      focusManager.setFocused(value === "active"),
    );
    onlineManager.setEventListener((setOnline) => {
      let receivedEvent = false;
      const net = Network.addNetworkStateListener((value) => {
        receivedEvent = true;
        setOnline(
          value.isConnected === true && value.isInternetReachable !== false,
        );
      });
      void Network.getNetworkStateAsync()
        .then((value) => {
          if (!receivedEvent)
            setOnline(
              value.isConnected === true && value.isInternetReachable !== false,
            );
        })
        .catch(() => undefined);
      return () => net.remove();
    });
    return () => {
      state.remove();
      onlineManager.setEventListener(() => () => undefined);
      mounted.current = false;
      // React Strict Mode replays effects synchronously. Only dispose on a real unmount.
      queueMicrotask(() => {
        if (mounted.current) return;
        void client.cancelQueries();
        client.clear();
        void cache.close();
      });
    };
  }, [client, cache]);
  return (
    <PersistQueryClientProvider
      client={client}
      persistOptions={{
        persister: cache.persister,
        maxAge: CACHE.maxAge,
        buster: CACHE.version,
        dehydrateOptions: {
          shouldDehydrateMutation: () => false,
          shouldDehydrateQuery: (query) =>
            query.state.status === "success" &&
            canPersist(query.queryKey, userId),
        },
      }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
