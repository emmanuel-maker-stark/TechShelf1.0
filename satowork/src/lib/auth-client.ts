import { expoClient } from "@better-auth/expo/client";
import {
  convexClient,
  crossDomainClient,
} from "@convex-dev/better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

export function createTechShelfAuthClient(baseURL: string) {
  const configuredScheme = Constants.expoConfig?.scheme;
  const scheme = Array.isArray(configuredScheme)
    ? configuredScheme[0] ?? "techshelf"
    : configuredScheme ?? "techshelf";

  return createAuthClient({
    baseURL,
    plugins: [
      convexClient(),
      ...(Platform.OS === "web"
        ? [crossDomainClient()]
        : [expoClient({ scheme, storagePrefix: scheme, storage: SecureStore })]),
    ],
  });
}

export type TechShelfAuthClient = ReturnType<typeof createTechShelfAuthClient>;
