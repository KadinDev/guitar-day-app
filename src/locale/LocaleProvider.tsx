import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from "react";
import { messages, type AppLocale } from "./messages";

type LocaleContextValue = {
  locale: AppLocale;
  ready: boolean;
  setLocale: (locale: AppLocale) => void;
};

const storageKey = "guitarday:locale";
const defaultLocale: AppLocale = "en-US";
const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: PropsWithChildren) {
  const [locale, updateLocale] = useState<AppLocale>(defaultLocale);
  const [ready, setReady] = useState(false);
  const pendingWrite = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(storageKey).then((saved) => {
      if (active && (saved === "en-US" || saved === "pt-BR")) updateLocale(saved);
    }).catch(() => undefined).finally(() => {
      if (active) setReady(true);
    });
    return () => { active = false; };
  }, []);

  function setLocale(next: AppLocale) {
    updateLocale(next);
    pendingWrite.current = pendingWrite.current.then(() => AsyncStorage.setItem(storageKey, next))
      .catch(() => undefined);
  }

  return <LocaleContext.Provider value={{ locale, ready, setLocale }}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) throw new Error("LocaleProvider is required.");
  return { ...context, text: messages[context.locale] };
}
