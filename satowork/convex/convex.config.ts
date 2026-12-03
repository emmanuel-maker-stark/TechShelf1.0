import { defineApp } from "convex/server";
import { v } from "convex/values";
import betterAuth from "@convex-dev/better-auth/convex.config";
import resend from "@convex-dev/resend/convex.config.js";

const app = defineApp({
  env: {
    SITE_URL: v.optional(v.string()),
    BETTER_AUTH_SECRET: v.optional(v.string()),
    RESEND_API_KEY: v.optional(v.string()),
    RESEND_FROM_EMAIL: v.optional(v.string()),
    RESEND_TEST_MODE: v.optional(v.string()),
    RESEND_EMAILS_ENABLED: v.optional(v.string()),
    ALLOW_EXPO_GO_ORIGINS: v.optional(v.string()),
  },
});
app.use(betterAuth);
app.use(resend);

export default app;
