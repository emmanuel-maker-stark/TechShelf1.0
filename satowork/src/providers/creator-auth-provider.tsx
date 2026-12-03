import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import { ConvexReactClient, ConvexProvider } from "convex/react";
import { createContext, useContext, useMemo, type PropsWithChildren } from "react";
import { createTechShelfAuthClient } from "@/lib/auth-client";
import type { TechShelfAuthClient } from "@/lib/auth-client";

const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL;
const convexSiteUrl = process.env.EXPO_PUBLIC_CONVEX_SITE_URL;

type CreatorAuthContextValue = {
  authClient: TechShelfAuthClient | null;
};

const CreatorAuthContext = createContext<CreatorAuthContextValue>({ authClient: null });

export function useCreatorAuth() {
  return useContext(CreatorAuthContext);
}

export function CreatorAuthProvider({ children }: PropsWithChildren) {
  const backend = useMemo(() => {
    if (!convexUrl || !convexSiteUrl) return null;

    const client = new ConvexReactClient(convexUrl, { unsavedChangesWarning: false });
    const authClient = createTechShelfAuthClient(convexSiteUrl);
    return { client, authClient };
  }, []);

  // Guest learning remains available when the optional creator backend is not configured.
  if (!backend) {
    return <CreatorAuthContext.Provider value={{ authClient: null }}>{children}</CreatorAuthContext.Provider>;
  }

  return (
    <CreatorAuthContext.Provider value={{ authClient: backend.authClient }}>
      <ConvexProvider client={backend.client}>
        <ConvexBetterAuthProvider client={backend.client} authClient={backend.authClient}>
          {children}
        </ConvexBetterAuthProvider>
      </ConvexProvider>
    </CreatorAuthContext.Provider>
  );
}
