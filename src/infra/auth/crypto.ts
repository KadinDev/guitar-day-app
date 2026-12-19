import * as ExpoCrypto from "expo-crypto";

// Supabase PKCE needs WebCrypto random values and SHA-256. Use native Expo
// implementations on Hermes; preserve the complete browser API when available.
const cryptoApi = globalThis.crypto ?? ({} as Crypto);
if (!cryptoApi.getRandomValues) {
  Object.defineProperty(cryptoApi, "getRandomValues", {
    value: ExpoCrypto.getRandomValues,
    configurable: true,
  });
}
if (!cryptoApi.subtle) {
  Object.defineProperty(cryptoApi, "subtle", {
    value: {
      digest: (algorithm: AlgorithmIdentifier, data: BufferSource) => {
        const name = typeof algorithm === "string" ? algorithm : algorithm.name;
        if (name.toUpperCase() !== "SHA-256")
          return Promise.reject(new Error("Unsupported digest algorithm."));
        return ExpoCrypto.digest(ExpoCrypto.CryptoDigestAlgorithm.SHA256, data);
      },
    },
    configurable: true,
  });
}
if (!globalThis.crypto)
  Object.defineProperty(globalThis, "crypto", {
    value: cryptoApi,
    configurable: true,
  });
