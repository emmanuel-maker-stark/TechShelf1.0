import { createClient, type GenericCtx } from "@convex-dev/better-auth";
import { requireActionCtx } from "@convex-dev/better-auth/utils";
import { convex, crossDomain } from "@convex-dev/better-auth/plugins";
import { Resend } from "@convex-dev/resend";
import { expo } from "@better-auth/expo";
import { betterAuth } from "better-auth/minimal";
import { components } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import { env, query } from "./_generated/server";
import authConfig from "./auth.config";

export const authComponent = createClient<DataModel>(components.betterAuth);

const siteUrl = env.SITE_URL ?? "http://localhost:19011";
const fromEmail = env.RESEND_FROM_EMAIL ?? "TechShelf <onboarding@resend.dev>";
const emailTestMode = env.RESEND_TEST_MODE !== "false";
const emailDeliveryEnabled = env.RESEND_EMAILS_ENABLED === "true" && Boolean(env.RESEND_API_KEY);
const testRecipient = "delivered@resend.dev";
const expoGoOrigins =
  env.ALLOW_EXPO_GO_ORIGINS === "true" ? ["exp://", "exp://**"] : [];
const resend = new Resend(components.resend, {
  apiKey: env.RESEND_API_KEY ?? "",
  testMode: env.RESEND_TEST_MODE !== "false",
});

async function sendAuthEmail(
  ctx: GenericCtx<DataModel>,
  args: { to: string; subject: string; text: string },
) {
  if (!emailDeliveryEnabled || !env.RESEND_API_KEY) {
    throw new Error("Creator email delivery is not configured on this Convex deployment.");
  }

  await resend.sendEmail(requireActionCtx(ctx), {
    from: fromEmail,
    to: args.to,
    subject: args.subject,
    text: args.text,
  });
}

export const createAuth = (ctx: GenericCtx<DataModel>) =>
  betterAuth({
    appName: "TechShelf Creator Studio",
    baseURL: env.CONVEX_SITE_URL,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [siteUrl, "techshelf://", ...expoGoOrigins],
    database: authComponent.adapter(ctx),
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 30,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-up/email": { window: 60, max: 3 },
        "/send-verification-email": { window: 60, max: 3 },
        "/request-password-reset": { window: 60, max: 3 },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            if (emailTestMode && user.email.toLowerCase() !== testRecipient) {
              throw new Error("Creator email registration is limited to the configured Resend test recipient.");
            }
          },
        },
      },
    },
    emailVerification: {
      sendOnSignUp: emailDeliveryEnabled,
      sendOnSignIn: emailDeliveryEnabled,
      expiresIn: 60 * 60,
      autoSignInAfterVerification: false,
      sendVerificationEmail: async ({ user, url }) => {
        await sendAuthEmail(ctx, {
          to: user.email,
          subject: "Verify your TechShelf Creator email",
          text: `Open this link to verify your email address and continue to Creator Studio: ${url}`,
        });
      },
    },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      disableSignUp: !emailDeliveryEnabled,
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        await sendAuthEmail(ctx, {
          to: user.email,
          subject: "Reset your TechShelf Creator password",
          text: `Open this link to reset your password: ${url}`,
        });
      },
    },
    plugins: [expo(), convex({ authConfig }), crossDomain({ siteUrl })],
  });

export const getCurrentAuthUser = query({
  args: {},
  handler: async (ctx) => authComponent.getAuthUser(ctx),
});

export const getCreatorAuthAvailability = query({
  args: {},
  handler: async () => ({
    authenticationConfigured: Boolean(env.BETTER_AUTH_SECRET && env.CONVEX_SITE_URL),
    emailDeliveryEnabled,
    emailTestMode,
    sender: fromEmail,
    testRecipient: emailTestMode ? testRecipient : null,
  }),
});
