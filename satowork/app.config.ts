import type { ConfigContext, ExpoConfig } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => {
  return {
    ...config,
    name: config.name ?? "TechShelf1.0",
    slug: config.slug ?? "techshelf1-0",
    plugins: [...(config.plugins ?? []), "expo-secure-store"],
  };
};
