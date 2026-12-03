import { authComponent } from "./auth";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";

type CreatorCtx = QueryCtx | MutationCtx;

async function requireVerifiedUser(ctx: CreatorCtx) {
  const user = await authComponent.getAuthUser(ctx);
  if (!user) throw new Error("Sign in to Creator Studio to continue.");
  if (!user.emailVerified) throw new Error("Verify your email before using Creator Studio.");
  return user;
}

export async function requireActiveCreator(ctx: CreatorCtx) {
  const user = await requireVerifiedUser(ctx);
  const profile = await ctx.db
    .query("creatorProfiles")
    .withIndex("by_auth_user_id", (q) => q.eq("authUserId", user._id))
    .unique();

  if (!profile || profile.status !== "active" || profile.role !== "creator") {
    throw new Error("An active Creator Studio profile is required.");
  }

  return profile;
}

export const ensureMyCreatorProfile = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireVerifiedUser(ctx);
    const existing = await ctx.db
      .query("creatorProfiles")
      .withIndex("by_auth_user_id", (q) => q.eq("authUserId", user._id))
      .unique();

    if (existing) {
      if (existing.status !== "active") throw new Error("This creator profile is suspended.");
      return existing;
    }

    const now = Date.now();
    const profileId = await ctx.db.insert("creatorProfiles", {
      authUserId: user._id,
      displayName: user.name,
      role: "creator",
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
    return await ctx.db.get(profileId);
  },
});

export const getMyCreatorProfile = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireVerifiedUser(ctx);
    const profile = await ctx.db
      .query("creatorProfiles")
      .withIndex("by_auth_user_id", (q) => q.eq("authUserId", user._id))
      .unique();
    if (!profile || profile.status !== "active") return null;
    return profile;
  },
});
