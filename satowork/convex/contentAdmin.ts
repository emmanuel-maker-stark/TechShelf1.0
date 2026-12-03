import { v } from 'convex/values';
import { internalMutation } from './_generated/server';

/**
 * Internal-only moderation operation. It is not callable by guest clients;
 * administrators must use authenticated Convex deployment tooling until a
 * dedicated, role-protected administration UI is approved and connected.
 */
export const reviewContent = internalMutation({
  args: {
    id: v.id('contentItems'),
    status: v.union(v.literal('approved'), v.literal('published'), v.literal('rejected'), v.literal('restricted'), v.literal('archived')),
    featured: v.optional(v.boolean()),
    reviewNote: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const item = await ctx.db.get(args.id);
    if (!item) throw new Error('Content item not found.');
    if (args.status === 'published' && item.status !== 'approved' && item.status !== 'published') {
      throw new Error('Content must be approved before publication.');
    }
    if (args.status === 'published' && item.provider === 'youtube' && item.embedAllowed !== true) {
      throw new Error('This YouTube item is not eligible for embedded playback.');
    }
    await ctx.db.patch(args.id, {
      status: args.status,
      featured: args.featured ?? item.featured,
      reviewNote: args.reviewNote,
      updatedAt: Date.now(),
    });
    return { id: args.id, status: args.status };
  },
});

export const setDiscoveryQuery = internalMutation({
  args: {
    categoryId: v.string(),
    query: v.string(),
    enabled: v.boolean(),
    regionCode: v.optional(v.string()),
    language: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.query('discoveryQueries')
      .withIndex('by_provider_category', (q) => q.eq('provider', 'youtube').eq('categoryId', args.categoryId))
      .first();
    const value = { provider: 'youtube' as const, ...args, updatedAt: Date.now() };
    if (existing) await ctx.db.patch(existing._id, value);
    else await ctx.db.insert('discoveryQueries', value);
    return { categoryId: args.categoryId, enabled: args.enabled };
  },
});
