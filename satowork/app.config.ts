import type { ConfigContext, ExpoConfig } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => {
  const appleSignInEnabled = process.env.EXPO_PUBLIC_CLERK_APPLE_ENABLED === "true";
  const googleWebClientId = process.env.EXPO_PUBLIC_CLERK_GOOGLE_WEB_CLIENT_ID?.trim();
  const googleAndroidClientId = process.env.EXPO_PUBLIC_CLERK_GOOGLE_ANDROID_CLIENT_ID?.trim();
  const plugins: NonNullable<ExpoConfig["plugins"]> = [];

  for (const plugin of config.plugins ?? []) {
    if (Array.isArray(plugin) && plugin[0] === "@clerk/expo") {
      plugins.push(["@clerk/expo", { appleSignIn: appleSignInEnabled }]);
    } else if (plugin === "@clerk/expo") {
      plugins.push(["@clerk/expo", { appleSignIn: appleSignInEnabled }]);
    } else {
      plugins.push(plugin);
    }
  }

  if (appleSignInEnabled && !plugins.some((plugin) => plugin === "expo-apple-authentication")) {
    plugins.push("expo-apple-authentication");
  }

  return {
    ...config,
    name: config.name ?? "TechShelf1.0",
    slug: config.slug ?? "techshelf1-0",
    plugins,
    ios: {
      ...config.ios,
      ...(appleSignInEnabled ? { usesAppleSignIn: true } : {}),
    },
    extra: {
      ...config.extra,
      EXPO_PUBLIC_CLERK_APPLE_ENABLED: appleSignInEnabled,
      ...(googleWebClientId
        ? { EXPO_PUBLIC_CLERK_GOOGLE_WEB_CLIENT_ID: googleWebClientId }
        : {}),
      ...(googleAndroidClientId
        ? { EXPO_PUBLIC_CLERK_GOOGLE_ANDROID_CLIENT_ID: googleAndroidClientId }
        : {}),
    },
  };
};
